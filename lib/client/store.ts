import type { StoredCoin } from "@/lib/domain/types";

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("muenzapp", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("coins", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("coins", mode);
    const request = work(tx.objectStore("coins"));
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export const allCoins = () => run<StoredCoin[]>("readonly", (s) => s.getAll());
export const getCoin = (id: string) => run<StoredCoin | undefined>("readonly", (s) => s.get(id));
export const saveCoin = (coin: StoredCoin) => run("readwrite", (s) => s.put(coin));
export const deleteCoin = (id: string) => run("readwrite", (s) => s.delete(id));
