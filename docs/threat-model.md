# Threat Model

## Protected against

Ackaia One's client-side encryption model is designed to protect user data from:

- server-side plaintext access by Ackaia infrastructure;
- storage provider inspection of object contents;
- database disclosure of encrypted names and encrypted file keys;
- passive access to encrypted blobs without corresponding client-side keys;
- accidental internal access to plaintext file contents.

## Not fully protected against

The model does not fully protect against:

- compromised user browsers;
- malicious browser extensions;
- XSS in the authenticated Ackaia One origin;
- malware on the user's device;
- users sharing complete public links that include key fragments;
- weak vault secrets vulnerable to offline guessing if encrypted key material is
  leaked;
- metadata analysis from sizes, timestamps, object relationships, and traffic.

## Trusted components

The user must trust:

- their browser runtime;
- the JavaScript delivered by Ackaia for the current session;
- their operating system and device;
- the origin security of Ackaia One;
- local IndexedDB when persistent unlock is enabled.

## Server visibility

The server should not see plaintext file contents, plaintext file names, vault
secrets, raw master keys, or raw file keys.

The server may see operational metadata required to provide the service. See
`metadata-leakage.md`.

## Important engineering controls

A product deployment using this engine should also enforce:

- strict Content Security Policy;
- no inline scripts unless nonce/hash protected;
- dependency review and lockfile integrity;
- HTTPS-only delivery;
- HSTS;
- secure cookies;
- strong session management;
- careful public-share authorization;
- rate limits and transfer quotas;
- explicit local key clearing on logout where appropriate.
