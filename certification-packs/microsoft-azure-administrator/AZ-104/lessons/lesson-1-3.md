RBAC answers "who can do what". Governance answers a different set of questions: which resources are allowed to exist, how they are organized and labelled, what must never be deleted by accident, and how much it all costs. Azure gives you management groups, subscriptions, and resource groups for structure; Azure Policy, resource locks, and tags for control; and Cost Management and Azure Advisor for spending. This lesson covers each in the order you would normally build them.

## Management groups

**Management groups** sit above subscriptions and let you apply RBAC and policy to many subscriptions at once.

- Every tenant has a single **root management group** (named "Tenant Root Group"). All management groups and subscriptions fold up to it.
- The hierarchy can be up to **six levels deep**, not counting the root and the subscription level.
- Each management group and each subscription has exactly **one parent**.
- A tenant supports up to 10,000 management groups.

A typical layout:

```text
Tenant Root Group
  ├─ Platform
  │    ├─ Connectivity  (sub: hub networking)
  │    └─ Identity      (sub: domain controllers)
  ├─ Landing zones
  │    ├─ Corp          (subs: internal apps)
  │    └─ Online        (subs: public apps)
  └─ Sandbox            (subs: experiments)
```

Create one and move a subscription into it:

```bash
az account management-group create --name mg-landingzones --display-name "Landing zones"
az account management-group subscription add --name mg-landingzones \
  --subscription <sub-id>
```

To move a subscription you need write permission on the subscription (Owner) and on both the source and target management groups (for example Management Group Contributor). New subscriptions land in the root group unless you change the **default management group** in hierarchy settings.

## Subscriptions

A **subscription** is a billing boundary and a management boundary. Reasons to create separate subscriptions include separating production and development, isolating billing for a department, and staying under per-subscription limits.

Common subscription tasks:

- **Rename** a subscription or **move** it to another management group.
- **Transfer billing ownership** to another account or billing profile (the resources stay put).
- **Change directory** to associate the subscription with another Entra tenant. Be careful: all Azure RBAC role assignments, custom roles, and managed identities tied to the old tenant are lost and must be recreated.
- **Cancel** a subscription; resources are disabled and then deleted after a retention period.

## Resource groups

A **resource group** is a logical container for resources that share a lifecycle.

- Every resource lives in exactly one resource group. Resource groups cannot be nested.
- A resource group has a region, which is where its metadata is stored. Resources inside it can be in any region.
- Deleting a resource group deletes everything in it.
- RBAC, policy, locks, and tags can all be applied at resource group scope.

Resources can be **moved** to another resource group or subscription:

```bash
az resource move --destination-group rg-new \
  --ids /subscriptions/<sub>/resourceGroups/rg-old/providers/Microsoft.Network/publicIPAddresses/pip-web
```

During a move, both the source and target resource groups are locked against writes and deletes, but the resources keep running. Not every resource type supports moving, and some must move together with dependent resources (for example a VM with its disks and NIC). The resource ID changes, so scripts and references need updating, and role assignments made directly on the moved resource are not carried over and must be re-created. Use **Validate** in the portal's move wizard before committing.

## Tags

**Tags** are name/value pairs, such as `CostCenter=4410` or `Environment=Prod`, used for cost reporting, automation, and ownership tracking.

- A resource, resource group, or subscription can have up to 50 tags.
- Tag names are case-insensitive for operations; values are case-sensitive.
- Tags are **not inherited**. A tag on a resource group does not appear on its resources unless you copy it, usually with Azure Policy.
- Not every resource type supports tags, and some (classic resources) cannot be tagged.
- Cost Management can group and filter costs by tag, but only for usage after the tag is applied.

```bash
# Merge a tag onto a resource group without removing existing tags
az tag update --resource-id /subscriptions/<sub>/resourceGroups/rg-web \
  --operation Merge --tags CostCenter=4410 Environment=Prod
```

```powershell
Update-AzTag -ResourceId $rg.ResourceId -Tag @{ Owner = "web-team" } -Operation Merge
```

Using `--operation Replace` (or `az resource tag` without merge) overwrites the entire tag set, a common way to wipe tags by accident.

## Azure Policy

**Azure Policy** evaluates resource properties against rules and reports or enforces compliance.

| Concept | Meaning |
|---|---|
| **Policy definition** | One rule in JSON: a condition and an effect |
| **Initiative (policy set)** | A group of definitions assigned together, such as a regulatory benchmark |
| **Assignment** | A definition or initiative applied at a scope (management group, subscription, or resource group), with parameters and optional exclusions |
| **Exemption** | Removes a specific resource or scope from evaluation, with a reason and optional expiry |

Effects you should recognize:

| Effect | What it does |
|---|---|
| **Deny** | Blocks a create or update that does not comply |
| **Audit** | Allows it but marks it non-compliant |
| **Append** | Adds fields to the request, such as an extra IP rule |
| **Modify** | Adds, changes, or removes tags or certain properties during create/update, and can remediate existing resources |
| **AuditIfNotExists** | Flags a resource if a related resource (for example a diagnostic setting) is missing |
| **DeployIfNotExists** | Deploys the missing related resource |
| **DenyAction** | Blocks specific actions, such as delete, on matching resources |
| **Disabled** | Turns the rule off (often a parameter) |

A compact definition that denies resources outside two regions:

```json
{
  "if": {
    "not": { "field": "location", "in": ["eastus2", "centralus"] }
  },
  "then": { "effect": "deny" }
}
```

Assigning a built-in definition with the CLI:

```bash
# --policy takes the definition's name (a GUID for built-ins) or resource ID, not its display name
defId=$(az policy definition list \
  --query "[?displayName=='Require a tag on resources'].name" -o tsv)
az policy assignment create --name require-costcenter \
  --policy $defId \
  --params '{"tagName":{"value":"CostCenter"}}' \
  --scope /subscriptions/<sub-id>/resourceGroups/rg-web
```

Key behaviors:

- New and updated resources are evaluated immediately. Existing resources are evaluated on a periodic cycle; compliance results for a new assignment can take a while to appear. `az policy state trigger-scan` starts an on-demand scan.
- **Deny does not touch existing resources**; it only reports them as non-compliant.
- **Modify** and **DeployIfNotExists** fix existing resources only through a **remediation task**, and the assignment needs a **managed identity** with suitable roles.
- To give resources their resource group's tag, use the built-in **Inherit a tag from the resource group** (Modify) policy plus remediation.

## Resource locks

Locks protect resources from accidental change regardless of RBAC.

| Lock | Effect |
|---|---|
| **CanNotDelete** (portal: Delete) | Read and modify allowed; delete blocked |
| **ReadOnly** (portal: Read-only) | Read allowed; modify and delete blocked |

- Locks apply to the scope and are **inherited** by everything below it. The most restrictive lock wins.
- Only roles with `Microsoft.Authorization/locks/*` (Owner, User Access Administrator) can create or remove locks. To delete a locked resource, remove the lock first.
- Locks act on the **control plane**. A ReadOnly lock on a storage account does not stop someone with a SAS from writing blobs, but it does block the "list keys" operation (a POST), which can break tools that rely on keys.
- A ReadOnly lock on a resource group stops new resources being created in it, and a CanNotDelete lock stops the group from being deleted.

```bash
az lock create --name protect-prod-db --lock-type CanNotDelete \
  --resource-group rg-db --resource-name sql-prod --resource-type Microsoft.Sql/servers
```

## Managing costs

**Microsoft Cost Management** shows spending by scope, service, region, and tag.

- **Budgets** set a spending amount for a period (monthly, quarterly, annually) at a scope such as a subscription or resource group. You add thresholds as percentages of the budget, based on **actual** or **forecasted** cost, and each can email recipients or trigger an **action group** (which can run automation, for example to shut down dev VMs). A budget does not stop spending by itself.
- **Cost alerts** include budget alerts, credit alerts (for Azure Prepayment), department spending quota alerts (enterprise agreements), and **anomaly alerts** that detect unexpected spikes.
- **Cost analysis** lets you group costs by tag, which is why consistent tagging matters.

**Azure Advisor** analyzes your resources and gives recommendations in five categories: **Cost**, **Security**, **Reliability**, **Operational excellence**, and **Performance**. Cost recommendations include right-sizing or shutting down underused VMs, buying reservations or savings plans, and deleting idle resources such as unattached disks or public IPs. The **Advisor score** shows how closely you follow recommendations. You can postpone or dismiss recommendations and configure alerts when new ones appear.

## Exam tips

- Deny policies stop **new** non-compliant resources; existing ones are only reported. Modify/DeployIfNotExists need a **remediation task** and **managed identity** to fix them.
- Tags do **not** inherit; use the "Inherit a tag from the resource group" policy.
- A lock overrides RBAC: even an Owner must remove a CanNotDelete lock before deleting.
- Changing a subscription's directory **removes all role assignments**.
- Budgets alert; they do not cap spending unless an action group runs automation.
- Management groups: one parent each, six levels below the root, root group holds everything.
