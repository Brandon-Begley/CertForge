Azure is built from two kinds of structure. The **physical** structure is datacenters, availability zones, and regions spread around the world. The **management** structure is resources, resource groups, subscriptions, and management groups, which is how you organize, secure, and pay for what you deploy. AZ-900 expects you to know both, along with how the management layers nest inside each other.

## Physical infrastructure

### Datacenters

At the base are **Azure datacenters**: buildings full of racks of servers, with dedicated power, cooling, and networking. Microsoft operates datacenters around the world, but you never choose an individual datacenter. Instead, datacenters are grouped into availability zones and regions, and those are what you select when you deploy.

### Regions

A **region** is a geographical area on the planet containing at least one, and usually several, datacenters that are close together and connected by a low-latency network. Examples are East US, West Europe, and Australia East.

When you create most resources, you choose a region. That choice affects:

- **Latency**: placing resources near users improves response time.
- **Data residency and compliance**: some organizations must keep data within a country or geography.
- **Service availability**: not every service or VM size is offered in every region.
- **Price**: costs can differ between regions.

Some services are **global** rather than regional, such as Microsoft Entra ID, Azure Front Door, and Azure DNS, so you do not pick a region for them.

### Availability zones

**Availability zones** are physically separate locations within a single Azure region. Each zone is made up of one or more datacenters with **independent power, cooling, and networking**, so a failure in one zone (a power cut, a flood, a cooling fault) should not affect the others. Zones are close enough to be connected by high-speed private fiber, allowing fast replication between them.

Key facts:

- Regions that support availability zones have **at least three** zones.
- Not every region supports availability zones.
- Using zones can involve extra cost, for example for duplicated VMs and for data transfer between zones.

Services use zones in three ways:

| Category | Behavior | Example |
|---|---|---|
| **Zonal** | You pin the resource to a specific zone | A VM deployed to zone 2 |
| **Zone-redundant** | The platform replicates automatically across zones | Zone-redundant storage, zone-redundant SQL Database |
| **Non-regional** | Always available from Azure geographies; resilient to zone and region outages | Some global services such as Azure DNS |

### Region pairs

Most Azure regions are paired with another region in the **same geography** (for example, a pair within the US or within Europe), typically at least several hundred miles apart. Pairing provides:

- **Sequential updates**: planned platform updates are rolled out to one region of a pair at a time, reducing the risk that both are affected.
- **Prioritized recovery**: in a broad outage, Microsoft prioritizes restoring one region from every pair.
- **Data residency**: paired regions stay within the same geography for compliance purposes (with rare documented exceptions, such as Brazil South, whose pair is outside Brazil).
- Some services, such as geo-redundant storage, replicate to the paired region automatically.

Pairing does not by itself make a deployment resilient or provide automatic failover; you still design your own high availability and disaster recovery. Many newer regions have no pair and rely on availability zones for resiliency, and your own multi-region design can use any regions you choose.

### Sovereign regions

**Sovereign regions** are instances of Azure physically and logically isolated from the main public Azure cloud, built for legal or compliance requirements.

- **Azure Government** (US): for US federal, state, and local government agencies and their partners. It is operated by screened US personnel and meets standards such as FedRAMP High.
- **Azure operated by 21Vianet** (China): Microsoft does not directly operate these datacenters; they are run by 21Vianet to comply with Chinese regulations.

## Management infrastructure

### Resources

A **resource** is the basic building block of Azure: anything you create, such as a virtual machine, a virtual network, a storage account, a database, or a public IP address. Each resource has a type, a name, a region (for most resources), and belongs to exactly one resource group.

### Resource groups

A **resource group** is a logical container for resources. Typical practice is to group resources that share a lifecycle, such as everything for one application or one environment.

Rules worth memorizing:

- Every resource must be in **one, and only one**, resource group.
- Resource groups **cannot be nested** inside other resource groups.
- Resources can be **moved** between resource groups (most resource types support this).
- **Deleting a resource group deletes every resource in it.** This is handy for tearing down a test environment, and dangerous if you put unrelated resources together.
- Role-based access control (RBAC) permissions and policies applied to a resource group are **inherited** by the resources inside it.
- A resource group has its own region (where its metadata is stored), but it can contain resources in other regions.

```bash
az group create --name rg-payroll-prod --location westeurope
az group delete --name rg-payroll-test --yes   # removes everything inside
```

### Subscriptions

A **subscription** is a unit of management, billing, and scale. Every resource group lives in one subscription, and you need a subscription to use Azure at all. A subscription is linked to an Azure account and trusts a single Microsoft Entra tenant for identity.

Subscriptions act as two kinds of boundary:

- **Billing boundary**: each subscription gets its own invoice and cost reports, so organizations often create separate subscriptions per department or per project.
- **Access control boundary**: you can apply access management policies at the subscription level, for example to give one team full control of its own subscription while keeping it out of others.

Common reasons to create additional subscriptions: separate environments (production vs development), separate organizational units, separate billing, or hitting a subscription-level limit on certain resource types.

### Management groups

When an organization has many subscriptions, managing access and policy one subscription at a time becomes tedious. **Management groups** sit above subscriptions and let you apply governance once to many subscriptions.

- Any RBAC role assignment or Azure Policy assigned to a management group is **inherited** by all subscriptions, resource groups, and resources beneath it.
- Management groups can be **nested** (a hierarchy of management groups), up to six levels deep, not counting the root level or the subscription level.
- Each management group and each subscription can have **only one parent**, but a management group can have many children.
- Every directory has a single top-level **root management group**.
- A directory can hold up to 10,000 management groups (at the time of writing).

## The hierarchy

From top to bottom:

```text
Root management group
 └─ Management group(s)        (can be nested)
     └─ Subscription(s)
         └─ Resource group(s)  (cannot be nested)
             └─ Resource(s)
```

Settings flow **down** the hierarchy. A policy that limits VM creation to approved regions, assigned at a management group, applies to every subscription and resource below it. A role granted on a resource group applies to every resource inside that group but not to other resource groups.

Example: Contoso creates a "Production" management group containing three subscriptions. Assigning a policy that requires a "CostCenter" tag at the Production management group enforces the tag in all three subscriptions without configuring each one.

## Exam tips

- Availability zones are separate datacenters **within one region**; region pairs are **two regions** in the same geography. Do not confuse the two.
- Zone-supporting regions have at least three zones, each with independent power, cooling, and networking.
- A resource belongs to exactly one resource group; resource groups cannot be nested; deleting a group deletes its contents.
- Subscriptions are billing and access boundaries. Management groups organize subscriptions and pass policy and RBAC down to them.
- Management groups can be nested; resource groups cannot. Each subscription has only one parent management group.
- Sovereign regions: Azure Government (US) and Azure operated by 21Vianet (China).
