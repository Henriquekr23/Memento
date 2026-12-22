/**
 * A conferência antes de baixar — módulo puro, sem React.
 *
 * Aponta o que a pessoa provavelmente não quis e o papel vai mostrar: página em
 * branco, foto esticada além do que ela tem, texto perto demais do corte, foto
 * que ficou de fora. Só aponta: nada aqui muda o álbum, e nada impede de baixar.
 *
 * As medidas saem dos mesmos módulos que desenham o arquivo (`slotBoxes`,
 * `cropRatios`), então o aviso fala do que vai ser impresso, não de uma
 * estimativa da tela.
 */

import { cropRatios } from '@/features/album-editor/frameCrop';
import {
  FILE_H,
  FILE_W,
  pageSide,
  pageSource,
  slotBoxes,
} from '@/features/album-export/pdf/drawPrintPage';
import { isPageCountOk, type PrintProfile } from '@/features/album-print/profiles';
import { SPEC } from '@/features/album-print/spec';
import {
  layoutById,
  type CoverTextElement,
  type EditorAlbum,
  type EditorPage,
  type PageTextBlock,
} from '@/types/album-editor';
import type { Photo } from '@/types/photo';

/** Abaixo disto a diferença aparece para quem olha de perto. */
export const DPI_SOFT = 200;
/** Abaixo disto a foto sai visivelmente borrada. */
export const DPI_POOR = 150;

export type IssueKind =
  | 'unreadable'
  | 'poorPhoto'
  | 'softPhoto'
  | 'textCut'
  | 'coverTextCut'
  | 'emptyFrame'
  | 'emptyPage'
  | 'unplaced'
  | 'pageCount';

export interface Issue {
  kind: IssueKind;
  /** Índices das páginas (0-based), quando o aviso é de páginas. */
  pages: number[];
  /** Quantas fotos ficaram de fora (`unplaced`). */
  count: number;
}

/** Do mais grave para o que talvez seja de propósito. */
const ORDER: readonly IssueKind[] = [
  'pageCount',
  'unreadable',
  'poorPhoto',
  'textCut',
  'coverTextCut',
  'softPhoto',
  'unplaced',
  'emptyFrame',
  'emptyPage',
];

type CheckPhoto = Pick<Photo, 'id' | 'file' | 'exif'>;

/** Largura média de uma letra, em múltiplos do corpo. Estimativa, para cima. */
const GLYPH = 0.55;

/** A caixa que o texto ocupa, em mm a partir do canto da área final. */
function textBox(block: PageTextBlock | CoverTextElement) {
  const boxW = (block.width / 100) * SPEC.trim.w;
  const perLine = Math.max(1, Math.floor(boxW / (block.size * GLYPH)));
  const lines = block.text.split('\n');
  const rows = lines.reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / perLine)), 0);
  const longest = Math.max(...lines.map((line) => line.length));
  const w = Math.min(boxW, longest * block.size * GLYPH);
  const h = rows * block.size * block.leading;

  // O texto encosta na borda da caixa para onde está alinhado.
  const slack = (boxW - w) / 2;
  const shift = block.align === 'left' ? -slack : block.align === 'right' ? slack : 0;
  const cx = (block.x / 100) * SPEC.trim.w + shift;
  const cy = (block.y / 100) * SPEC.trim.h;

  const angle = (block.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const halfW = (w * cos + h * sin) / 2;
  const halfH = (w * sin + h * cos) / 2;
  return { left: cx - halfW, right: cx + halfW, top: cy - halfH, bottom: cy + halfH };
}

function isTextCut(
  block: PageTextBlock | CoverTextElement,
  spineSide: 'left' | 'right',
): boolean {
  if (!block.text.trim()) return false;
  const box = textBox(block);
  const { safe, trim } = SPEC;
  return (
    box.left < (spineSide === 'left' ? safe.spine : safe.outer) ||
    box.right > trim.w - (spineSide === 'right' ? safe.spine : safe.outer) ||
    box.top < safe.top ||
    box.bottom > trim.h - safe.bottom
  );
}

/** Os quadros que a página mostra, com o tamanho de cada um em mm. */
function visibleFrames(page: EditorPage, half: 'left' | 'right' | null, side: 'left' | 'right') {
  if (half) return [{ frame: page.slots[0], w: FILE_W * 2, h: FILE_H }];
  const boxes = slotBoxes(page, side);
  return page.slots
    .slice(0, layoutById(page.layout).slots)
    .map((frame, i) => ({ frame, w: boxes[i].w, h: boxes[i].h }));
}

/** Pontos por polegada com que a foto sai impressa neste quadro. */
export function printedDpi(
  boxW: number,
  boxH: number,
  photo: { width: number; height: number },
  frame: { fit: 'cover' | 'contain'; zoom: number },
): number {
  const { rw } = cropRatios(boxW, boxH, photo.width, photo.height, frame.fit, frame.zoom);
  return photo.width / ((boxW * rw) / 25.4);
}

function hasWords(page: EditorPage): boolean {
  return (
    page.textBlocks.some((block) => block.text.trim() !== '') ||
    (page.layout === 'text' && (page.heading.trim() !== '' || page.body.trim() !== ''))
  );
}

export function checkAlbum(
  album: EditorAlbum,
  photos: readonly CheckPhoto[],
  /** Só para quem vai imprimir: a contagem de páginas da gráfica. */
  profile?: PrintProfile,
): Issue[] {
  const byId = new Map(photos.map((photo) => [photo.id, photo]));
  const found = new Map<IssueKind, Set<number>>();
  const add = (kind: IssueKind, page?: number) => {
    const pages = found.get(kind) ?? new Set<number>();
    if (page !== undefined) pages.add(page);
    found.set(kind, pages);
  };
  const placed = new Set<string>();

  album.pages.forEach((_, index) => {
    const { page, half } = pageSource(album.pages, index);
    // A folha espelhada é uma peça só: quem responde por ela é a da esquerda.
    if (half === 'right') return;
    const side = pageSide(index).spineSide;
    const frames = visibleFrames(page, half, side);
    const filled = frames.filter(({ frame }) => frame.photoId && byId.has(frame.photoId));

    if (filled.length === 0 && !hasWords(page)) add('emptyPage', index);
    else if (filled.length < frames.length) add('emptyFrame', index);

    for (const { frame, w, h } of filled) {
      const photo = byId.get(frame.photoId as string) as CheckPhoto;
      placed.add(photo.id);
      const { width, height } = photo.exif;
      if (!width || !height) {
        // Foto da nuvem sem medida é linha antiga do banco, não arquivo ilegível.
        if (photo.file) add('unreadable', index);
        continue;
      }
      const dpi = printedDpi(w, h, { width, height }, frame);
      if (dpi < DPI_POOR) add('poorPhoto', index);
      else if (dpi < DPI_SOFT) add('softPhoto', index);
    }

    if (!half && page.textBlocks.some((block) => isTextCut(block, side))) add('textCut', index);
  });

  const isCoverCut = album.elements.some(
    (element) => element.kind === 'text' && isTextCut(element, 'left'),
  );
  if (isCoverCut) add('coverTextCut');

  const unplaced = photos.filter((photo) => !placed.has(photo.id)).length;
  if (unplaced > 0) add('unplaced');
  if (profile && !isPageCountOk(album.pages.length, profile)) add('pageCount');

  return ORDER.filter((kind) => found.has(kind)).map((kind) => ({
    kind,
    pages: [...(found.get(kind) ?? [])],
    count: kind === 'unplaced' ? unplaced : 0,
  }));
}
