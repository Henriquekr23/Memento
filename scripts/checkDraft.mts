/**
 * Asserts do rascunho guardado no aparelho: ida e volta, foto cujo arquivo
 * sumiu e registro corrompido.
 *
 * Fora do `tsconfig` do app, como os outros. Roda com:
 *   npx tsx scripts/checkDraft.mts
 */

import assert from 'node:assert/strict';

import { parseDraft, toDraftRecord, toPhoto } from '../src/features/album-draft/draft.ts';
import { composeFromGroups } from '../src/features/album-flow/compose.ts';
import type { Photo } from '../src/types/photo.ts';

const photo = (id: string, dated: boolean): Photo => ({
  id,
  file: new File(['x'], `${id}.jpg`, { type: 'image/jpeg', lastModified: 1 }),
  fileName: `${id}.jpg`,
  extension: 'jpg',
  sizeInBytes: 1,
  previewUrl: `blob:${id}`,
  exif: {
    takenAt: dated ? new Date(2026, 2, 14, 8) : null,
    gps: dated ? { latitude: -22.5, longitude: -43.1 } : null,
    cameraMake: null,
    cameraModel: 'X',
    width: 400,
    height: 300,
  },
  timestamp: new Date(2026, 2, 14, 8),
  timestampSource: dated ? 'exif' : 'file',
  included: true,
});

const photos = [photo('a', true), photo('b', true), photo('c', false)];
const groups = [['a', 'b']];
const state = {
  step: 3 as const,
  name: 'Serra',
  photos,
  excluded: ['c'],
  isManuallyOrdered: true,
  groups,
  sortMode: 'custom' as const,
  arrangement: 'pairs' as const,
  hasDayOpenings: true,
  customGroups: groups,
  composition: composeFromGroups(groups, 'Serra'),
  builtPlan: 'a,b',
};
const all = new Set(['a', 'b', 'c']);
// O que o IndexedDB faz: uma cópia estrutural.
const record = structuredClone(toDraftRecord(state, 1000));

// Ida e volta: nada se perde.
const back = parseDraft(record, all);
assert.ok(back);
assert.deepEqual(back, record);
assert.deepEqual(
  back.photos.map((entry, i) => toPhoto(entry, photos[i].file!, photos[i].previewUrl)),
  photos,
);

// Arquivo que sumiu leva a ficha junto; as outras fotos ficam.
const partial = parseDraft(record, new Set(['a', 'c']));
assert.deepEqual(partial?.photos.map((p) => p.id), ['a', 'c']);
assert.deepEqual(partial?.groups, [['a']]);

// Sem foto não há rascunho; registro estranho também não.
assert.equal(parseDraft(record, new Set()), null);
assert.equal(parseDraft({ ...record, version: 99 }, all), null);
for (const junk of [null, undefined, 3, 'x', [], {}]) assert.equal(parseDraft(junk, all), null);

// Etapa de composição sem composição volta para a ordem.
const bare = parseDraft({ ...record, composition: null }, all);
assert.equal(bare?.step, 2);
assert.equal(bare?.builtPlan, null);

// Campo corrompido é campo ignorado, nunca exceção.
const odd = parseDraft(
  {
    ...record,
    step: 'nove',
    excluded: [1, 'zzz', 'a'],
    groups: [['a', 'a', 7], 'x'],
    sortMode: 'nada',
    photos: [...record.photos, null, { id: 'b' }, { ...record.photos[0] }],
  },
  all,
);
assert.equal(odd?.step, 1);
assert.deepEqual(odd?.excluded, ['a']);
assert.deepEqual(odd?.groups, [['a']]);
assert.equal(odd?.sortMode, 'date');
assert.equal(odd?.photos.length, 3);

console.log('rascunho: ok');
