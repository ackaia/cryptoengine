# Ackaia One Crypto Protocol

This document describes the public client-side encryption protocol implemented by
`@ackaia/one-crypto-engine`.

## Goals

Ackaia One should store user files without server-side access to plaintext file
contents, plaintext file names, raw file keys, raw master keys, or the user's
vault secret.

## Runtime

The engine uses the browser Web Crypto API through `crypto.subtle`. It should run
only in secure contexts such as HTTPS.

## Key hierarchy

```txt
Vault Secret / Recovery Passphrase
  -> PBKDF2-HMAC-SHA256
  -> Key Encryption Key (AES-KW)
  -> wrapped Master Key
  -> File Keys
  -> file contents and metadata
```

## Master key

The master key is a random AES-GCM-256 key generated in the browser. It is
extractable because the current product architecture needs to persist it locally
for user experience and wrap it for account recovery/unlock flows.

The master key is wrapped with a Key Encryption Key derived from the user's vault
secret.

New vault wraps use PBKDF2-HMAC-SHA256 with 600,000 iterations and a 128-bit
salt. Legacy unwrap fallback supports 100,000-iteration vaults so existing data
remains readable.

## File keys

Each file receives its own random AES-GCM-256 file key. The file key encrypts
that file's contents and encrypted metadata. The file key is wrapped by another
trusted key, usually the master key or a share/export key depending on the flow.

## Metadata encryption

File and folder names are encrypted as a single AES-GCM payload:

```txt
payload = iv || ciphertext || tag
```

The IV is 96 bits. New metadata ciphertexts use Additional Authenticated Data:

```json
{
  "app": "ackaia-one",
  "version": 2,
  "scope": "metadata",
  "context": {
    "type": "name"
  }
}
```

Decryption keeps legacy fallback for ciphertexts created without AAD.

## Chunk encryption

Files are uploaded in plaintext chunks of 10 MiB before encryption. AES-GCM adds
a 16-byte authentication tag to each encrypted chunk.

Chunk IVs use this v2 format:

```txt
IV = 64-bit random per-file nonce || 32-bit big-endian part number
```

Part numbers start at 1.

New encrypted chunks use AAD:

```json
{
  "app": "ackaia-one",
  "version": 2,
  "scope": "file-chunk",
  "context": {
    "partNumber": 1,
    "totalChunks": 10
  }
}
```

The engine also supports legacy chunk decryption for data that used the previous
`baseIv + partNumber` counter behavior without AAD.

## Public shares

Public share links may carry raw file key material in the URL fragment:

```txt
/share/{objectId}#{base64FileKey}
```

The URL fragment is not sent to the server in ordinary HTTP requests. Whoever
has the full link has the decryption key. Revoking the server-side share prevents
future authorized downloads through Ackaia, but it cannot revoke copied keys or
already downloaded plaintext.

## Local key persistence

The engine can persist the exported master key in IndexedDB to avoid forcing the
user to unlock the vault repeatedly. This is a product UX decision.

Server-side zero-knowledge remains intact because Ackaia servers do not receive
the raw master key. However, the local browser becomes trusted storage. XSS,
malicious extensions, malware, or a compromised device can expose local key
material.
