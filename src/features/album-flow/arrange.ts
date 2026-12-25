/**
 * A montagem de partida — módulo puro, sem React.
 *
 * Quem importa duzentas fotos recebe uma primeira divisão que já faz sentido:
 * uma página nunca mistura dois dias, e as fotos dividem a página com quem tem
 * o mesmo formato, para o recorte tirar o mínimo de cada uma. É só regra sobre
 * data e proporção; o conteúdo da foto não é olhado.
 *
 * A ordem nunca muda aqui: as páginas são fatias da sequência que chegou.
 */

import { isDated } from '@/features/album-builder/selection';
import { toDayKey } from '@/lib/sortPhotos';
import type { EditorLayoutId } from '@/types/album-editor';
import type { Photo } from '@/types/photo';

import { chunk, layoutForCount, type PageGroups } from './pageGroups';

/** Como a etapa 2 divide as fotos em páginas antes de alguém mexer. */
export type Arrangement = 'day' | 'pairs';

export const ARRANGEMENTS: readonly Arrangement[] = ['day', 'pairs'];

export type Arrangeable = Pick<Photo, 'id' | 'timestamp' | 'timestampSource' | 'exif'>;

/** `null`: tamanho desconhecido. Não dá para prometer nada sobre o recorte. */
type Shape = 'landscape' | 'portrait' | 'square' | null;

/** Até aqui de diferença entre os lados, a foto é quase quadrada. */
const SQUARE_RATIO = 1.1;

function shapeOf(photo: Arrangeable | undefined): Shape {
  const width = photo?.exif.width;
  const height = photo?.exif.height;
  if (!width || !height) return null;
  if (width / height > SQUARE_RATIO) return 'landscape';
  if (height / width > SQUARE_RATIO) return 'portrait';
  return 'square';
}

/**
 * O dia a que a foto pertence. A data do arquivo não é data de foto (é quando
 * ele foi copiado): quem não tem EXIF forma o próprio trecho, sem dia.
 */
function dayOf(photo: Arrangeable): string | null {
  return isDated(photo) ? toDayKey(photo.timestamp) : null;
}

/** Quantas das próximas fotos do mesmo dia cabem bem numa página só. */
function takeForPage(shapes: readonly Shape[]): number {
  const [first, second, third] = shapes;
  if (second === undefined) return 1;
  // Uma deitada em cima e duas em pé embaixo: é a página de três.
  if (first === 'landscape' && second === 'portrait' && third === 'portrait') return 3;
  const isPortrait = first === 'portrait';
  return isPortrait === (second === 'portrait') ? 2 : 1;
}

/** Uma página por trecho do mesmo dia e do mesmo formato, na ordem recebida. */
export function arrangeByDay(photos: readonly Arrangeable[]): PageGroups {
  const groups: PageGroups = [];
  let start = 0;
  while (start < photos.length) {
    const day = dayOf(photos[start]);
    let end = start;
    while (end < photos.length && dayOf(photos[end]) === day) end += 1;

    let i = start;
    while (i < end) {
      const size = takeForPage(photos.slice(i, end).map(shapeOf));
      groups.push(photos.slice(i, i + size).map((photo) => photo.id));
      i += size;
    }
    start = end;
  }
  return groups;
}

export function arrange(photos: readonly Arrangeable[], how: Arrangement): PageGroups {
  return how === 'day' ? arrangeByDay(photos) : chunk(photos.map((photo) => photo.id));
}

/**
 * O tipo de página de um grupo. A contagem decide, e o formato desempata: duas
 * em pé ficam lado a lado, e uma deitada sozinha ganha margem e aparece inteira
 * (sangrada numa página em pé, perderia mais da metade).
 */
export function layoutForPhotos(photos: readonly (Arrangeable | undefined)[]): {
  layout: EditorLayoutId;
  /** A foto inteira no quadro, em vez de recortada para preenchê-lo. */
  isWhole: boolean;
} {
  const shapes = photos.map(shapeOf);
  if (shapes.length === 2 && shapes.every((shape) => shape === 'portrait')) {
    return { layout: 'duoV', isWhole: false };
  }
  if (shapes.length === 1 && shapes[0] === 'landscape') {
    return { layout: 'inset', isWhole: true };
  }
  return { layout: layoutForCount(photos.length), isWhole: false };
}

/**
 * Os grupos que começam um dia novo, com a data. Compara com o último dia
 * visto, então foto sem data no meio não abre o mesmo dia duas vezes.
 */
export function dayStarts(
  groups: PageGroups,
  photos: ReadonlyMap<string, Arrangeable>,
): Map<number, Date> {
  const starts = new Map<number, Date>();
  let current: string | null = null;
  groups.forEach((group, index) => {
    const dated = group
      .map((id) => photos.get(id))
      .find((photo) => photo !== undefined && isDated(photo));
    if (!dated) return;
    const day = dayOf(dated);
    if (day === current) return;
    current = day;
    starts.set(index, dated.timestamp);
  });
  return starts;
}
