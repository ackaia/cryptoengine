import { ACKAIA_ONE_CRYPTO_PROTOCOL } from '../protocol.js';
import { Base64Codec, Binary } from '../core/codec.js';
import { InvalidKeyMaterialError } from '../core/errors.js';

export class KeyFactory {
  constructor({ provider, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.protocol = protocol;
  }

  async generateAesGcmKey(extractable = true) {
    return await this.provider.subtle.generateKey(
      { name: this.protocol.aes.name, length: this.protocol.aes.length },
      extractable,
      ['encrypt', 'decrypt'],
    );
  }

  async importAesGcmRawKey(rawKey, extractable = true) {
    const buffer = Binary.toArrayBuffer(rawKey);
    if (buffer.byteLength !== 32) {
      throw new InvalidKeyMaterialError('Expected a 32-byte AES-256 raw key.');
    }

    return await this.provider.subtle.importKey(
      'raw',
      buffer,
      { name: this.protocol.aes.name },
      extractable,
      ['encrypt', 'decrypt'],
    );
  }

  async exportRawKey(key) {
    return await this.provider.subtle.exportKey('raw', key);
  }

  async exportKeyToBase64(key) {
    return Base64Codec.encode(await this.exportRawKey(key));
  }

  async importAesGcmKeyFromBase64(base64Key, extractable = true) {
    return await this.importAesGcmRawKey(Base64Codec.toArrayBuffer(base64Key), extractable);
  }
}
