export class AckaiaCryptoError extends Error {
  constructor(message, options = {}) {
    super(message, options);
    this.name = 'AckaiaCryptoError';
    this.code = options.code || 'ACKAIA_CRYPTO_ERROR';
    this.cause = options.cause;
  }
}

export class WebCryptoUnavailableError extends AckaiaCryptoError {
  constructor() {
    super('WebCrypto is not available. Use HTTPS and a modern browser context.', {
      code: 'WEB_CRYPTO_UNAVAILABLE',
    });
    this.name = 'WebCryptoUnavailableError';
  }
}

export class InvalidCiphertextError extends AckaiaCryptoError {
  constructor(message = 'Ciphertext authentication failed or the payload is invalid.', cause) {
    super(message, { code: 'INVALID_CIPHERTEXT', cause });
    this.name = 'InvalidCiphertextError';
  }
}

export class InvalidKeyMaterialError extends AckaiaCryptoError {
  constructor(message = 'Invalid key material.') {
    super(message, { code: 'INVALID_KEY_MATERIAL' });
    this.name = 'InvalidKeyMaterialError';
  }
}
