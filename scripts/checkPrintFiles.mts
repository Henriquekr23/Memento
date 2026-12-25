/**
 * Asserts do arquivo de impressão: o perfil da gráfica, o ZIP e a resolução
 * escrita no JPEG.
 *
 * Fora do `tsconfig` do app, como os outros. Roda com:
 *   npx tsx scripts/checkPrintFiles.mts
 */

import assert from 'node:assert/strict';

import { withDensity } from '../src/features/album-export/print/jpegDensity.ts';
import { buildZip, crc32 } from '../src/features/album-export/print/zip.ts';
import {
  coverLayout,
  DIGIPIX_15X21 as lab,
  isPageCountOk,
  pageOrigin,
  printedPageCount,
  printedPages,
  pxPerMm,
  spineFor,
} from '../src/features/album-print/profiles.ts';
import { SPEC } from '../src/features/album-print/spec.ts';

const near = (a: number, b: number, tolerance = 0.1) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} ≉ ${b}`);
const scale = pxPerMm(lab);

// O arquivo da página é o gabarito: corte mais sangria, em 300 dpi.
near(lab.page.filePx.w / scale, lab.page.trim.w + lab.page.bleed * 2);
near(lab.page.filePx.h / scale, lab.page.trim.h + lab.page.bleed * 2);

// A página do editor cobre o arquivo inteiro: nenhuma borda branca na sangria.
const origin = pageOrigin(lab);
assert.ok(origin.x <= 0 && origin.y <= 0);
assert.ok(origin.x + SPEC.trim.w + SPEC.bleed * 2 >= lab.page.filePx.w / scale);
assert.ok(origin.y + SPEC.trim.h + SPEC.bleed * 2 >= lab.page.filePx.h / scale);
// E o que é seguro no editor é seguro na gráfica.
assert.ok(SPEC.safe.spine >= lab.page.safe.spine && SPEC.safe.outer >= lab.page.safe.outer);

// Capa aberta: painéis iguais dos dois lados da lombada, dentro do arquivo.
for (const pages of [20, 78, 80, 148]) {
  const cover = coverLayout(pages, lab);
  near(cover.spine.x + cover.spine.w / 2, cover.fileW / 2);
  near(cover.back.x + SPEC.trim.w / 2 + cover.front.x + SPEC.trim.w / 2, cover.fileW);
  near(cover.front.x - (cover.spine.x + cover.spine.w), (164 - 148) / 2);
  assert.ok(cover.back.x > 0 && cover.front.x + SPEC.trim.w < cover.fileW);
}

// Lombada e contagem usam as páginas impressas, com as em branco.
const left = { ...lab, firstPageSide: 'left' as const };
assert.equal(printedPageCount(20, left), 20);
assert.equal(spineFor(80, left).mm, 11);
assert.equal(spineFor(82, left).mm, 17);
assert.equal(spineFor(80, lab).mm, 17);
assert.deepEqual(printedPages(4, left), [0, 1, 2, 3]);
// Começando pela direita, as duas que se olham na tela se olham no papel: a
// posição 1 é direita, então 2–3 é uma abertura.
assert.deepEqual(printedPages(4, lab), [null, 0, 1, 2, 3, null]);
assert.equal(isPageCountOk(18, left), false);
assert.equal(isPageCountOk(18, lab), true);
assert.equal(isPageCountOk(150, lab), false);

// ZIP: o CRC conhecido e os três blocos do formato no lugar.
const bytes = new TextEncoder().encode('123456789');
assert.equal(crc32(bytes), 0xcbf43926);
const zip = Buffer.concat(buildZip([{ name: 'página.jpg', bytes }, { name: 'b.jpg', bytes }]));
assert.equal(zip.readUInt32LE(0), 0x04034b50);
const end = zip.length - 22;
assert.equal(zip.readUInt32LE(end), 0x06054b50);
assert.equal(zip.readUInt16LE(end + 10), 2);
assert.equal(zip.readUInt32LE(zip.readUInt32LE(end + 16)), 0x02014b50);

// JPEG: só o campo da resolução muda; cabeçalho estranho volta intacto.
const jfif = Uint8Array.from([
  0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0,
]);
assert.deepEqual([...withDensity(jfif, 300).slice(13, 18)], [1, 1, 44, 1, 44]);
assert.equal(jfif[13], 0);
assert.equal(withDensity(bytes, 300), bytes);

console.log('arquivo de impressão: ok');
