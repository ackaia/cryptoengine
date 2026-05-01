// Drop-in bridge for the current Ackaia One Vue app.
//
// In the app, this file can replace the old large composable with a single
// re-export once the package is vendored or installed.
export { useStorageCrypto } from '../../src/adapters/vue.js';
