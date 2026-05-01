import { ACKAIA_ONE_CRYPTO_PROTOCOL, AAD_SCOPES } from '../protocol.js';
import { Base64Codec } from '../core/codec.js';

export class FileKeyCrypto {
  constructor({ provider, cipher, keyFactory, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.cipher = cipher;
    this.keyFactory = keyFactory;
    this.protocol = protocol;
  }

  async generate() {
    return await this.keyFactory.generateAesGcmKey(true);
  }

  async importFromBase64(base64Key) {
    return await this.keyFactory.importAesGcmKeyFromBase64(base64Key, true);
  }

  async exportToBase64(fileKey) {
    return await this.keyFactory.exportKeyToBase64(fileKey);
  }

  async wrap(fileKey, wrappingKey, context = {}) {
    const rawFileKey = await this.keyFactory.exportRawKey(fileKey);
    const iv = this.provider.randomBytes(this.protocol.aes.ivBytes);
    const encryptedFileKeyBuffer = await this.cipher.encrypt(
      wrappingKey,
      rawFileKey,
      iv,
      AAD_SCOPES.fileKeyWrap,
      context,
    );

    return {
      encryptedFileKeyBase64: Base64Codec.encode(encryptedFileKeyBuffer),
      fileKeyNonceBase64: Base64Codec.encode(iv),
    };
  }

  async unwrap(encryptedFileKeyBase64, fileKeyNonceBase64, wrappingKey, context = {}) {
    const encryptedFileKeyBuffer = Base64Codec.toArrayBuffer(encryptedFileKeyBase64);
    const iv = Base64Codec.decode(fileKeyNonceBase64);
    const rawFileKeyBuffer = await this.cipher.decrypt(
      wrappingKey,
      encryptedFileKeyBuffer,
      iv,
      AAD_SCOPES.fileKeyWrap,
      context,
      { allowLegacyFallback: true },
    );

    return await this.keyFactory.importAesGcmRawKey(rawFileKeyBuffer, true);
  }
}
