Data security controls decide who can read data, how it is protected at rest and in transit, how long it is kept, and how it can be recovered. On the exam these show up as compliance-driven scenarios: "auditors require that keys be rotated every year", "records must not be deleted for seven years", "the company must be able to recover from accidental deletion". Each requirement maps to a fairly small set of AWS features.

## Encryption at rest with AWS KMS

AWS Key Management Service (KMS) creates and controls the keys that most AWS services use for encryption at rest. Services use **envelope encryption**: KMS protects a data key, and the data key encrypts the data, so large objects never travel to KMS.

| Key type | Who manages | Rotation | Key policy you control | Typical use |
|---|---|---|---|---|
| **AWS owned key** | AWS, not visible in your account | AWS handles | No | Default encryption in some services where you need no control |
| **AWS managed key** (`aws/s3`, `aws/ebs`) | AWS, visible in your account | Automatic, yearly | No | Simple encryption with audit trail in CloudTrail |
| **Customer managed key** | You | Optional automatic rotation with a configurable period, plus on-demand rotation | Yes | Need to control access, share across accounts, disable, or schedule deletion |
| **Imported key material** | You supply the key bytes | No automatic rotation; on-demand rotation after importing new material (symmetric keys), or manual rotation to a new key | Yes | Policy requires keys generated outside AWS |
| **CloudHSM / external key store** | You, on dedicated HSMs or outside AWS | Manual | Yes | Single-tenant HSM requirement or keys that must stay outside AWS |

Choose a **customer managed key** whenever the scenario mentions cross-account access to encrypted data, separation of duties, the ability to disable a key, or a custom rotation schedule. Rotation keeps the same key ID and ARN and retains old key material, so existing data stays decryptable without re-encryption.

**Multi-Region keys** share the same key material and ID across Regions, which simplifies encrypting in one Region and decrypting in another (for example, with DynamoDB global tables or cross-Region backups).

### Encrypting common services

- **Amazon S3**: all new objects are encrypted by default with SSE-S3. Options are SSE-S3 (S3-managed keys), SSE-KMS (KMS keys, with CloudTrail audit and key policy control), DSSE-KMS (two layers of encryption for strict compliance), and SSE-C (you supply the key with each request). Enable **S3 Bucket Keys** with SSE-KMS to cut the number of KMS requests and their cost.
- **Amazon EBS**: enable encryption by default per Region. You cannot encrypt an existing unencrypted volume in place: snapshot it, copy the snapshot with encryption, and create a new volume.
- **Amazon RDS and Aurora**: encryption is chosen at creation. To encrypt an existing unencrypted database, snapshot it, copy the snapshot with encryption, and restore. Read replicas use the same encryption state as the source.
- **DynamoDB, EFS, SQS, SNS, Secrets Manager**: integrate with KMS; choose a customer managed key when you need control.

## Access policies for encryption keys

Every KMS key has exactly one **key policy**, and it is the primary access control. A typical key policy:

- Gives the account root principal access, which lets IAM policies in that account grant key use.
- Names **key administrators** who can manage but not use the key.
- Names **key users** (roles) who may call `Encrypt`, `Decrypt`, `GenerateDataKey`.

Separation of duties is a common requirement: administrators manage the key lifecycle, application roles use it, and neither can do the other's job. **Grants** give temporary, narrowly scoped permissions, often used by AWS services on your behalf. Condition keys such as `kms:ViaService` restrict a key so it can be used only through a specific service, such as S3 in one Region.

For cross-account use, the key policy must allow the other account, and the other account's IAM policy must allow its principals to use the key. AWS managed keys cannot be shared across accounts because you cannot edit their key policy, which is a frequent reason to choose a customer managed key.

## Encryption in transit and certificates

| Need | Choice |
|---|---|
| Public TLS certificate on ALB, CloudFront, API Gateway | **AWS Certificate Manager (ACM)** public certificate, no charge for certificates used with integrated services, renewed automatically when DNS validation stays in place |
| Certificate for CloudFront | Request or import in **US East (N. Virginia)** |
| Private certificates for internal services or mutual TLS | **AWS Private Certificate Authority** with ACM |
| Enforce HTTPS to S3 | Bucket policy that denies requests where `aws:SecureTransport` is false |
| Enforce TLS to RDS | Require SSL in the parameter group (for example, `rds.force_ssl`) |

ACM automatically renews certificates it issues if DNS validation records remain in place. Imported certificates are **not** renewed automatically; track their expiry (ACM emits events and AWS Config has a rule for expiring certificates) and reimport. Email-validated certificates need someone to respond to the renewal email, so DNS validation is preferred.

## Data access and governance

- **IAM and resource policies** decide who can read data. For S3, keep **Block Public Access** on at the account level, disable ACLs (**Object Ownership: bucket owner enforced**), and use bucket policies.
- **S3 Access Points** give each application its own policy and network origin for a shared bucket, which scales better than one huge bucket policy.
- **AWS Lake Formation** provides fine-grained (database, table, column, row, and cell level) permissions for data lakes queried with Athena, Redshift Spectrum, or EMR.
- **Amazon Macie** finds and classifies sensitive data in S3 so you know what needs stricter controls.
- **AWS CloudTrail** records API calls, including data events such as S3 `GetObject` when enabled; **CloudTrail Lake** lets you query them.

## Data retention and lifecycle

| Requirement | Feature |
|---|---|
| Move older objects to cheaper storage, delete after N days | **S3 Lifecycle** rules (transition and expiration) |
| Access pattern unknown | **S3 Intelligent-Tiering** |
| Protect against accidental overwrite or delete | **S3 Versioning** (with lifecycle rules for old versions) |
| Records must be immutable for a set period (WORM) | **S3 Object Lock** in compliance mode |
| Retention that privileged admins can override with permission | Object Lock **governance** mode |
| Hold an object indefinitely for litigation | Object Lock **legal hold** |
| Immutable backups | **AWS Backup Vault Lock** (compliance mode) |
| Long-term archive at the lowest cost | **S3 Glacier Deep Archive** |

Compliance mode cannot be shortened or removed by anyone, including the root user, until the retention period expires. Governance mode can be bypassed by principals with `s3:BypassGovernanceRetention`. Choose compliance mode when a regulator requires that nobody can delete records.

## Backups and replication

| Need | Service or feature |
|---|---|
| Central, policy-based backups across EC2, EBS, RDS, Aurora, DynamoDB, EFS, FSx, S3 and more, across accounts | **AWS Backup** with backup plans, cross-Region and cross-account copy |
| Point-in-time restore of a database | RDS automated backups (retention up to 35 days); DynamoDB point-in-time recovery |
| Copy objects to another Region for compliance or DR | **S3 Cross-Region Replication** (versioning required on both buckets); add **S3 Replication Time Control** for a predictable replication time |
| Copy objects to another bucket in the same Region (for example, log aggregation, prod-to-test) | **S3 Same-Region Replication** |
| Protect backups from a compromised account | Cross-account copy into a separate backup account, Backup Vault Lock, or a logically air-gapped vault |

Replication is not a backup by itself: if a delete marker or corrupt data is replicated, both copies are affected. Combine replication with versioning and point-in-time backups.

## Data recovery

Recovery plans need clear targets. The **recovery point objective (RPO)** is how much data loss is acceptable; the **recovery time objective (RTO)** is how long restoration may take. Continuous backups (PITR) give RPOs measured in minutes; daily snapshots give RPOs up to a day. Test restores regularly; AWS Backup supports **restore testing** to automate this.

## Aligning with compliance requirements

- **AWS Artifact** provides AWS compliance reports (SOC, ISO, PCI) and agreements such as the BAA.
- **AWS Config** with conformance packs continuously checks settings such as "S3 buckets must be encrypted" and can auto-remediate.
- **AWS Audit Manager** collects evidence mapped to frameworks.
- **AWS Security Hub** runs security standards checks across accounts.
- Data residency: keep data in approved Regions with SCPs and by not enabling replication outside them.

## Exam tips

- Cross-account access to KMS-encrypted data requires a **customer managed key**; AWS managed keys cannot be shared.
- "Nobody, including root, may delete for seven years" is **S3 Object Lock compliance mode**, not a bucket policy or MFA Delete.
- Imported certificates and imported key material do not auto-renew or auto-rotate.
- You cannot encrypt an existing unencrypted RDS instance or EBS volume in place: snapshot, copy with encryption, restore.
- CloudFront certificates must be in **us-east-1**.
- Replication protects against Regional loss, not against deletion or corruption; pair it with versioning or backups.
