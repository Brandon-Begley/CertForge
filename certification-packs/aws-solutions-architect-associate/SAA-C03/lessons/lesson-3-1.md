Storage questions on the Solutions Architect exam rarely ask "what is Amazon S3?" Instead they describe a workload (thousands of clients writing images, a Windows file share that must stay on-premises, a database that needs consistent low latency) and ask which storage service and configuration fits best. The fastest way to answer is to first decide the storage *type* the workload needs, then pick the service, then tune the configuration for performance and growth.

## Step 1: object, file, or block?

| Storage type | How data is addressed | AWS services | Typical fit |
|---|---|---|---|
| **Object** | Whole objects by key over HTTPS API | Amazon S3 (and S3 Glacier storage classes) | Static content, data lakes, backups, media, logs, anything accessed by many clients over the internet or API |
| **File** | Hierarchical paths over a network file protocol (NFS, SMB) | Amazon EFS, Amazon FSx (Windows File Server, Lustre, NetApp ONTAP, OpenZFS) | Shared home directories, content management, lift-and-shift apps that expect a mounted file system, HPC scratch |
| **Block** | Raw volumes attached to an instance; the OS formats them | Amazon EBS, EC2 instance store | Boot volumes, databases running on EC2, low-latency transactional workloads |

A few rules of thumb fall out of this table:

- Object storage cannot be "mounted" like a disk for an application that edits files in place. If an application needs POSIX file semantics or file locking, you need file storage.
- Block storage is attached to one instance (in one Availability Zone) at a time, with the narrow exception of EBS Multi-Attach for io1/io2 volumes and cluster-aware software.
- File storage is the natural choice when many instances, containers, or Lambda functions must read and write the same files concurrently.

## Amazon S3: performance and scale

S3 scales almost without limit in capacity and request rate. Each **prefix** in a bucket supports at least 3,500 write requests (PUT/COPY/POST/DELETE) and 5,500 read requests (GET/HEAD) per second, and there is no limit on the number of prefixes. A workload that needs higher aggregate request rates spreads keys across prefixes, for example `uploads/2026/12/19/...` partitioned by date or by a hash.

Performance features worth knowing:

- **Multipart upload** splits large objects into parts uploaded in parallel. AWS recommends it for objects over about 100 MB, and it is required above 5 GB (single PUT limit). The maximum object size is 50 TB (raised from 5 TB in December 2025).
- **Byte-range fetches** let clients download different parts of an object in parallel or read only the header of a large file.
- **S3 Transfer Acceleration** routes uploads through CloudFront edge locations onto the AWS backbone. It helps when users are far from the bucket's Region and upload over the public internet.
- **S3 Express One Zone** uses directory buckets in a single Availability Zone and delivers consistent single-digit millisecond latency for request-heavy workloads such as ML training or interactive analytics. The trade-off is single-AZ durability scope, so keep a copy of irreplaceable data elsewhere.
- **CloudFront in front of S3** caches frequently read objects near users and reduces request load on the bucket.

Storage classes (S3 Standard, S3 Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Instant Retrieval, Glacier Flexible Retrieval, Glacier Deep Archive) are mainly cost decisions, but they matter for performance too: Glacier Flexible Retrieval and Deep Archive require a restore that takes minutes to hours, while Glacier Instant Retrieval returns data in milliseconds.

## Amazon EBS: choosing a volume type

| Volume type | Media | Best for | Key point |
|---|---|---|---|
| **gp3** | SSD | Most workloads, boot volumes, dev/test, medium databases | Baseline of 3,000 IOPS and 125 MiB/s at any size; IOPS and throughput can be raised independently of size |
| **gp2** | SSD | Legacy general purpose | IOPS scale with volume size (3 IOPS per GiB) with burst credits; usually migrate to gp3 |
| **io2 Block Express** | SSD | Large, latency-sensitive databases (Oracle, SQL Server, SAP HANA) | Highest provisioned IOPS and durability; supports Multi-Attach |
| **io1** | SSD | Older provisioned-IOPS volumes | Superseded by io2 for most uses |
| **st1** | HDD | Big sequential throughput: log processing, data warehouses, Kafka | Cannot be a boot volume; poor at small random I/O |
| **sc1** | HDD | Infrequently accessed cold data | Lowest cost; cannot be a boot volume |

Maximum IOPS and throughput per volume have been raised several times; check the current EBS documentation rather than memorising them. The design decisions are what the exam tests:

- **Random small I/O and latency** (databases): SSD. If the scenario stresses "consistent, sustained high IOPS" or "sub-millisecond latency for a mission-critical database", choose io2 Block Express. If it just needs more IOPS than gp2 provides at lower cost, choose gp3 and provision the IOPS.
- **Large sequential throughput** at low cost: st1.
- **The instance matters too.** An EBS volume cannot exceed the EBS bandwidth of the instance it is attached to. Use EBS-optimized (most current types are by default) and a larger instance if the volume is not the bottleneck.
- **RAID 0** across several volumes increases performance beyond one volume, at the cost of losing everything if one volume fails.

**EC2 instance store** provides the lowest-latency, highest-IOPS local NVMe storage on many instance types, but data is lost when the instance stops, hibernates, or terminates, or if the underlying disk fails. Use it for caches, buffers, scratch data, or replicated data (for example, a distributed database that keeps copies on other nodes).

## Amazon EFS and Amazon FSx: shared file storage

**Amazon EFS** is a fully managed NFS file system for Linux workloads. It grows and shrinks automatically, so there is no capacity to provision, and Regional file systems store data across multiple AZs. Thousands of EC2 instances, ECS tasks, EKS pods, and Lambda functions can mount it simultaneously.

Performance settings:

- **Throughput mode**: *Elastic* (recommended for spiky or unpredictable workloads; scales automatically and you pay for what you use), *Provisioned* (set a fixed throughput independent of stored size), or *Bursting* (throughput scales with the amount of data stored).
- **Performance mode**: *General Purpose* gives the lowest latency and is the default; *Max I/O* existed for highly parallel workloads but AWS now recommends General Purpose with Elastic throughput for most cases.
- **Storage classes and lifecycle**: EFS Standard, Infrequent Access, and Archive, with lifecycle policies to move cold files automatically. One Zone file systems cost less but live in one AZ.

**Amazon FSx** offers managed third-party file systems:

| Service | Choose it when |
|---|---|
| **FSx for Windows File Server** | Windows applications need SMB shares, NTFS permissions, Active Directory integration, DFS namespaces |
| **FSx for Lustre** | HPC, ML training, media rendering need hundreds of GB/s and sub-millisecond latency; can link to an S3 bucket and lazy-load objects as files |
| **FSx for NetApp ONTAP** | Multiprotocol access (NFS, SMB, iSCSI), migrating existing NetApp workloads, snapshots, cloning, SnapMirror |
| **FSx for OpenZFS** | Migrating Linux ZFS workloads, very low latency NFS with snapshots and clones |

A common trap: a question about Windows servers sharing files points to FSx for Windows File Server, not EFS (EFS does not support SMB or Windows clients).

## Hybrid storage

Many scenarios keep some users or applications on-premises while moving data into AWS.

| Need | Service |
|---|---|
| On-premises apps write files over NFS/SMB; files should land as objects in S3 with a local cache | **AWS Storage Gateway - S3 File Gateway** |
| On-premises apps use iSCSI block volumes backed by AWS, with snapshots to EBS | **Storage Gateway - Volume Gateway** (cached mode keeps primary data in AWS with a local cache; stored mode keeps the full dataset on-premises and backs up asynchronously) |
| Replace physical tape backup without changing backup software | **Storage Gateway - Tape Gateway** (virtual tape library backed by S3 and Glacier storage classes) |
| Move or sync large file datasets online between on-premises NAS and S3, EFS, or FSx | **AWS DataSync** |
| Branch offices need low-latency access to a shared Windows file system in AWS | FSx for Windows File Server, optionally with on-premises caching |
| Run AWS storage on-premises for data residency or latency | **AWS Outposts** (EBS, S3 on Outposts) |

Storage Gateway is for *ongoing* hybrid access; DataSync is for *moving* data (one-time migration or scheduled replication). Lesson 3.5 covers data transfer in more depth.

## Designing for future growth

Questions often add "the data is expected to grow unpredictably" or "must scale without administrator intervention." Prefer services that scale automatically:

- **S3** and **EFS** grow without provisioning. EFS with Elastic throughput also scales performance.
- **EBS** volumes can be modified in place (Elastic Volumes) to increase size, IOPS, or change type, but you must extend the file system yourself, and there is a cool-down between modifications. Someone still has to act.
- **FSx** file systems let you increase storage capacity and throughput, but you choose the values.
- **S3 Intelligent-Tiering** handles unknown or changing access patterns without lifecycle tuning.

Example decision: a media company stores user uploads that are written once and read many times worldwide, with growth of several terabytes a month. S3 (with CloudFront for reads and Transfer Acceleration or multipart upload for writes) scales without capacity planning. EBS would require resizing and is tied to one instance; EFS would work but costs more for this access pattern and does not serve the internet directly.

## Exam tips

- "Shared by many Linux instances across AZs" points to EFS; "Windows SMB with Active Directory" points to FSx for Windows File Server; "HPC with S3 data" points to FSx for Lustre.
- "Highest IOPS, lowest latency, data can be lost" means instance store; "must survive stop/start" rules it out.
- Choose gp3 over gp2 when the requirement is more IOPS or throughput at lower cost; choose io2 Block Express for sustained, mission-critical database IOPS.
- S3 request-rate limits are per prefix: spreading keys across prefixes is the fix, not a bigger bucket or a new Region.
- Storage Gateway provides ongoing on-premises access to cloud storage; DataSync moves data. Read whether the scenario is "keep using" or "migrate".
- st1 and sc1 cannot be boot volumes.
