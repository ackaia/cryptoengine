import { ref, computed } from 'vue';
import { createAckaiaOneCryptoEngine, CRYPTO_PROTOCOL } from '../index.js';

/**
 * Compatibility adapter for the current Laravel + Vue/Inertia app.
 *
 * The public crypto engine does not depend on Vue. This adapter keeps the old
 * composable ergonomics while delegating all actual cryptography to the package
 * classes.
 */
export function useStorageCrypto(options = {}) {
  const engine = createAckaiaOneCryptoEngine(options);
  const cryptoReady = ref(engine.cryptoReady);
  const rememberDevice = ref(options.rememberDevice ?? true);

  return {
    engine,
    CRYPTO_PROTOCOL,
    cryptoReady,
    rememberDevice,
    protocol: computed(() => CRYPTO_PROTOCOL),

    bufferToBase64: engine.bufferToBase64.bind(engine),
    base64ToBuffer: engine.base64ToBuffer.bind(engine),
    base64ToUint8Array: engine.base64ToUint8Array.bind(engine),
    exportKeyToBase64: engine.exportKeyToBase64.bind(engine),
    validateVaultSecret: engine.validateVaultSecret.bind(engine),

    generateMasterKey: engine.generateMasterKey.bind(engine),
    importMasterKey: engine.importMasterKey.bind(engine),
    wrapMasterKey: engine.wrapMasterKey.bind(engine),
    unwrapMasterKey: engine.unwrapMasterKey.bind(engine),

    encryptMetadata: engine.encryptMetadata.bind(engine),
    decryptMetadata: engine.decryptMetadata.bind(engine),
    encryptFile: engine.encryptFile.bind(engine),
    decryptFile: engine.decryptFile.bind(engine),

    saveKeyToDevice: async (base64Key, options = {}) => {
      return await engine.saveKeyToDevice(base64Key, {
        persist: rememberDevice.value,
        ...options,
      });
    },
    loadKeyFromDevice: engine.loadKeyFromDevice.bind(engine),
    clearKeyFromDevice: engine.clearKeyFromDevice.bind(engine),

    generateFileKey: engine.generateFileKey.bind(engine),
    wrapFileKey: engine.wrapFileKey.bind(engine),
    unwrapFileKey: engine.unwrapFileKey.bind(engine),
    importFileKeyFromBase64: engine.importFileKeyFromBase64.bind(engine),

    generateChunkBaseIv: engine.generateChunkBaseIv.bind(engine),
    deriveChunkIv: engine.deriveChunkIv.bind(engine),
    encryptChunk: engine.encryptChunk.bind(engine),
    decryptChunk: engine.decryptChunk.bind(engine),
    decryptPublicShareChunk: engine.decryptPublicShareChunk.bind(engine),
    getEncryptedChunkSize: engine.getEncryptedChunkSize.bind(engine),
    getTotalChunksFromEncryptedSize: engine.getTotalChunksFromEncryptedSize.bind(engine),
  };
}
