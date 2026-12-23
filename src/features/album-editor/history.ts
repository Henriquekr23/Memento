/**
 * Desfazer e refazer do editor — módulo puro, sem React.
 *
 * São **duas** histórias, uma das páginas e uma da capa (com contracapa e
 * lombada). As etapas 3 e 4 são o mesmo editor recortado: com uma história só,
 * desfazer olhando a capa mudaria uma página que ninguém está vendo. Como cada
 * uma guarda só a sua metade do álbum, desfazer de um lado nunca mexe no outro.
 *
 * Uma ação de quem monta é uma entrada: o arraste inteiro, e não os sessenta
 * quadros dele; a palavra digitada, e não cada letra (`merges`).
 */

import type { EditorAlbum, EditorPage } from '@/types/album-editor';

export type HistoryScope = 'pages' | 'cover';

type CoverSlice = Omit<EditorAlbum, 'pages'>;

/** De onde veio uma mudança — o que decide se ela continua a anterior. */
export interface Stamp {
  /** O que mudou ("quadro 3, zoom"). Sem chave, é sempre uma ação nova. */
  key: string | null;
  at: number;
  /** Conta os toques: dois arrastes seguidos são dois gestos. */
  gesture: number;
  /** O botão ainda está apertado? */
  isHolding: boolean;
}

interface Stack<T> {
  past: T[];
  future: T[];
  last: Stamp | null;
}

export interface History {
  pages: Stack<EditorPage[]>;
  cover: Stack<CoverSlice>;
}

/** Cada entrada é só referência ao que não mudou: cem não pesam. */
export const HISTORY_LIMIT = 100;
/** Pausa que separa duas ações feitas no teclado. */
export const TYPING_PAUSE_MS = 800;

export function emptyHistory(): History {
  return {
    pages: { past: [], future: [], last: null },
    cover: { past: [], future: [], last: null },
  };
}

function coverOf(album: EditorAlbum): CoverSlice {
  const { pages: _pages, ...cover } = album;
  void _pages;
  return cover;
}

function coverChanged(before: EditorAlbum, after: EditorAlbum): boolean {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof EditorAlbum>;
  keys.delete('pages');
  return [...keys].some((key) => before[key] !== after[key]);
}

/** A mudança continua a anterior, ou começa uma entrada nova? */
function merges(last: Stamp | null, stamp: Stamp): boolean {
  if (!last || last.gesture !== stamp.gesture) return false;
  if (stamp.isHolding) return last.isHolding;
  return stamp.key !== null && last.key === stamp.key && stamp.at - last.at < TYPING_PAUSE_MS;
}

function push<T>(stack: Stack<T>, before: T, stamp: Stamp): Stack<T> {
  // Mudança nova depois de desfazer: o que estava para refazer deixa de valer.
  if (stack.past.length > 0 && merges(stack.last, stamp)) {
    return { past: stack.past, future: [], last: stamp };
  }
  return { past: [...stack.past, before].slice(-HISTORY_LIMIT), future: [], last: stamp };
}

/** A história depois de `before` virar `after`. */
export function record(
  history: History,
  before: EditorAlbum,
  after: EditorAlbum,
  stamp: Stamp,
): History {
  let next = history;
  if (before.pages !== after.pages) {
    next = { ...next, pages: push(next.pages, before.pages, stamp) };
  }
  if (coverChanged(before, after)) {
    next = { ...next, cover: push(next.cover, coverOf(before), stamp) };
  }
  return next;
}

function shift<T>(stack: Stack<T>, current: T, back: boolean): [T, Stack<T>] | null {
  const source = back ? stack.past : stack.future;
  const target = source[source.length - 1];
  if (target === undefined) return null;
  const rest = source.slice(0, -1);
  return [
    target,
    back
      ? { past: rest, future: [...stack.future, current], last: null }
      : { past: [...stack.past, current], future: rest, last: null },
  ];
}

/** Um passo para trás (`undo`) ou para a frente; `null` se não há para onde. */
export function step(
  history: History,
  album: EditorAlbum,
  scope: HistoryScope,
  direction: 'undo' | 'redo',
): { album: EditorAlbum; history: History } | null {
  const back = direction === 'undo';
  if (scope === 'pages') {
    const result = shift(history.pages, album.pages, back);
    if (!result) return null;
    return { album: { ...album, pages: result[0] }, history: { ...history, pages: result[1] } };
  }
  const result = shift(history.cover, coverOf(album), back);
  if (!result) return null;
  return {
    album: { ...result[0], pages: album.pages },
    history: { ...history, cover: result[1] },
  };
}

/** A primeira página que ficou diferente: é para lá que a tela vai. */
export function firstChangedPage(before: EditorPage[], after: EditorPage[]): number | null {
  const count = Math.max(before.length, after.length);
  for (let i = 0; i < count; i += 1) {
    if (before[i] !== after[i]) return Math.min(i, after.length - 1);
  }
  return null;
}
