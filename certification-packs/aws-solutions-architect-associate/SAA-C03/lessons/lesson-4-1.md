Storage is often the easiest place to cut an AWS bill, and easy to get wrong by archiving data that is read every week. Cost-optimized storage questions on the exam usually describe a data set, how often it is read, how fast it must come back, and how long it must be kept. Your job is to match those facts to a storage type, a tier, a lifecycle, and a way of getting the data into AWS. This lesson works through those decisions in that order.

## Start with the storage type

| Type | AWS services | How you access it | Typical fit |
|---|---|---|---|
| **Object** | Amazon S3 | HTTP API, whole objects, flat namespace with prefixes | Data lakes, backups, media, static web assets, logs |
| **File** | Amazon EFS, Amazon FSx | NFS or SMB, shared by many clients, POSIX or Windows permissions | Shared home directories, content management, lift-and-shift apps that expect a file share |
| **Block** | Amazon EBS, instance store | Attached to one instance (or a few with Multi-Attach) as a raw disk | Boot volumes, databases on EC2, low-latency transactional I/O |

On cost per GB, S3 is usually the cheapest of the three, EBS sits in the middle, and the file services cost the most at their standard tiers. Price also depends on how you pay. You pay for S3 and EFS for the data you actually store. You pay for EBS, and for most FSx file systems, for the **capacity you provision**, whether you fill it or not. A 2 TiB EBS volume holding 300 GiB of data still bills for 2 TiB. That is why "determine the correct storage size" matters. Right-size provisioned volumes, and prefer elastic services when you cannot predict growth.

### Choosing among the file services

| Need | Best fit |
|---|---|
| Linux clients, NFS, elastic size, no capacity planning | **Amazon EFS** |
| Windows clients, SMB, Active Directory integration, DFS namespaces | **Amazon FSx for Windows File Server** |
| High-performance computing or ML scratch space, often linked to an S3 bucket | **Amazon FSx for Lustre** |
| Multiprotocol (NFS and SMB), NetApp features such as SnapMirror, deduplication and compression | **Amazon FSx for NetApp ONTAP** |
| Migrating ZFS workloads, snapshots and clones with very low latency | **Amazon FSx for OpenZFS** |

EFS has its own cost levers. The **EFS Standard**, **EFS Infrequent Access (IA)** and **EFS Archive** storage classes, together with lifecycle management, move files that have not been read for a set number of days to a cheaper class. You can also move them back on first access. **One Zone** file systems cost less than Regional (multi-AZ) ones when the data can be recreated or is not critical.

## EBS volume types

| Volume | Media | Best for | Cost notes |
|---|---|---|---|
| **gp3** | SSD | Most workloads, boot volumes | Baseline 3,000 IOPS and 125 MiB/s included at any size. You add IOPS and throughput separately from capacity. Cheaper per GB than gp2. |
| **gp2** | SSD | Legacy default | IOPS tied to size (3 IOPS per GiB, with burst for small volumes). You often over-provision capacity just to get IOPS. |
| **io2 Block Express / io1** | SSD | Sustained high IOPS, critical databases, Multi-Attach | You pay for every provisioned IOPS. Use only when gp3 cannot meet the requirement. |
| **st1** | HDD | Large sequential reads and writes: log processing, data warehouses, big data | Low cost per GB, throughput-oriented. Cannot be a boot volume. |
| **sc1** | HDD | Cold, rarely accessed sequential data | Lowest EBS cost per GB. Cannot be a boot volume. |

Two common exam patterns:
- A gp2 volume was enlarged only to get more IOPS. **Migrate to gp3** and provision IOPS directly. Elastic Volumes lets you change the type with the volume still in use.
- A workload streams large files sequentially and is throughput-bound, not IOPS-bound. **st1** beats an SSD on cost.

EBS volumes do not grow by themselves. If the scenario needs storage that scales without intervention, choose EFS or S3, or use **RDS storage autoscaling** for databases. Storage auto scaling is needed when growth is unpredictable and running out of space would cause an outage. When growth is steady and predictable, scheduled right-sizing is cheaper.

## Amazon S3 storage classes

| Class | Access pattern | Minimum storage duration | Retrieval |
|---|---|---|---|
| **S3 Standard** | Frequent | None | Milliseconds, no retrieval fee |
| **S3 Intelligent-Tiering** | Unknown or changing | None | Milliseconds for the automatic tiers. Small monthly monitoring fee per object, no retrieval fees. |
| **S3 Standard-IA** | Infrequent but needs fast access | 30 days | Milliseconds, per-GB retrieval fee |
| **S3 One Zone-IA** | Infrequent, re-creatable, one AZ is acceptable | 30 days | Milliseconds, per-GB retrieval fee |
| **S3 Glacier Instant Retrieval** | About once a quarter, needs millisecond access | 90 days | Milliseconds, higher retrieval fee |
| **S3 Glacier Flexible Retrieval** | Archive, can wait minutes to hours | 90 days | Expedited (minutes), Standard (hours), Bulk (cheapest, longer) |
| **S3 Glacier Deep Archive** | Long-term compliance archive | 180 days | Standard within about 12 hours, Bulk within about 48 hours |
| **S3 Express One Zone** | Latency-sensitive, very high request rates | None | Single-digit milliseconds, directory buckets in one AZ |

Points that decide many questions:
- **Minimum duration charges.** If you delete or transition an object out of Standard-IA after 10 days, you are still billed for 30. Do not lifecycle short-lived data into IA or Glacier classes.
- **Minimum billable object size.** The IA classes bill each object as at least 128 KB. Millions of tiny objects can cost more in IA than in Standard. Intelligent-Tiering does not monitor or move objects smaller than 128 KB. It keeps them in the frequent tier and does not charge the monitoring fee for them.
- **Unknown access patterns: Intelligent-Tiering.** It moves objects between Frequent, Infrequent and Archive Instant Access tiers automatically. You can also opt in to the asynchronous Archive Access and Deep Archive Access tiers. There are no retrieval charges, which makes it the safe default when nobody can predict reads.
- **Known access patterns: lifecycle rules.** A lifecycle transition to a cheaper class costs less than paying Intelligent-Tiering's monitoring fee forever.

## Managing S3 object lifecycles

A lifecycle configuration has **transition actions**, which move objects to another class after N days, and **expiration actions**, which delete objects. You can scope rules by prefix, tag or object size. Useful rule types:

- Transition current versions, for example Standard → Standard-IA at 30 days → Glacier Flexible Retrieval at 90 days → Deep Archive at 365 days.
- Expire objects after the retention period ends, for example delete logs after 7 years.
- **Noncurrent version expiration.** On a versioned bucket, old versions keep billing until you delete them. Without this rule, versioning silently doubles storage.
- **Abort incomplete multipart uploads** after a few days, so you do not pay for orphaned parts.
- Clean up expired delete markers.

```json
{
  "Rules": [{
    "ID": "logs-tiering",
    "Filter": { "Prefix": "logs/" },
    "Status": "Enabled",
    "Transitions": [
      { "Days": 30,  "StorageClass": "STANDARD_IA" },
      { "Days": 90,  "StorageClass": "GLACIER" },
      { "Days": 365, "StorageClass": "DEEP_ARCHIVE" }
    ],
    "Expiration": { "Days": 2555 },
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
  }]
}
```

Use **S3 Storage Lens** and **S3 Storage Class Analysis** to find out how data is actually accessed before you write transition rules.

## Access options that shift cost: Requester Pays

Normally the bucket owner pays for storage, requests and data transfer out. With **Requester Pays** enabled, the **requester** pays for requests and data transfer, and the owner still pays for storage. Requesters must be authenticated AWS principals and must acknowledge the charge (for example, the `x-amz-request-payer` header). Anonymous access does not work with Requester Pays. It fits a research institute that shares a large public data set and does not want to fund everyone's downloads.

Other access-related savings: **gateway VPC endpoints for S3** remove NAT gateway processing charges for traffic from private subnets. **CloudFront** in front of S3 reduces repeated reads from the bucket.

## Upload strategy: batch versus individual

S3 charges for each PUT, COPY, POST and LIST request. Uploading 100 million 2 KB sensor readings one at a time produces 100 million PUT charges, and those objects are later expensive to tier and to scan. Batching records into larger objects, for example by buffering through Amazon Data Firehose and writing compressed Parquet files every few minutes, cuts request charges, makes lifecycle transitions worthwhile and speeds up Athena queries. For large single files, use **multipart upload**, which is recommended for objects over about 100 MB. Pair it with the abort-incomplete lifecycle rule.

## Hybrid storage and data migration

| Requirement | Service |
|---|---|
| Move or sync large data sets online from NFS/SMB/HDFS/object storage to S3, EFS or FSx, on a schedule, with integrity checks | **AWS DataSync** |
| Partners must keep sending files over SFTP, FTPS, FTP or AS2, landing in S3 or EFS | **AWS Transfer Family** |
| On-premises applications need ongoing local access to cloud-backed storage | **AWS Storage Gateway**: S3 File Gateway (NFS/SMB to S3), Volume Gateway (iSCSI block, cached or stored), Tape Gateway (virtual tapes for existing backup software, archived to Glacier Flexible Retrieval or Deep Archive) |
| Huge data set, slow or expensive link, or no network | Offline transfer with an **AWS Snowball Edge** device if you are an existing Snowball customer (closed to new customers since 7 November 2025), or **AWS Data Transfer Terminal**, where you bring your own devices to an AWS location for high-speed upload. |
| Ongoing transfer over a fast private link | DataSync over **AWS Direct Connect** |

**Lowest-cost transfer.** Data transfer **into** AWS over the internet has no AWS data transfer charge. The cheapest method is usually to use the existing internet connection with DataSync, or S3 multipart uploads, if the time window allows. Work out the arithmetic. 100 TB over a 1 Gbps link that you can use at about 80 percent takes roughly 12 days. If the deadline is shorter, or the link is shared with production, an offline device or a temporary bandwidth increase wins. Buying Direct Connect for a one-time migration is rarely the cheapest choice. **S3 Transfer Acceleration** speeds up long-distance uploads over the internet, but it adds a per-GB charge. It improves speed, not cost.

## Backup and archival strategies

- **AWS Backup** centralizes backup plans (frequency, retention, cold-storage transition, cross-Region and cross-account copy) across EBS, EC2, RDS, Aurora, DynamoDB, EFS, FSx, S3 and more. **AWS Backup Vault Lock** makes the backups immutable for compliance.
- **Amazon Data Lifecycle Manager** automates EBS snapshot and AMI creation and deletion.
- **EBS snapshots** are incremental. Old snapshots you rarely restore can move to the **EBS Snapshots Archive** tier. It is much cheaper, but it has a 90-day minimum, and restores take hours to days.
- **Long-term archives** that are almost never read and can wait 12 to 48 hours go to **S3 Glacier Deep Archive**. If the data must be readable within milliseconds a few times a year, choose **Glacier Instant Retrieval**.
- **S3 Object Lock** (governance or compliance mode) enforces write-once-read-many retention.

Match the backup frequency and retention to the stated RPO and compliance period. Retaining daily backups for ten years "just in case" is a cost smell.

## Cost management tools and features

These apply across all of Domain 4. They show up here because storage is often the first line item people investigate.

| Tool or feature | Use it to |
|---|---|
| **Cost allocation tags** | Attribute spend to projects, teams or environments. User-defined tags must be **activated** in the Billing console of the management (payer) account before they appear in cost reports. They are not retroactive. |
| **AWS Organizations consolidated billing** | One bill for many accounts. Usage is pooled for volume tiers (for example, S3 storage pricing tiers), and Reserved Instance and Savings Plans discounts are shared. |
| **AWS Cost Explorer** | Visualize and filter historical spend, forecast future spend, and see RI and Savings Plans recommendations |
| **AWS Budgets** | Set cost, usage, RI or Savings Plans coverage thresholds that send alerts and can trigger **budget actions** (for example, apply an SCP or IAM policy, or stop instances) |
| **AWS Cost and Usage Report / Data Exports (CUR 2.0)** | The most detailed line-item billing data, delivered to S3 for analysis with Athena, AWS Quick Sight (formerly Amazon QuickSight) or third-party tools |
| **AWS Cost Anomaly Detection** | Machine-learning alerts on unusual spend |

## Exam tips

- "Unknown or unpredictable access pattern" points to S3 Intelligent-Tiering. "Accessed rarely but must be available in milliseconds" points to Glacier Instant Retrieval or Standard-IA. "Can wait 12+ hours" points to Deep Archive.
- Watch for minimum storage durations and the 128 KB minimum billable size. Short-lived or tiny objects should not go to IA or Glacier classes.
- gp2 → gp3 is the classic EBS saving. st1 and sc1 cannot be boot volumes.
- Requester Pays shifts request and transfer costs, not storage costs, and it requires authenticated requesters.
- DataSync migrates and syncs data. Storage Gateway gives on-premises applications ongoing access. Transfer Family keeps SFTP/FTPS partners working.
- On versioned buckets, a lifecycle rule for noncurrent versions is often the missing piece in a "storage costs keep rising" scenario.
