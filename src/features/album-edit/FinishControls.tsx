'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ALBUM_VIEW_COPY } from '@/features/album-view/copy';
import { useLang } from '@/features/i18n/LangProvider';

import { finishAlbum, reopenAlbum } from './actions';

/**
 * O gesto de dar o álbum por pronto — "finalizar".
 *
 * O que ele faz, dito sem rodeio na tela: tranca a edição, para o dono e para
 * quem foi convidado, e fecha a porta das contribuições. É o momento em que o
 * álbum vira uma coisa entregue.
 *
 * Reabrir é do dono, e existe porque a alternativa (tranca definitiva) faria
 * de um clique errado um álbum perdido. A data de finalização continua
 * guardada — reabrir não apaga que ele já esteve pronto uma vez, e a tela
 * continua dizendo isso.
 */
export function FinishControls({
  albumId,
  lockedAt,
}: {
  albumId: string;
  lockedAt: string | null;
}) {
  const router = useRouter();
  const { lang } = useLang();
  const t = ALBUM_VIEW_COPY[lang];
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setConfirming(false);
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? t.actionFailed);
        return;
      }
      router.refresh();
    });
  }

  const finished =
    lockedAt &&
    new Date(lockedAt).toLocaleDateString(t.locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  return (
    <div className="av-item">
      <div className="av-item-head">
        <div className="av-item-text">
          <h3 className="av-item-title">{finished ? t.finishedTitle : t.finishTitle}</h3>
          <p className="ac-hint">{finished ? t.finishedOn(finished) : t.finishHint}</p>
        </div>
        {finished ? (
          <button
            type="button"
            onClick={() => run(() => reopenAlbum(albumId))}
            disabled={pending}
            className="af-btn af-btn-ghost af-btn-sm"
          >
            {pending ? t.reopening : t.reopen}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={pending}
            className="af-btn af-btn-ghost af-btn-sm"
          >
            {pending ? t.finishing : t.finishAction}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="ac-error">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirming}
        title={t.finishConfirmTitle}
        description={t.finishConfirmText}
        confirmLabel={t.finishAction}
        onConfirm={() => run(() => finishAlbum(albumId))}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
