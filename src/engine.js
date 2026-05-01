import { ACKAIA_ONE_CRYPTO_PROTOCOL } from './protocol.js';
import { Base64Codec } from './core/codec.js';
import { WebCryptoProvider } from './crypto/web-crypto-provider.js';
import { AesGcmCipher } from './crypto/aes-gcm-cipher.js';
import { KeyFactory } from './crypto/key-factory.js';
import { VaultKdf } from './crypto/vault-kdf.js';
import { MasterKeyVault } from './crypto/master-key-vault.js';
import { MetadataCrypto } from './crypto/metadata-crypto.js';
import { FileKeyCrypto } from './crypto/file-key-crypto.js';
import { ChunkCrypto } from './crypto/chunk-crypto.js';
import { FileBlobCrypto } from './crypto/file-blob-crypto.js';
import { IndexedDbKeyStore } from './storage/indexed-db-key-store.js';

export class AckaiaOneCryptoEngine {
  constructor(options = {}) {
    this.protocol = options.protocol || ACKAIA_ONE_CRYPTO_PROTOCOL;
    this.provider = options.provider || new WebCryptoProvider(options.crypto || globalThis.crypto);
    this.cipher = options.cipher || new AesGcmCipher({ provider: this.provider, protocol: this.protocol });
    this.keyFactory = options.keyFactory || new KeyFactory({ provider: this.provider, protocol: this.protocol });
    this.kdf = options.kdf || new VaultKdf({ provider: this.provider, protocol: this.protocol });
    this.masterKeys = options.masterKeys || new MasterKeyVault({
      provider: this.provider,
      keyFactory: this.keyFactory,
      kdf: this.kdf,
      protocol: this.protocol,
    });
    this.metadata = options.metadata || new MetadataCrypto({
      provider: this.provider,
      cipher: this.cipher,
      protocol: this.protocol,
    });
    this.fileKeys = options.fileKeys || new FileKeyCrypto({
      provider: this.provider,
      cipher: this.cipher,
      keyFactory: this.keyFactory,
      protocol: this.protocol,
    });
    this.chunks = options.chunks || new ChunkCrypto({
      provider: this.provider,
      cipher: this.cipher,
      protocol: this.protocol,
    });
    this.files = options.files || new FileBlobCrypto({
      provider: this.provider,
      cipher: this.cipher,
      protocol: this.protocol,
    });
    this.deviceKeyStore = options.deviceKeyStore || new IndexedDbKeyStore({
      indexedDB: options.indexedDB || globalThis.indexedDB,
      protocol: this.protocol,
    });
  }

  get cryptoReady() {
    return this.provider.ready;
  }

  bufferToBase64(buffer) {
    return Base64Codec.encode(buffer);
  }

  base64ToBuffer(base64) {
    return Base64Codec.toArrayBuffer(base64);
  }

  base64ToUint8Array(base64) {
    return Base64Codec.decode(base64);
  }

  async exportKeyToBase64(key) {
    return await this.keyFactory.exportKeyToBase64(key);
  }

  async importMasterKey(base64Key) {
    return await this.masterKeys.import(base64Key);
  }

  validateVaultSecret(secret) {
    return this.kdf.validateVaultSecret(secret);
  }

  async generateMasterKey() {
    return await this.masterKeys.generate();
  }

  async wrapMasterKey(masterKey, vaultSecret) {
    return await this.masterKeys.wrap(masterKey, vaultSecret);
  }

  async unwrapMasterKey(wrappedKeyBase64, saltBase64, vaultSecret) {
    return await this.masterKeys.unwrap(wrappedKeyBase64, saltBase64, vaultSecret);
  }

  async encryptMetadata(text, key, context = {}) {
    return await this.metadata.encrypt(text, key, context);
  }

  async decryptMetadata(encryptedBase64, key, context = {}) {
    return await this.metadata.decrypt(encryptedBase64, key, context);
  }

  async encryptFile(file, key, context = {}) {
    return await this.files.encrypt(file, key, context);
  }

  async decryptFile(encryptedBuffer, ivBase64, key, originalMimeType = 'application/octet-stream', context = {}) {
    return await this.files.decrypt(encryptedBuffer, ivBase64, key, originalMimeType, context);
  }

  async saveKeyToDevice(base64Key, options = {}) {
    return await this.deviceKeyStore.saveMasterKey(base64Key, options);
  }

  async loadKeyFromDevice() {
    return await this.deviceKeyStore.loadMasterKey();
  }

  async clearKeyFromDevice() {
    return await this.deviceKeyStore.clearMasterKey();
  }

  async generateFileKey() {
    return await this.fileKeys.generate();
  }

  async wrapFileKey(fileKey, wrappingKey, context = {}) {
    return await this.fileKeys.wrap(fileKey, wrappingKey, context);
  }

  async unwrapFileKey(encryptedFileKeyBase64, fileKeyNonceBase64, wrappingKey, context = {}) {
    return await this.fileKeys.unwrap(encryptedFileKeyBase64, fileKeyNonceBase64, wrappingKey, context);
  }

  async importFileKeyFromBase64(base64Key) {
    return await this.fileKeys.importFromBase64(base64Key);
  }

  generateChunkBaseIv() {
    return this.chunks.generateBaseIv();
  }

  deriveChunkIv(baseIvInput, partNumber, mode = 'v2') {
    return this.chunks.deriveIv(baseIvInput, partNumber, mode);
  }

  async encryptChunk(chunkBuffer, fileKey, baseIv, partNumber, totalChunks, context = {}) {
    return await this.chunks.encrypt(chunkBuffer, fileKey, baseIv, partNumber, totalChunks, context);
  }

  async decryptChunk(encryptedChunkBuffer, fileKey, baseIv, partNumber, totalChunks, context = {}) {
    return await this.chunks.decrypt(encryptedChunkBuffer, fileKey, baseIv, partNumber, totalChunks, context);
  }

  async decryptPublicShareChunk(encryptedChunkBuffer, fileKey, baseIv, partNumber, totalChunks, context = {}) {
    return await this.decryptChunk(encryptedChunkBuffer, fileKey, baseIv, partNumber, totalChunks, context);
  }

  getEncryptedChunkSize() {
    return this.chunks.encryptedChunkSize;
  }

  getTotalChunksFromEncryptedSize(encryptedSize) {
    return this.chunks.getTotalChunksFromEncryptedSize(encryptedSize);
  }
}

export function createAckaiaOneCryptoEngine(options = {}) {
  return new AckaiaOneCryptoEngine(options);
}
