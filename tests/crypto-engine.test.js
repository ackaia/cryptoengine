import test from 'node:test';
import assert from 'node:assert/strict';
import { createAckaiaOneCryptoEngine, CRYPTO_PROTOCOL } from '../src/index.js';

const TEST_PROTOCOL = {
  ...CRYPTO_PROTOCOL,
  aes: { ...CRYPTO_PROTOCOL.aes },
  kdf: { ...CRYPTO_PROTOCOL.kdf, iterations: 10_000, legacyIterations: 1_000 },
  keyWrap: { ...CRYPTO_PROTOCOL.keyWrap },
  chunks: { ...CRYPTO_PROTOCOL.chunks },
  storage: { ...CRYPTO_PROTOCOL.storage },
};

const engine = createAckaiaOneCryptoEngine({ protocol: TEST_PROTOCOL });
const encoder = new TextEncoder();
const decoder = new TextDecoder();

test('production protocol keeps hardened KDF defaults', () => {
  assert.equal(CRYPTO_PROTOCOL.kdf.iterations, 600_000);
  assert.equal(CRYPTO_PROTOCOL.kdf.legacyIterations, 100_000);
});

test('metadata encrypts and decrypts with AES-GCM', async () => {
  const { key } = await engine.generateMasterKey();
  const encrypted = await engine.encryptMetadata('confidential.pdf', key);
  assert.notEqual(encrypted, 'confidential.pdf');
  assert.equal(await engine.decryptMetadata(encrypted, key), 'confidential.pdf');
});

test('master key wraps and unwraps with current PBKDF2 settings', async () => {
  const { key, exportedKey } = await engine.generateMasterKey();
  const wrapped = await engine.wrapMasterKey(key, 'correct horse battery staple');
  const unwrapped = await engine.unwrapMasterKey(wrapped.wrappedKey, wrapped.salt, 'correct horse battery staple');

  assert.equal(unwrapped.exportedKey, exportedKey);
  assert.equal(unwrapped.kdfIterations, TEST_PROTOCOL.kdf.iterations);
  assert.equal(unwrapped.legacyKdf, false);
});

test('file keys wrap and unwrap under the master key', async () => {
  const { key: masterKey } = await engine.generateMasterKey();
  const fileKey = await engine.generateFileKey();
  const exportedFileKey = await engine.exportKeyToBase64(fileKey);
  const wrapped = await engine.wrapFileKey(fileKey, masterKey);
  const unwrappedFileKey = await engine.unwrapFileKey(
    wrapped.encryptedFileKeyBase64,
    wrapped.fileKeyNonceBase64,
    masterKey,
  );

  assert.equal(await engine.exportKeyToBase64(unwrappedFileKey), exportedFileKey);
});

test('chunks encrypt and decrypt with v2 AAD', async () => {
  const fileKey = await engine.generateFileKey();
  const baseIv = engine.generateChunkBaseIv();
  const plaintext = encoder.encode('chunk payload');
  const encrypted = await engine.encryptChunk(plaintext, fileKey, baseIv, 1, 1);
  const decrypted = await engine.decryptChunk(encrypted, fileKey, baseIv, 1, 1);

  assert.equal(decoder.decode(decrypted), 'chunk payload');
});

test('chunk decrypt keeps legacy no-AAD fallback', async () => {
  const fileKey = await engine.generateFileKey();
  const baseIv = engine.generateChunkBaseIv();
  const plaintext = encoder.encode('legacy chunk');
  const legacyIv = engine.deriveChunkIv(baseIv, 1, 'legacy-add');

  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: legacyIv, tagLength: 128 },
    fileKey,
    plaintext,
  );

  const decrypted = await engine.decryptChunk(encrypted, fileKey, baseIv, 1, 1);
  assert.equal(decoder.decode(decrypted), 'legacy chunk');
});

test('Base64URL input is accepted', async () => {
  const { exportedKey } = await engine.generateMasterKey();
  const base64Url = exportedKey.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  const key = await engine.importFileKeyFromBase64(base64Url);
  assert.equal(await engine.exportKeyToBase64(key), exportedKey);
});
