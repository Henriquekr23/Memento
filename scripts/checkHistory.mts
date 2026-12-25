/**
 * Asserts do desfazer/refazer do editor: uma ação por entrada, e páginas e capa
 * em histórias separadas.
 *
 * Fora do `tsconfig` do app, como os outros. Roda com:
 *   npx tsx scripts/checkHistory.mts
 */

import assert from 'node:assert/strict';

import {
  emptyHistory,
  firstChangedPage,
  HISTORY_LIMIT,
  record,
  step,
  type Stamp,
} from '../src/features/album-editor/history.ts';
import { emptyAlbum } from '../src/features/album-editor/emptyAlbum.ts';
import type { EditorAlbum } from '../src/types/album-editor.ts';

const click = (gesture: number, at = gesture * 1000): Stamp => ({
  key: 'k', at, gesture, isHolding: false,
});
const drag = (gesture: number, at: number): Stamp => ({ key: 'k', at, gesture, isHolding: true });

let album: EditorAlbum = emptyAlbum();
let history = emptyHistory();
const change = (next: Partial<EditorAlbum>, stamp: Stamp) => {
  const after = { ...album, ...next };
  history = record(history, album, after, stamp);
  album = after;
};
const go = (scope: 'pages' | 'cover', direction: 'undo' | 'redo') => {
  const result = step(history, album, scope, direction);
  if (result) ({ album, history } = result);
  return result !== null;
};
const gapOf = () => album.pages[0].gap;
const withGap = (gap: number) => ({
  pages: album.pages.map((page, i) => (i === 0 ? { ...page, gap } : page)),
});

assert.equal(go('pages', 'undo'), false);

// Um arraste com pausa no meio é uma entrada só.
for (let i = 1; i <= 20; i += 1) change(withGap(i), drag(1, i * 500));
assert.equal(history.pages.past.length, 1);
// Outro toque na mesma coisa, logo em seguida, é outra.
change(withGap(30), drag(2, 10_050));
assert.equal(history.pages.past.length, 2);

// Desfazer de um lado não mexe no outro.
change({ color: 'x' }, click(3));
assert.equal(go('pages', 'undo'), true);
assert.equal(gapOf(), 20);
assert.equal(album.color, 'x');
assert.equal(go('pages', 'undo'), true);
assert.equal(gapOf(), 0);
assert.equal(go('pages', 'undo'), false);
assert.equal(go('pages', 'redo'), true);
assert.equal(go('pages', 'redo'), true);
assert.equal(gapOf(), 30);
assert.equal(go('pages', 'redo'), false);
const before = album.pages;
assert.equal(go('cover', 'undo'), true);
assert.notEqual(album.color, 'x');
assert.equal(album.pages, before);

// Mudança nova depois de desfazer corta o que havia para refazer.
go('pages', 'undo');
change(withGap(5), click(9));
assert.equal(go('pages', 'redo'), false);

// Digitar junta; parar de digitar separa; outro campo separa.
history = emptyHistory();
const type = (key: string, at: number): Stamp => ({ key, at, gesture: 9, isHolding: false });
change(withGap(1), type('a', 0));
change(withGap(2), type('a', 300));
assert.equal(history.pages.past.length, 1);
change(withGap(3), type('a', 2000));
assert.equal(history.pages.past.length, 2);
change(withGap(4), type('b', 2100));
assert.equal(history.pages.past.length, 3);

// Nada mudou, nada entra; e a história tem teto.
history = record(history, album, { ...album }, click(50));
assert.equal(history.cover.past.length, 0);
for (let i = 0; i < HISTORY_LIMIT + 20; i += 1) change(withGap(i), click(100 + i));
assert.equal(history.pages.past.length, HISTORY_LIMIT);

const pages = album.pages;
assert.equal(firstChangedPage(pages, pages), null);
assert.equal(firstChangedPage(pages, pages.map((p, i) => (i === 3 ? { ...p } : p))), 3);
assert.equal(firstChangedPage(pages, pages.slice(0, 4)), 3);

console.log('história: ok');
