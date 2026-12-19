A storage account is reachable over the internet by default, and anyone holding one of its access keys has full control of its data. Securing storage is therefore a two-part job: limit **where** requests can come from (network rules and private endpoints) and limit **who** can make them and with what rights (keys, shared access signatures, and identity-based access). This lesson covers both, plus the specific case of Azure Files used as an SMB file server for domain users.

## Storage firewalls and virtual networks

Under **Storage account > Networking > Firewalls and virtual networks**, the **Public network access** setting has three choices:

| Setting | Effect |
|---|---|
| **Enabled from all networks** | Any client on the internet can reach the endpoints (authorization still required) |
| **Enabled from selected virtual networks and IP addresses** | Only listed subnets, IP ranges, and exceptions are allowed |
| **Disabled** | No public access; only private endpoints work |

When you restrict to selected networks you can add:

- **Virtual network rules**: subnets that have a **service endpoint** for `Microsoft.Storage`. Traffic from that subnet reaches storage over the Azure backbone with its private source address, and the storage firewall can identify it.
- **IP network rules**: public IPv4 addresses or CIDR ranges, such as your office's internet egress. Private address ranges (10.x, 172.16-31.x, 192.168.x) are not allowed here; on-premises clients coming over ExpressRoute or VPN generally need a private endpoint instead.
- **Resource instance rules**: allow specific Azure resource instances (for example one Synapse workspace) based on their managed identity.
- **Exceptions**: "Allow Azure services on the trusted services list to access this storage account" (such as Azure Backup, Azure Monitor, Event Grid), and options to allow read access to logs and metrics.

CLI:

```bash
# Enable the service endpoint on the subnet
az network vnet subnet update -g rg-net --vnet-name vnet-app -n snet-web \
  --service-endpoints Microsoft.Storage

# Default deny, then allow the subnet and an office IP
az storage account update -g rg-data -n stdata01 --default-action Deny
az storage account network-rule add -g rg-data --account-name stdata01 \
  --vnet-name vnet-app --subnet snet-web
az storage account network-rule add -g rg-data --account-name stdata01 \
  --ip-address 203.0.113.0/24
```

A **private endpoint** gives the storage account a private IP address inside your VNet, with a private DNS zone (for example `privatelink.blob.core.windows.net`) so the normal name resolves to that IP. It works from peered VNets and from on-premises over VPN or ExpressRoute, and it is the right choice when public access is disabled. Each storage service (blob, file, queue, table, dfs) needs its own private endpoint.

A frequent surprise: after switching to selected networks, the portal shows errors browsing containers from an admin laptop, because the laptop's IP is not in the allowed list. The portal offers an "Add your client IP address" checkbox for this.

## Shared access signatures (SAS)

A **SAS** is a signed URI query string that grants limited, time-bound access to storage without sharing the account key.

| SAS type | Signed with | Scope |
|---|---|---|
| **User delegation SAS** | A user delegation key obtained with Microsoft Entra credentials | Blob storage (and Data Lake) only; valid up to 7 days; recommended |
| **Service SAS** | Account key | One service (blob, file, queue, or table) and resources in it |
| **Account SAS** | Account key | One or more services, plus service-level operations |

A SAS URL looks like this (wrapped for reading):

```text
https://stdata01.blob.core.windows.net/reports/q3.pdf
  ?sv=2025-05-05&sr=b&sp=r
  &st=2026-12-01T09:00:00Z&se=2026-12-01T17:00:00Z
  &spr=https&sip=198.51.100.10
  &sig=Xk3...%3D
```

| Parameter | Meaning |
|---|---|
| `sv` | Storage service version |
| `sr` / `ss`, `srt` | Signed resource (blob, container) / for account SAS, services and resource types |
| `sp` | Permissions: r, w, d, l, a, c, and others |
| `st`, `se` | Start and expiry time (UTC) |
| `sip` | Allowed client IP or range |
| `spr` | Allowed protocol (https only, or https and http) |
| `si` | Name of a stored access policy (service SAS only) |
| `sig` | The signature itself |

Generating SAS tokens:

```bash
# User delegation SAS for one blob, signed with your Entra identity
az storage blob generate-sas --account-name stdata01 -c reports -n q3.pdf \
  --permissions r --expiry 2026-12-01T17:00Z --https-only \
  --auth-mode login --as-user

# Account SAS for blob and file services
az storage account generate-sas --account-name stdata01 --services bf \
  --resource-types sco --permissions rl --expiry 2026-12-02T00:00Z --https-only
```

In the portal, use **Shared access signature** (account SAS) on the account, or **Generate SAS** on an individual container or blob.

Good practice: shortest practical lifetime, least permissions, HTTPS only, IP restriction where possible, and prefer user delegation SAS so no account key is involved. Set a **SAS expiration policy** on the account to flag or block SAS tokens with long lifetimes.

## Stored access policies

An ad hoc SAS embeds all its constraints in the URL. If it leaks, the only way to revoke it is to **rotate the key that signed it**, which breaks every other SAS and app using that key.

A **stored access policy** is defined on a container, file share, queue, or table and holds the start time, expiry, and permissions. A service SAS then references it with `si=policyname`. To revoke every SAS that uses the policy, delete the policy or change its expiry. To extend them, change the expiry.

- Up to **five** stored access policies per container, share, queue, or table.
- They work only with **service SAS**, not account SAS or user delegation SAS.
- Changes can take up to about 30 seconds to take effect.

```bash
az storage container policy create --account-name stdata01 -c reports \
  -n partner-read --permissions rl --expiry 2027-01-31T00:00Z
az storage blob generate-sas --account-name stdata01 -c reports -n q3.pdf \
  --policy-name partner-read
```

User delegation SAS has its own revocation method: revoke all user delegation keys for the account (`az storage account revoke-delegation-keys`).

## Managing access keys

Each storage account has **two** 512-bit access keys. Either key gives full access to all data via Shared Key authorization, so treat them like root passwords.

- **Rotate** keys regularly. Two keys exist so you can rotate without downtime: move apps to key2, regenerate key1, later move back and regenerate key2.
- Store keys or connection strings in **Azure Key Vault** rather than in configuration files.
- Configure a **key expiration policy** (rotation reminder) so Azure flags keys that have not been rotated within a set number of days.
- Regenerating a key invalidates every account SAS and service SAS signed with it.
- The strongest step is to set **Allow storage account key access** to Disabled (`--allow-shared-key-access false`). All requests must then use Entra ID authorization (RBAC roles such as Storage Blob Data Contributor) or a user delegation SAS. Check that your applications and tools support this first.

```bash
az storage account keys list -g rg-data -n stdata01 -o table
az storage account keys renew -g rg-data -n stdata01 --key key1
```

Listing keys requires the `Microsoft.Storage/storageAccounts/listkeys/action` permission, which Owner, Contributor, and Storage Account Contributor include.

## Identity-based access for Azure Files

Azure Files shares can be mounted over SMB with the storage key, but that gives every user full rights. For real file-server behavior, enable **identity-based authentication** so users authenticate with Kerberos and receive per-user permissions. The source options are:

| Source | When to use it |
|---|---|
| **On-premises Active Directory Domain Services (AD DS)** | Users and clients are in an AD domain synced to Entra ID; the storage account is joined to AD as a computer or service account (AzFilesHybrid module) |
| **Microsoft Entra Domain Services** | You use the managed domain service in Azure; clients join that managed domain |
| **Microsoft Entra Kerberos** | Hybrid or cloud-only user identities on Entra-joined or hybrid-joined clients; clients do not need line of sight to domain controllers (cloud-only identities need no domain controller at all) |

Only one source can be enabled per storage account.

Permissions are applied at two levels, and a user needs both:

1. **Share-level permissions** through Azure RBAC on the file share (or the account):
   - **Storage File Data SMB Share Reader**: read
   - **Storage File Data SMB Share Contributor**: read, write, delete
   - **Storage File Data SMB Share Elevated Contributor**: also change NTFS permissions
   - You can instead set a **default share-level permission** that applies to all authenticated identities, useful when on-premises users are not synced to Entra ID.
2. **Directory and file-level permissions** with Windows ACLs (NTFS), set with File Explorer or `icacls` after mounting the share as a user with Elevated Contributor rights (or with the key, for initial setup).

The effective access is the more restrictive of the two. Clients must reach TCP port **445** outbound, which some ISPs block; a VPN or ExpressRoute with a private endpoint avoids that.

## Exam tips

- On-premises clients over VPN cannot be allowed with a firewall IP rule using a private range; use a **private endpoint**.
- To revoke a leaked ad hoc service SAS you must **regenerate the signing key**; with a **stored access policy** you just delete or edit the policy.
- Stored access policies: max **five** per container, **service SAS only**.
- **User delegation SAS** is signed with Entra credentials, works for **blob** storage, and is the most secure SAS.
- Azure Files identity access needs **both** an RBAC share-level role and NTFS permissions.
- Disabling Shared Key access breaks account SAS, service SAS, and key-based connection strings.
