/**
 * Ackaia One Crypto Protocol constants.
 *
 * The values in this file are part of the public encryption contract. Changing
 * them may make existing encrypted objects unreadable unless migration/fallback
 * code is kept in place.
 */
export const ACKAIA_ONE_CRYPTO_PROTOCOL = Object.freeze({
  app: 'ackaia-one',
  version: 2,

  aes: Object.freeze({
    name: 'AES-GCM',
    length: 256,
    ivBytes: 12,
    tagLengthBits: 128,
    tagBytes: 16,
  }),

  kdf: Object.freeze({
    name: 'PBKDF2',
    hash: 'SHA-256',
    iterations: 600_000,
    legacyIterations: 100_000,
    saltBytes: 16,
  }),

  keyWrap: Object.freeze({
    name: 'AES-KW',
    length: 256,
  }),

  chunks: Object.freeze({
    plainChunkSize: 10 * 1024 * 1024,
  }),

  storage: Object.freeze({
    dbName: 'OneStorage',
    dbVersion: 2,
    storeName: 'crypto_keys',
    masterKeyId: 'master_key',
  }),
});

export const AAD_SCOPES = Object.freeze({
  metadata: 'metadata',
  fileContent: 'file-content',
  fileKeyWrap: 'file-key-wrap',
  fileChunk: 'file-chunk',
});
