import { ACKAIA_ONE_CRYPTO_PROTOCOL } from '../protocol.js';
import { Base64Codec } from '../core/codec.js';

export class IndexedDbKeyStore {
  constructor({ indexedDB = globalThis.indexedDB, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.indexedDB = indexedDB;
    this.protocol = protocol;
    this.config = protocol.storage;
  }

  get available() {
    return Boolean(this.indexedDB?.open);
  }

  assertAvailable() {
    if (!this.available) throw new Error('IndexedDB is not available in this runtime.');
  }

  open() {
    this.assertAvailable();

    return new Promise((resolve, reject) => {
      const request = this.indexedDB.open(this.config.dbName, this.config.dbVersion);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.config.storeName)) {
          db.createObjectStore(this.config.storeName);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('IndexedDB upgrade was blocked by another tab.'));
    });
  }

  async saveMasterKey(base64Key, options = {}) {
    const { persist = true } = options;
    if (!persist) return false;

    const rawKey = Base64Codec.decode(base64Key);
    if (rawKey.byteLength !== 32) {
      throw new Error('Refusing to persist an invalid AES-256 key.');
    }

    const db = await this.open();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(this.config.storeName, 'readwrite');
      const store = tx.objectStore(this.config.storeName);

      store.put({
        key: base64Key,
        savedAt: new Date().toISOString(),
        protocolVersion: this.protocol.version,
        storage: 'browser-indexeddb',
      }, this.config.masterKeyId);

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Key persistence transaction was aborted.'));
    });
  }

  async loadMasterKey() {
    const db = await this.open();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(this.config.storeName, 'readonly');
      const store = tx.objectStore(this.config.storeName);
      const request = store.get(this.config.masterKeyId);

      request.onsuccess = () => {
        const result = request.result;
        if (typeof result === 'string') return resolve(result);
        if (result?.key) return resolve(result.key);
        return resolve(undefined);
      };

      request.onerror = () => reject(request.error);
    });
  }

  async clearMasterKey() {
    const db = await this.open();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(this.config.storeName, 'readwrite');
      const store = tx.objectStore(this.config.storeName);
      store.delete(this.config.masterKeyId);

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Key deletion transaction was aborted.'));
    });
  }
}
