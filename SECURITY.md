# Security Policy

Ackaia One is designed around client-side encryption. The goal of this repository
is to make the encryption engine auditable without publishing the entire product
backend.

## Reporting a Vulnerability

Please report vulnerabilities privately to Ackaia Corp. Include:

- affected component or method;
- reproducible steps or proof of concept;
- expected impact;
- affected browser/runtime, if relevant.

Do not disclose active vulnerabilities publicly before Ackaia has had a
reasonable opportunity to investigate and deploy a fix.

## Scope

In scope:

- cryptographic protocol flaws;
- incorrect IV/key reuse;
- authentication bypass in client-side decryption logic;
- unsafe key wrapping/unwrapping behavior;
- metadata encryption/decryption weaknesses;
- local key persistence weaknesses directly caused by this package.

Out of scope for this repository:

- backend authorization bugs outside the published crypto protocol;
- S3/provider configuration issues;
- billing/rate-limit bypasses;
- vulnerabilities that require a fully compromised user device.

## Security Model Summary

Ackaia servers should never receive plaintext file contents, plaintext file
names, the user's vault secret, or raw file/master keys. The browser is trusted
to perform encryption/decryption and may persist key material locally for user
experience. This protects against server-side plaintext access, but it does not
make a compromised browser, malicious extension, or XSS harmless.
