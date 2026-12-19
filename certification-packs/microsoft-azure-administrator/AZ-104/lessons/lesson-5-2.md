Backups protect you from deletion, corruption and ransomware; disaster recovery keeps a workload running when a whole region has trouble. In Azure, **Azure Backup** handles the first and **Azure Site Recovery** handles the second. Both are managed through vaults. This lesson covers the two vault types, backup policies, backup and restore operations, Site Recovery setup and failover, and the reports and alerts that tell you whether protection is actually working.

## Two kinds of vault

| | Recovery Services vault | Backup vault |
|---|---|---|
| Azure VMs | Yes | No |
| SQL Server and SAP HANA in Azure VMs | Yes | No |
| Azure Files (file shares) | Yes | No |
| On-premises files and folders (MARS agent), MABS/DPM | Yes | No |
| Azure Site Recovery | Yes | No |
| Azure Managed Disks | No | Yes |
| Azure Blobs (operational and vaulted backup) | No | Yes |
| Azure Database for PostgreSQL, Azure Kubernetes Service | No | Yes |

The exam often asks which vault to create, so learn this table. **Azure Business Continuity Center** in the portal gives one view across both vault types, all protected items, jobs, policies and alerts.

Settings to decide early:

- **Storage redundancy**: locally redundant (LRS), zone-redundant (ZRS) or geo-redundant (GRS). Default for a new Recovery Services vault is GRS. You must set it **before protecting the first item**; after that it cannot be changed without re-creating the vault.
- **Cross Region Restore**: allows restoring to the paired secondary region. Requires GRS.
- **Soft delete**: deleted backup data is kept for 14 days by default (configurable longer), so an attacker or mistaken admin cannot purge it immediately. Enhanced soft delete can be made always-on.
- **Immutability**: an immutable vault blocks operations that would reduce or delete recovery points before they expire; once locked, it cannot be turned off.
- **Multi-user authorization**: uses a **Resource Guard** (ideally in another subscription or tenant owned by a security team) so critical operations like disabling soft delete need a second person's approval.

Create a Recovery Services vault:

```bash
az backup vault create -g rg-bcdr -n rsv-prod-eus --location eastus
az backup vault backup-properties set -g rg-bcdr -n rsv-prod-eus \
  --backup-storage-redundancy GeoRedundant --cross-region-restore-flag true
```

```powershell
New-AzRecoveryServicesVault -Name rsv-prod-eus -ResourceGroupName rg-bcdr -Location eastus
$v = Get-AzRecoveryServicesVault -Name rsv-prod-eus -ResourceGroupName rg-bcdr
Set-AzRecoveryServicesBackupProperty -Vault $v -BackupStorageRedundancy GeoRedundant
```

Create a Backup vault (the `dataprotection` CLI extension):

```bash
az dataprotection backup-vault create -g rg-bcdr --vault-name bv-prod-eus \
  --location eastus --type SystemAssigned \
  --storage-settings datastore-type="VaultStore" type="LocallyRedundant"
```

The Backup vault has a **system-assigned managed identity**. For disk or blob backup you grant that identity roles (for example Disk Backup Reader on the disk and Disk Snapshot Contributor on the snapshot resource group), which the portal can do for you during configuration.

A vault must be in the **same region** as the resources it backs up (for Azure VM backup), and the vault's region is where its data lives.

## Backup policies

A backup policy sets **when** backups run and **how long** each recovery point is kept.

For Azure VMs there are two policy subtypes:

| | Standard policy | Enhanced policy |
|---|---|---|
| Frequency | Once a day | Several times a day (every few hours) or daily |
| Instant restore snapshot retention | 1 to 5 days | Longer (up to 30 days at the time of writing) |
| VM types | Most VMs | Required for **Trusted Launch** VMs, Premium SSD v2 and Ultra disks |

Retention can be defined in layers: keep daily points for 30 days, weekly (Sunday) for 12 weeks, monthly (first Sunday) for 12 months, yearly for several years. This grandfather-father-son pattern is how you meet long-term compliance requirements without keeping every daily point.

The first stage of every VM backup is an **instant restore snapshot** stored with the VM's disks. Restores from that snapshot are fast. The data is then transferred to the vault, where long-term retention applies.

```bash
# Inspect the default policy as JSON, modify it, then create a new one
az backup policy show -g rg-bcdr --vault-name rsv-prod-eus -n DefaultPolicy > policy.json
az backup policy create -g rg-bcdr --vault-name rsv-prod-eus \
  -n vm-daily-30d --policy policy.json --backup-management-type AzureIaasVM
```

Other workloads have their own policies: SQL in VMs supports full, differential and log backups (logs as often as every 15 minutes); Azure Files uses snapshot or vaulted policies; blobs use operational backup (continuous, point-in-time within the storage account) and vaulted backup (copies in the vault).

## Backup and restore operations

### Enable protection and back up now

```bash
az backup protection enable-for-vm -g rg-bcdr --vault-name rsv-prod-eus \
  --vm $vmId --policy-name vm-daily-30d

az backup protection backup-now -g rg-bcdr --vault-name rsv-prod-eus \
  --container-name app01 --item-name app01 --backup-management-type AzureIaasVM \
  --retain-until 31-12-2026
```

In the portal: vault > Backup > choose "Azure" and "Virtual machine" > select a policy > add VMs > Enable backup. An on-demand **Backup now** lets you set a specific retention for that one recovery point, which is handy before a risky change.

Azure Backup takes **application-consistent** backups of Windows VMs using VSS, and of Linux VMs when pre and post scripts are configured; otherwise Linux backups are file-system consistent. A backup of a VM that is shut down, or one where the snapshot extension cannot coordinate with the OS, is crash-consistent.

### Restore options for an Azure VM

| Option | Result | When to use |
|---|---|---|
| Create new VM | Builds a new VM from the recovery point | Quick recovery or test, with a new name in a target VNet |
| Restore disks | Restores managed disks plus a template you can customize | You need custom settings (availability set, different size, extensions) |
| Replace existing | Swaps the disks of the existing VM with restored disks (current disks kept as a snapshot) | Roll back the same VM, keep its NIC and IP |
| File recovery | Mounts the recovery point as drives through a downloaded script (iSCSI) | Recover a few files or folders without restoring the VM |
| Cross Region Restore | Restore in the secondary paired region | Primary region unavailable; vault must be GRS with CRR enabled |

```bash
az backup recoverypoint list -g rg-bcdr --vault-name rsv-prod-eus \
  --container-name app01 --item-name app01 --backup-management-type AzureIaasVM -o table
az backup restore restore-disks -g rg-bcdr --vault-name rsv-prod-eus \
  --container-name app01 --item-name app01 --rp-name $rp \
  --storage-account stbcdrstaging --target-resource-group rg-restore
```

Restores run as **jobs**. Track them under Backup jobs in the vault or in Business Continuity Center. If you **stop protection**, choose "Retain backup data" to keep existing recovery points (still billed) or "Delete backup data" (subject to soft delete).

## Azure Site Recovery for Azure VMs

Site Recovery continuously **replicates** VMs from one Azure region to another so you can fail over within minutes with a low recovery point objective (RPO). It is not a backup: if data is corrupted or encrypted in the source, that change replicates too. Use both.

Setup outline (portal: VM > Disaster recovery, or vault > Site Recovery > Enable replication):

1. Create a **Recovery Services vault in the target region** (not the source region).
2. Choose source region, subscription and VMs.
3. Choose target settings: target region, resource group, virtual network and subnet (Site Recovery can create them), availability set or zone, and target disk types. A **cache storage account** is created in the source region to stage changes before they are sent.
4. Select or create a **replication policy**: recovery point retention and the frequency of **app-consistent snapshots**.
5. Enable replication. Site Recovery installs the **Mobility service extension** on each VM and performs initial replication. Status moves to **Protected** when the first sync finishes.

Optionally group VMs into a **recovery plan**, which defines the failover order (for example database first, then app, then web) and can run Azure Automation runbooks or manual steps between groups.

Ensure the target has capacity and quota, and that outbound connectivity from the source VMs to Site Recovery endpoints is allowed (use the `AzureSiteRecovery` and storage service tags in NSGs rather than broad internet access).

## Performing a failover

| Step | What it does |
|---|---|
| **Test failover** | Creates VMs in an **isolated** test VNet from a chosen recovery point. Production keeps replicating. Validate, then run **Cleanup test failover**. |
| **Failover** | Brings up VMs in the target region. Pick a recovery point: **Latest** (lowest RPO, processes pending data first, slower), **Latest processed** (lowest RTO), **Latest app-consistent**, or a custom point. Optionally shut down source VMs first to avoid data loss. |
| **Commit** | Confirms the failover and removes other recovery points. Until you commit, you can change the recovery point. |
| **Re-protect** | Starts replication from the now-active secondary region back to the primary. |
| **Failback** | When the primary region is healthy, fail over again in the other direction, commit, and re-protect back to the original layout. |

```powershell
$rpi = Get-AzRecoveryServicesAsrReplicationProtectedItem -ProtectionContainer $pc -FriendlyName app01
Start-AzRecoveryServicesAsrTestFailoverJob -ReplicationProtectedItem $rpi `
  -Direction PrimaryToRecovery -AzureVMNetworkId $testVnetId
```

Run test failovers regularly (at least after every significant change) and document the actual recovery time; that is your evidence that the plan works.

## Reports and alerts for backups

### Backup reports

Backup reports are Azure Monitor workbooks built on data in a Log Analytics workspace. To use them:

1. On each vault (Recovery Services and Backup vaults), create a **diagnostic setting** that sends backup categories to a Log Analytics workspace using **resource-specific** tables (for example `CoreAzureBackup`, `AddonAzureBackupJobs`, `AddonAzureBackupPolicy`, `AddonAzureBackupStorage`). The built-in Azure Policy for backup diagnostics can do this at scale.
2. Open **Backup reports** from Business Continuity Center or a vault, choose the workspace(s) and a time range.

Reports show backup items, job success and failure trends, policy adherence (items whose backups did not run as scheduled), storage consumed per item, and optimization opportunities such as inactive resources still being protected. Data can take some hours to appear after enabling.

### Alerts and monitoring

- **Built-in Azure Monitor alerts** for Azure Backup fire for scenarios such as deletion of backup data, disabling soft delete, and (when enabled in the vault's monitoring settings) job failures. The classic vault alerts have been replaced by this Azure Monitor based system.
- Route them with **action groups** and **alert processing rules**, the same as any Azure Monitor alert. For example, an alert processing rule scoped to a subscription can send every backup alert to the ops action group.
- **Metric alerts** on vault metrics such as **Backup Health Events** and **Restore Health Events** let you alert on unhealthy protected items.
- **Log search alerts** over the backup tables can alert on custom conditions, such as any VM without a successful backup in 36 hours.
- Site Recovery health (replication health, RPO breaches, test failover warnings) appears in the vault's Site Recovery dashboard and in Business Continuity Center, and can be alerted on as well.

```kusto
AddonAzureBackupJobs
| where TimeGenerated > ago(1d)
| where JobOperation == "Backup" and JobStatus == "Failed"
| project TimeGenerated, BackupItemUniqueId, JobFailureCode
```

## Exam tips

- VMs, SQL/SAP HANA in VMs, Azure Files, MARS and Site Recovery use a **Recovery Services vault**; managed disks, blobs, PostgreSQL and AKS use a **Backup vault**.
- Set vault storage redundancy **before** protecting the first item. Cross Region Restore requires GRS.
- Trusted Launch VMs and multiple backups per day need the **Enhanced** VM policy.
- For Site Recovery, put the vault in the **target** region. Test failover uses an isolated network and does not affect replication.
- Failover order: test failover, cleanup, failover, commit, re-protect, then failback later.
- Backup reports need **diagnostic settings** on the vaults sending to a Log Analytics workspace.
