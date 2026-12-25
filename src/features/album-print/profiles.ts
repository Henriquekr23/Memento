/**
 * O gabarito de cada gráfica — dados e contas puras, sem React e sem DOM.
 *
 * O editor tem a régua dele (`SPEC`): a página em que a pessoa monta. A gráfica
 * tem a dela, e as duas quase nunca batem no milímetro. O perfil guarda a da
 * gráfica, e a exportação encaixa uma na outra **sem escala**, pelo centro da
 * área final — o que foi posicionado a 20 mm da borda sai a 20 mm da borda.
 *
 * Trocar ou somar gráfica é somar um perfil aqui; nada mais no app conhece
 * medida de gráfica.
 */

import { SPEC } from './spec';

export interface CoverSpine {
  /** Até quantas páginas esta lombada serve. */
  maxPages: number;
  /** Espessura, em mm. */
  mm: number;
  /** Largura do arquivo da capa aberta com esta lombada, em pixels. */
  fileWidthPx: number;
}

export interface PrintProfile {
  id: string;
  /** Como o produto se chama na gráfica. */
  name: string;
  /** De onde saíram as medidas, para conferir quando a gráfica mudar. */
  source: string;
  dpi: number;
  page: {
    trim: { w: number; h: number };
    bleed: number;
    safe: { outer: number; spine: number };
    filePx: { w: number; h: number };
  };
  cover: {
    /** Um lado da capa dura: maior que a página, porque a capa a ultrapassa. */
    panel: { w: number; h: number };
    fileHeightPx: number;
    spines: readonly CoverSpine[];
  };
  pages: { min: number; max: number };
  /**
   * De que lado do livro aberto fica a página 1. No editor ela é sempre a da
   * esquerda; quando a gráfica começa pela direita, entra uma página em branco
   * antes, para que as duas que se olham na tela se olhem no papel.
   */
  firstPageSide: 'left' | 'right';
  /**
   * Um livro de prova já conferiu as medidas? Enquanto não, a tela não oferece
   * o arquivo de impressão a quem está de visita.
   */
  isProofed: boolean;
}

/**
 * Digipix, Fotolivro Plus 15×21, capa dura. Gabarito público lido em
 * 22/12/2026. A página não diz de que lado fica a página 1: `right` é a
 * hipótese (é o normal em livro encadernado) até a gráfica responder.
 */
export const DIGIPIX_15X21: PrintProfile = {
  id: 'digipix-plus-15x21',
  name: 'Fotolivro Plus 15×21',
  source: 'https://www.digipix.com.br/gabaritos',
  dpi: 300,
  page: {
    trim: { w: 148.5, h: 210 },
    bleed: 3,
    safe: { outer: 5, spine: 10 },
    filePx: { w: 1825, h: 2551 },
  },
  cover: {
    panel: { w: 164, h: 210 },
    fileHeightPx: 2976,
    spines: [
      { maxPages: 80, mm: 11, fileWidthPx: 4500 },
      { maxPages: 150, mm: 17, fileWidthPx: 4571 },
    ],
  },
  pages: { min: 20, max: 150 },
  firstPageSide: 'right',
  isProofed: false,
};

/** A gráfica para onde o arquivo de impressão é feito hoje. */
export const CURRENT_PROFILE = DIGIPIX_15X21;

export function pxPerMm(profile: PrintProfile): number {
  return profile.dpi / 25.4;
}

/** Quantas páginas o livro impresso tem, com as em branco que o lado exige. */
export function printedPageCount(albumPages: number, profile: PrintProfile): number {
  return profile.firstPageSide === 'right' ? albumPages + 2 : albumPages;
}

/**
 * As páginas na ordem do arquivo: o índice da página do álbum, ou `null` para
 * uma em branco.
 */
export function printedPages(albumPages: number, profile: PrintProfile): (number | null)[] {
  const pages = Array.from({ length: albumPages }, (_, index) => index);
  return profile.firstPageSide === 'right' ? [null, ...pages, null] : pages;
}

export function isPageCountOk(albumPages: number, profile: PrintProfile): boolean {
  const count = printedPageCount(albumPages, profile);
  return count >= profile.pages.min && count <= profile.pages.max;
}

/** A lombada para esta contagem; acima do teto, a mais grossa que existe. */
export function spineFor(albumPages: number, profile: PrintProfile): CoverSpine {
  const count = printedPageCount(albumPages, profile);
  const { spines } = profile.cover;
  return spines.find((spine) => count <= spine.maxPages) ?? spines[spines.length - 1];
}

/**
 * Onde o canto do arquivo do editor cai no da gráfica, em mm. Negativo: a
 * sangria do editor sobra, e o que passa é cortado.
 */
export function pageOrigin(profile: PrintProfile): { x: number; y: number } {
  const { trim, bleed } = profile.page;
  return {
    x: bleed + (trim.w - SPEC.trim.w) / 2 - SPEC.bleed,
    y: bleed + (trim.h - SPEC.trim.h) / 2 - SPEC.bleed,
  };
}

/**
 * A capa aberta, da esquerda para a direita: contracapa, lombada, capa. Cada
 * `x` é o canto da área final do editor, centrada no painel da gráfica.
 */
export function coverLayout(albumPages: number, profile: PrintProfile) {
  const { panel, fileHeightPx } = profile.cover;
  const spine = spineFor(albumPages, profile);
  const scale = pxPerMm(profile);
  const fileW = spine.fileWidthPx / scale;
  const fileH = fileHeightPx / scale;
  const spineX = (fileW - spine.mm) / 2;
  const inset = (panel.w - SPEC.trim.w) / 2;
  const y = (fileH - SPEC.trim.h) / 2;
  return {
    filePx: { w: spine.fileWidthPx, h: fileHeightPx },
    fileW,
    fileH,
    spine: { x: spineX, w: spine.mm },
    back: { x: spineX - panel.w + inset, y },
    front: { x: spineX + spine.mm + inset, y },
  };
}
