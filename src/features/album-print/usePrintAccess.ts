'use client';

import { useSyncExternalStore } from 'react';

import { CURRENT_PROFILE } from './profiles';

/** `/album?impressao=teste` mostra os arquivos da gráfica antes da prova. */
const PARAM = 'impressao';
const VALUE = 'teste';

const subscribe = () => () => undefined;
const readUrl = () => new URLSearchParams(window.location.search).get(PARAM) === VALUE;

/**
 * Se a tela oferece "Baixar para imprimir".
 *
 * Com o perfil ainda sem livro de prova, só para quem pede pelo endereço: é
 * assim que a própria prova sai daqui. Não é segredo nem proteção; é não vender
 * como pronto o que ninguém viu impresso. Conferida a prova, basta
 * `isProofed: true` no perfil.
 */
export function usePrintAccess(): boolean {
  const isAsked = useSyncExternalStore(subscribe, readUrl, () => false);
  return CURRENT_PROFILE.isProofed || isAsked;
}
