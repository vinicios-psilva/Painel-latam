const DB_NAME = "latam-qualidade-cache-v1";
const STORE_NAME = "datasets";

type CacheEntry<T> = {
  version: string;
  savedAt: number;
  payload: T;
};

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponível"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // Never hold a connection open across operations: close it when another
      // context requests an upgrade, and close it ourselves once the work is done.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Runs `work` against a fresh IndexedDB connection and always closes the
 * connection afterwards (success or failure) so we never leak handles.
 */
async function withCacheDb<T>(work: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await openCacheDb();
  try {
    return await work(db);
  } finally {
    db.close();
  }
}

export async function readCachedDataset<T>(
  key: string,
  expectedVersion?: string,
): Promise<T | null> {
  try {
    return await withCacheDb(
      (db) =>
        new Promise<T | null>((resolve) => {
          const tx = db.transaction(STORE_NAME, "readonly");
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(key);
          req.onsuccess = () => {
            const entry = req.result as CacheEntry<T> | undefined;
            if (!entry) {
              resolve(null);
              return;
            }
            if (expectedVersion && entry.version !== expectedVersion) {
              resolve(null);
              return;
            }
            resolve(entry.payload);
          };
          req.onerror = () => resolve(null);
        }),
    );
  } catch {
    return null;
  }
}

export async function writeCachedDataset<T>(
  key: string,
  version: string,
  payload: T,
): Promise<void> {
  try {
    await withCacheDb(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readwrite");
          const store = tx.objectStore(STORE_NAME);
          const entry: CacheEntry<T> = {
            version,
            savedAt: Date.now(),
            payload,
          };
          const req = store.put(entry, key);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        }),
    );
  } catch {
    // Falha silenciosa em modo anônimo / quota excedida
  }
}

export async function clearPainelCache(): Promise<void> {
  try {
    await withCacheDb(
      (db) =>
        new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        }),
    );
  } catch {
    // noop
  }
}