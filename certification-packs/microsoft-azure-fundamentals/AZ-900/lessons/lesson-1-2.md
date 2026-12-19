Organizations move to the cloud for concrete reasons: applications that stay up, capacity that follows demand, costs they can forecast, and security and management capabilities that would be hard to build alone. AZ-900 groups these benefits into four areas. Exam questions usually describe a situation and ask which benefit it illustrates, so the key skill is telling similar-sounding terms apart, such as scalability versus elasticity or reliability versus availability.

## High availability

**High availability** means keeping an application running and reachable with as little downtime as possible, even when individual components fail. In Azure you achieve it by removing single points of failure: running several virtual machines behind a load balancer, spreading them across availability zones, or using services that replicate data automatically.

Availability is often expressed as a percentage of uptime over a month. Microsoft publishes a **service-level agreement (SLA)** for each service that states the uptime it commits to and the service credits you receive if it falls short. The exact percentages vary by service and configuration and change over time, so check the current SLA document rather than memorizing numbers. What matters for the exam:

- Different services have different SLAs.
- The SLA for a deployment often improves when you add redundancy (for example, several VMs across zones instead of one VM).
- Some free or preview offerings carry no SLA at all.
- When an application depends on several services in a chain, the overall (composite) availability is lower than that of any single service in the chain.

## Scalability and elasticity

**Scalability** is the ability to adjust resources to meet demand. If traffic doubles, you add capacity; when it drops, you remove capacity and stop paying for it.

| Type | What changes | Example |
|---|---|---|
| **Vertical scaling** (scale up / scale down) | The power of a single resource | Moving a VM from 4 vCPUs to 16 vCPUs, or adding memory |
| **Horizontal scaling** (scale out / scale in) | The number of resources | Going from 2 web server instances to 10 |

Vertical scaling has a ceiling (the largest available size) and often requires a restart. Horizontal scaling can grow much further and fits naturally with load balancing.

**Elasticity** is scaling that happens **automatically** in response to demand. Autoscale rules in Azure Virtual Machine Scale Sets or App Service can add instances when CPU usage stays high and remove them when it falls. A retailer that sees ten times normal traffic on a sale day benefits from elasticity because it does not have to predict the spike or pay for peak capacity all year.

## Reliability

**Reliability** is the ability of a system to recover from failures and continue to function. It is closely related to availability but emphasizes resilience and recovery: how the system behaves when something breaks.

The cloud supports reliability because:

- Azure runs in many regions worldwide, so you can deploy an application in more than one region and fail over if a whole region has a problem.
- Availability zones let you spread workloads across physically separate datacenters within a region.
- Many services replicate data automatically (for example, storage redundancy options) and offer built-in backup and disaster recovery features such as Azure Backup and Azure Site Recovery.

Reliability is also a pillar of the **Microsoft Azure Well-Architected Framework**, which gives design guidance for building workloads that tolerate failure.

## Predictability

**Predictability** comes in two forms.

**Performance predictability** means you can be confident about how your application will perform for users. Autoscaling, load balancing, and global distribution help keep response times consistent as demand changes.

**Cost predictability** means you can forecast what your cloud spending will be. Tools that support this include:

- **Azure Pricing Calculator**: estimate the monthly cost of services you plan to deploy.
- **Azure Migrate business case**: when planning a migration, compare the cost of running discovered on-premises workloads with running them in Azure. (This replaces the older standalone TCO Calculator, which Microsoft has retired.)
- **Microsoft Cost Management**: track actual spending, set budgets, and receive alerts when spending approaches a threshold.

Predictability, like reliability, is supported by Well-Architected Framework guidance (notably the cost optimization and performance efficiency pillars).

## Security

Azure offers security capabilities across every service model. With IaaS, you get maximum control over the operating system and installed software, so you can configure security exactly as you want, but you also carry more of the work. With PaaS and SaaS, Microsoft takes on patching and maintenance of the platform, which removes a whole class of tasks from your list.

Cloud providers also operate at a scale most organizations cannot match. Examples:

- Built-in protection against distributed denial-of-service (DDoS) attacks at the platform level, with **Azure DDoS Protection** available for enhanced protection.
- Physical security of datacenters handled entirely by Microsoft.
- Centralized identity through **Microsoft Entra ID** (formerly Azure Active Directory), with multifactor authentication and Conditional Access.
- Security posture management and threat protection through **Microsoft Defender for Cloud**.

## Governance

**Governance** is about making sure resources are deployed and used according to your organization's rules: approved regions, required tags, allowed VM sizes, regulatory standards. The cloud helps because these rules can be enforced automatically across every subscription.

- **Azure Policy** can deny the creation of non-compliant resources or flag them for review.
- **Templates** (such as Bicep or ARM templates) ensure resources are deployed in a standard, approved configuration every time.
- **Resource locks** prevent accidental deletion or modification of critical resources.
- Compliance reporting shows which resources meet a standard and which do not, and Azure holds many industry and regional certifications.

## Manageability

Manageability in the cloud has two sides.

**Management of the cloud** is about managing your resources themselves, and the cloud does much of it for you:

- Automatically scale resource deployment based on need.
- Deploy resources from preconfigured templates, removing manual configuration.
- Monitor the health of resources and automatically replace failing ones.
- Receive automatic alerts based on configured metrics.

**Management in the cloud** is about how you interact with your environment. Azure gives you several interfaces, all backed by the same Azure Resource Manager API:

- The **Azure portal**, a web-based interface.
- **Azure CLI** and **Azure PowerShell**, for scripting and automation.
- **REST APIs** and SDKs, for programmatic control.
- **Azure Cloud Shell**, a browser-based shell with the CLI and PowerShell preinstalled.
- **Microsoft Copilot in Azure**, an AI assistant in the portal that can answer questions about your resources and help with tasks.

```bash
# The same action from the CLI that you could do in the portal
az group create --name rg-demo --location eastus
```

## Exam tips

- Scalability is the ability to scale; **elasticity** is scaling **automatically** with demand.
- Vertical = bigger or smaller resource (scale up/down). Horizontal = more or fewer instances (scale out/in).
- Availability is about uptime; reliability is about recovering from failure. Multi-region and multi-zone deployments support both.
- Cost predictability tools: Pricing Calculator (estimate new deployments) and Cost Management (track and budget actual spend). The standalone TCO Calculator has been retired.
- Governance scenarios ("ensure resources can only be created in approved regions") point to Azure Policy, not to role-based access control.
- An SLA is a financial commitment with service credits, not a guarantee that outages will never happen.
