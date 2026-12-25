/**
 * Asserts da /album em etapas: quem está no álbum, a ordem da etapa 2 e a
 * composição de partida das páginas que o editor recebe.
 *
 * Fora do `tsconfig` do app, como os outros. Roda com:
 *   npx tsx scripts/checkAlbumFlow.mts
 *
 * O que está sendo protegido: tirar uma foto não a apaga (ela volta), mexer na
 * ordem é inserir (o resto anda), e as páginas nascem da ordem sem desmanchar a
 * capa quando são refeitas.
 */

import assert from 'node:assert/strict';

import { arrange, dayStarts } from '../src/features/album-flow/arrange.ts';
import { includedInOrder, pruneExcluded } from '../src/features/album-builder/selection.ts';
import {
  composeFromGroups,
  composeFromOrder,
  groupsFromComposition,
  pruneComposition,
} from '../src/features/album-flow/compose.ts';
import {
  chunk,
  groupsKey,
  layoutForCount,
  mergeOrder,
  moveToGroup,
  regroup,
  syncGroups,
} from '../src/features/album-flow/pageGroups.ts';
import { moveNextTo } from '../src/features/album-flow/order.ts';
import { pageCountFor, toSpreads } from '../src/features/album-flow/paginate.ts';
import { relayoutPage } from '../src/features/album-editor/relayout.ts';

type P = { id: string; timestamp: Date; timestampSource: 'exif' | 'file' };
const at = (id: string, hour: number): P => ({
  id,
  timestamp: new Date(2026, 2, 14, hour),
  timestampSource: 'exif',
});

const a = at('a', 8);
const b = at('b', 9);
const c = at('c', 10);
const d = at('d', 11);

// Fora do álbum continua na lista, só some das páginas.
assert.deepEqual(includedInOrder([a, b, c, d], new Set(['b'])).map((p) => p.id), ['a', 'c', 'd']);
assert.deepEqual([...pruneExcluded(new Set(['a', 'z']), [a, b])], ['a']);

// Etapa 2: mexer na ordem é inserir, e o resto anda.
assert.deepEqual(moveNextTo(['a', 'b', 'c', 'd'], 'd', 'b', 'before'), ['a', 'd', 'b', 'c']);
assert.deepEqual(moveNextTo(['a', 'b', 'c', 'd'], 'a', 'c', 'after'), ['b', 'c', 'a', 'd']);
assert.deepEqual(moveNextTo(['a', 'b'], 'a', 'a', 'after'), ['a', 'b']);
assert.deepEqual(moveNextTo(['a', 'b'], 'z', 'a', 'after'), ['a', 'b']);

// Páginas: sempre par, nunca menos que quatro.
assert.equal(pageCountFor(0, 2), 4);
assert.equal(pageCountFor(11, 2), 6);
assert.equal(pageCountFor(13, 1), 14);
assert.equal(pageCountFor(9, 4), 4);
assert.equal(toSpreads([1, 2, 3, 4]).length, 2);

// As páginas nascem da ordem, `perPage` por página; sobra em branco.
{
  const album = composeFromOrder(['1', '2', '3', '4', '5'], 2, 'Viagem');
  assert.equal(album.name, 'Viagem');
  assert.equal(album.pages.length, 4);
  assert.equal(album.pages[0].layout, 'duoH');
  assert.deepEqual(album.pages[0].slots.map((s) => s.photoId), ['1', '2', null, null]);
  assert.deepEqual(album.pages[2].slots.map((s) => s.photoId), ['5', null, null, null]);

  // Refazer as páginas mantém a capa.
  const base = { ...album, color: 'outra-cor' };
  const rebuilt = composeFromOrder(['3', '1'], 1, 'Viagem', base);
  assert.equal(rebuilt.color, 'outra-cor');
  assert.equal(rebuilt.pages[0].layout, 'full');
  assert.equal(rebuilt.pages[1].slots[0].photoId, '1');

  // Foto tirada do álbum some do quadro, o resto fica onde estava.
  const pruned = pruneComposition(album, new Set(['1', '3', '4', '5']));
  assert.deepEqual(pruned.pages[0].slots.map((s) => s.photoId), ['1', null, null, null]);
  assert.equal(pruneComposition(album, new Set(['1', '2', '3', '4', '5'])), album);
}

// Trocar o tipo da página não esconde foto: a que não cabe vai para o fim.
{
  // 5 fotos, 2 por página → páginas 1–3 com foto, página 4 em branco.
  const album = composeFromOrder(['1', '2', '3', '4', '5'], 2, 'Viagem');
  assert.equal(album.pages.length, 4);
  album.pages[0].slots[1].zoom = 2;

  const one = relayoutPage(album, 0, 'full');
  assert.equal(one.moved, 1);
  assert.equal(one.movedTo, 3, 'vai para a primeira página em branco depois da última cheia');
  assert.deepEqual(one.album.pages[0].slots.map((s) => s.photoId), ['1', null, null, null]);
  assert.equal(one.album.pages[3].slots[0].photoId, '2');
  assert.equal(one.album.pages[3].slots[0].zoom, 2, 'leva o enquadramento junto');
  assert.equal(one.album.pages[3].layout, 'full');
  assert.equal(one.album.pages.length, 4);

  // Sem página em branco no fim, o álbum ganha uma folha.
  const again = relayoutPage(one.album, 1, 'text');
  assert.equal(again.moved, 2);
  assert.equal(again.album.pages.length, 6);
  assert.equal(again.movedTo, 4);
  assert.equal(again.album.pages[4].layout, 'duoH');
  assert.deepEqual(again.album.pages[4].slots.slice(0, 2).map((s) => s.photoId), ['3', '4']);

  // Nenhuma foto some: o conjunto continua o mesmo.
  const ids = (a: typeof album) =>
    a.pages.flatMap((p) => p.slots.map((s) => s.photoId)).filter(Boolean).sort();
  assert.deepEqual(ids(again.album), ['1', '2', '3', '4', '5']);

  // Aumentar a página não move nada.
  const grow = relayoutPage(album, 0, 'quad');
  assert.equal(grow.movedTo, null);
  assert.equal(grow.album.pages.length, 4);
}

// Etapa 2 em páginas: grupos de até 4, a etapa 3 monta exatamente assim.
{
  const g = chunk(['1', '2', '3', '4', '5']);
  assert.deepEqual(g, [['1', '2'], ['3', '4'], ['5']]);

  // Levar para outra página insere na posição; a de origem encolhe.
  assert.deepEqual(moveToGroup(g, '5', 0, 1), [['1', '5', '2'], ['3', '4']]);
  // Página vazia some; página nova no fim.
  // Sozinha na última página, ir para uma página nova não muda nada.
  assert.equal(moveToGroup(g, '5', 3, 0), null);
  assert.deepEqual(moveToGroup(g, '1', 3, 0), [['2'], ['3', '4'], ['5'], ['1']]);
  // Mesma página: descer uma casa.
  assert.deepEqual(moveToGroup(g, '1', 0, 2), [['2', '1'], ['3', '4'], ['5']]);
  // Página cheia não recebe de outra.
  const full = [['1', '2', '3', '4'], ['5']];
  assert.equal(moveToGroup(full, '5', 0, 0), null);
  // ...mas reordena dentro dela.
  assert.deepEqual(moveToGroup(full, '4', 0, 0), [['4', '1', '2', '3'], ['5']]);

  // Sincronia: quem sai some, página vazia some, quem volta entra ao lado da vizinha.
  assert.deepEqual(syncGroups([['1', '2'], ['3']], ['1', '2']), [['1', '2']]);
  assert.deepEqual(syncGroups([['1', '3']], ['1', '2', '3']), [['1', '2', '3']]);
  // Lote novo vira páginas novas depois da vizinha.
  assert.deepEqual(syncGroups([['1']], ['1', '2', '3', '4']), [['1'], ['2', '3'], ['4']]);
  // Vizinha cheia: a foto que volta abre página logo depois.
  assert.deepEqual(syncGroups([['1', '2', '3', '4']], ['1', '2', '3', '4', '5']), [
    ['1', '2', '3', '4'],
    ['5'],
  ]);

  // Ordenar mantém as contagens por página.
  assert.deepEqual(regroup([['a'], ['b', 'c', 'd']], ['d', 'c', 'b', 'a']), [['d'], ['c', 'b', 'a']]);
  assert.equal(groupsKey([['a'], ['b', 'c']]), 'a|b,c');
  // Fora do álbum fica no lugar.
  assert.deepEqual(mergeOrder(['a', 'x', 'b'], new Set(['x']), ['b', 'a']), ['b', 'x', 'a']);

  assert.equal(layoutForCount(1), 'full');
  assert.equal(layoutForCount(4), 'quad');
  const composed = composeFromGroups([['1'], ['2', '3', '4'], ['5', '6']], 'Viagem');
  assert.equal(composed.pages.length, 4);
  assert.deepEqual(composed.pages.map((p) => p.layout), ['full', 'trio', 'duoH', 'full']);
  assert.deepEqual(composed.pages[1].slots.slice(0, 3).map((s) => s.photoId), ['2', '3', '4']);
  assert.equal(composeFromGroups([['1'], ['2'], ['3'], ['4'], ['5']], 'V').pages.length, 6);

  // Reabrir um álbum guardado: a divisão lida das páginas é a de origem — ida e
  // volta não muda a chave, então o fluxo não pergunta "Refazer as páginas?".
  const groups = [['1'], ['2', '3', '4'], ['5', '6']];
  assert.deepEqual(groupsFromComposition(composed), groups);
  assert.equal(groupsKey(syncGroups(groupsFromComposition(composed), ['1', '2', '3', '4', '5', '6'])), groupsKey(groups));
  // Página sem foto não vira grupo; foto repetida conta uma vez.
  const dup = composeFromGroups([['1', '2'], ['3']], 'V');
  dup.pages[1].slots[1].photoId = '1';
  assert.deepEqual(groupsFromComposition(dup), [['1', '2'], ['3']]);
}

console.log('checkAlbumFlow: ok');

// ── montagem por dia e por formato ─────────────────────────────────────────
{
  const make = (id: string, day: number | null, shape: 'l' | 'p' | 's' | '?') => ({
    id,
    timestamp: new Date(2026, 2, day ?? 28, 9),
    timestampSource: day === null ? ('file' as const) : ('exif' as const),
    exif: {
      takenAt: null, gps: null, cameraMake: null, cameraModel: null,
      width: shape === '?' ? null : shape === 'p' ? 200 : 300,
      height: shape === '?' ? null : shape === 'l' ? 200 : 300,
    },
  });
  const trip = [
    make('1', 1, 'l'), make('2', 1, 'l'), make('3', 1, 'l'),
    make('4', 2, 'p'), make('5', 2, 'p'), make('6', 2, 'l'), make('7', 2, 'p'), make('8', 2, 'p'),
    make('9', 3, 'p'), make('10', 3, 'l'),
    make('11', null, 'l'), make('12', null, 's'), make('13', null, '?'),
  ];
  const byDay = arrange(trip, 'day');
  // Uma página não mistura dias, nem formatos; quem não tem data fica à parte.
  assert.deepEqual(byDay, [
    ['1', '2'], ['3'], ['4', '5'], ['6', '7', '8'], ['9'], ['10'], ['11', '12'], ['13'],
  ]);
  // Nenhuma foto se perde nem troca de lugar.
  assert.deepEqual(byDay.flat(), trip.map((photo) => photo.id));
  assert.deepEqual(arrange([], 'day'), []);
  assert.deepEqual(arrange([trip[0]], 'day'), [['1']]);
  assert.deepEqual(arrange(trip, 'pairs'), chunk(trip.map((photo) => photo.id)));

  const map = new Map(trip.map((photo) => [photo.id, photo]));
  const starts = dayStarts(byDay, map);
  assert.deepEqual([...starts.keys()], [0, 2, 4]);

  const plain = composeFromGroups(byDay, 'V', null, map);
  assert.deepEqual(plain.pages.map((p) => p.layout), [
    'duoH', 'inset', 'duoV', 'trio', 'full', 'inset', 'duoH', 'full',
  ]);
  assert.equal(plain.pages[1].slots[0].fit, 'contain');
  assert.equal(plain.pages[0].slots[0].fit, 'cover');

  // Abertura do dia: uma página de texto antes, e a divisão continua a mesma.
  const opened = composeFromGroups(byDay, 'V', null, map, new Map([[0, '1 de março'], [2, '2 de março']]));
  assert.equal(opened.pages[0].layout, 'text');
  assert.equal(opened.pages[0].heading, '1 de março');
  assert.equal(opened.pages[3].heading, '2 de março');
  assert.equal(opened.pages.length % 2, 0);
  assert.deepEqual(groupsFromComposition(opened), byDay);
}

console.log('montagem por dia: ok');
