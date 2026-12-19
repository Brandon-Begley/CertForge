Virtual machines are still the workhorse of many Azure environments. Creating one takes a minute; running it well takes decisions about size, disks, encryption, resilience, and how it will grow. This lesson covers the administrator tasks the exam expects: building a VM, enabling encryption at host, moving VMs, resizing, managing disks, placing VMs in availability zones or sets, and running groups of VMs as a scale set.

## Creating a virtual machine

A VM is really a set of resources: the VM itself, an OS disk, a network interface (NIC), usually a virtual network and subnet, optionally a public IP address and a network security group (NSG). The portal wizard creates any missing pieces for you.

Choices you make at creation:

- **Region and availability option** (no redundancy, availability zone, availability set, or scale set). Some of these cannot be changed later.
- **Image** (Windows Server, Ubuntu, a Marketplace image, or your own from an Azure Compute Gallery).
- **Size**, which sets vCPUs, memory, temp storage, and the maximum number of data disks and NICs.
- **Authentication**: SSH public key for Linux (preferred) or username and password.
- **Security type**: Standard, Trusted launch (secure boot and vTPM, the default for supported images), or Confidential VMs.

```bash
az vm create \
  --resource-group rg-web \
  --name vm-web01 \
  --image Ubuntu2204 \
  --size Standard_D2s_v5 \
  --zone 1 \
  --admin-username azureuser \
  --generate-ssh-keys \
  --public-ip-address ""     # no public IP; reach it through Azure Bastion
```

```powershell
New-AzVM -ResourceGroupName rg-web -Name vm-app01 -Location eastus `
  -Image Win2022Datacenter -Size Standard_D4s_v5 -Credential (Get-Credential)
```

## Encryption at host

All managed disks are encrypted at rest by **server-side encryption (SSE)** with platform-managed keys by default, and you can switch to customer-managed keys using a **disk encryption set** tied to Azure Key Vault. SSE protects data in the storage service, but the temporary disk and the disk caches on the physical host are not covered.

**Encryption at host** closes that gap: data is encrypted on the host server before it flows to storage, so the temp disk, ephemeral OS disks, and OS/data disk caches are encrypted too, using the same platform- or customer-managed keys as the disks.

Steps:

1. Register the feature once per subscription:
   ```bash
   az feature register --namespace Microsoft.Compute --name EncryptionAtHost
   # wait until the state shows Registered
   az feature show --namespace Microsoft.Compute --name EncryptionAtHost --query properties.state
   ```
2. Enable it on a new VM (`--encryption-at-host true`) or on an existing VM after you **deallocate** it:
   ```bash
   az vm deallocate -g rg-web -n vm-web01
   az vm update -g rg-web -n vm-web01 --set securityProfile.encryptionAtHost=true
   az vm start -g rg-web -n vm-web01
   ```

The VM size must support it. Encryption at host cannot be enabled on a VM that has (or ever had) Azure Disk Encryption, the older in-guest BitLocker/DM-Crypt approach. Azure Disk Encryption is scheduled to retire on September 15, 2028; Microsoft recommends encryption at host and requires ADE-encrypted VMs to be migrated before that date.

## Moving a VM

| Move | Tool | What to know |
|---|---|---|
| Another resource group | Portal **Move** or `az resource move` | Same subscription; the VM keeps running; dependent resources (disks, NIC, public IP) should move with it |
| Another subscription | Same move operation | Both subscriptions must be in the same Microsoft Entra tenant; target must have the resource providers registered |
| Another region | Azure Resource Mover (or Azure Site Recovery) | A new copy is created in the target region, then the source is removed; it is not a simple move |

During a resource group or subscription move, both source and target groups are locked against writes and deletes, and **resource IDs change**, so update scripts, alerts, and RBAC assignments that reference them. The VM's region does not change in a resource group move.

```bash
az resource move --destination-group rg-web-prod \
  --ids $(az vm show -g rg-web -n vm-web01 --query id -o tsv) \
        $(az disk show -g rg-web -n vm-web01_OsDisk --query id -o tsv)
```

## Managing VM sizes

Size families are tuned for different workloads: B (burstable), D (general purpose), E (memory optimized), F (compute optimized), L (storage optimized), M (very large memory), and N (GPU). The `s` in a name such as `D2s_v5` means the size supports Premium SSD.

```bash
az vm list-vm-resize-options -g rg-web -n vm-web01 -o table
az vm resize -g rg-web -n vm-web01 --size Standard_D4s_v5
```

Resizing restarts the VM. If the new size is not available on the hardware cluster currently hosting the VM, it will not appear in the resize list; **deallocate** the VM first and every size available in the region becomes an option. VMs in an availability set may all need deallocating to reach sizes on a different cluster.

## Managing VM disks

| Disk | Purpose |
|---|---|
| OS disk | Boot volume; persistent managed disk (or ephemeral on local storage for stateless workloads) |
| Temporary disk | Local scratch space on the host; data can be lost on redeploy, resize, or maintenance |
| Data disks | Persistent managed disks for applications and data |

Managed disk types, from lowest to highest performance: **Standard HDD**, **Standard SSD**, **Premium SSD**, **Premium SSD v2**, and **Ultra Disk**. Premium SSD v2 and Ultra let you set IOPS and throughput independently of size.

Common tasks:

```bash
# Add a new 256 GiB Premium SSD data disk
az vm disk attach -g rg-web --vm-name vm-web01 --name vm-web01-data1 \
  --new --size-gb 256 --sku Premium_LRS

# Grow an existing disk
az disk update -g rg-web -n vm-web01-data1 --size-gb 512

# Change disk type (VM deallocated)
az disk update -g rg-web -n vm-web01-data1 --sku StandardSSD_LRS
```

After attaching or growing a disk, initialize or extend the partition inside the guest OS. Disks can grow but **cannot shrink**. Many data disks can be expanded without downtime; OS disks and some configurations still need deallocation. **Host caching** (None, ReadOnly, ReadWrite) is set per disk: ReadOnly suits read-heavy data, None suits write-heavy log disks. Snapshots and Azure Backup protect disk contents.

## Availability zones and availability sets

| Feature | What it protects against | Scope |
|---|---|---|
| Availability zone | Loss of an entire datacenter | Physically separate zones within a region |
| Availability set | Rack failure (fault domains) and planned maintenance (update domains) | Within one datacenter |

- **Zones**: you pin each VM to zone 1, 2, or 3. Spread at least two VMs across zones and put a zone-redundant Standard load balancer in front. Disks and public IPs must be zonal or zone-redundant to match.
- **Availability sets**: up to 3 fault domains and up to 20 update domains (5 by default). Azure spreads VMs in the set across them so a single rack failure or maintenance batch does not take all of them down.

A VM can be in a zone or in an availability set, not both. You can only add a VM to an availability set **when you create it**; to move an existing VM into a set you must recreate it (for example, from its disks). Microsoft generally recommends zones or Flexible scale sets for new designs where zones are available. SLA percentages differ by option; check the current SLA document rather than memorizing numbers.

## Virtual Machine Scale Sets

A scale set manages a group of VMs as one resource and can add or remove instances automatically.

**Orchestration modes**:

- **Flexible** (default for new scale sets): instances are standard VMs; you can mix sizes and spread across zones and fault domains. Recommended for most new workloads.
- **Uniform**: identical instances built from one model; used by older deployments and some services.

```bash
az vmss create -g rg-web -n vmss-web \
  --orchestration-mode Flexible \
  --image Ubuntu2204 --vm-sku Standard_D2s_v5 \
  --instance-count 2 --zones 1 2 3 \
  --admin-username azureuser --generate-ssh-keys
```

**Autoscale** is configured with Azure Monitor autoscale settings: a minimum, maximum, and default instance count plus rules.

```bash
az monitor autoscale create -g rg-web --resource vmss-web \
  --resource-type Microsoft.Compute/virtualMachineScaleSets \
  --name autoscale-web --min-count 2 --max-count 10 --count 2

az monitor autoscale rule create -g rg-web --autoscale-name autoscale-web \
  --condition "Percentage CPU > 70 avg 10m" --scale out 2

az monitor autoscale rule create -g rg-web --autoscale-name autoscale-web \
  --condition "Percentage CPU < 30 avg 10m" --scale in 1
```

Always pair a scale-out rule with a scale-in rule, and leave a gap between thresholds to avoid flapping. A **cool down** period (5 minutes by default) stops rules from firing again too quickly. Scheduled profiles can raise the minimum for known busy hours.

The **upgrade policy** controls how model changes (new image, extension) reach instances: **Manual** (you upgrade instances yourself), **Automatic** (all at once, with possible downtime), or **Rolling** (in batches, optionally gated by health probes). Automatic OS image upgrades and instance repairs can be enabled with an application health extension or load balancer probe.

## Exam tips

- If a desired VM size is missing from the resize list, deallocate the VM first.
- A VM can only join an availability set at creation; zones and availability sets are mutually exclusive.
- Encryption at host needs the `EncryptionAtHost` feature registered and the VM deallocated to enable on an existing VM. It covers temp disks and caches, which SSE alone does not.
- Moving a VM between resource groups or subscriptions changes resource IDs but not region; moving regions uses Azure Resource Mover.
- Managed disks can be expanded but never shrunk.
- An autoscale design with only a scale-out rule will never reduce instance count.
