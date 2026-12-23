'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { AlbumFlow } from '@/features/album-flow/AlbumFlow';

import { parseDraft, toPhoto, type DraftState } from './draft';
import { acquireDraftLock } from './draftLock';
import { DraftOffer } from './DraftOffer';
import { clearDraft, readDraftPhoto, readDraftPhotoIds, readDraftState } from './draftStore';

interface Found {
  draft: DraftState;
  savedAt: number;
}

type Phase =
  /** Procurando rascunho: a página está desenhada, mas não aceita fotos. */
  | { kind: 'looking' }
  /** Achou um: a pessoa escolhe antes de qualquer coisa. */
  | { kind: 'offer'; found: Found }
  | { kind: 'working'; restored: DraftState | null; blocked: 'busy' | 'failed' | null };

/**
 * Lê o rascunho e devolve as fotos já com arquivo e URL; `null` se não há.
 *
 * Lança quando a leitura falha: "não consegui ler" não pode virar "não existe",
 * que apagaria o que está lá.
 */
async function findDraft(track: (url: string) => void): Promise<Found | null> {
  const raw = await readDraftState();
  if (raw === undefined) return null;
  const record = parseDraft(raw, new Set(await readDraftPhotoIds()));
  if (!record) return null;

  const photos = [];
  for (const entry of record.photos) {
    const file = await readDraftPhoto(entry.id);
    if (!file) continue;
    const url = URL.createObjectURL(file);
    track(url);
    photos.push(toPhoto(entry, file, url));
  }
  if (photos.length === 0) return null;
  return { draft: { ...record, photos }, savedAt: record.savedAt };
}

/**
 * A /album com o rascunho deste aparelho por fora.
 *
 * O fluxo não sabe de IndexedDB: recebe o estado restaurado como recebe um
 * álbum da nuvem, e avisa quando ele foi apagado. Recomeçar é montar o fluxo de
 * novo, com outra `key`, em vez de ensinar cada pedaço dele a se esvaziar.
 */
export function LocalAlbumFlow() {
  const [phase, setPhase] = useState<Phase>({ kind: 'looking' });
  const [round, setRound] = useState(0);
  /* As URLs das fotos restauradas são daqui, não do `useAlbum`: elas nascem
     antes dele e servem também à tela da pergunta. */
  const urls = useRef<Set<string>>(new Set());

  const revokeAll = useCallback(() => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
  }, []);

  useEffect(() => {
    let isGone = false;
    let release: (() => void) | null = null;

    void (async () => {
      const unlock = await acquireDraftLock();
      if (isGone) {
        unlock?.();
        return;
      }
      release = unlock;
      // Com o rascunho aberto em outra aba, não se oferece nem se grava nada.
      if (!unlock) {
        setPhase({ kind: 'working', restored: null, blocked: 'busy' });
        return;
      }
      let found: Found | null;
      try {
        found = await findDraft((url) => urls.current.add(url));
      } catch (cause) {
        console.error('Rascunho não pôde ser lido:', cause);
        if (!isGone) setPhase({ kind: 'working', restored: null, blocked: 'failed' });
        return;
      }
      if (isGone) return;
      if (found) {
        setPhase({ kind: 'offer', found });
        return;
      }
      // Sobras de uma gravação interrompida ocupariam espaço para sempre.
      await clearDraft().catch(() => undefined);
      if (!isGone) setPhase({ kind: 'working', restored: null, blocked: null });
    })();

    return () => {
      isGone = true;
      release?.();
      revokeAll();
    };
  }, [revokeAll]);

  const startEmpty = useCallback(() => {
    revokeAll();
    setPhase({ kind: 'working', restored: null, blocked: null });
    setRound((n) => n + 1);
  }, [revokeAll]);

  if (phase.kind === 'offer') {
    const { found } = phase;
    return (
      <AlbumFlow
        key="offer"
        intro={
          <DraftOffer
            draft={found.draft}
            savedAt={found.savedAt}
            onResume={() => {
              setPhase({ kind: 'working', restored: found.draft, blocked: null });
              setRound((n) => n + 1);
            }}
            onStartOver={() => void clearDraft().catch(() => undefined).then(startEmpty)}
          />
        }
      />
    );
  }

  const restored = phase.kind === 'working' ? phase.restored : null;
  return (
    <AlbumFlow
      key={round}
      isReady={phase.kind === 'working'}
      draft={{
        restored,
        blocked: phase.kind === 'working' ? phase.blocked : null,
        savedPhotoIds: restored ? restored.photos.map((photo) => photo.id) : [],
        onErased: startEmpty,
      }}
    />
  );
}
