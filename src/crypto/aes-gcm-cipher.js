import { ACKAIA_ONE_CRYPTO_PROTOCOL } from '../protocol.js';
import { Binary, Utf8Codec } from '../core/codec.js';
import { canonicalize } from '../core/canonical-json.js';
import { InvalidCiphertextError } from '../core/errors.js';

export class AesGcmCipher {
  constructor({ provider, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.protocol = protocol;
    this.utf8 = new Utf8Codec();
  }

  buildAad(scope, context = {}) {
    return this.utf8.encode(JSON.stringify({
      app: this.protocol.app,
      version: this.protocol.version,
      scope,
      context: canonicalize(context),
    }));
  }

  params(iv, additionalData = null) {
    const ivBytes = Binary.toUint8Array(iv);

    if (ivBytes.byteLength !== this.protocol.aes.ivBytes) {
      throw new Error(`AES-GCM IV must be ${this.protocol.aes.ivBytes} bytes.`);
    }

    const params = {
      name: this.protocol.aes.name,
      iv: ivBytes,
      tagLength: this.protocol.aes.tagLengthBits,
    };

    if (additionalData) params.additionalData = additionalData;
    return params;
  }

  async encrypt(key, plaintext, iv, scope, context = {}) {
    return await this.provider.subtle.encrypt(
      this.params(iv, this.buildAad(scope, context)),
      key,
      Binary.toArrayBuffer(plaintext),
    );
  }

  async decrypt(key, ciphertext, iv, scope, context = {}, options = {}) {
    const { allowLegacyFallback = true } = options;
    const buffer = Binary.toArrayBuffer(ciphertext);

    try {
      return await this.provider.subtle.decrypt(
        this.params(iv, this.buildAad(scope, context)),
        key,
        buffer,
      );
    } catch (error) {
      if (!allowLegacyFallback) {
        throw new InvalidCiphertextError(undefined, error);
      }

      try {
        return await this.provider.subtle.decrypt(this.params(iv), key, buffer);
      } catch (legacyError) {
        throw new InvalidCiphertextError(undefined, legacyError);
      }
    }
  }

  async decryptWithAttempts(key, ciphertext, attempts) {
    const buffer = Binary.toArrayBuffer(ciphertext);
    let lastError;

    for (const attempt of attempts) {
      try {
        return await this.provider.subtle.decrypt(
          this.params(attempt.iv, attempt.additionalData || null),
          key,
          buffer,
        );
      } catch (error) {
        lastError = error;
      }
    }

    throw new InvalidCiphertextError(undefined, lastError);
  }
}
