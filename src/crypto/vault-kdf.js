import { ACKAIA_ONE_CRYPTO_PROTOCOL } from '../protocol.js';
import { Binary, Utf8Codec } from '../core/codec.js';

export class VaultKdf {
  constructor({ provider, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.protocol = protocol;
    this.utf8 = new Utf8Codec();
  }

  validateVaultSecret(secret) {
    if (typeof secret !== 'string') {
      return { valid: false, reason: 'The vault secret must be text.' };
    }
    if (secret.length < 12) {
      return { valid: false, reason: 'Use at least 12 characters. Prefer a passphrase instead of a short PIN.' };
    }
    return { valid: true, reason: null };
  }

  async deriveKeyEncryptionKey(secret, salt, options = {}) {
    if (typeof secret !== 'string' || secret.length === 0) {
      throw new Error('Vault secret must be a non-empty string.');
    }

    const saltBytes = Binary.toUint8Array(salt);
    if (saltBytes.byteLength < this.protocol.kdf.saltBytes) {
      throw new Error(`PBKDF2 salt must be at least ${this.protocol.kdf.saltBytes} bytes.`);
    }

    const iterations = options.iterations || this.protocol.kdf.iterations;
    const keyMaterial = await this.provider.subtle.importKey(
      'raw',
      this.utf8.encode(secret),
      { name: this.protocol.kdf.name },
      false,
      ['deriveKey'],
    );

    return await this.provider.subtle.deriveKey(
      {
        name: this.protocol.kdf.name,
        salt: saltBytes,
        iterations,
        hash: this.protocol.kdf.hash,
      },
      keyMaterial,
      { name: this.protocol.keyWrap.name, length: this.protocol.keyWrap.length },
      true,
      ['wrapKey', 'unwrapKey'],
    );
  }
}
