'use client';

/**
 * O álbum como a gráfica pede: a capa aberta e o miolo página por página, em
 * JPEG, nas medidas do perfil (`album-print/profiles.ts`).
 *
 * `buildPrintFiles` entrega um arquivo por vez. É o ponto de encontro com o que
 * vem depois: hoje os arquivos vão para um ZIP; o pedido automático vai enviar
 * os mesmos, um a um, sem precisar do álbum inteiro na memória.
 */

import {
  CURRENT_PROFILE,
  coverLayout,
  pageOrigin,
  printedPages,
  pxPerMm,
  type PrintProfile,
} from '@/features/album-print/profiles';
import { SPEC, spineTextSize } from '@/features/album-print/spec';
import { slugify } from '@/lib/format';

import { downloadBlob } from '../download';
import {
  drawBackText,
  drawCoverElements,
  drawInnerPage,
  drawSpineText,
  pageSide,
  pageSource,
  type PrintContext,
} from '../pdf/drawPrintPage';
import {
  breathe,
  canvasToJpeg,
  contextOf,
  fontsReady,
  loadPageImages,
  makeCanvasPx,
  releaseImage,
} from '../pdf/render';
import type { AlbumExporter, AlbumSnapshot } from '../types';
import { withDensity } from './jpegDensity';
import { buildZip, type ZipEntry } from './zip';

export interface PrintFile extends ZipEntry {
  kind: 'cover' | 'page';
  widthPx: number;
  heightPx: number;
}

/** Desenha dentro de um retângulo do canvas, sem vazar para o vizinho. */
function inside(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  draw: () => void,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 0, width, ctx.canvas.height);
  ctx.clip();
  draw();
  ctx.restore();
}

function drawOpenCover(
  context: PrintContext,
  albumPages: number,
  profile: PrintProfile,
): HTMLCanvasElement {
  const layout = coverLayout(albumPages, profile);
  const scale = pxPerMm(profile);
  const mm = (value: number) => value * scale;
  const { canvas, ctx } = makeCanvasPx(layout.filePx.w, layout.filePx.h);

  // Uma cor só na peça inteira: a dobra para dentro da capa dura também é dela.
  ctx.fillStyle = context.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const { spine, back, front } = layout;
  inside(ctx, 0, mm(spine.x), () =>
    drawBackText(ctx, context, mm, mm(back.x), mm(back.y)),
  );
  inside(ctx, mm(spine.x + spine.w), canvas.width, () =>
    drawCoverElements(ctx, context, mm, mm(front.x), mm(front.y)),
  );
  inside(ctx, mm(spine.x), mm(spine.w), () =>
    drawSpineText(ctx, context, mm, spineTextSize(spine.w, context.album.spine.size), {
      centerX: spine.x + spine.w / 2,
      top: front.y,
      height: SPEC.trim.h,
    }),
  );
  return canvas;
}

export async function* buildPrintFiles(
  snapshot: AlbumSnapshot,
  profile: PrintProfile = CURRENT_PROFILE,
): AsyncGenerator<PrintFile> {
  const { album } = snapshot;
  await fontsReady();

  const toFile = async (
    canvas: HTMLCanvasElement,
    name: string,
    kind: PrintFile['kind'],
  ): Promise<PrintFile> => ({
    name,
    kind,
    bytes: withDensity(await canvasToJpeg(canvas), profile.dpi),
    widthPx: canvas.width,
    heightPx: canvas.height,
  });

  yield toFile(
    drawOpenCover(contextOf(album, new Map()), album.pages.length, profile),
    'capa.jpg',
    'cover',
  );

  const photosById = new Map(snapshot.photos.map((photo) => [photo.id, photo]));
  const scale = pxPerMm(profile);
  const mm = (value: number) => value * scale;
  const origin = pageOrigin(profile);
  const { canvas, ctx } = makeCanvasPx(profile.page.filePx.w, profile.page.filePx.h);

  for (const [position, index] of printedPages(album.pages.length, profile).entries()) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (index !== null) {
      const source = pageSource(album.pages, index);
      const images = await loadPageImages(source.page, photosById);
      ctx.save();
      ctx.translate(mm(origin.x), mm(origin.y));
      drawInnerPage(ctx, source, contextOf(album, images), mm, pageSide(index));
      ctx.restore();
      for (const image of images.values()) releaseImage(image);
    }

    yield toFile(canvas, `pagina-${String(position + 1).padStart(3, '0')}.jpg`, 'page');
    await breathe();
  }
}

export const printFilesExporter: AlbumExporter = {
  id: 'print',
  label: 'Baixar para imprimir',
  async export(snapshot, onProgress) {
    const total = printedPages(snapshot.album.pages.length, CURRENT_PROFILE).length + 1;
    const files: PrintFile[] = [];
    for await (const file of buildPrintFiles(snapshot)) {
      files.push(file);
      onProgress?.({ processed: files.length, total });
    }
    downloadBlob(
      new Blob(buildZip(files), { type: 'application/zip' }),
      `${slugify(snapshot.name, 'meu-album')}-impressao.zip`,
    );
  },
};
