/**
 * Abridor único do banco de mídia local (F3 — áudio e anexos).
 *
 * Por que um único abridor?
 * O IndexedDB identifica um banco pelo nome **e** pela versão. Se dois módulos
 * abrissem "12notas" em versões diferentes, o navegador recusaria o segundo
 * com `VersionError` e os anexos parariam de funcionar. Por isso anexos e
 * faixas de áudio compartilham este arquivo e esta versão.
 *
 * Regra importante: os arquivos ficam **neste aparelho**. O backup JSON leva
 * só metadados, nunca o conteúdo.
 */

export const MEDIA_DB_NAME = "12notas";
export const MEDIA_DB_VERSION = 2;
export const ATTACHMENTS_STORE = "attachments";
export const AUDIO_STORE = "audioTracks";

/**
 * Diz se este navegador oferece IndexedDB.
 *
 * @returns {boolean}
 */
export function isMediaStorageAvailable() {
  return typeof indexedDB !== "undefined";
}

/**
 * Abre (ou cria) o banco de mídia na versão atual.
 *
 * @returns {Promise<IDBDatabase>}
 */
export function openMediaDatabase() {
  return new Promise((resolve, reject) => {
    if (!isMediaStorageAvailable()) {
      reject(new Error("IndexedDB indisponível."));
      return;
    }

    const request = indexedDB.open(MEDIA_DB_NAME, MEDIA_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(ATTACHMENTS_STORE)) {
        db.createObjectStore(ATTACHMENTS_STORE, { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Roda uma ação dentro de uma transação e devolve o resultado dela.
 *
 * @param {IDBDatabase} db
 * @param {string} storeName
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => unknown} action
 * @returns {Promise<unknown>}
 */
export function runStoreTransaction(db, storeName, mode, action) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);

    let result;

    try {
      result = action(store);
    } catch (error) {
      reject(error);
      return;
    }

    transaction.oncomplete = () => {
      // `store.get()` devolve um pedido (IDBRequest), não o registro. Sem
      // desembrulhar `.result`, o valor lido chegaria como pedido e não como
      // Blob — e `URL.createObjectURL` falharia na tela.
      const isRequest =
        typeof IDBRequest !== "undefined" && result instanceof IDBRequest;

      resolve(isRequest ? result.result : result);
    };
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
