import { ACKAIA_ONE_CRYPTO_PROTOCOL } from '../protocol.js';
import { Base64Codec } from '../core/codec.js';

export class MasterKeyVault {
  constructor({ provider, keyFactory, kdf, protocol = ACKAIA_ONE_CRYPTO_PROTOCOL } = {}) {
    this.provider = provider;
    this.keyFactory = keyFactory;
    this.kdf = kdf;
    this.protocol = protocol;
  }

  async generate() {
    const key = await this.keyFactory.generateAesGcmKey(true);
    return { key, exportedKey: await this.keyFactory.exportKeyToBase64(key) };
  }

  async import(base64Key) {
    return await this.keyFactory.importAesGcmKeyFromBase64(base64Key, true);
  }

  async wrap(masterKey, vaultSecret) {
    const salt = this.provider.randomBytes(this.protocol.kdf.saltBytes);
    const kek = await this.kdf.deriveKeyEncryptionKey(vaultSecret, salt, {
      iterations: this.protocol.kdf.iterations,
    });

    const wrappedKeyBuffer = await this.provider.subtle.wrapKey(
      'raw',
      masterKey,
      kek,
      { name: this.protocol.keyWrap.name },
    );

    return {
      wrappedKey: Base64Codec.encode(wrappedKeyBuffer),
      salt: Base64Codec.encode(salt),
    };
  }

  async unwrapWithIterations(wrappedKeyBase64, saltBase64, vaultSecret, iterations) {
    const wrappedKeyBuffer = Base64Codec.toArrayBuffer(wrappedKeyBase64);
    const salt = Base64Codec.decode(saltBase64);
    const kek = await this.kdf.deriveKeyEncryptionKey(vaultSecret, salt, { iterations });

    const key = await this.provider.subtle.unwrapKey(
      'raw',
      wrappedKeyBuffer,
      kek,
      { name: this.protocol.keyWrap.name },
      { name: this.protocol.aes.name, length: this.protocol.aes.length },
      true,
      ['encrypt', 'decrypt'],
    );

    return {
      key,
      exportedKey: await this.keyFactory.exportKeyToBase64(key),
      kdfIterations: iterations,
      legacyKdf: iterations === this.protocol.kdf.legacyIterations,
    };
  }

  async unwrap(wrappedKeyBase64, saltBase64, vaultSecret) {
    try {
      return await this.unwrapWithIterations(
        wrappedKeyBase64,
        saltBase64,
        vaultSecret,
        this.protocol.kdf.iterations,
      );
    } catch (_) {
      return await this.unwrapWithIterations(
        wrappedKeyBase64,
        saltBase64,
        vaultSecret,
        this.protocol.kdf.legacyIterations,
      );
    }
  }
}
