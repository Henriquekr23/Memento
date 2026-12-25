/** Textos da conferência antes de baixar, em pt e en. */

import type { Lang } from '@/features/i18n/lang';

import type { IssueKind } from './checkAlbum';

export interface CheckCopy {
  title: string;
  ok: string;
  text: Record<Exclude<IssueKind, 'unplaced' | 'pageCount'>, string>;
  unplaced: (n: number) => string;
  pageCount: (now: number, min: number, max: number) => string;
  page: (n: number) => string;
  pageAria: (n: number) => string;
  cover: string;
  pages: string;
}

const pt: CheckCopy = {
  title: 'Vale conferir antes de baixar',
  ok: 'Conferido: nenhuma página em branco e nenhuma foto pequena demais para o papel.',
  text: {
    unreadable: 'Este navegador não consegue abrir a foto; ela sairia em branco.',
    poorPhoto: 'Foto pequena demais para o tamanho em que está: vai sair borrada no papel.',
    softPhoto: 'Foto no limite do tamanho: no papel, pode perder um pouco de nitidez.',
    textCut: 'Texto perto demais da borda: pode ser cortado ou sumir na dobra.',
    coverTextCut: 'Texto da capa perto demais da borda.',
    emptyFrame: 'Há um quadro sem foto.',
    emptyPage: 'Página em branco.',
  },
  unplaced: (n) =>
    n === 1 ? '1 foto do álbum não está em nenhuma página.' : `${n} fotos do álbum não estão em nenhuma página.`,
  pageCount: (now, min, max) =>
    `A gráfica imprime de ${min} a ${max} páginas, e este álbum daria ${now}.`,
  page: (n) => `Página ${n}`,
  pageAria: (n) => `Ir para a página ${n}`,
  cover: 'Ir para a capa',
  pages: 'Ir para as páginas',
};

const en: CheckCopy = {
  title: 'Worth checking before you download',
  ok: 'Checked: no blank pages and no photo too small for paper.',
  text: {
    unreadable: 'This browser cannot open the photo; it would come out blank.',
    poorPhoto: 'Photo too small for the size it is placed at: it will print blurry.',
    softPhoto: 'Photo at the size limit: it may lose some sharpness on paper.',
    textCut: 'Text too close to the edge: it may be trimmed or lost in the fold.',
    coverTextCut: 'Cover text too close to the edge.',
    emptyFrame: 'There is a frame with no photo.',
    emptyPage: 'Blank page.',
  },
  unplaced: (n) =>
    n === 1 ? '1 album photo is not on any page.' : `${n} album photos are not on any page.`,
  pageCount: (now, min, max) =>
    `The print lab makes ${min} to ${max} pages, and this album would have ${now}.`,
  page: (n) => `Page ${n}`,
  pageAria: (n) => `Go to page ${n}`,
  cover: 'Go to the cover',
  pages: 'Go to the pages',
};

export const CHECK_COPY: Record<Lang, CheckCopy> = { pt, en };
