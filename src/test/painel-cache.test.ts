import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearPainelCache, readCachedDataset, writeCachedDataset } from "@/lib/painel-cache";

type Entry = { version: string; savedAt: number; payload: unknown };

/**
 * Minimal in-memory IndexedDB surface used by painel-cache. It records how
 * many connections were opened and closed so we can assert the wrapper never
 * leaks handles.
 */
function createFakeIndexedDb() {
  const store = new Map<string, Entry>();
  let openCount = 0;
  let closeCount = 0;

  const makeRequest = <T,>(produce: () => T) => {
    const req: { result?: T; error?: unknown; onsuccess?: () => void; onerror?: () => void } = {};
    queueMicrotask(() => {
      try {
        req.result = produce();
        req.onsuccess?.();
      } catch (err) {
        req.onerror?.();
        req.error = err;
      }
    });
    return req;
  };

  const fakeIdb = {
    open() {
      const req: {
        result?: unknown;
        error?: unknown;
        onupgradeneeded?: () => void;
        onsuccess?: () => void;
        onerror?: () => void;
      } = {};
      queueMicrotask(() => {
        openCount += 1;
        const objectStoreNames = { contains: () => true };
        const db = {
          objectStoreNames,
          createObjectStore: () => undefined,
          close: () => {
            closeCount += 1;
          },
          transaction: () => {
            const tx: {
              oncomplete?: () => void;
              onerror?: () => void;
              objectStore: (name: string) => {
                get: (key: string) => unknown;
                put: (entry: Entry, key: string) => unknown;
                clear: () => unknown;
              };
            } = {
              objectStore: () => ({
                get: (key: string) => makeRequest(() => store.get(key)),
                put: (entry: Entry, key: string) => makeRequest(() => store.set(key, entry)),
                clear: () => {
                  queueMicrotask(() => {
                    store.clear();
                    tx.oncomplete?.();
                  });
                  return makeRequest(() => undefined);
                },
              }),
            };
            return tx;
          },
        };
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };

  return {
    fakeIdb,
    store,
    stats: () => ({ openCount, closeCount }),
    reset: () => {
      store.clear();
      openCount = 0;
      closeCount = 0;
    },
  };
}

const originalIndexedDb = globalThis.indexedDB;
const fake = createFakeIndexedDb();

beforeEach(() => {
  fake.reset();
  vi.stubGlobal("indexedDB", fake.fakeIdb);
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalIndexedDb) {
    vi.stubGlobal("indexedDB", originalIndexedDb);
  }
});

describe("painel-cache", () => {
  it("writes and reads a dataset back for a matching version", async () => {
    await writeCachedDataset("npsData", "v1:10", [{ id: 1 }]);

    const result = await readCachedDataset<{ id: number }[]>("npsData", "v1:10");
    expect(result).toEqual([{ id: 1 }]);
  });

  it("returns null when the cached version does not match", async () => {
    await writeCachedDataset("npsData", "v1:10", [{ id: 1 }]);

    const result = await readCachedDataset("npsData", "v2:11");
    expect(result).toBeNull();
  });

  it("closes the IndexedDB connection after every operation", async () => {
    await writeCachedDataset("npsData", "v1:10", [1]);
    await readCachedDataset("npsData", "v1:10");
    await clearPainelCache();

    const { openCount, closeCount } = fake.stats();
    expect(openCount).toBe(3);
    expect(closeCount).toEqual(openCount);
  });

  it("returns null and swallows writes when IndexedDB is unavailable", async () => {
    vi.stubGlobal("indexedDB", undefined);

    await expect(writeCachedDataset("npsData", "v1:10", [1])).resolves.toBeUndefined();
    await expect(readCachedDataset("npsData", "v1:10")).resolves.toBeNull();
    await expect(clearPainelCache()).resolves.toBeUndefined();
  });

  it("clears all cached datasets", async () => {
    await writeCachedDataset("npsData", "v1", [1]);
    await writeCachedDataset("fcrData", "v1", [2]);
    await clearPainelCache();

    expect(await readCachedDataset("npsData")).toBeNull();
    expect(await readCachedDataset("fcrData")).toBeNull();
  });
});