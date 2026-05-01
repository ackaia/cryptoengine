/** Encoding helpers intentionally live outside the crypto classes so they are
 * easy to test and audit. They accept Base64 and Base64URL on input.
 */
export class Base64Codec {
  static normalize(value) {
    if (typeof value !== 'string') {
      throw new TypeError('Expected a Base64 string.');
    }

    const normalized = value.trim().replace(/-/g, '+').replace(/_/g, '/');
    const padding = normalized.length % 4;
    return padding === 0 ? normalized : normalized + '='.repeat(4 - padding);
  }

  static encode(data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);

    if (typeof btoa === 'function') {
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      return btoa(binary);
    }

    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }

    throw new Error('No Base64 encoder is available in this runtime.');
  }

  static decode(base64) {
    const normalized = Base64Codec.normalize(base64);

    if (typeof atob === 'function') {
      const binary = atob(normalized);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }

    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(normalized, 'base64'));
    }

    throw new Error('No Base64 decoder is available in this runtime.');
  }

  static toArrayBuffer(base64) {
    const bytes = Base64Codec.decode(base64);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
}

export class Binary {
  static toArrayBuffer(value) {
    if (value instanceof ArrayBuffer) return value;
    if (ArrayBuffer.isView(value)) {
      return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
    }
    throw new TypeError('Expected ArrayBuffer or TypedArray data.');
  }

  static toUint8Array(value) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) {
      return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    }
    throw new TypeError('Expected ArrayBuffer or TypedArray data.');
  }
}

export class Utf8Codec {
  constructor() {
    this.encoder = new TextEncoder();
    this.decoder = new TextDecoder();
  }

  encode(text) {
    return this.encoder.encode(text);
  }

  decode(data) {
    return this.decoder.decode(data);
  }
}
