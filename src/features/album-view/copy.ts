/**
 * Textos da página de um álbum guardado (`/album/[id]`), em pt e en.
 * Nenhuma string visível nova é escrita dentro de componente — regra do repositório.
 */

import type { Lang } from '@/features/i18n/lang';

export interface AlbumViewCopy {
  byline: (author: string) => string;
  photos: (n: number) => string;
  savedOn: (date: string) => string;
  finished: string;
  backToAlbums: string;
  edit: string;
  downloadPdf: string;
  makeYours: string;
  exporting: (done: number, total: number) => string;
  locale: string;

  // Painel do dono
  shareTitle: string;
  inviteTitle: string;
  inviteOff: string;
  inviteLocked: string;
  inviteContribute: string;
  inviteEdit: string;
  inviteRoleLabel: string;
  roleContribute: string;
  roleEdit: string;
  inviteReplace: string;
  copyFailed: string;
  buildingTogether: string;
  someone: string;
  removePerson: string;
  removePersonAria: (name: string) => string;
  finishTitle: string;
  finishHint: string;
  finishAction: string;
  finishing: string;
  finishConfirmTitle: string;
  finishConfirmText: string;
  finishedTitle: string;
  finishedOn: (date: string) => string;
  reopen: string;
  reopening: string;
  actionFailed: string;
}

const pt: AlbumViewCopy = {
  byline: (author) => `Um álbum de ${author}`,
  photos: (n) => (n === 1 ? '1 foto' : `${n} fotos`),
  savedOn: (date) => `guardado em ${date}`,
  finished: 'Finalizado',
  backToAlbums: 'Meus álbuns',
  edit: 'Editar o álbum',
  downloadPdf: 'Baixar PDF',
  makeYours: 'Montar o meu',
  exporting: (done, total) => `Desenhando as páginas… ${done}/${total}`,
  locale: 'pt-BR',

  shareTitle: 'Compartilhar',
  inviteTitle: 'Convite',
  inviteOff: 'Chame quem estava junto para mandar fotos ou montar com você.',
  inviteLocked: 'Pausado enquanto o álbum está finalizado.',
  inviteContribute: 'Quem entra manda fotos, e você aprova uma a uma.',
  inviteEdit: 'Quem entra monta o álbum junto com você.',
  inviteRoleLabel: 'O que o convite permite',
  roleContribute: 'Mandar fotos',
  roleEdit: 'Montar junto',
  inviteReplace: 'Trocar a opção ou desligar invalida este link.',
  copyFailed: 'O navegador não deixou copiar. Selecione o link e copie à mão.',
  buildingTogether: 'Montando com você',
  someone: 'Alguém',
  removePerson: 'Tirar',
  removePersonAria: (name) => `Tirar ${name} da montagem`,
  finishTitle: 'Finalizar álbum',
  finishHint: 'Trava a edição e pausa o convite. Dá para reabrir.',
  finishAction: 'Finalizar',
  finishing: 'Finalizando…',
  finishConfirmTitle: 'Finalizar este álbum?',
  finishConfirmText:
    'A edição trava para todo mundo e o convite para de receber fotos. O link público e o PDF continuam funcionando, e você pode reabrir quando quiser.',
  finishedTitle: 'Álbum finalizado',
  finishedOn: (date) => `Desde ${date}. Reabra para voltar a editar.`,
  reopen: 'Reabrir edição',
  reopening: 'Reabrindo…',
  actionFailed: 'Não foi possível concluir.',
};

const en: AlbumViewCopy = {
  byline: (author) => `An album by ${author}`,
  photos: (n) => (n === 1 ? '1 photo' : `${n} photos`),
  savedOn: (date) => `saved on ${date}`,
  finished: 'Finished',
  backToAlbums: 'My albums',
  edit: 'Edit the album',
  downloadPdf: 'Download PDF',
  makeYours: 'Make my own',
  exporting: (done, total) => `Drawing the pages… ${done}/${total}`,
  locale: 'en-US',

  shareTitle: 'Share',
  inviteTitle: 'Invite',
  inviteOff: 'Ask the people who were there to send photos or build it with you.',
  inviteLocked: 'Paused while the album is finished.',
  inviteContribute: 'People who join send photos, and you approve each one.',
  inviteEdit: 'People who join build the album with you.',
  inviteRoleLabel: 'What the invite allows',
  roleContribute: 'Send photos',
  roleEdit: 'Build together',
  inviteReplace: 'Changing the option or turning it off disables this link.',
  copyFailed: "The browser didn't allow copying. Select the link and copy it by hand.",
  buildingTogether: 'Building with you',
  someone: 'Someone',
  removePerson: 'Remove',
  removePersonAria: (name) => `Remove ${name} from the album`,
  finishTitle: 'Finish album',
  finishHint: 'Locks editing and pauses the invite. You can reopen it.',
  finishAction: 'Finish',
  finishing: 'Finishing…',
  finishConfirmTitle: 'Finish this album?',
  finishConfirmText:
    'Editing locks for everyone and the invite stops taking photos. The public link and the PDF keep working, and you can reopen it whenever you want.',
  finishedTitle: 'Album finished',
  finishedOn: (date) => `Since ${date}. Reopen it to edit again.`,
  reopen: 'Reopen editing',
  reopening: 'Reopening…',
  actionFailed: "That didn't work.",
};

export const ALBUM_VIEW_COPY: Record<Lang, AlbumViewCopy> = { pt, en };
