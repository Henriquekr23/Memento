'use client';

import { useState } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { colorOf, DEFAULT_COLOR } from '@/features/album-editor/palette';
import { AlbumCover } from '@/features/album-flow/AlbumCover';
import { FLOW_COPY } from '@/features/album-flow/copy';
import { PhotoFan } from '@/features/album-flow/StepStart';
import { useLang } from '@/features/i18n/LangProvider';

import { DRAFT_COPY } from './copy';
import type { DraftState } from './draft';

/**
 * "Continue de onde parou.": no lugar da etapa 1 quando há rascunho.
 *
 * É uma escolha, e não um aviso por cima da área de soltar: importar com o
 * rascunho ainda em aberto apagaria um dos dois álbuns sem ninguém decidir
 * qual. "Começar outro" apaga, e por isso pergunta.
 */
export function DraftOffer({
  draft,
  savedAt,
  onResume,
  onStartOver,
}: {
  draft: DraftState;
  savedAt: number;
  onResume: () => void;
  onStartOver: () => void;
}) {
  const { lang } = useLang();
  const t = DRAFT_COPY[lang];
  const flow = FLOW_COPY[lang];
  const [isAsking, setIsAsking] = useState(false);
  const when = new Intl.DateTimeFormat(t.locale, {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(savedAt);

  return (
    <section className="af-section af-section-start">
      <div className="af-head">
        <h1 className="lp-h af-title">{t.offerTitle}</h1>
        <p className="af-lead">{t.offerLead}</p>
      </div>
      <div className="af-mesa af-mesa-start">
        <div className="af-cover-stage">
          <AlbumCover
            name={draft.name}
            variant="hero"
            color={colorOf(draft.composition ?? { color: DEFAULT_COLOR })}
          />
        </div>
        <div className="af-offer">
          <PhotoFan photos={draft.photos} />
          <p className="af-lead">{t.summary(draft.photos.length, when)}</p>
          <button type="button" className="af-btn af-btn-primary af-btn-lg" onClick={onResume}>
            {t.resume}
          </button>
          <button type="button" className="af-link" onClick={() => setIsAsking(true)}>
            {t.startOver}
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={isAsking}
        title={flow.discardTitle}
        description={flow.discardBody(draft.photos.length)}
        confirmLabel={flow.discardConfirm}
        cancelLabel={flow.cancel}
        destructive
        onConfirm={() => {
          setIsAsking(false);
          onStartOver();
        }}
        onCancel={() => setIsAsking(false)}
      />
    </section>
  );
}
