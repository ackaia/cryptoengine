import { ACKAIA_ONE_CRYPTO_PROTOCOL, AAD_SCOPES } from '../protocol.js';
import { Base64Codec, Binary } from '../core/codec.js';

export class ChunkCrypto {
  constructor({ provider, cipher, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.cipher = cipher;
    this.protocol = protocol;
  }

  generateBaseIv() {
    // v2 chunk IV format: 64-bit random per-file nonce + 32-bit big-endian part number.
    const baseIv = this.provider.randomBytes(this.protocol.aes.ivBytes);
    baseIv[8] = 0;
    baseIv[9] = 0;
    baseIv[10] = 0;
    baseIv[11] = 0;
    return baseIv;
  }

  deriveIv(baseIvInput, partNumber, mode = 'v2') {
    const baseIv = Binary.toUint8Array(baseIvInput);

    if (baseIv.byteLength !== this.protocol.aes.ivBytes) {
      throw new Error(`Chunk base IV must be ${this.protocol.aes.ivBytes} bytes.`);
    }

    if (!Number.isSafeInteger(partNumber) || partNumber < 1 || partNumber > 0xffffffff) {
      throw new RangeError('Chunk part number must be a positive 32-bit integer.');
    }

    const iv = new Uint8Array(baseIv);
    const view = new DataView(iv.buffer);

    if (mode === 'legacy-add') {
      view.setUint32(8, (view.getUint32(8, false) + partNumber) >>> 0, false);
    } else {
      view.setUint32(8, partNumber, false);
    }

    return iv;
  }

  aadContext(partNumber, totalChunks, context = {}) {
    return { partNumber, totalChunks, ...context };
  }

  async encrypt(chunkBuffer, fileKey, baseIv, partNumber, totalChunks, context = {}) {
    const iv = this.deriveIv(baseIv, partNumber, 'v2');
    return await this.cipher.encrypt(
      fileKey,
      chunkBuffer,
      iv,
      AAD_SCOPES.fileChunk,
      this.aadContext(partNumber, totalChunks, context),
    );
  }

  async decrypt(encryptedChunkBuffer, fileKey, baseIv, partNumber, totalChunks, context = {}) {
    const v2Iv = this.deriveIv(baseIv, partNumber, 'v2');
    const legacyIv = this.deriveIv(baseIv, partNumber, 'legacy-add');
    const aad = this.cipher.buildAad(AAD_SCOPES.fileChunk, this.aadContext(partNumber, totalChunks, context));

    return await this.cipher.decryptWithAttempts(fileKey, encryptedChunkBuffer, [
      { iv: v2Iv, additionalData: aad },
      { iv: legacyIv, additionalData: null },
      { iv: v2Iv, additionalData: null },
      { iv: legacyIv, additionalData: aad },
    ]);
  }

  get encryptedChunkSize() {
    return this.protocol.chunks.plainChunkSize + this.protocol.aes.tagBytes;
  }

  getTotalChunksFromEncryptedSize(encryptedSize) {
    const size = Number(encryptedSize);
    if (!Number.isFinite(size) || size <= 0) {
      throw new Error('Encrypted file size is missing or invalid.');
    }
    return Math.max(1, Math.ceil(size / this.encryptedChunkSize));
  }

  baseIvToBase64(baseIv) {
    return Base64Codec.encode(baseIv);
  }

  baseIvFromBase64(base64) {
    return Base64Codec.decode(base64);
  }
}
