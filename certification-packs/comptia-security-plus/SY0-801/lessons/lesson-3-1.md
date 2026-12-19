Where a system runs and how it is built decide who is responsible for securing it, how it fails, and how quickly it can be restored. Security architects compare these trade-offs before a single server is deployed.

## Cloud models

### Deployment models

| Model | Who uses it | Security implications |
|---|---|---|
| Public | Many unrelated customers share a provider's infrastructure | Low upfront cost and fast scaling; less control, shared infrastructure, and heavy reliance on getting your own configuration right |
| Private | One organization, either on-premises or hosted for it alone | Most control and isolation; highest cost and the organization carries more of the security work |
| Community | Several organizations with shared needs (for example, government agencies or hospitals) share infrastructure | Shared cost and common compliance focus; trust and governance must be agreed among members |
| Hybrid | A mix, typically private plus public, connected together | Flexibility, but the connections between environments and consistent policy across them become the weak points |

### The shared responsibility model

In every cloud model, security duties are split between provider and customer. The provider always secures the physical data centers and the underlying hardware. The customer always remains responsible for its data, its user accounts, and who has access. Between those two extremes, the split depends on the service type:

| Service | Provider typically handles | Customer typically handles |
|---|---|---|
| IaaS | Physical facilities, hardware, hypervisor | OS, patching, applications, network settings, data, identities |
| PaaS | Above plus OS and runtime | Application code, configuration, data, identities |
| SaaS | Nearly all of the stack | Data, user access, and the app's security settings |

Most cloud breaches come from the customer side of this line: misconfigured storage, weak access policies, and stolen credentials.

### Serverless, multicloud, and IaC

- **Serverless**: you deploy functions and the provider runs them on demand. There is no OS for you to patch, which shrinks your duties, but you still own the code, its permissions, and its dependencies. Each function should have only the permissions it needs.
- **Multicloud**: using more than one cloud provider. It reduces dependence on a single vendor and can improve resilience, but each provider has different tools and settings, so staff need broader skills and policies can drift apart.
- **Infrastructure as Code (IaC)**: servers, networks, and policies defined in configuration files and deployed automatically. Benefits include consistency, version history, peer review, and the ability to scan templates for security mistakes before deployment. The risk is that one bad template, or a secret written into it, is reproduced everywhere it is used.

## Microservices

A **microservices** architecture breaks an application into small, independent services that talk to each other through APIs. Failures can be contained to one service, and each service can be scaled and updated separately. The cost is a larger attack surface: many more APIs, many more service-to-service connections that each need authentication and encryption, and more components to monitor. Compare this with a **monolithic** application, which has fewer internal connections but where one flaw can affect everything.

## On-premises, OT, and air gaps

- **On-premises**: the organization owns and runs everything. It has full control and full responsibility, including physical security, power, cooling, and hardware replacement.
- **Operational technology (OT)**: systems that control physical processes, such as industrial control systems, SCADA, building management, and medical devices. Availability and safety usually come first, systems may run for decades, and patching can require a planned shutdown. Many OT devices were never designed for hostile networks.
- **Air-gapped network**: a network with no connection to other networks, including the internet. It is a strong control for highly sensitive or critical systems, but it is not a guarantee: removable media, maintenance laptops, and insiders can still bridge the gap. Updates and monitoring are also harder.

## Segmentation

| Type | How it works | Example |
|---|---|---|
| Physical segmentation | Separate hardware: different switches, cables, and sometimes rooms | An OT network on its own switches with no shared equipment |
| Logical segmentation | Separation enforced by configuration on shared hardware | VLANs, subnets with firewall rules, cloud security groups |

Physical separation is stronger but costly and inflexible. Logical separation is cheaper and easier to change, but a configuration error or a flaw in the shared device can undo it.

## Technical considerations

- **Availability**: how much downtime the business can tolerate. Redundant components, multiple sites or cloud regions, and load balancing raise it.
- **Resilience**: the ability to keep working, perhaps in a reduced way, when parts fail, and to bounce back.
- **Ease of recovery**: how quickly a system can be restored. Automated rebuilds from IaC templates and tested backups are far faster than rebuilding by hand.
- **Proprietary versus open source**: proprietary products come with vendor support and accountability, but the code cannot be inspected and you depend on the vendor. Open source can be reviewed by anyone and avoids lock-in, but support and patch timing depend on the project and its community.
- **Usability**: controls that are too painful get bypassed. A secure design that people actually use beats a perfect one they work around.
- **Responsibility**: knowing exactly who patches, monitors, and responds for each component, especially in cloud and outsourced setups.
- **Compute and power requirements**: some designs need significant processing power, which affects cost, cooling, and where they can be deployed; remote or embedded sites may have limited power.

## Business considerations

- **Data sovereignty**: data is subject to the laws of the country where it is stored or processed. Choosing a cloud region is therefore a legal decision as well as a technical one.
- **Data classification**: highly sensitive data may need private infrastructure, stronger encryption, or specific regions.
- **Cost**: capital spending on owned hardware versus ongoing operating costs for cloud services.
- **Ownership**: who owns the hardware, the data, and the risk, and what happens to the data when a contract ends.
- **Environmental requirements**: heat, humidity, space, and physical hazards at the site.
- **Scalability**: how easily capacity can grow or shrink with demand; a strength of cloud models.
- **Risk**: every choice above shifts risk somewhere; the goal is to choose a model whose risks the business understands and accepts.

## Exam tips

- In any cloud model, the customer is always responsible for its own data and access management.
- SaaS shifts the most responsibility to the provider; IaaS leaves the most with the customer.
- Air gaps can be crossed by removable media; they reduce risk, they do not eliminate it.
- VLANs are logical segmentation; separate switches are physical segmentation.
- OT environments put availability and safety first, which is why patching is slow and segmentation is critical.
- Data sovereignty is about the laws of the location where data sits.
