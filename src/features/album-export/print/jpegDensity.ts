/**
 * Escreve a resolução no cabeçalho do JPEG.
 *
 * O canvas grava o arquivo sem dizer quantos pontos por polegada ele tem, e a
 * conferência da gráfica lê esse campo: uma página de 1825 px "a 72 dpi" parece
 * ter 64 cm. Os pixels não mudam. Se o cabeçalho não for o esperado, o arquivo
 * volta como veio.
 */
export function withDensity(jpeg: Uint8Array, dpi: number): Uint8Array {
  const isJfif =
    jpeg.length > 18 &&
    jpeg[0] === 0xff &&
    jpeg[1] === 0xd8 &&
    jpeg[2] === 0xff &&
    jpeg[3] === 0xe0 &&
    String.fromCharCode(...jpeg.subarray(6, 10)) === 'JFIF';
  if (!isJfif) return jpeg;

  const out = jpeg.slice();
  const view = new DataView(out.buffer);
  out[13] = 1; // unidade: pontos por polegada
  view.setUint16(14, dpi);
  view.setUint16(16, dpi);
  return out;
}
