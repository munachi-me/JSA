import type { Dataset, WorkspaceEntry } from "../engine/types";

const DB_NAME = "jsa";
const DB_VERSION = 1;

export type WorkspaceMeta = Omit<WorkspaceEntry, "source">;

export interface StoredEntry {
  readonly source: Dataset;
  readonly meta: WorkspaceMeta | null;
}

export const idbAvailable = (): boolean => typeof indexedDB !== "undefined";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("sources")) request.result.createObjectStore("sources");
      if (!request.result.objectStoreNames.contains("meta")) request.result.createObjectStore("meta");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the local database."));
    request.onblocked = () => reject(new Error("The database is blocked by another tab. Close other JSA tabs and retry."));
  });
}

const run = <T>(database: IDBDatabase, stores: string[], mode: IDBTransactionMode, fn: (transaction: IDBTransaction) => T): Promise<T> =>
  new Promise((resolve, reject) => {
    const transaction = database.transaction(stores, mode);
    let output: T;
    try {
      output = fn(transaction);
    } catch (error) {
      transaction.abort();
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve(output);
    transaction.onerror = () => reject(transaction.error ?? new Error("The database operation failed."));
    transaction.onabort = () => reject(transaction.error ?? new Error("The database operation was aborted."));
  });

export interface IdbStore {
  loadAll(): Promise<StoredEntry[]>;
  saveSource(source: Dataset): Promise<void>;
  saveMeta(id: string, meta: WorkspaceMeta): Promise<void>;
  remove(id: string): Promise<void>;
}

const requestToPromise = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not read saved work."));
  });

export function createIdbStore(): IdbStore {
  let databasePromise: Promise<IDBDatabase> | null = null;
  const database = (): Promise<IDBDatabase> => {
    databasePromise ??= openDatabase();
    return databasePromise;
  };

  return {
    async loadAll(): Promise<StoredEntry[]> {
      const db = await database();
      const transaction = db.transaction(["sources", "meta"], "readonly");
      const [sourceKeys, sourceValues, metaKeys, metaValues] = await Promise.all([
        requestToPromise(transaction.objectStore("sources").getAllKeys()),
        requestToPromise(transaction.objectStore("sources").getAll()),
        requestToPromise(transaction.objectStore("meta").getAllKeys()),
        requestToPromise(transaction.objectStore("meta").getAll()),
      ]);
      const metaByKey = new Map<string, WorkspaceMeta>();
      metaKeys.forEach((key, index) => {
        const value = metaValues[index] as WorkspaceMeta | undefined;
        if (value) metaByKey.set(String(key), value);
      });
      return sourceKeys
        .map((key, index) => ({ source: sourceValues[index] as Dataset, meta: metaByKey.get(String(key)) ?? null }))
        .filter((entry) => Boolean(entry.source));
    },
    async saveSource(source: Dataset): Promise<void> {
      const db = await database();
      await run(db, ["sources"], "readwrite", (transaction) => {
        transaction.objectStore("sources").put(source, source.id);
      });
    },
    async saveMeta(id: string, meta: WorkspaceMeta): Promise<void> {
      const db = await database();
      await run(db, ["meta"], "readwrite", (transaction) => {
        transaction.objectStore("meta").put(meta, id);
      });
    },
    async remove(id: string): Promise<void> {
      const db = await database();
      await run(db, ["sources", "meta"], "readwrite", (transaction) => {
        transaction.objectStore("sources").delete(id);
        transaction.objectStore("meta").delete(id);
      });
    },
  };
}
