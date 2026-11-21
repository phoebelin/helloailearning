/**
 * Browser-only audio storage for generated songs (PRD 0005 §5.4).
 * Audio blobs live in IndexedDB (localStorage is too small). No server storage in v1.
 */

const DB_NAME = 'hal-canvas';
const STORE = 'song-audio';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function putAudio(key: string, blob: Blob): Promise<void> {
  await withStore('readwrite', (s) => s.put(blob, key));
}

export async function getAudio(key: string): Promise<Blob | null> {
  try {
    const result = await withStore<Blob | undefined>('readonly', (s) => s.get(key));
    return result ?? null;
  } catch {
    return null;
  }
}

export async function deleteAudio(key: string): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.delete(key));
  } catch {
    /* ignore */
  }
}

export async function clearAllAudio(): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.clear());
  } catch {
    /* ignore */
  }
}

/** Decode a base64 payload from the API into a Blob. */
export function base64ToBlob(base64: string, mimeType: string): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}
