A storage account is the container for Azure blobs, files, queues, and tables. Several decisions are made when you create it, and some of them, such as the performance tier and infrastructure encryption, cannot be changed later. This lesson covers choosing account settings, picking a redundancy option, replicating blobs between accounts, controlling encryption keys, and moving data with Azure Storage Explorer and AzCopy.

## Creating and configuring storage accounts

**Account types**

| Type | Performance | Services | Typical use |
|---|---|---|---|
| **Standard general-purpose v2** | Standard (HDD-backed) | Blob, Data Lake, Files, Queues, Tables | The default for almost everything |
| **Premium block blobs** | Premium (SSD) | Block and append blobs | High transaction rates, small objects, low latency |
| **Premium file shares** | Premium (SSD) | Azure Files only | Enterprise SMB/NFS shares, databases on file shares |
| **Premium page blobs** | Premium (SSD) | Page blobs | Specialized page-blob workloads |

Older types (general-purpose v1, legacy Blob storage) should be upgraded to general-purpose v2.

**Naming**: 3 to 24 characters, lowercase letters and numbers only, globally unique because it becomes part of the endpoint (`https://stdata01.blob.core.windows.net`).

Settings on the **Advanced** and other tabs worth knowing:

- **Require secure transfer** (HTTPS only) and **minimum TLS version** (TLS 1.2 is the floor at the time of writing).
- **Allow blob anonymous access**: off by default for new accounts; when off, no container can be made public.
- **Allow storage account key access**: whether Shared Key authorization is permitted.
- **Hierarchical namespace**: turns the account into Azure Data Lake Storage. It can be enabled on an existing account through an upgrade, but it changes which features are available.
- **Default access tier** for blobs: **Hot**, **Cool**, or **Cold** (**Archive** can only be set per blob). Archive is offline; a blob must be rehydrated before it can be read.
- **Data protection**: soft delete for blobs, containers, and file shares; versioning; change feed; point-in-time restore.

**Lifecycle management** policies move blobs between tiers or delete them based on age or last access, for example "move to Cool after 30 days, Archive after 180, delete after 7 years".

Create an account with the CLI:

```bash
az storage account create -g rg-data -n stdata01 -l eastus2 \
  --kind StorageV2 --sku Standard_ZRS --access-tier Hot \
  --min-tls-version TLS1_2 --allow-blob-public-access false --https-only true
```

The same account in Bicep:

```bicep
resource st 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'stdata01'
  location: 'eastus2'
  kind: 'StorageV2'
  sku: { name: 'Standard_ZRS' }
  properties: {
    accessTier: 'Hot'
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
    supportsHttpsTrafficOnly: true
  }
}
```

## Azure Storage redundancy

Azure always keeps multiple copies of your data. The redundancy setting decides where those copies live.

| Option | Copies | Protects against | Readable secondary? |
|---|---|---|---|
| **LRS** (locally redundant) | 3 in one datacenter | Disk and rack failures | No |
| **ZRS** (zone-redundant) | 3 across availability zones in one region | Loss of a whole datacenter/zone | No |
| **GRS** (geo-redundant) | LRS in primary + LRS in paired secondary region | Regional outage | No (until failover) |
| **RA-GRS** | Same as GRS | Regional outage | Yes, at `<name>-secondary` endpoint |
| **GZRS** (geo-zone-redundant) | ZRS in primary + LRS in secondary | Zone and regional outage | No (until failover) |
| **RA-GZRS** | Same as GZRS | Zone and regional outage | Yes |

Points to remember:

- Replication to the secondary region is **asynchronous**, so a failover can lose recent writes. The account's **Last Sync Time** shows how far behind the secondary is.
- **Premium** accounts support only **LRS** and **ZRS**.
- Geo options require a region that has a paired or designated secondary region; ZRS options require a region with availability zones.
- **Failover**: with GRS or GZRS you can initiate a **customer-managed failover** (unplanned) when the primary is down, or a **planned failover** for testing and maintenance that swaps primary and secondary without data loss. After an unplanned failover the account becomes LRS in the new primary until you reconfigure geo-redundancy.
- **Changing redundancy**: switching between LRS, GRS, and RA-GRS is a simple setting change. Adding or removing zone redundancy (for example LRS to ZRS) is done with a **conversion** requested in the portal under **Redundancy**, or by manual migration (copying data to a new account). Some conversions are not supported for every feature combination, so check before planning.

```bash
az storage account update -g rg-data -n stdata01 --sku Standard_RAGRS
```

## Object replication

**Object replication** asynchronously copies **block blobs** from a container in a source account to a container in a destination account. Uses include keeping a copy in another region close to readers, feeding a separate account for analytics, or meeting data distribution rules.

Requirements and behavior:

- **Blob versioning** must be enabled on **both** source and destination accounts.
- **Change feed** must be enabled on the **source** account.
- You create a **replication policy** on the destination, then on the source, containing one or more **rules**, each mapping a source container to a destination container, optionally filtered by blob name prefix and limited to new blobs or including existing ones.
- Destination containers become read-only for replicated blobs while the policy exists.
- Only block blobs are replicated. Blobs in the **Archive** tier are not replicated, and accounts with a hierarchical namespace are not supported at the time of writing.
- Source and destination can be in different regions, resource groups, and subscriptions. Cross-tenant replication is blocked by default (the `allowCrossTenantReplication` property).
- Replication is not a backup; deletes of the current version propagate.

Portal path: **Source account > Data management > Object replication > Create replication rules**.

```bash
az storage account blob-service-properties update -g rg-src -n stsrc01 \
  --enable-versioning true --enable-change-feed true
az storage account blob-service-properties update -g rg-dst -n stdst01 \
  --enable-versioning true
az storage account or-policy create -g rg-dst -n stdst01 \
  --source-account stsrc01 --destination-account stdst01 \
  --source-container images --destination-container images-copy \
  --min-creation-time '2026-01-01T00:00:00Z'
```

This creates the policy on the destination account. You then create the policy on the source account with the policy ID and rule IDs returned by the destination (for example by passing the downloaded policy JSON with `--policy`); replication starts only when both sides have the same policy ID.

## Storage account encryption

All data written to Azure Storage is encrypted at rest automatically with **256-bit AES** (Storage Service Encryption). You cannot turn it off. What you choose is who manages the keys.

| Option | Who controls the key | Notes |
|---|---|---|
| **Microsoft-managed keys** | Microsoft | Default; no setup |
| **Customer-managed keys (CMK)** | You, in **Azure Key Vault** or **Key Vault Managed HSM** | You control rotation and can revoke access; applies to blobs and files (queues and tables optionally) |
| **Customer-provided keys** | The client, per request | Supplied on each Blob storage read/write call |

Configuring customer-managed keys:

1. Create or use a Key Vault with **soft delete** and **purge protection** enabled (both are required).
2. Create an RSA key (or let it auto-rotate with a key rotation policy).
3. Give the storage account a **managed identity** (system-assigned or user-assigned).
4. Grant that identity the **Key Vault Crypto Service Encryption User** role on the key or vault (or equivalent access policy permissions: get, wrap key, unwrap key).
5. In **Storage account > Security + networking > Encryption**, choose customer-managed keys, select the vault and key, and choose automatic or manual key version updates.

If the key is disabled or access is removed, the data becomes inaccessible until access is restored, which is the point of customer control but also a risk.

Other encryption options:

- **Infrastructure encryption** adds a second layer of AES-256 at the infrastructure level with a separate key. For the whole account it must be chosen **when the account is created** and cannot be enabled later. An individual encryption scope can also require infrastructure encryption, set when the scope is created.
- **Encryption scopes** let different containers or blobs in one account use different keys, useful for multi-tenant data.
- Data in transit is protected by requiring HTTPS and a minimum TLS version.

## Azure Storage Explorer and AzCopy

**Azure Storage Explorer** is a free desktop app for Windows, macOS, and Linux. It lets you browse and manage blobs, files, queues, tables, and disks, upload and download data, set access tiers, generate SAS tokens, manage soft-deleted blobs, and edit ACLs on Data Lake storage. You can connect by signing in with Entra ID, with an account name and key, a connection string, or a SAS URL. It uses AzCopy under the hood for transfers. Note that the Storage browser in the Azure portal now covers many of the same tasks without installing anything.

**AzCopy** (version 10) is a command-line tool for high-performance copying. It is a single executable with no installation.

```bash
# Sign in with Entra ID (needs a Storage Blob Data role)
azcopy login

# Upload a local folder to a container
azcopy copy "C:\exports\*" "https://stdata01.blob.core.windows.net/exports" --recursive

# Copy between accounts server-to-server, using a SAS on each side
azcopy copy "https://stsrc01.blob.core.windows.net/images?<SAS>" \
  "https://stdst01.blob.core.windows.net/images?<SAS>" --recursive

# Make destination match source (only changed files are copied)
azcopy sync "C:\site" "https://stdata01.blob.core.windows.net/\$web" --delete-destination true

# Create a container, list contents, check jobs
azcopy make "https://stdata01.blob.core.windows.net/newcontainer"
azcopy list "https://stdata01.blob.core.windows.net/exports"
azcopy jobs list
```

AzCopy authenticates with **Entra ID** (`azcopy login`, or a managed identity or service principal) or with a **SAS token** appended to the URL. It does not accept account keys directly for Blob storage. Copies between storage accounts run server-to-server, so data does not pass through your machine. Failed jobs can be resumed with `azcopy jobs resume`.

For offline transfers of very large datasets, Azure Data Box is the alternative to network copy.

## Exam tips

- Premium storage supports only **LRS and ZRS**; geo-redundancy needs Standard.
- Readable secondary requires **RA-GRS** or **RA-GZRS**; plain GRS is readable only after failover.
- Object replication needs **versioning on both** accounts and **change feed on the source**; Archive-tier blobs are not replicated.
- Customer-managed keys need a Key Vault with **purge protection and soft delete** and a **managed identity** for the storage account.
- **Infrastructure encryption** is creation-time only.
- AzCopy authorizes with **Entra ID or SAS**, not with an account key, for blobs; `azcopy sync` copies only differences.
