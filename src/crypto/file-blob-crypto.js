import { ACKAIA_ONE_CRYPTO_PROTOCOL, AAD_SCOPES } from '../protocol.js';
import { Base64Codec } from '../core/codec.js';

export class FileBlobCrypto {
  constructor({ provider, cipher, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.cipher = cipher;
    this.protocol = protocol;
  }

  async encrypt(fileOrBlob, key, context = {}) {
    const fileBuffer = await fileOrBlob.arrayBuffer();
    const iv = this.provider.randomBytes(this.protocol.aes.ivBytes);
    const encryptedBuffer = await this.cipher.encrypt(
      key,
      fileBuffer,
      iv,
      AAD_SCOPES.fileContent,
      { mode: 'single-blob', ...context },
    );

    return {
      encryptedBlob: new Blob([encryptedBuffer], { type: 'application/octet-stream' }),
      ivBase64: Base64Codec.encode(iv),
    };
  }

  async decrypt(encryptedBuffer, ivBase64, key, originalMimeType = 'application/octet-stream', context = {}) {
    const iv = Base64Codec.decode(ivBase64);
    const decryptedBuffer = await this.cipher.decrypt(
      key,
      encryptedBuffer,
      iv,
      AAD_SCOPES.fileContent,
      { mode: 'single-blob', ...context },
      { allowLegacyFallback: true },
    );

    return new Blob([decryptedBuffer], { type: originalMimeType });
  }
}
