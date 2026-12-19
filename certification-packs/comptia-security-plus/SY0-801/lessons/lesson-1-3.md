Cryptography is what keeps data private on a stolen laptop, proves a website is genuine, and lets software vendors sign updates. Choosing the wrong tool, such as encrypting when you needed a hash, or trusting a self-signed certificate on a public site, quietly removes the protection you thought you had.

## Symmetric and asymmetric encryption

| | Symmetric | Asymmetric |
|---|---|---|
| Keys | One shared secret key encrypts and decrypts | A key pair: public key and private key |
| Speed | Fast, suited to bulk data | Much slower, used for small pieces of data |
| Main problem | Securely sharing the key | Proving whose public key you have |
| Examples | AES, ChaCha20 | RSA, elliptic curve cryptography (ECC), Diffie-Hellman for key agreement |

With asymmetric keys, data encrypted with the **public key** can only be decrypted with the matching **private key**. The public key can be handed to anyone; the private key must never leave its owner.

Real protocols combine both. TLS, for example, uses asymmetric methods to authenticate the server and agree on a shared secret (**key exchange**), then switches to fast symmetric encryption for the actual traffic. Modern TLS uses ephemeral Diffie-Hellman key exchange so that each session gets fresh keys; stealing the server's long-term private key later does not unlock recorded past sessions. This property is called **perfect forward secrecy**.

### Key length

Longer keys resist brute force better, but lengths are only comparable within the same algorithm family. A 256-bit ECC key is considered roughly comparable in strength to a 3072-bit RSA key, while AES-256 is a symmetric key of 256 bits. Common guidance today: AES with 128- or 256-bit keys, RSA of at least 2048 bits, and standard elliptic curves such as P-256 or Curve25519. Avoid retired algorithms such as DES, 3DES, and RC4.

## Encryption levels

Where you encrypt determines what is protected and from whom.

| Level | What it protects | Notes |
|---|---|---|
| **Full disk** | Everything on the drive, including the OS | Protects a powered-off or stolen device; once booted and unlocked, data is readable to the logged-in user. Examples: BitLocker, FileVault |
| **Partition** | One partition of a disk | Other partitions remain unencrypted |
| **Volume** | A logical volume, which may span disks | Similar idea to partition encryption at a logical level |
| **File** | Individual files or folders | Protection can follow the file; example: Windows EFS |
| **Database** | The whole database, often as transparent encryption of its files | Protects stored database files and backups |
| **Record** | Specific rows or fields, such as a card number column | Granular; other columns stay readable for normal queries |

**Transport (communication) encryption** protects data while it moves across a network: TLS for web and email traffic, IPsec or TLS-based VPNs for network tunnels, and SSH for remote administration.

## Public key infrastructure (PKI)

PKI is the system of policies, authorities, and certificates that binds public keys to identities.

- A **certificate** contains a subject name, the subject's public key, validity dates, and the issuer's digital signature.
- A **certificate authority (CA)** verifies the requester and signs certificates. Organizations usually run an offline **root CA** and one or more **intermediate CAs** that issue day-to-day certificates.
- The **root of trust** is the anchor everything chains back to. Browsers and operating systems ship with a store of trusted root certificates; hardware roots of trust such as a TPM serve a similar anchoring role for devices.
- **Third-party (public) CAs** are trusted by default in browsers, so they are used for public-facing sites. **Self-signed certificates** are signed by their own key; they encrypt fine but no outside party vouches for them, so they suit internal testing or private systems where the certificate is distributed manually.
- A **wildcard certificate** such as `*.example.com` covers any single-level subdomain (`www.example.com`, `mail.example.com`) but not `example.com` itself or `a.b.example.com`. If its private key leaks, every covered site is affected.

### Requesting a certificate

1. Generate a key pair on the server or device.
2. Create a **certificate signing request (CSR)** containing the public key and identifying details, signed with the private key.
3. Submit the CSR to the CA, which validates the requester.
4. The CA returns the signed certificate, which is installed alongside the private key.

The private key is never sent to the CA.

### Revocation

Certificates sometimes need to be cancelled before they expire, for example when a private key is compromised.

- A **certificate revocation list (CRL)** is a signed list of revoked serial numbers that the CA publishes periodically. Clients download it, so it can be large and slightly out of date.
- **OCSP (Online Certificate Status Protocol)** lets a client ask about one certificate and get a real-time answer. With **OCSP stapling**, the server fetches a signed OCSP response and presents it during the TLS handshake, saving the client a separate lookup.

### Key escrow

**Key escrow** stores copies of encryption keys with a trusted party so data can be recovered if a key is lost or an employee leaves. It enables recovery but creates a high-value target that must be tightly protected.

## Hashing, salting, and digital signatures

A **hash** is a fixed-length fingerprint of data. It is one-way (you cannot reverse it) and any small change in input produces a very different output. Use the SHA-2 family (such as SHA-256) or SHA-3; MD5 and SHA-1 have practical collision attacks and should not be used for security purposes.

**Salting** adds a unique random value to each password before hashing, so identical passwords produce different stored hashes and precomputed rainbow tables become useless. Password storage should also use deliberately slow algorithms such as bcrypt, scrypt, Argon2, or PBKDF2, a technique called **key stretching**.

A **digital signature** is created by hashing a message and encrypting that hash with the sender's **private key**. The recipient verifies it with the sender's **public key**. Signatures provide integrity, authentication of the signer, and non-repudiation, but not confidentiality.

## Tools and obfuscation

- **TPM (Trusted Platform Module):** a chip on the motherboard that stores keys and supports secure boot and disk encryption.
- **HSM (hardware security module):** a dedicated, tamper-resistant device or service for generating and storing keys at scale, such as CA signing keys.
- **Key management systems:** central services, often cloud-provided, for creating, rotating, and auditing keys.
- **Secure enclave:** an isolated processor area for handling secrets, common on phones.

**Obfuscation** makes data or code hard to understand without truly protecting it. Examples include **steganography** (hiding data inside an image or audio file), **tokenization** (replacing a sensitive value with a meaningless token, with the mapping stored separately), and **data masking** (showing only the last four digits). Obfuscation is not a substitute for encryption.

## Exam tips

- Encryption protects confidentiality and is reversible with the key; hashing protects integrity and is one-way.
- Signing uses the sender's **private** key; encrypting a message for someone uses the recipient's **public** key.
- OCSP gives real-time status for one certificate; a CRL is a periodically published list.
- A CSR carries the public key, never the private key.
- Wildcards cover one subdomain level only.
- Salts defeat rainbow tables; key stretching slows brute force.
