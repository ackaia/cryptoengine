# Integration Guide

## New code

Prefer the engine facade:

```js
import { createAckaiaOneCryptoEngine } from '@ackaia/one-crypto-engine';

const crypto = createAckaiaOneCryptoEngine();
```

## Existing Vue composable migration

The old `useStorageCrypto.js` can be replaced with:

```js
export { useStorageCrypto } from '@ackaia/one-crypto-engine/vue';
```

That keeps the same high-level method names while moving the actual crypto into
small classes.

## Upload flow

```js
const fileKey = await crypto.generateFileKey();
const baseIv = crypto.generateChunkBaseIv();
const totalChunks = Math.ceil(file.size / crypto.protocol.chunks.plainChunkSize);

const encryptedName = await crypto.encryptMetadata(file.name, fileKey);
const wrappedFileKey = await crypto.wrapFileKey(fileKey, masterKey);

for (let partNumber = 1; partNumber <= totalChunks; partNumber++) {
  const offset = (partNumber - 1) * crypto.protocol.chunks.plainChunkSize;
  const plaintext = await file.slice(offset, offset + crypto.protocol.chunks.plainChunkSize).arrayBuffer();
  const encrypted = await crypto.encryptChunk(plaintext, fileKey, baseIv, partNumber, totalChunks);
  // upload encrypted chunk
}
```

## Download flow

```js
const totalChunks = crypto.getTotalChunksFromEncryptedSize(storageSize);
const baseIv = crypto.base64ToUint8Array(nameNonceFromBackend);
const fileKey = await crypto.unwrapFileKey(encryptedFileKey, fileKeyNonce, masterKey);

const plaintext = await crypto.decryptChunk(encryptedChunk, fileKey, baseIv, partNumber, totalChunks);
```

## Public share flow

```js
const fileKey = await crypto.importFileKeyFromBase64(window.location.hash.slice(1));
const plaintext = await crypto.decryptPublicShareChunk(encryptedChunk, fileKey, baseIv, partNumber, totalChunks);
```
