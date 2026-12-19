AWS storage comes in three basic shapes: object, block and file. Each fits a different job, and the exam frequently describes a workload and asks which shape and service fits. On top of those sit services for hybrid storage, automatic tiering and centralized backup.

## Object, block and file at a glance

| Type | How data is addressed | AWS services | Typical uses |
|---|---|---|---|
| **Object** | Whole objects with a key and metadata, over HTTPS | Amazon S3 | Backups, data lakes, static website content, media, logs |
| **Block** | Fixed-size blocks presented as a disk to one server | Amazon EBS, instance store | Operating system volumes, databases, applications needing low-latency disk |
| **File** | Folders and files over a network file protocol (NFS, SMB) | Amazon EFS, Amazon FSx | Shared file systems used by many servers at once |

## Object storage with Amazon S3

**Amazon Simple Storage Service (Amazon S3)** stores objects in **buckets**. An object is a file plus metadata, identified by a key such as `reports/2026/q4.pdf`. Points to know:

- Virtually unlimited capacity; individual objects can be up to 50 TB (raised from 5 TB in December 2025).
- Designed for 99.999999999 percent (eleven nines) durability by storing data redundantly across multiple Availability Zones (except One Zone classes).
- You cannot edit part of an object in place; you upload a new version. **Versioning** keeps older versions to recover from accidental overwrites or deletes.
- Common uses: backup and archive, data lakes for analytics, static website hosting, storing user uploads, distributing software.

S3 is not a disk you install an operating system on, and it is not a shared file system mounted by servers.

## Amazon S3 storage classes

Storage classes trade storage price against retrieval cost and speed. Pick based on how often data is accessed.

| Storage class | Access pattern | Availability Zones | Notes |
|---|---|---|---|
| **S3 Standard** | Frequent | 3 or more | Default; no retrieval fee |
| **S3 Intelligent-Tiering** | Unknown or changing | 3 or more | Moves objects between access tiers automatically for a small monitoring fee; no retrieval fees |
| **S3 Standard-Infrequent Access (Standard-IA)** | Infrequent but needs fast access | 3 or more | Lower storage price, per-GB retrieval fee, minimum storage duration |
| **S3 One Zone-Infrequent Access** | Infrequent, re-creatable data | 1 | Cheaper than Standard-IA; data lost if that AZ is destroyed |
| **S3 Express One Zone** | Very frequent, latency-sensitive | 1 | Highest performance, single-digit millisecond access |
| **S3 Glacier Instant Retrieval** | Archive accessed about once a quarter | 3 or more | Millisecond retrieval at archive storage prices |
| **S3 Glacier Flexible Retrieval** | Archive accessed once or twice a year | 3 or more | Retrieval in minutes to hours |
| **S3 Glacier Deep Archive** | Long-term retention, rarely if ever accessed | 3 or more | Lowest storage cost; retrieval within hours (up to about 12 for standard retrievals) |

Example choices:

- Website images viewed constantly: S3 Standard.
- Data with unpredictable access, and the team does not want to analyze it: S3 Intelligent-Tiering.
- Disaster-recovery copies read only during an incident, needed immediately: S3 Standard-IA.
- Thumbnails that can be regenerated from originals: S3 One Zone-IA.
- Seven-year regulatory records rarely if ever read: S3 Glacier Deep Archive.

## Lifecycle policies

An **S3 Lifecycle configuration** applies rules to objects automatically, based on age or prefix or tags:

- **Transition actions** move objects to a cheaper class, for example to Standard-IA after 30 days and to Glacier Deep Archive after one year.
- **Expiration actions** delete objects, for example log files after 400 days, or old noncurrent versions after 90 days.

```
Rule: logs-retention
  Prefix: logs/
  Day 30  -> S3 Standard-IA
  Day 90  -> S3 Glacier Flexible Retrieval
  Day 400 -> Expire (delete)
```

Lifecycle policies cut costs and enforce retention rules without anyone remembering to move or delete files. Use them when the access pattern is predictable; use Intelligent-Tiering when it is not.

## Block storage: Amazon EBS and instance store

**Amazon Elastic Block Store (Amazon EBS)** provides network-attached volumes for EC2 instances.

- Data **persists** independently of the instance; you can stop the instance and the volume keeps its data.
- A volume lives in one Availability Zone and is attached to an instance in the same AZ (most volume types attach to one instance at a time).
- **EBS snapshots** are point-in-time backups stored in S3-backed storage managed by AWS; they can be copied to other Regions and used to create new volumes.
- Volume types include SSD-based (gp3, io2) for transactional workloads and HDD-based (st1, sc1) for throughput-heavy or cold data.

**Instance store** is disk physically attached to the host computer.

- Very fast, and included in the price of instance types that offer it.
- **Temporary**: data is lost when the instance is stopped, hibernated or terminated, or if the underlying hardware fails.
- Good for caches, buffers, scratch data, or data replicated across several instances.

Rule of thumb: anything you cannot afford to lose belongs on EBS (or elsewhere), not instance store.

## File services: Amazon EFS and Amazon FSx

**Amazon Elastic File System (Amazon EFS)** is a fully managed, elastic **NFS** file system for Linux workloads. It grows and shrinks automatically as files are added and removed, and thousands of EC2 instances, containers and Lambda functions across multiple Availability Zones can mount it at once. Storage classes and its own lifecycle management move cold files to cheaper tiers.

**Amazon FSx** provides managed file systems built on popular commercial and open-source file systems:

| FSx option | Choose it for |
|---|---|
| **FSx for Windows File Server** | SMB shares, Windows applications, Active Directory integration |
| **FSx for Lustre** | High-performance computing and machine learning that need very fast parallel access, often linked to S3 |
| **FSx for NetApp ONTAP** | Moving NetApp-based workloads, multiprotocol access (NFS, SMB, iSCSI) |
| **FSx for OpenZFS** | Migrating ZFS or Linux file servers |

Shortcut: Linux shared files, EFS; Windows shared files, FSx for Windows File Server; HPC speed, FSx for Lustre.

## Cached and hybrid storage: AWS Storage Gateway

**AWS Storage Gateway** connects on-premises applications to cloud storage. A gateway appliance (a virtual machine or hardware appliance) runs in the customer's data center, keeps frequently used data in a **local cache** for low latency, and stores the full data set in AWS.

| Gateway type | Presents to on-premises apps | Stores data in |
|---|---|---|
| **S3 File Gateway** | NFS or SMB file shares | Amazon S3 objects |
| **Volume Gateway** | iSCSI block volumes (cached or stored mode) | AWS, with EBS snapshots for backup |
| **Tape Gateway** | A virtual tape library for existing backup software | S3 and S3 Glacier classes |

Example: a company running out of space on its file server keeps the same mapped drives for users but has the data land in S3 through S3 File Gateway; recent files open quickly from the cache. A company that wants to retire physical tapes without changing its backup software uses Tape Gateway.

## AWS Backup

**AWS Backup** is a fully managed service that centralizes and automates backups across AWS services such as EC2, EBS, RDS, Aurora, DynamoDB, EFS, FSx, S3 and Storage Gateway volumes, as well as some on-premises and hybrid workloads.

- **Backup plans** define frequency, retention and lifecycle (move to cold storage after a period).
- Assign resources by tag, for example all resources tagged `backup=daily`.
- **Cross-Region and cross-account copies** support disaster recovery.
- **AWS Backup Vault Lock** makes backups immutable (write-once-read-many) for compliance and ransomware protection.
- Central reporting and auditing show which resources are protected.

Use AWS Backup when the scenario mentions one place to manage backup policies across many services or accounts, or proving backup compliance.

## Exam tips

- Instance store data disappears when the instance stops or terminates; EBS volumes persist.
- EFS is shared NFS for Linux and many instances at once; EBS is block storage for a single instance in one AZ.
- Intelligent-Tiering is for unknown or changing access patterns; lifecycle rules are for predictable, age-based patterns.
- One Zone classes store data in a single Availability Zone and are only for data you can re-create.
- Storage Gateway is the hybrid answer when on-premises applications need cloud storage with local caching.
- AWS Backup centralizes backup policies across services; S3 Lifecycle moves or deletes objects inside S3.
