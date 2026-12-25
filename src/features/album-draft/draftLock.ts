/**
 * Uma aba de cada vez escreve o rascunho.
 *
 * Há um rascunho só; com duas abas da /album abertas, a última a gravar
 * apagaria o trabalho da outra. A primeira segura a tranca (Web Locks) enquanto
 * estiver na página, e a segunda monta o álbum sem guardar — com aviso.
 *
 * Navegador sem Web Locks segue como se fosse o único: é melhor guardar.
 */

const LOCK_NAME = 'memento-draft';
/** A aba recém-fechada (ou o remonte do React) leva um instante para soltar. */
const RETRY_MS = 200;

function tryLock(): Promise<(() => void) | null> {
  return new Promise((resolve) => {
    navigator.locks
      .request(LOCK_NAME, { ifAvailable: true }, (lock) => {
        if (!lock) {
          resolve(null);
          return undefined;
        }
        // A tranca dura enquanto esta promessa não resolver.
        return new Promise<void>((release) => resolve(release));
      })
      .catch(() => resolve(null));
  });
}

/** A função que solta a tranca, ou `null` se outra aba está com ela. */
export async function acquireDraftLock(): Promise<(() => void) | null> {
  if (typeof navigator === 'undefined' || !navigator.locks) return () => undefined;
  const first = await tryLock();
  if (first) return first;
  await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  return tryLock();
}
