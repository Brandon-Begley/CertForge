Azure Files and Azure Blob Storage both live inside a storage account, but they solve different problems. Azure Files gives you managed file shares that servers and users mount over SMB or NFS, much like a traditional file server. Blob Storage holds unstructured objects (images, backups, logs, data lake files) reached over HTTPS. As an administrator you create shares and containers, pick the right cost tier, and switch on the data protection features that let you recover from accidental deletes and overwrites. This lesson walks through each of those tasks.

## Creating and configuring an Azure Files share

A file share is created inside a storage account. The account type decides what you can do:

| Account type | Media | Protocols | Notes |
|---|---|---|---|
| Standard general-purpose v2 | HDD-backed | SMB (and REST) | Share-level tiers: transaction optimized, hot, cool |
| Premium FileStorage | SSD | SMB or NFS 4.1 | Low latency; NFS shares require premium |

Newer accounts can also use the provisioned v2 billing model, where you set storage, IOPS, and throughput independently instead of paying per transaction. Check what is offered in your region when you create the account.

Create a share with the CLI (the `share-rm` commands go through the Azure Resource Manager control plane, so they work with your Microsoft Entra sign-in):

```bash
az storage share-rm create \
  --resource-group rg-files \
  --storage-account stcontosofiles01 \
  --name finance \
  --quota 1024 \
  --access-tier Hot
```

The **quota** is the maximum size of the share in GiB. Standard shares can grow to 100 TiB when large file shares are enabled on the account.

Things to configure after creation:

- **Access tier** (standard shares): transaction optimized for busy shares, hot for general-purpose shares, cool for archive-style shares that are rarely read. You can change the tier later; the change can generate transaction charges because data is moved.
- **Identity-based access** for SMB: on-premises AD DS, Microsoft Entra Domain Services, or Microsoft Entra Kerberos for hybrid or cloud-only identities. Share-level permissions are granted with Azure RBAC roles such as *Storage File Data SMB Share Contributor*; file and folder permissions use Windows ACLs.
- **Networking**: SMB uses TCP 445, which many ISPs block. Clients on-premises usually reach shares over VPN/ExpressRoute or through Azure File Sync on a local server.

To mount from Windows, the portal's **Connect** button generates a PowerShell script that tests port 445 and maps a drive letter.

## Creating and configuring a Blob container

Blobs live in containers. A container name must be lowercase, 3–63 characters, letters, numbers, and hyphens.

```bash
az storage container create \
  --account-name stcontosodata01 \
  --name invoices \
  --auth-mode login
```

Each container has an **anonymous access level**:

| Level | Effect |
|---|---|
| Private | No anonymous access (default) |
| Blob | Anyone with the URL can read individual blobs, but cannot list |
| Container | Anyone can read blobs and list the container contents |

The container setting only takes effect if the storage account setting **Allow Blob anonymous access** is enabled. It is disabled by default on new accounts, and leaving it disabled is the safer choice. Prefer Microsoft Entra authorization (RBAC roles like *Storage Blob Data Reader*) or SAS tokens for controlled sharing.

Blob types: **block blobs** for most files, **append blobs** for logs that only grow, and **page blobs** for random read/write workloads such as unmanaged VHDs.

## Configuring storage tiers

Block blobs in general-purpose v2 accounts can sit in one of four access tiers:

| Tier | Online? | Minimum retention | Use case |
|---|---|---|---|
| Hot | Yes | None | Frequently accessed data |
| Cool | Yes | 30 days | Infrequent access, still needs instant reads |
| Cold | Yes | 90 days | Rarely accessed, must still be readable immediately |
| Archive | No (offline) | 180 days | Long-term retention, can wait hours to read |

Moving to a cooler tier lowers storage cost but raises access cost. Deleting or moving a blob out of Cool, Cold, or Archive before its minimum period triggers an **early deletion charge** for the remaining days.

The storage account has a **default access tier** that applies to blobs without an explicitly set tier. Archive can never be the account default; it is always set per blob.

```bash
# Move a blob to Archive
az storage blob set-tier --account-name stcontosodata01 \
  --container-name invoices --name 2019/report.pdf \
  --tier Archive --auth-mode login

# Rehydrate it back to Hot with high priority
az storage blob set-tier --account-name stcontosodata01 \
  --container-name invoices --name 2019/report.pdf \
  --tier Hot --rehydrate-priority High --auth-mode login
```

An archived blob cannot be read until it is **rehydrated**, either by changing its tier or by copying it to a new blob in an online tier. Standard priority rehydration can take up to 15 hours; high priority is usually much faster for smaller objects but costs more.

## Soft delete for blobs and containers

Soft delete keeps deleted data for a retention period you choose (1 to 365 days) so it can be restored.

- **Blob soft delete** protects individual blobs and snapshots from deletion and, when versioning is off, from overwrites (a soft-deleted snapshot is created).
- **Container soft delete** protects an entire container. Restoring a container brings back its blobs as they were at deletion.

Turn both on at the account's blob service level:

```bash
az storage account blob-service-properties update \
  --resource-group rg-data --account-name stcontosodata01 \
  --enable-delete-retention true --delete-retention-days 14 \
  --enable-container-delete-retention true --container-delete-retention-days 14
```

To restore, use **Show deleted blobs** in the portal and choose **Undelete**, or call `az storage blob undelete`. Restoring a container is done from the container list with **Show deleted containers**.

Soft delete does not protect against deleting the whole storage account. For that, add a `CanNotDelete` resource lock on the account.

## Snapshots and soft delete for Azure Files

Azure Files has two complementary protections.

**Share snapshots** are read-only, point-in-time copies of an entire share. They are incremental, so only changed data consumes extra space, and a share can hold up to 200 of them. Windows users can open a file's **Previous Versions** tab to restore from a snapshot.

```bash
az storage share snapshot --name finance --account-name stcontosofiles01
```

Azure Backup for Azure Files (configured from a Recovery Services vault) schedules these snapshots and manages retention for you.

**Share soft delete** protects against deleting the whole share. When a share is deleted it moves to a soft-deleted state for the retention period (1 to 365 days) and can be undeleted with its snapshots. It is enabled by default with a 7-day retention on new accounts.

```bash
az storage account file-service-properties update \
  --resource-group rg-files --account-name stcontosofiles01 \
  --enable-delete-retention true --delete-retention-days 30
```

Note the difference: share soft delete works at the **share** level. It does not recover an individual file a user deleted yesterday; a snapshot does that.

## Blob lifecycle management

Lifecycle management is a rule-based policy that tiers or deletes blobs automatically. It is available in general-purpose v2, Blob Storage, and premium block blob accounts. Each rule has **filters** (blob types, prefixes, blob index tags) and **actions** for the base blob, snapshots, and versions.

```json
{
  "rules": [
    {
      "enabled": true,
      "name": "age-out-logs",
      "type": "Lifecycle",
      "definition": {
        "filters": { "blobTypes": [ "blockBlob" ], "prefixMatch": [ "logs/" ] },
        "actions": {
          "baseBlob": {
            "tierToCool":   { "daysAfterModificationGreaterThan": 30 },
            "tierToArchive":{ "daysAfterModificationGreaterThan": 180 },
            "delete":       { "daysAfterModificationGreaterThan": 2555 }
          },
          "version": { "delete": { "daysAfterCreationGreaterThan": 90 } }
        }
      }
    }
  ]
}
```

```bash
az storage account management-policy create \
  --account-name stcontosodata01 --resource-group rg-data --policy @policy.json
```

Points to remember:

- `prefixMatch` starts with the container name (`logs/` means the `logs` container, or `logs/app1/` for a virtual folder).
- Conditions include days since modification, creation, last access, and last tier change. Using `daysAfterLastAccessTimeGreaterThan` requires **last access time tracking** to be enabled on the account. With it, you can also use `enableAutoTierToHotFromCool` to move a blob back to Hot when it is read.
- The policy engine runs about once a day, so new or changed rules can take up to 24 hours to act.
- If a blob matches several actions on the same day, the cheapest outcome wins (delete beats archive, archive beats cool).

## Blob versioning

With versioning on, every write or delete automatically keeps the previous state as a read-only **version** identified by a timestamp version ID. The current state is the **current version**. You can promote an older version back to current by copying it over the base blob.

```bash
az storage account blob-service-properties update \
  --resource-group rg-data --account-name stcontosodata01 \
  --enable-versioning true
```

Versioning and soft delete work together: versioning handles overwrites, soft delete protects the versions themselves from being deleted. Versioning is also a prerequisite for **point-in-time restore** (which additionally needs change feed and blob soft delete) and for **object replication** (required on both source and destination accounts). Every version is billed for the data that differs, so pair versioning with a lifecycle rule that deletes old versions.

## Exam tips

- Anonymous container access does nothing if **Allow Blob anonymous access** is disabled on the storage account. Check both settings.
- Archive is offline. A question asking for a blob that must be readable immediately but is almost never accessed points to Cold (or Cool), not Archive.
- Share soft delete restores deleted **shares**; recovering an individual file needs a share snapshot or Azure Backup.
- Last-access-time lifecycle conditions only work after access tracking is enabled on the account.
- Point-in-time restore needs versioning, change feed, and blob soft delete together; object replication needs versioning on both accounts.
- NFS file shares require a premium (SSD) FileStorage account.
