Signing in to Azure proves who someone is. What they can then do with virtual machines, storage accounts, and networks is controlled by **Azure role-based access control (Azure RBAC)**. A large share of real administration work, and of AZ-104 scenarios, comes down to three skills: choosing the right built-in role, assigning it at the right scope, and reading existing assignments to explain why someone can or cannot do something.

## Two separate role systems

Azure has two role systems that are easy to mix up:

| | Microsoft Entra roles | Azure roles (Azure RBAC) |
|---|---|---|
| Controls | The directory: users, groups, apps, licenses, tenant settings | Azure resources: subscriptions, resource groups, VMs, storage |
| Examples | Global Administrator, User Administrator, Helpdesk Administrator | Owner, Contributor, Reader, Virtual Machine Contributor |
| Scope | Tenant or administrative unit | Management group, subscription, resource group, resource |
| Where assigned | Entra admin center > Roles and administrators | Any Azure resource > Access control (IAM) |

A Global Administrator has no access to Azure resources by default. They can, however, use **Elevate access** (Entra ID > Properties > "Access management for Azure resources") to give themselves User Access Administrator at the root scope `/`, which is intended for recovering lost access. Turn it off again when done.

## How a role assignment is built

Every Azure role assignment has three parts:

1. **Security principal**: a user, group, service principal, or managed identity.
2. **Role definition**: a named set of permissions.
3. **Scope**: where the permissions apply.

A role definition contains:

- `Actions` and `NotActions`: control-plane operations (managing the resource), such as `Microsoft.Compute/virtualMachines/start/action`.
- `DataActions` and `NotDataActions`: data-plane operations (working with data inside the resource), such as reading a blob.
- `AssignableScopes`: where the role can be assigned (relevant for custom roles).

`NotActions` subtracts permissions from what `Actions` grants inside that one role. It is **not** a deny. If another assignment grants the excluded permission, the user has it.

## Built-in roles you must know

| Role | What it allows |
|---|---|
| **Owner** | Full management, including assigning roles to others |
| **Contributor** | Full management of resources, but cannot assign roles or create and delete resource locks |
| **Reader** | View everything, change nothing |
| **User Access Administrator** | Manage role assignments only; no resource management |
| **Role Based Access Control Administrator** | Manage role assignments, optionally limited by conditions (for example, may assign only Reader and Backup roles); cannot manage resources |
| **Virtual Machine Contributor** | Manage VMs, but not the virtual network or storage account they connect to, and no sign-in to the VM |
| **Network Contributor** | Manage networks, but not access to them |
| **Storage Account Contributor** | Manage storage accounts, including access keys |
| **Storage Blob Data Reader / Contributor / Owner** | Data-plane access to blob data |
| **Virtual Machine Administrator Login / User Login** | Sign in to VMs with Entra ID credentials |
| **Backup Operator / Backup Contributor** | Operate or manage backups without deleting vaults (Operator cannot remove backup protection) |

The principle of least privilege means picking the narrowest role at the narrowest scope that still does the job. For a help-desk engineer who only restarts VMs, Virtual Machine Contributor on one resource group is a better fit than Contributor on the subscription. If no built-in role fits, create a **custom role**.

A custom role is defined in JSON:

```json
{
  "Name": "VM Operator",
  "Description": "Start, stop, and restart VMs.",
  "Actions": [
    "Microsoft.Compute/virtualMachines/read",
    "Microsoft.Compute/virtualMachines/start/action",
    "Microsoft.Compute/virtualMachines/powerOff/action",
    "Microsoft.Compute/virtualMachines/restart/action",
    "Microsoft.Compute/virtualMachines/deallocate/action"
  ],
  "NotActions": [],
  "AssignableScopes": ["/subscriptions/00000000-0000-0000-0000-000000000000"]
}
```

```bash
az role definition create --role-definition vm-operator.json
```

## Scopes and inheritance

Scopes form a hierarchy:

```text
Management group
  └─ Subscription
       └─ Resource group
            └─ Resource
```

A role assigned at a parent scope is **inherited** by every child. Reader on a management group gives read access to all subscriptions, resource groups, and resources beneath it. You cannot block inheritance at a lower level with an ordinary role assignment.

Assigning roles:

```bash
# Contributor on a resource group, to a group
az role assignment create \
  --assignee-object-id <group-object-id> --assignee-principal-type Group \
  --role "Contributor" \
  --scope /subscriptions/<sub-id>/resourceGroups/rg-web

# Reader on a single storage account, to a user
az role assignment create --assignee dana@contoso.com --role "Reader" \
  --scope /subscriptions/<sub-id>/resourceGroups/rg-data/providers/Microsoft.Storage/storageAccounts/stdata01
```

PowerShell:

```powershell
New-AzRoleAssignment -SignInName dana@contoso.com `
  -RoleDefinitionName "Virtual Machine Contributor" -ResourceGroupName rg-web
```

In the portal, open the target scope, select **Access control (IAM) > Add > Add role assignment**, pick the role, then the members. Under **Privileged administrator roles** you will find Owner, Contributor, User Access Administrator, and RBAC Administrator; the portal steers you toward job function roles by default.

Assign roles to **groups** rather than individuals wherever possible. When someone changes jobs, you change group membership and the access follows.

With **Microsoft Entra Privileged Identity Management (PIM)** (requires P2 or Entra ID Governance), assignments can be **eligible** rather than active: the user activates the role for a limited time, optionally with approval and justification.

## Interpreting access assignments

Azure RBAC is **additive**. A user's effective permissions are the union of every role assigned to them, to any group they belong to, at the current scope and every parent scope. Only two things take permissions away:

- **Deny assignments**, which block specific actions even when a role grants them. You cannot create these directly; they are created by Azure itself, for example by deployment stacks or managed applications.
- **Azure Policy and resource locks**, which are not RBAC but can stop an otherwise permitted action (a lock blocks deletion even for an Owner).

Worked example: Priya is in group **SG-Ops**.

| Principal | Role | Scope |
|---|---|---|
| SG-Ops | Reader | Subscription Prod |
| Priya | Virtual Machine Contributor | Resource group rg-app |
| Priya | Storage Blob Data Reader | Storage account stlogs |

Priya can read everything in Prod (inherited from the group), manage VMs in rg-app, and read blob data in stlogs. She cannot create a VM in rg-db (only Reader there), cannot create a virtual network in rg-app (VM Contributor excludes networking), and cannot assign roles anywhere.

Tools for checking access:

- **Access control (IAM) > Check access**: pick a user, group, or managed identity and see their effective assignments at this scope, including inherited ones.
- **Role assignments** tab: lists assignments at this scope; the **Scope** column shows "This resource" or "Inherited".
- **Deny assignments** tab: shows any deny assignments in force.
- CLI:

```bash
az role assignment list --assignee priya@contoso.com --all --include-inherited \
  --include-groups -o table
```

```text
Principal            Role                          Scope
-------------------  ----------------------------  ---------------------------------------------
priya@contoso.com    Virtual Machine Contributor   /subscriptions/.../resourceGroups/rg-app
SG-Ops               Reader                        /subscriptions/...
priya@contoso.com    Storage Blob Data Reader      /subscriptions/.../storageAccounts/stlogs
```

Also remember:

- Role assignment changes can take several minutes to take effect, and a user may need to sign out and in again for group membership changes.
- Control-plane and data-plane permissions are separate. Owner of a storage account can read the keys (and therefore the data, if Shared Key is allowed), but with Entra-only authorization they still need a Storage Blob Data role to read blobs with their identity.
- Each subscription has a limit on the number of role assignments (several thousand at the time of writing), another reason to assign to groups.
- When a principal is deleted, its assignments remain and show as **Identity not found**; clean them up.

## Exam tips

- "Manage the resource but not grant access" means **Contributor**; "grant access but not manage the resource" means **User Access Administrator** or **RBAC Administrator**.
- Assignments at a higher scope are inherited and cannot be removed lower down; to restrict, assign at a narrower scope instead.
- `NotActions` is not a deny. Only deny assignments (and locks/policy, outside RBAC) remove permissions.
- Entra roles (Global Administrator, User Administrator) do not grant Azure resource access, and Azure roles do not let you manage users.
- Virtual Machine Contributor cannot attach a VM to a VNet it has no rights on, and does not allow signing in to the VM.
- Use **Check access** or `az role assignment list --include-inherited --include-groups` to explain someone's effective access.
