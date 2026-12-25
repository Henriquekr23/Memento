/**
 * Asserts da conferência antes de baixar.
 *
 * Fora do `tsconfig` do app, como os outros. Roda com:
 *   npx tsx scripts/checkAlbumCheck.mts
 */

import assert from 'node:assert/strict';

import { checkAlbum, printedDpi } from '../src/features/album-check/checkAlbum.ts';
import { emptyAlbum } from '../src/features/album-editor/emptyAlbum.ts';
import { DIGIPIX_15X21 } from '../src/features/album-print/profiles.ts';
import {
  makePage,
  makePresetTextBlock,
  makeTextBlock,
  type EditorPage,
} from '../src/types/album-editor.ts';

const photo = (id: string, width: number | null, height: number | null) => ({
  id,
  file: new File(['x'], id),
  exif: { takenAt: null, gps: null, cameraMake: null, cameraModel: null, width, height },
});
const big = photo('big', 3000, 4200);
const page = (id: string | null, over: Partial<EditorPage> = {}) => {
  const made = makePage(over);
  made.slots[0].photoId = id;
  return made;
};
const kinds = (pages: EditorPage[], photos = [big], profile?: typeof DIGIPIX_15X21) =>
  checkAlbum({ ...emptyAlbum(), pages }, photos, profile).map(
    (issue) => `${issue.kind}:${issue.pages.join(',') || issue.count}`,
  );

assert.deepEqual(kinds([page('big'), page('big')]), []);
assert.deepEqual(kinds([page('big'), page(null)]), ['emptyPage:1']);
assert.deepEqual(kinds([page('big'), page('big', { layout: 'duoV' })]), ['emptyFrame:1']);
assert.deepEqual(kinds([page(null)]), ['unplaced:1', 'emptyPage:0']);

// Página de texto só é vazia sem palavra nenhuma.
assert.deepEqual(kinds([page('big'), page(null, { layout: 'text', heading: 'Dia 1' })]), []);
assert.deepEqual(kinds([page('big'), page(null, { layout: 'text' })]), ['emptyPage:1']);

// Resolução: página inteira de 158 × 220 mm; o zoom conta.
assert.equal(Math.round(printedDpi(254, 254, { width: 1000, height: 1000 }, { fit: 'cover', zoom: 1 })), 100);
assert.equal(Math.round(printedDpi(254, 254, { width: 1000, height: 1000 }, { fit: 'cover', zoom: 2 })), 50);
const mid = photo('mid', 1200, 1680);
assert.deepEqual(kinds([page('mid')], [mid]), ['softPhoto:0']);
const zoomed = page('mid');
zoomed.slots[0].zoom = 2;
assert.deepEqual(kinds([zoomed], [mid]), ['poorPhoto:0']);
assert.deepEqual(kinds([page('x')], [photo('x', null, null)]), ['unreadable:0']);

// Folha espelhada: uma foto nas duas páginas, um aviso só, e a direita não é vazia.
assert.deepEqual(kinds([page('big', { spread: true }), page(null)]), []);
assert.deepEqual(kinds([page('mid', { spread: true }), page(null)], [mid]), ['poorPhoto:0']);

// Os textos nos lugares de fábrica estão sempre seguros; no canto, não.
for (const preset of ['caption', 'overlay', 'header'] as const) {
  const block = { ...makePresetTextBlock(preset), text: 'Uma legenda de tamanho comum' };
  assert.deepEqual(
    kinds([page('big', { textBlocks: [block] }), page('big', { textBlocks: [block] })]),
    [],
    preset,
  );
}
const corner = makeTextBlock({ text: 'oi', x: 1, y: 50, width: 20 });
assert.deepEqual(kinds([page('big', { textBlocks: [corner] })]), ['textCut:0']);
assert.deepEqual(kinds([page('big', { textBlocks: [{ ...corner, text: ' ' }] })]), []);

// A contagem da gráfica só entra para quem vai imprimir.
assert.deepEqual(kinds([page('big'), page('big')], [big], DIGIPIX_15X21), ['pageCount:0']);

console.log('conferência: ok');
