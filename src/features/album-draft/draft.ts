/**
 * O rascunho do álbum como documento — módulo puro, sem React e sem IndexedDB.
 *
 * O rascunho guarda o que a /album tem na memória: as fotos importadas (com o
 * EXIF já lido), quem foi tirado do álbum, a divisão em páginas, a composição e
 * a etapa em que a pessoa estava. Os **arquivos** ficam ao lado, um por foto
 * (`draftStore.ts`); aqui só há a ficha de cada uma.
 *
 * Quem lê é `parseDraft`, que nunca lança: o rascunho pode ter sido escrito por
 * uma versão anterior do app. Sem nenhuma foto legível não há rascunho — `null`.
 */

import { parseComposition } from '@/features/album-save/composition';
import { ARRANGEMENTS, type Arrangement } from '@/features/album-flow/arrange';
import {
  MAX_PER_PAGE,
  SORT_MODES,
  type PageGroups,
  type SortMode,
} from '@/features/album-flow/pageGroups';
import type { EditorAlbum } from '@/types/album-editor';
import type { Photo, PhotoExif, TimestampSource } from '@/types/photo';

/** Sobe quando o formato mudar de um jeito que exija conversão. */
export const DRAFT_VERSION = 1;

export type DraftStep = 1 | 2 | 3 | 4 | 5;

/** O que a página entrega para guardar. */
export interface DraftState {
  step: DraftStep;
  name: string;
  /** O acervo inteiro, na ordem — inclusive as fotos tiradas do álbum. */
  photos: readonly Photo[];
  excluded: readonly string[];
  isManuallyOrdered: boolean;
  groups: PageGroups | null;
  sortMode: SortMode;
  arrangement: Arrangement;
  hasDayOpenings: boolean;
  customGroups: PageGroups | null;
  composition: EditorAlbum | null;
  /** A divisão com que as páginas foram montadas (ver `builtPlan` no fluxo). */
  builtPlan: string | null;
}

/** A ficha de uma foto: tudo menos o arquivo e a URL, que não sobrevivem. */
export interface DraftPhoto {
  id: string;
  fileName: string;
  extension: string;
  sizeInBytes: number;
  exif: Omit<PhotoExif, 'takenAt'> & { takenAt: number | null };
  timestamp: number;
  timestampSource: TimestampSource;
}

export interface DraftRecord extends Omit<DraftState, 'photos'> {
  version: number;
  savedAt: number;
  photos: DraftPhoto[];
}

export function toDraftRecord(state: DraftState, savedAt: number): DraftRecord {
  return {
    ...state,
    version: DRAFT_VERSION,
    savedAt,
    excluded: [...state.excluded],
    photos: state.photos.map((photo) => ({
      id: photo.id,
      fileName: photo.fileName,
      extension: photo.extension,
      sizeInBytes: photo.sizeInBytes,
      exif: { ...photo.exif, takenAt: photo.exif.takenAt?.getTime() ?? null },
      timestamp: photo.timestamp.getTime(),
      timestampSource: photo.timestampSource,
    })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Número que cabe num `Date`: fora disso, formatar a data lançaria. */
function time(value: unknown): number | null {
  return typeof value === 'number' && Math.abs(value) <= 8.64e15 ? value : null;
}

function size(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function parsePhoto(value: unknown): DraftPhoto | null {
  if (!isRecord(value)) return null;
  const id = str(value.id);
  const timestamp = time(value.timestamp);
  if (!id || timestamp === null) return null;

  const exif = isRecord(value.exif) ? value.exif : {};
  const gps = isRecord(exif.gps) ? exif.gps : null;
  return {
    id,
    fileName: str(value.fileName) || id,
    extension: str(value.extension) || 'jpg',
    sizeInBytes: size(value.sizeInBytes) ?? 0,
    exif: {
      takenAt: time(exif.takenAt),
      gps:
        gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)
          ? { latitude: gps.latitude as number, longitude: gps.longitude as number }
          : null,
      cameraMake: str(exif.cameraMake) || null,
      cameraModel: str(exif.cameraModel) || null,
      width: size(exif.width),
      height: size(exif.height),
    },
    timestamp,
    timestampSource: value.timestampSource === 'exif' ? 'exif' : 'file',
  };
}

function parseGroups(value: unknown, known: ReadonlySet<string>): PageGroups | null {
  if (!Array.isArray(value)) return null;
  const seen = new Set<string>();
  const groups = value
    .map((group) =>
      strings(group)
        .filter((id) => known.has(id) && !seen.has(id) && seen.add(id))
        .slice(0, MAX_PER_PAGE),
    )
    .filter((group) => group.length > 0);
  return groups.length > 0 ? groups : null;
}

/**
 * Lê o que estava guardado. `available` são as fotos cujo arquivo ainda existe:
 * ficha sem arquivo é foto que não dá para mostrar nem imprimir.
 */
export function parseDraft(
  value: unknown,
  available: ReadonlySet<string>,
): DraftRecord | null {
  if (!isRecord(value) || value.version !== DRAFT_VERSION) return null;

  const seen = new Set<string>();
  const photos = (Array.isArray(value.photos) ? value.photos : [])
    .map(parsePhoto)
    .filter((photo): photo is DraftPhoto => {
      if (!photo || !available.has(photo.id) || seen.has(photo.id)) return false;
      seen.add(photo.id);
      return true;
    });
  if (photos.length === 0) return null;

  const composition = isRecord(value.composition)
    ? parseComposition({ version: 2, album: value.composition }).album
    : null;
  const rawStep = [1, 2, 3, 4, 5].includes(value.step as number)
    ? (value.step as DraftStep)
    : 1;

  return {
    version: DRAFT_VERSION,
    savedAt: time(value.savedAt) ?? 0,
    // As etapas 3 a 5 mostram a composição: sem ela, a volta é para a ordem.
    step: rawStep > 2 && !composition ? 2 : rawStep,
    name: str(value.name),
    photos,
    excluded: strings(value.excluded).filter((id) => seen.has(id)),
    isManuallyOrdered: value.isManuallyOrdered === true,
    groups: parseGroups(value.groups, seen),
    sortMode: SORT_MODES.includes(value.sortMode as SortMode)
      ? (value.sortMode as SortMode)
      : 'date',
    arrangement: ARRANGEMENTS.includes(value.arrangement as Arrangement)
      ? (value.arrangement as Arrangement)
      : 'day',
    hasDayOpenings: value.hasDayOpenings === true,
    customGroups: parseGroups(value.customGroups, seen),
    composition,
    builtPlan: composition && typeof value.builtPlan === 'string' ? value.builtPlan : null,
  };
}

/** A ficha e o arquivo de volta à forma que o resto do app usa. */
export function toPhoto(entry: DraftPhoto, file: File, previewUrl: string): Photo {
  return {
    ...entry,
    file,
    previewUrl,
    exif: {
      ...entry.exif,
      takenAt: entry.exif.takenAt === null ? null : new Date(entry.exif.takenAt),
    },
    timestamp: new Date(entry.timestamp),
    included: true,
  };
}
