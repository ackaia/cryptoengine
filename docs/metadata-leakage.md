# Metadata Leakage

Client-side encryption protects file contents and file names, but it does not
hide all metadata.

## Potentially visible to Ackaia servers

Ackaia infrastructure may see:

- user account identity;
- object IDs;
- parent/child folder relationships;
- object type: file or folder;
- encrypted object size;
- upload and creation timestamps;
- modification timestamps;
- download/transfer usage;
- sharing status;
- MIME category if stored for UI/handling;
- public bandwidth quota usage;
- IP addresses and request logs;
- billing and storage quota information;
- abuse prevention and audit/security events.

## Not visible by design

Ackaia servers should not see:

- plaintext file contents;
- plaintext file names;
- raw file keys;
- raw master keys;
- the user's vault secret/recovery passphrase.

## Public share caveat

Anyone with a complete share link containing the fragment key can decrypt the
shared file. Public sharing trades confidentiality scope for usability. Server
revocation can stop future downloads from Ackaia infrastructure, but it cannot
un-share keys that were already copied.
