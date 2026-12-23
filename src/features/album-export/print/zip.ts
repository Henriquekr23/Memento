/**
 * Escritor de ZIP mínimo — sem biblioteca, pelo mesmo motivo do `pdfWriter`.
 *
 * Os arquivos entram **sem compressão** (método 0): são JPEGs, que já estão
 * comprimidos. O que sobra do formato é um cabeçalho por arquivo, uma lista no
 * fim e o CRC-32. Módulo puro: bytes para dentro, bytes para fora.
 *
 * Sem ZIP64: o teto é 4 GB e 65 mil arquivos, muito acima de 150 páginas.
 */

export interface ZipEntry {
  name: string;
  bytes: Uint8Array;
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Nomes em UTF-8 (bit 11), senão acento vira lixo no Windows. */
const FLAGS = 0x0800;
/** 1º de janeiro de 1980, o zero do formato: a data não diz nada aqui. */
const DOS_DATE = 0x0021;

/** Os campos que o cabeçalho e a lista do fim têm em comum. */
function writeCommon(view: DataView, at: number, entry: ZipEntry, nameLength: number) {
  view.setUint16(at, 20, true);
  view.setUint16(at + 2, FLAGS, true);
  view.setUint16(at + 4, 0, true);
  view.setUint16(at + 6, 0, true);
  view.setUint16(at + 8, DOS_DATE, true);
  view.setUint32(at + 10, crc32(entry.bytes), true);
  view.setUint32(at + 14, entry.bytes.length, true);
  view.setUint32(at + 18, entry.bytes.length, true);
  view.setUint16(at + 22, nameLength, true);
}

/** Os pedaços do arquivo, prontos para um `Blob` — sem juntar tudo na memória. */
export function buildZip(entries: readonly ZipEntry[]): Uint8Array<ArrayBuffer>[] {
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);

    const local = new Uint8Array(30 + name.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    writeCommon(localView, 4, entry, name.length);
    local.set(name, 30);

    const central = new Uint8Array(46 + name.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    writeCommon(centralView, 6, entry, name.length);
    centralView.setUint32(42, offset, true);
    central.set(name, 46);

    parts.push(local, entry.bytes as Uint8Array<ArrayBuffer>);
    directory.push(central);
    offset += local.length + entry.bytes.length;
  }

  const directorySize = directory.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, directorySize, true);
  endView.setUint32(16, offset, true);
  return [...parts, ...directory, end];
}
