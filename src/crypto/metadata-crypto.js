import { ACKAIA_ONE_CRYPTO_PROTOCOL, AAD_SCOPES } from '../protocol.js';
import { Base64Codec, Utf8Codec } from '../core/codec.js';

export class MetadataCrypto {
  constructor({ provider, cipher, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.cipher = cipher;
    this.protocol = protocol;
    this.utf8 = new Utf8Codec();
  }

  async encrypt(text, key, context = {}) {
    if (typeof text !== 'string') throw new TypeError('Metadata must be a string.');

    const iv = this.provider.randomBytes(this.protocol.aes.ivBytes);
    const ciphertext = await this.cipher.encrypt(
      key,
      this.utf8.encode(text),
      iv,
      AAD_SCOPES.metadata,
      { type: 'name', ...context },
    );

    const payload = new Uint8Array(iv.length + ciphertext.byteLength);
    payload.set(iv, 0);
    payload.set(new Uint8Array(ciphertext), iv.length);
    return Base64Codec.encode(payload);
  }

  async decrypt(encryptedBase64, key, context = {}) {
    const payload = Base64Codec.decode(encryptedBase64);

    if (payload.byteLength <= this.protocol.aes.ivBytes + this.protocol.aes.tagBytes) {
      throw new Error('Encrypted metadata payload is invalid.');
    }

    const iv = payload.slice(0, this.protocol.aes.ivBytes);
    const ciphertext = payload.slice(this.protocol.aes.ivBytes);
    const plaintext = await this.cipher.decrypt(
      key,
      ciphertext,
      iv,
      AAD_SCOPES.metadata,
      { type: 'name', ...context },
      { allowLegacyFallback: true },
    );

    return this.utf8.decode(plaintext);
  }
}
