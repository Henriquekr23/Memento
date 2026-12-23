'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { toDraftRecord, type DraftState } from './draft';
import { clearDraft, isQuotaError, writeDraftPhoto, writeDraftState } from './draftStore';

/** Quanto esperar parado antes de gravar: um arraste são dezenas de mudanças. */
const SETTLE_MS = 600;

export type DraftStatus =
  /** Nada para guardar ainda. */
  | 'idle'
  | 'saving'
  | 'saved'
  /** O aparelho ficou sem espaço para as fotos. */
  | 'full'
  /** O navegador não deixa guardar (janela anônima, armazenamento desligado). */
  | 'failed'
  /** Outra aba está com o rascunho. */
  | 'busy';

/**
 * Guarda o álbum no aparelho enquanto a pessoa monta.
 *
 * `state` é `null` quando não há o que guardar. As gravações andam em fila, uma
 * de cada vez, sempre com o estado mais novo; cada arquivo é gravado uma vez
 * só. "Guardado" só aparece depois de a transação confirmar.
 *
 * Enquanto houver mudança sem guardar, sair da página pergunta antes — é o
 * mesmo aviso que protege quem está sem espaço ou em outra aba.
 */
export function useDraftAutosave(
  state: DraftState | null,
  {
    blocked,
    savedPhotoIds,
  }: { blocked: 'busy' | 'failed' | null; savedPhotoIds: readonly string[] },
) {
  const canWrite = blocked === null;
  const [result, setResult] = useState<{ of: DraftState; status: DraftStatus } | null>(null);

  const latest = useRef<DraftState | null>(null);
  const written = useRef<DraftState | null>(null);
  const savedIds = useRef<Set<string> | null>(null);
  const running = useRef<Promise<void> | null>(null);
  const stopped = useRef(false);

  const flush = useCallback((): Promise<void> => {
    if (running.current) return running.current;

    const run = async () => {
      savedIds.current ??= new Set(savedPhotoIds);
      const saved = savedIds.current;
      while (!stopped.current && latest.current && latest.current !== written.current) {
        const target: DraftState = latest.current;
        try {
          for (const photo of target.photos) {
            if (stopped.current) return;
            if (saved.has(photo.id) || !photo.file) continue;
            await writeDraftPhoto(photo.id, photo.file);
            saved.add(photo.id);
          }
          if (stopped.current) return;
          await writeDraftState(toDraftRecord(target, Date.now()));
          if (written.current === null) {
            // Sem isto o navegador pode apagar o rascunho para abrir espaço.
            void navigator.storage?.persist?.().catch(() => false);
          }
          written.current = target;
          setResult({ of: target, status: 'saved' });
        } catch (cause) {
          console.error('Rascunho não guardado:', cause);
          setResult({ of: target, status: isQuotaError(cause) ? 'full' : 'failed' });
          // Insistir em laço não abre espaço: a próxima mudança tenta de novo.
          return;
        }
      }
    };

    running.current = run().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [savedPhotoIds]);

  useEffect(() => {
    latest.current = state;
    if (!state || !canWrite) return;
    const timer = window.setTimeout(() => void flush(), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [canWrite, flush, state]);

  useEffect(() => {
    const isDirty = () =>
      !stopped.current && latest.current !== null && latest.current !== written.current;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty()) return;
      event.preventDefault();
    };
    // No celular a aba some sem `beforeunload`: ir para o fundo é a última
    // chance garantida de gravar o que ainda estava esperando.
    const onHide = () => {
      if (document.visibilityState === 'hidden' && canWrite && isDirty()) void flush();
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onHide);
      // Sair por um link do próprio site não descarrega a página.
      if (canWrite && isDirty()) void flush();
    };
  }, [canWrite, flush]);

  /** Apaga o rascunho e para de gravar — a gravação em curso termina antes. */
  const discard = useCallback(async () => {
    stopped.current = true;
    await running.current;
    if (canWrite) await clearDraft().catch(() => undefined);
  }, [canWrite]);

  let status: DraftStatus = 'idle';
  if (state) {
    if (blocked) status = blocked;
    // Um "não coube" continua na tela enquanto a próxima tentativa não responde.
    else if (result && (result.of === state || result.status !== 'saved')) status = result.status;
    else status = 'saving';
  }

  return { status, discard };
}
