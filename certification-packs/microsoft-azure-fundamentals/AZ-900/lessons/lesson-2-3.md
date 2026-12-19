Azure Storage holds files, objects, messages, and structured data for almost every workload in Azure. For AZ-900 you need to know which storage service fits which data, how access tiers trade storage cost against access cost, how redundancy options protect data, which storage account type to choose, and which tools move data into Azure, from a single file to an entire datacenter.

## Azure Storage services

All of these live inside a **storage account**, which provides a unique namespace for your data.

| Service | What it stores | Typical use |
|---|---|---|
| **Azure Blobs** | Massive amounts of unstructured data (objects) such as images, videos, backups, logs | Serving files to browsers, backups, data lakes (with Data Lake Storage) |
| **Azure Files** | Fully managed file shares accessible over SMB or NFS | Replacing or supplementing on-premises file servers; "lift-and-shift" apps that expect a file share |
| **Azure Queues** | Large numbers of messages | Decoupling application components; work queues |
| **Azure Tables** | NoSQL key-attribute data, schemaless | Simple structured data such as user profiles or device info |
| **Azure Disks** | Block-level volumes for Azure VMs (managed disks) | OS and data disks for virtual machines |

Blobs are reachable over HTTP or HTTPS from anywhere, through REST APIs, the Azure CLI, PowerShell, and client libraries. Azure Files shares can be mounted at the same time by cloud and on-premises machines.

## Storage account options and types

When you create a storage account, you choose a performance level and account type:

| Account type | Supported services | Notes |
|---|---|---|
| **Standard general-purpose v2** | Blobs (including Data Lake Storage), Queues, Tables, Files | The recommended default for most scenarios |
| **Premium block blobs** | Block blobs and append blobs | SSD-backed; high transaction rates or low latency |
| **Premium file shares** | Azure Files | SSD-backed file shares for enterprise or high-performance apps |
| **Premium page blobs** | Page blobs | Specialized high-performance page blob use |

Standard accounts use hard disk-based storage and support all redundancy options. Premium accounts use solid-state drives and support a narrower set of redundancy options (LRS and, in some cases, ZRS).

Storage account names must be **globally unique** across Azure, 3 to 24 characters, and use only lowercase letters and numbers, because the name becomes part of each service endpoint:

```text
https://contosodata01.blob.core.windows.net
https://contosodata01.file.core.windows.net
https://contosodata01.queue.core.windows.net
https://contosodata01.table.core.windows.net
```

## Access tiers for blob storage

Blob data is accessed at very different rates. Access tiers let you pay less to store data you rarely read, in exchange for higher costs when you do read it.

| Tier | Best for | Minimum retention | Access |
|---|---|---|---|
| **Hot** | Frequently accessed data, such as active website images | None | Immediate; highest storage cost, lowest access cost |
| **Cool** | Infrequently accessed data kept at least 30 days, such as short-term backups | 30 days | Immediate; lower storage cost, higher access cost |
| **Cold** | Rarely accessed data kept at least 90 days | 90 days | Immediate; lower storage cost still |
| **Archive** | Data rarely, if ever, read and kept at least 180 days, such as long-term compliance records | 180 days | **Offline**; the blob must be **rehydrated** to an online tier first, which can take hours |

Key points:

- Hot, Cool, and Cold are **online** tiers. Archive is **offline**.
- You can set a default tier at the account level (an online tier), and set any tier, including Archive, on individual blobs.
- Deleting or moving data out of Cool, Cold, or Archive before its minimum period ends incurs an early deletion charge.
- **Lifecycle management** policies can move blobs to cooler tiers automatically as they age.

## Redundancy options

Azure Storage always keeps multiple copies of your data. You choose how widely those copies are spread.

**In the primary region:**

- **Locally redundant storage (LRS)**: three copies within a **single datacenter** in the primary region. Lowest cost; protects against drive and server failures but not against a datacenter-level disaster.
- **Zone-redundant storage (ZRS)**: three copies spread across **three availability zones** in the primary region. Data stays accessible if one zone goes down.

**Also in a secondary region (the paired region):**

- **Geo-redundant storage (GRS)**: LRS in the primary region, plus an asynchronous copy to the secondary region, where it is also stored with LRS. Six copies in total.
- **Geo-zone-redundant storage (GZRS)**: ZRS in the primary region, plus an asynchronous copy to the secondary region stored with LRS. Combines zone resilience with regional disaster protection.

By default, data in the secondary region is **not readable** unless a failover occurs. If you need to read from the secondary at any time, use **read-access** variants: **RA-GRS** or **RA-GZRS**.

| Option | Copies spread across | Survives zone outage | Survives region outage | Read from secondary anytime |
|---|---|---|---|---|
| LRS | One datacenter | No | No | No |
| ZRS | Three zones | Yes | No | No |
| GRS | One datacenter + secondary region | No (primary) | Yes | No |
| RA-GRS | Same as GRS | No (primary) | Yes | Yes |
| GZRS | Three zones + secondary region | Yes | Yes | No |
| RA-GZRS | Same as GZRS | Yes | Yes | Yes |

Because replication to the secondary region is asynchronous, a regional failover can lose the most recent writes that had not yet replicated.

## Moving files

| Tool | What it is | Best for |
|---|---|---|
| **AzCopy** | A command-line utility | Scripted or one-time copies of blobs or files to, from, or between storage accounts; can also synchronize in one direction |
| **Azure Storage Explorer** | A free desktop app (Windows, macOS, Linux) with a graphical interface; uses AzCopy behind the scenes | Browsing, uploading, downloading, and managing storage without the command line |
| **Azure File Sync** | A service plus an agent installed on Windows Server | Keeping on-premises Windows file servers synchronized with Azure Files, with cloud tiering to keep only frequently used files on local disk |

```bash
azcopy copy "C:\reports\*" "https://contosodata01.blob.core.windows.net/reports?<SAS-token>" --recursive
```

Azure File Sync effectively turns a Windows Server into a local cache of an Azure file share. You can use any protocol available on Windows Server (SMB, NFS, FTPS), have as many caches as you need around the world, and replace a failed local server by installing the agent on a new one and syncing.

## Migration options

### Azure Migrate

**Azure Migrate** is a central hub for migrating to Azure. (Microsoft's newest documentation brands it **Azure Catalyst, formerly Azure Migrate**; the AZ-900 skills outline still uses the name Azure Migrate.) It provides a single place to discover on-premises servers, assess them for readiness, size, and estimated cost, and then migrate them. It brings together tools such as:

- **Discovery and assessment** for servers, databases, and web apps.
- **Migration and modernization** for moving servers to Azure VMs.
- **Database assessment** of SQL Server instances, and **Azure Database Migration Service** for moving databases. (The older standalone Data Migration Assistant was retired in July 2025.)
- **Web app migration** assessment and tooling for moving web apps to App Service.
- Integration with **Azure Data Box** for offline data transfer.
- Integration with third-party ISV tools.

### Azure Data Box

**Azure Data Box** is a physical, ruggedized storage device that Microsoft ships to you. You copy data onto it, ship it back, and Microsoft uploads the data into your storage account. It is designed for transferring very large amounts of data (tens of terabytes and more) when network bandwidth is limited, slow, or expensive. The device is encrypted, and after upload the disks are securely wiped following NIST guidance.

Use cases:

- **One-time bulk migration** of large data sets, such as media libraries or archives, into Azure.
- **Initial bulk transfer** followed by incremental transfers over the network.
- Moving data from remote sites with little or no connectivity.
- **Exporting** data from Azure to on-premises, for example for disaster recovery or to meet compliance requirements.

## Exam tips

- Archive is the only offline tier; reading archived data requires rehydration, which can take hours.
- Minimum retention: Cool 30 days, Cold 90 days, Archive 180 days.
- LRS = one datacenter, ZRS = three zones, GRS/GZRS add a copy in the secondary region. Add "RA-" for read access to the secondary.
- Need SMB file shares in the cloud? Azure Files. Need to keep a Windows file server in sync with the cloud? Azure File Sync.
- AzCopy is command-line; Storage Explorer is graphical. Both copy data; neither keeps an on-premises server continuously synced.
- Too much data for the network? Azure Data Box. Planning and assessing a whole-server migration? Azure Migrate.
