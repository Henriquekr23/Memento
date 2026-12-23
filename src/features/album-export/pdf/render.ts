/**
 * O que o PDF e o arquivo de impressão têm em comum: carregar a foto, preparar
 * o canvas e virar JPEG. As fontes também — sem esperar por elas, o canvas
 * desenha o título com a substituta do sistema.
 */

import { COVER_FONTS, canvasFontFamily, colorOf } from '@/features/album-editor/palette';
import type { EditorAlbum, EditorPage } from '@/types/album-editor';
import type { Photo } from '@/types/photo';

import type { LoadedImage, PrintContext } from './drawPrintPage';

const JPEG_QUALITY = 0.92;

export async function loadImage(photo: Photo): Promise<LoadedImage | null> {
  try {
    if (typeof createImageBitmap === 'function') {
      // Álbum vindo da nuvem não tem `File`: os bytes chegam pela URL assinada.
      const source: Blob =
        photo.file ?? (await fetch(photo.previewUrl).then((response) => response.blob()));
      // `from-image` aplica a rotação do EXIF: sem isso a foto tirada de lado
      // sai deitada no PDF mesmo aparecendo de pé na tela.
      const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height };
    }
  } catch {
    // Formato que o `createImageBitmap` não abre: cai no <img>.
  }

  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({ source: image, width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve(null);
    image.src = photo.previewUrl;
  });
}

export function releaseImage(image: LoadedImage): void {
  if (typeof ImageBitmap !== 'undefined' && image.source instanceof ImageBitmap) {
    image.source.close();
  }
}

export async function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });
  if (!blob) throw new Error('O navegador não conseguiu gerar a página.');
  return new Uint8Array(await blob.arrayBuffer());
}

export function contextOf(album: EditorAlbum, images: Map<string, LoadedImage>): PrintContext {
  const color = colorOf(album);
  const family: Record<string, string> = {};
  const weight: Record<string, number> = {};
  for (const font of COVER_FONTS) {
    family[font.id] = canvasFontFamily(font.id);
    weight[font.id] = font.weight;
  }
  return { album, paper: color.bg, ink: color.ink, family, weight, images };
}

/** Um canvas opaco, em pixels. */
export function makeCanvasPx(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // `alpha: false` porque toda página é opaca: uma composição a menos por
  // quadro, e sem franja escura ao virar JPEG.
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Este navegador não suporta gerar o álbum.');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

export async function fontsReady(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
}

/** Devolve o fôlego ao navegador: sem isto a aba congela até o fim. */
export function breathe(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Carrega as fotos de uma página, uma vez cada. Quem chama é que as solta. */
export async function loadPageImages(
  page: EditorPage,
  photosById: ReadonlyMap<string, Photo>,
): Promise<Map<string, LoadedImage>> {
  const images = new Map<string, LoadedImage>();
  for (const slot of page.slots) {
    if (!slot.photoId || images.has(slot.photoId)) continue;
    const photo = photosById.get(slot.photoId);
    if (!photo) continue;
    const image = await loadImage(photo);
    if (image) images.set(slot.photoId, image);
  }
  return images;
}
