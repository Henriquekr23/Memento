/**
 * O rascunho no IndexedDB deste navegador.
 *
 * Duas gavetas: `photos`, com o arquivo original de cada foto (é o que deixa o
 * PDF sair em resolução cheia depois de recarregar), e `state`, com um registro
 * só — há um rascunho por vez. O arquivo entra antes da ficha que o cita, então
 * uma gravação interrompida no meio nunca deixa uma ficha apontando para foto
 * que não chegou.
 *
 * Nada aqui sai do aparelho.
 */

const DB_NAME = 'memento';
const DB_VERSION = 1;
const PHOTOS = 'photos';
const STATE = 'state';
const CURRENT = 'current';

interface StoredFile {
  blob: Blob;
  name: string;
  type: string;
  lastModified: number;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(PHOTOS);
      request.result.createObjectStore(STATE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB bloqueado'));
  });
}

/** Uma transação, do abrir ao confirmar. Só resolve com tudo gravado. */
async function transact<T>(
  stores: string[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await open();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const request = work(tx);
      tx.oncomplete = () => resolve(request ? request.result : undefined);
      tx.onerror = () => reject(tx.error ?? request?.error);
      // Sem espaço, o navegador aborta a transação: o motivo vem em `tx.error`.
      tx.onabort = () => reject(tx.error ?? new Error('Gravação interrompida'));
    });
  } finally {
    db.close();
  }
}

export async function readDraftState(): Promise<unknown> {
  return transact([STATE], 'readonly', (tx) => tx.objectStore(STATE).get(CURRENT));
}

export async function writeDraftState(record: unknown): Promise<void> {
  await transact([STATE], 'readwrite', (tx) => {
    tx.objectStore(STATE).put(record, CURRENT);
  });
}

export async function readDraftPhotoIds(): Promise<string[]> {
  const keys = await transact([PHOTOS], 'readonly', (tx) =>
    tx.objectStore(PHOTOS).getAllKeys(),
  );
  return (keys ?? []).map(String);
}

export async function readDraftPhoto(id: string): Promise<File | null> {
  const stored = (await transact([PHOTOS], 'readonly', (tx) =>
    tx.objectStore(PHOTOS).get(id),
  )) as StoredFile | undefined;
  if (!stored || !(stored.blob instanceof Blob)) return null;
  return new File([stored.blob], stored.name, {
    type: stored.type,
    lastModified: stored.lastModified,
  });
}

/** Uma foto por transação: com o disco cheio, as que couberam ficam. */
export async function writeDraftPhoto(id: string, file: File): Promise<void> {
  const stored: StoredFile = {
    blob: file,
    name: file.name,
    type: file.type,
    lastModified: file.lastModified,
  };
  await transact([PHOTOS], 'readwrite', (tx) => {
    tx.objectStore(PHOTOS).put(stored, id);
  });
}

export async function clearDraft(): Promise<void> {
  await transact([PHOTOS, STATE], 'readwrite', (tx) => {
    tx.objectStore(PHOTOS).clear();
    tx.objectStore(STATE).clear();
  });
}

/** O disco cheio tem nome próprio — e aviso próprio na tela. */
export function isQuotaError(cause: unknown): boolean {
  return cause instanceof DOMException && cause.name === 'QuotaExceededError';
}
