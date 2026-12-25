/** Textos do rascunho guardado no aparelho, em pt e en. */

import type { Lang } from '@/features/i18n/lang';

import type { DraftStatus } from './useDraftAutosave';

export interface DraftCopy {
  offerTitle: string;
  offerLead: string;
  summary: (photos: number, when: string) => string;
  resume: string;
  startOver: string;
  statusText: Record<Exclude<DraftStatus, 'idle'>, string>;
  erase: string;
  leaveTitle: string;
  leaveBody: string;
  leaveConfirm: string;
  leaveCancel: string;
  locale: string;
}

const pt: DraftCopy = {
  offerTitle: 'Continue de onde parou.',
  offerLead: 'Há um álbum em montagem guardado neste aparelho.',
  summary: (photos, when) =>
    `${photos === 1 ? '1 foto' : `${photos} fotos`} · guardado em ${when}`,
  resume: 'Continuar de onde parei',
  startOver: 'Começar outro',
  statusText: {
    saving: 'Guardando o rascunho neste aparelho…',
    saved: 'Rascunho guardado neste aparelho.',
    full: 'Sem espaço neste aparelho para guardar o rascunho. Se fechar a página, você perde as últimas mudanças.',
    failed:
      'Este navegador não deixou guardar o rascunho. Se fechar a página, você perde as últimas mudanças.',
    busy: 'Outra aba do Memento está com o rascunho. Este álbum não está sendo guardado.',
  },
  erase: 'Apagar rascunho',
  leaveTitle: 'Sair sem guardar?',
  leaveBody: 'As mudanças feitas agora neste álbum ainda não foram guardadas e serão perdidas.',
  leaveConfirm: 'Sair sem guardar',
  leaveCancel: 'Continuar editando',
  locale: 'pt-BR',
};

const en: DraftCopy = {
  offerTitle: 'Pick up where you left off.',
  offerLead: 'There is an album in progress saved on this device.',
  summary: (photos, when) =>
    `${photos === 1 ? '1 photo' : `${photos} photos`} · saved ${when}`,
  resume: 'Continue the album',
  startOver: 'Start another',
  statusText: {
    saving: 'Saving the draft on this device…',
    saved: 'Draft saved on this device.',
    full: 'Not enough space on this device to save the draft. If you close the page, you lose the latest changes.',
    failed:
      'This browser did not allow saving the draft. If you close the page, you lose the latest changes.',
    busy: 'Another Memento tab has the draft open. This album is not being saved.',
  },
  erase: 'Delete draft',
  leaveTitle: 'Leave without saving?',
  leaveBody: 'The changes you just made to this album have not been saved and will be lost.',
  leaveConfirm: 'Leave without saving',
  leaveCancel: 'Keep editing',
  locale: 'en-US',
};

export const DRAFT_COPY: Record<Lang, DraftCopy> = { pt, en };
