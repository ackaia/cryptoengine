import { WebCryptoUnavailableError } from '../core/errors.js';

export class WebCryptoProvider {
  constructor(crypto = globalThis.crypto) {
    this.crypto = crypto;
  }

  get subtle() {
    this.assertAvailable();
    return this.crypto.subtle;
  }

  get ready() {
    return Boolean(this.crypto?.subtle && this.crypto?.getRandomValues);
  }

  assertAvailable() {
    if (!this.ready) throw new WebCryptoUnavailableError();
  }

  randomBytes(length) {
    this.assertAvailable();
    if (!Number.isSafeInteger(length) || length <= 0) {
      throw new RangeError('Random byte length must be a positive safe integer.');
    }
    return this.crypto.getRandomValues(new Uint8Array(length));
  }
}
