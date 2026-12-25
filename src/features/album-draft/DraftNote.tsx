'use client';

import { useLang } from '@/features/i18n/LangProvider';

import { DRAFT_COPY } from './copy';
import type { DraftStatus } from './useDraftAutosave';

/**
 * A linha sob as etapas que diz se o álbum está guardado no aparelho, com o
 * caminho para apagá-lo. Só os problemas são anunciados ao leitor de tela:
 * "guardado" a cada mudança falaria sem parar.
 */
export function DraftNote({ status, onErase }: { status: DraftStatus; onErase: () => void }) {
  const { lang } = useLang();
  const t = DRAFT_COPY[lang];
  if (status === 'idle') return null;
  const isProblem = status !== 'saving' && status !== 'saved';

  return (
    <p className="af-edit-ctx" data-warn={isProblem || undefined}>
      <span role={isProblem ? 'status' : undefined}>{t.statusText[status]}</span>
      {status !== 'busy' && (
        <button type="button" className="af-edit-back" onClick={onErase}>
          {t.erase}
        </button>
      )}
    </p>
  );
}
