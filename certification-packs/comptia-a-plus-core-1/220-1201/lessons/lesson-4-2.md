Email, file storage, and many business applications now live in the cloud, so technicians constantly support services they do not physically manage. Understanding who owns what, how the cloud is billed, and how it stays available helps you troubleshoot and explain choices to users and managers.

## What makes something "cloud"

Cloud computing means renting computing resources, such as servers, storage, and applications, on demand over a network, usually the internet. Instead of buying hardware up front, an organization uses what it needs and pays for what it consumes. A self-service portal lets customers create and remove resources quickly without waiting on the provider's staff.

## Deployment models

| Model | Who uses it | Example | Trade-offs |
|---|---|---|---|
| Public cloud | Many unrelated customers on the provider's infrastructure | Large commercial cloud providers | Low startup cost, huge scale; less control over the hardware |
| Private cloud | One organization | A company running its own cloud platform in its data center, or a dedicated hosted environment | More control and customization; the organization pays for capacity it may not use |
| Hybrid cloud | One organization using private and public together | Sensitive databases on premises, public web front end in the public cloud | Flexible; more complex to manage and secure |
| Community cloud | Several organizations with shared needs | Agencies or hospitals sharing infrastructure built for their common compliance rules | Shared cost; requires agreement on governance |

## Service models

Service models describe **how much the provider manages** and how much remains your responsibility.

| Layer | On premises | IaaS | PaaS | SaaS |
|---|---|---|---|---|
| Application and data | You | You | You | Provider (you manage your data and users) |
| Runtime and middleware | You | You | Provider | Provider |
| Operating system | You | You | Provider | Provider |
| Virtualization, servers, storage, network | You | Provider | Provider | Provider |

- **Infrastructure as a Service (IaaS).** You rent virtual machines, storage, and networks, and you install and patch the OS and everything above it. Best when you need control, such as moving existing servers to the cloud.
- **Platform as a Service (PaaS).** The provider runs the OS and runtime; you deploy your code or database. Developers focus on the application instead of servers.
- **Software as a Service (SaaS).** You use a finished application through a browser or app, such as web-based email, office suites, or CRM. The provider handles nearly everything.

A quick memory aid: IaaS gives you the building blocks, PaaS gives you a place to build, and SaaS gives you a finished product.

Even with SaaS, the customer is still responsible for things like user accounts, access permissions, and the data they put in. This split is often called the **shared responsibility model**.

## Cloud characteristics

### Shared vs dedicated resources

In most public cloud services, your VMs run on physical hosts **shared** with other customers. Providers also sell **dedicated** hosts or instances that serve only one customer, usually to meet compliance or licensing needs, at a higher price.

### Multitenancy

**Multitenancy** means one set of infrastructure or one application instance serves many customers (tenants), with each tenant's data kept logically separate. A SaaS email platform hosting thousands of companies is multitenant. It lowers cost, but it depends on the provider's isolation being sound.

### Metered utilization

Cloud services are **metered**: the provider measures use, such as compute hours, storage consumed, or data transferred, and bills for it, much like a utility.

- **Ingress** is data flowing into the cloud provider.
- **Egress** is data flowing out of the provider to the internet or another location.

Many providers charge little or nothing for ingress but charge for egress, so moving large amounts of data out, such as restoring backups to an office, can be unexpectedly expensive. Check the specific provider's pricing.

### Elasticity

**Elasticity** is the ability to add resources automatically when demand rises and release them when it falls, so you pay only for what you need at the moment. An online store that adds servers during a holiday sale and removes them afterward is using elasticity. **Scalability** is the related idea of being able to grow capacity over time.

### Availability

Cloud providers spread services across multiple data centers and regions so that a single failure does not take a service down. Availability is usually promised in a **service-level agreement (SLA)** as a percentage of uptime.

| Uptime | Roughly how much downtime per year |
|---|---|
| 99% | About 3.65 days |
| 99.9% | About 8.8 hours |
| 99.99% | About 53 minutes |

Higher availability usually costs more, because it requires redundant resources in multiple locations.

### File synchronization

Cloud storage services keep a copy of files in the cloud and **sync** changes across every device signed in to the account. Edit a document on a laptop and the updated version appears on the phone. Sync also allows sharing with coworkers and version history. Watch for **sync conflicts** when the same file is edited on two devices while one is offline, and remember that sync is not the same as backup: deleting or encrypting a synced file can delete or encrypt it everywhere, though version history and recycle bins can help recover.

## Choosing a model

| Scenario | Likely fit |
|---|---|
| Small business wants email and office apps with no servers to maintain | SaaS, public cloud |
| Developers want to deploy a web app without patching servers | PaaS |
| Company moving existing Windows servers out of its server room | IaaS |
| Bank must keep some data on premises but wants burst capacity | Hybrid cloud |
| Several universities share a research computing platform | Community cloud |

## Exam tips

- IaaS: you manage the OS and up. PaaS: you manage the app and data. SaaS: you mostly just use it.
- Hybrid combines private and public; community is shared by organizations with common requirements.
- Elasticity is automatic growing and shrinking with demand; metered utilization means you pay for what you use.
- Egress, data leaving the cloud, is often the part that costs money.
- Multitenancy means many customers share the same infrastructure with logical separation.
- File sync is not a backup; deletions and corruption sync too.
