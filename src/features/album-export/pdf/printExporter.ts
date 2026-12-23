'use client';

/**
 * O álbum como PDF, para ler e mandar para alguém.
 *
 * Na ordem de quem folheia: a capa, o miolo uma página por página e a
 * contracapa no fim — todas com 5 mm de sangria. A lombada não entra no
 * arquivo: sozinha, numa página de 14 mm de largura no meio do PDF, ela só
 * atrapalhava quem abre para ler. O arquivo da gráfica, com a capa aberta, é
 * outro: `print/printFiles.ts`.
 *
 * O caminho é o mesmo de antes: desenhar num canvas do tamanho do papel →
 * espremer em JPEG → embutir o JPEG cru numa página do PDF. Uma página por vez:
 * um álbum de 200 fotos com todos os canvas vivos estoura a memória da aba.
 */

import { SPEC } from '@/features/album-print/spec';
import { slugify } from '@/lib/format';

import { downloadBlob } from '../download';
import type { AlbumExporter, AlbumSnapshot, ExportProgress } from '../types';
import {
  drawBackCover,
  drawCover,
  drawInnerPage,
  pageSide,
  pageSource,
} from './drawPrintPage';
import { buildPdf, type PdfPageInput } from './pdfWriter';
import {
  breathe,
  canvasToJpeg,
  contextOf,
  fontsReady,
  loadPageImages,
  makeCanvasPx,
  releaseImage,
} from './render';

/** 1 mm em pontos PostScript (1 pt = 1/72 pol). */
const PT_PER_MM = 72 / 25.4;

/**
 * Resolução de rasterização. 300 px/pol é o piso que gráfica aceita sem
 * reclamar; subir daqui multiplica o tamanho do arquivo pelo quadrado e não
 * melhora nada que a máquina consiga imprimir.
 */
const DPI = 300;
const PX_PER_MM = DPI / 25.4;

/** Prepara um canvas do tamanho pedido, em milímetros. */
function makeCanvas(widthMm: number, heightMm: number) {
  return makeCanvasPx(Math.round(widthMm * PX_PER_MM), Math.round(heightMm * PX_PER_MM));
}

const mm = (value: number) => value * PX_PER_MM;

export async function buildPrintPdf(
  snapshot: AlbumSnapshot,
  onProgress?: (progress: ExportProgress) => void,
): Promise<Blob> {
  const album = snapshot.album;
  if (!album) throw new Error('Nada para exportar: o álbum está vazio.');

  await fontsReady();

  const fileW = SPEC.trim.w + SPEC.bleed * 2;
  const fileH = SPEC.trim.h + SPEC.bleed * 2;

  const pdfPages: PdfPageInput[] = [];
  const total = album.pages.length + 2;
  let processed = 0;

  const push = async (canvas: HTMLCanvasElement, widthMm: number, heightMm: number) => {
    pdfPages.push({
      widthPt: widthMm * PT_PER_MM,
      heightPt: heightMm * PT_PER_MM,
      jpeg: await canvasToJpeg(canvas),
      pixelWidth: canvas.width,
      pixelHeight: canvas.height,
    });
    processed += 1;
    onProgress?.({ processed, total });
    await breathe();
  };

  /* ── capa ── */
  const coverContext = contextOf(album, new Map());
  {
    const cover = makeCanvas(fileW, fileH);
    drawCover(cover.ctx, coverContext, mm);
    await push(cover.canvas, fileW, fileH);
  }

  /* ── miolo ── */
  const photosById = new Map(snapshot.photos.map((photo) => [photo.id, photo]));
  const page = makeCanvas(fileW, fileH);

  for (let index = 0; index < album.pages.length; index += 1) {
    const source = pageSource(album.pages, index);
    const images = await loadPageImages(source.page, photosById);
    drawInnerPage(page.ctx, source, contextOf(album, images), mm, pageSide(index));

    await push(page.canvas, fileW, fileH);
    for (const image of images.values()) releaseImage(image);
  }

  /* ── contracapa, fechando o álbum ── */
  {
    const back = makeCanvas(fileW, fileH);
    drawBackCover(back.ctx, coverContext, mm);
    await push(back.canvas, fileW, fileH);
  }

  return buildPdf(pdfPages, { title: album.name.trim() || 'Meu álbum' });
}

export const printAlbumExporter: AlbumExporter = {
  id: 'pdf',
  label: 'Baixar álbum',
  async export(snapshot, onProgress) {
    const blob = await buildPrintPdf(snapshot, onProgress);
    downloadBlob(blob, `${slugify(snapshot.name, 'meu-album')}.pdf`);
  },
};
