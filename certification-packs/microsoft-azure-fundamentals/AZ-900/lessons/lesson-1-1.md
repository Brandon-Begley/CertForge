Cloud computing changes who owns the hardware, who runs it, and how you pay for it. Before you can reason about any Azure service, you need a clear picture of what "the cloud" actually is, how responsibility is split between you and the provider, which deployment model fits which situation, and how the money side works. AZ-900 tests these ideas mostly through short business scenarios, so focus on recognizing the concept behind each description.

## What cloud computing is

**Cloud computing** is the delivery of computing services over the internet: compute power, storage, networking, databases, analytics, and software. Instead of buying and maintaining servers in your own building, you rent capacity from a provider that runs huge pools of shared hardware, and you request what you need on demand, usually in minutes.

A few traits define the cloud:

- **On-demand self-service**: you create resources yourself through a portal, command line, or API without raising a ticket with the provider.
- **Broad network access**: resources are reached over standard networks from many kinds of devices.
- **Resource pooling**: the provider's hardware is shared by many customers, with logical isolation between them.
- **Rapid elasticity**: capacity can grow or shrink quickly, often automatically.
- **Measured service**: usage is metered, and you are billed for what you consume.

## The shared responsibility model

In your own datacenter you are responsible for everything, from the building's power to the passwords on user accounts. In the cloud, responsibility is **shared**: the provider handles some layers and you keep others. How much moves to the provider depends on the service type.

| Responsibility | On-premises | IaaS | PaaS | SaaS |
|---|---|---|---|---|
| Information and data | Customer | Customer | Customer | Customer |
| Devices (phones, PCs) | Customer | Customer | Customer | Customer |
| Accounts and identities | Customer | Customer | Customer | Customer |
| Identity and directory infrastructure | Customer | Customer | Shared | Shared |
| Applications | Customer | Customer | Shared | Microsoft |
| Network controls | Customer | Customer | Shared | Microsoft |
| Operating system | Customer | Customer | Microsoft | Microsoft |
| Physical hosts, network, datacenter | Customer | Microsoft | Microsoft | Microsoft |

Two rules cover most exam questions:

1. **The customer is always responsible** for their data, the devices that access it, and the accounts and identities that use it. No service type removes this.
2. **The cloud provider is always responsible** for the physical datacenter, physical network, and physical hosts.

Everything in between shifts depending on whether you choose IaaS, PaaS, or SaaS. For example, if you run a virtual machine (IaaS), patching the guest operating system is your job. If you use Azure App Service (PaaS), Microsoft patches the underlying OS.

## Cloud models: public, private, and hybrid

| Model | What it is | Strengths | Trade-offs |
|---|---|---|---|
| **Public cloud** | Built, owned, and run by a third-party provider; services offered to anyone who signs up | No capital expense, fast to provision, pay only for what you use, huge scale | Less control over hardware; some regulations may restrict use |
| **Private cloud** | Cloud-style environment used by one organization, in its own datacenter or a dedicated hosted facility | Full control over hardware and security, can meet strict requirements | You buy, operate, and maintain everything; higher upfront cost |
| **Hybrid cloud** | Public and private clouds connected so workloads and data can move or interoperate | Flexibility: keep sensitive or legacy systems on-premises while using public cloud for scale | More complex networking, identity, and management |

**Multi-cloud** is a related idea: using more than one public cloud provider, perhaps because different teams prefer different platforms or a migration is in progress. It is not the same as hybrid, although the two often overlap.

Azure offers tools for spanning these models. **Azure Arc** lets you manage servers, Kubernetes clusters, and databases that run on-premises or in other clouds as if they were Azure resources, applying the same policies and monitoring. **Azure VMware Solution** runs VMware workloads on dedicated hardware inside Azure, which helps organizations migrate VMware environments without rebuilding them.

## Use cases for each model

- **Public cloud**: a startup launching a web app that needs to scale quickly with no upfront hardware budget; a company running short-lived test environments; seasonal workloads.
- **Private cloud**: an organization with regulations or contracts that require full control of the physical environment, or one that has already invested heavily in its own datacenter and wants cloud-style self-service there.
- **Hybrid cloud**: a hospital keeping a patient records system on-premises for compliance while hosting its public website and analytics in Azure; a business using cloud capacity to absorb peaks ("cloud bursting") while keeping its baseline on-premises; a gradual migration where some systems have moved and others have not.

## The consumption-based model

Traditional IT is driven by **capital expenditure (CapEx)**: you buy servers, storage, and network gear up front, then depreciate them over several years. You must guess future demand; if you guess high you waste money, and if you guess low you run out of capacity.

Cloud computing uses an **operational expenditure (OpEx)**, **consumption-based** model. You pay for the resources you use, when you use them, and stop paying when you remove them. Benefits include:

- No large upfront investment.
- No need to buy and manage infrastructure you might not fully use.
- The ability to add capacity when demand rises and release it when demand falls.
- Costs that track actual usage, which makes them easier to tie to a project or department.

The catch is that consumption pricing rewards discipline. Resources left running when nobody needs them still generate charges.

## Comparing cloud pricing models

Azure offers several ways to buy the same capacity. Exact discounts change, so learn the shape of each option rather than a number.

| Pricing option | How it works | Best for |
|---|---|---|
| **Pay-as-you-go** | Billed per second, minute, or hour of use with no commitment | Unpredictable or short-term workloads, testing |
| **Azure Reservations** (reserved instances) | Commit to a specific resource type in a region for one or three years in exchange for a significant discount | Steady, predictable workloads that will run for years |
| **Azure savings plan for compute** | Commit to a fixed hourly spend on compute for one or three years; the discount applies flexibly across eligible services and regions | Steady spend but changing VM sizes or regions |
| **Spot virtual machines** | Use spare capacity at a deep discount; Azure can evict the VM when it needs the capacity back | Interruptible work such as batch jobs, rendering, dev/test |
| **Azure Hybrid Benefit** | Reuse existing Windows Server or SQL Server licenses with Software Assurance (or qualifying subscriptions) to lower cost | Organizations that already own eligible licenses |

## Serverless

**Serverless** computing means you deploy code or workflows without provisioning or managing servers. Servers still exist, but the provider handles them entirely: scaling, patching, and capacity. You are usually billed only when your code runs, measured by executions and execution time, so an idle serverless app can cost little or nothing.

Common Azure serverless services:

- **Azure Functions**: runs small pieces of code in response to events, such as an HTTP request, a new file in storage, a message in a queue, or a timer.
- **Azure Logic Apps**: builds automated workflows with a visual designer and many prebuilt connectors, with little or no code.

Serverless is event-driven and is a good fit for irregular, bursty work. It is less suited to long-running processes that need a constant, dedicated machine.

## Exam tips

- Data, devices, and accounts/identities are always the customer's responsibility, even in SaaS. Physical datacenters are always the provider's.
- "Keep some systems on-premises and use Azure for the rest" describes **hybrid**, not multi-cloud. Using two public providers is multi-cloud.
- CapEx = buy up front; OpEx = pay as you consume. The cloud shifts spending toward OpEx.
- Reservations and savings plans trade a one- or three-year commitment for a discount; Spot VMs trade reliability (eviction) for a discount.
- Serverless does not mean "no servers"; it means you do not manage them, and you typically pay per execution.
- Azure Arc extends Azure management to resources outside Azure; it does not move those resources into Azure.
