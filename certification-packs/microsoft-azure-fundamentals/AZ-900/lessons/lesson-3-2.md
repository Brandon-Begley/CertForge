Governance is about making sure the cloud is used the way the organization intends: resources land in approved regions, sensitive data is classified and protected, and important systems are not deleted by accident. Compliance is about proving that you meet legal, industry, and internal requirements. Azure offers several tools for this. For AZ-900 the three to know are Microsoft Purview, Azure Policy, and resource locks. Each solves a different problem, and exam questions often test whether you can pick the right one.

## Microsoft Purview

**Microsoft Purview** is a family of data governance, risk, and compliance solutions. Its job is to help you understand what data you have, where it lives, how sensitive it is, and how it is being used, across on-premises systems, Azure, other clouds, and SaaS applications such as Microsoft 365.

Purview capabilities fall into two broad areas:

| Area | What it does | Examples |
|---|---|---|
| **Data governance** | Discover, map, and catalog data across the estate | Data Map scans sources such as Azure SQL Database, Azure Data Lake Storage, Amazon S3, and on-premises SQL Server; Unified Catalog lets people search for trusted data and see its lineage |
| **Data security, risk, and compliance** | Protect sensitive information and meet regulations | Sensitivity labels, data loss prevention (DLP), Insider Risk Management, eDiscovery, Audit, Compliance Manager |

Scenario: a company wants to know which of its databases and storage accounts contain credit card numbers, label those sources as confidential, and see how the data flows from an operational database into a reporting warehouse. That is a Purview job: automated scanning and classification, labeling, and lineage.

Purview is about the **data** itself. It does not control which Azure resource types or regions people can deploy; that is Azure Policy.

## Azure Policy

**Azure Policy** lets you create, assign, and manage rules for resource configuration, then evaluates resources against those rules and reports compliance. Policies are enforced when resources are created or updated, and existing resources are evaluated regularly.

Examples of what policies can do:

- Allow deployments only in specific regions (for example, only EU regions for data residency).
- Allow only certain VM sizes to control cost.
- Require a `costCenter` tag on every resource group.
- Require storage accounts to accept only secure (HTTPS) traffic.
- Automatically deploy a monitoring agent or diagnostic settings if they are missing.

### Definitions, initiatives, and assignments

- A **policy definition** describes the rule and its effect.
- An **initiative** (policy set) groups related definitions so you can manage them together, for example all the controls needed for a regulatory standard.
- An **assignment** applies a definition or initiative to a scope: a management group, subscription, or resource group. Child scopes inherit it, and you can exclude specific child scopes.

Azure provides many built-in definitions and initiatives, and you can write custom ones in JSON.

### Effects

| Effect | Result |
|---|---|
| **Deny** | Blocks a non-compliant create or update request |
| **Audit** | Allows the request but flags it as non-compliant |
| **Modify / Append** | Adds or changes properties, such as adding a tag |
| **DeployIfNotExists** | Deploys a related resource or setting if it is missing |
| **AuditIfNotExists** | Flags a resource when a related resource is missing |
| **Disabled** | Turns the policy off without deleting it |

For non-compliant resources that already exist, you can run **remediation tasks** for policies with Modify or DeployIfNotExists effects, bringing them into line without redeploying.

A common confusion: **Azure Policy** governs what resources look like and where they can go; **Azure RBAC** governs who can perform actions. A user with Contributor rights can still be blocked by a Deny policy that forbids a region. The two work together.

## Resource locks

**Resource locks** protect resources from accidental deletion or modification. Even an Owner cannot delete a locked resource until the lock is removed, which adds a deliberate extra step.

| Lock level | Portal name | Effect |
|---|---|---|
| **CanNotDelete** | Delete | Authorized users can read and modify the resource but cannot delete it |
| **ReadOnly** | Read-only | Authorized users can read the resource but cannot modify or delete it, similar to everyone having the Reader role |

Key behaviors:

- Locks can be applied at the subscription, resource group, or resource level, and child resources **inherit** locks from parents. A lock on a resource group protects every resource in it.
- Locks apply to **all users and roles**, including Owner. To delete a locked resource, someone with permission to manage locks (such as Owner or User Access Administrator) must first remove the lock.
- Locks apply to management operations (control plane) on the resource, not to the data inside it. A ReadOnly lock on a storage account does not stop someone with data access from uploading a blob, but it does stop changes to the account's configuration.
- A **ReadOnly** lock can have side effects. Some operations that look like reads are actually write or POST requests, such as listing storage account keys, so a ReadOnly lock can break tools that depend on them.

Example of adding a delete lock to a whole resource group with the Azure CLI:

```bash
az lock create --name protect-prod --lock-type CanNotDelete --resource-group rg-prod
az lock list --resource-group rg-prod --output table
```

## Choosing the right tool

| Requirement | Tool |
|---|---|
| Prevent anyone from accidentally deleting the production resource group | Resource lock (CanNotDelete) |
| Ensure all new resources are created only in approved regions | Azure Policy (Deny effect) |
| Find and label sensitive data in databases and file shares across clouds | Microsoft Purview |
| Report which existing resources are missing a required tag | Azure Policy (Audit effect) |
| Control which users can create VMs | Azure RBAC |

These tools layer well together. A well-governed subscription often has RBAC limiting who can make changes, Azure Policy limiting what those changes can be, resource locks protecting critical resources, and Purview watching the data that lives inside them.

## Exam tips

- Resource locks override RBAC: even an Owner must remove the lock before deleting the resource.
- CanNotDelete still allows modifications; ReadOnly blocks both modification and deletion.
- Locks and policy assignments are inherited by child scopes.
- Azure Policy controls resource properties and locations; RBAC controls user actions. If the question is "which regions" or "which SKUs," think Policy.
- Azure Policy can audit existing resources and remediate some of them, not only block new deployments.
- Microsoft Purview is for data governance and compliance (discovery, classification, lineage, DLP), including data outside Azure.
