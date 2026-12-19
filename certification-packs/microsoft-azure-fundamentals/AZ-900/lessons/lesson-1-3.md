Cloud services are grouped into three broad types based on how much of the technology stack the provider manages for you: infrastructure as a service (IaaS), platform as a service (PaaS), and software as a service (SaaS). Each step up the list gives you less to manage and less to control. On AZ-900, you will be asked to classify a service, to pick the right type for a scenario, and to apply the shared responsibility model to each type.

## The stack, from bottom to top

Think of any application as a stack of layers:

1. Physical datacenter, network, and hosts
2. Virtualization
3. Operating system
4. Runtime and middleware (for example, .NET, Java, a web server, a database engine)
5. Application code
6. Data, identities, and access

With on-premises IT you manage all six. The service types differ in where the line between "provider manages" and "you manage" falls.

| Layer | IaaS | PaaS | SaaS |
|---|---|---|---|
| Physical infrastructure and virtualization | Provider | Provider | Provider |
| Operating system | You | Provider | Provider |
| Runtime and middleware | You | Provider | Provider |
| Application | You | You | Provider |
| Data, identities, access | You | You | You |

## Infrastructure as a service (IaaS)

**IaaS** is the most flexible cloud service type. The provider supplies and maintains the physical hardware, network connectivity, and physical security. You rent virtual machines, virtual networks, and storage, and you are responsible for everything you put on them: installing and patching the operating system, configuring the network, installing software, and securing it.

**Azure examples**: Azure Virtual Machines, Azure Virtual Network, managed disks, Azure VPN Gateway.

**Advantages**:
- Maximum control over the operating system and software configuration.
- Familiar to IT staff who already manage servers.
- Easiest path to move existing applications to the cloud without changing them.

**Disadvantages**:
- You still patch, back up, and maintain the guest operating system.
- More administrative work than PaaS or SaaS.

**Typical use cases**:
- **Lift-and-shift migration**: moving an on-premises server to an Azure VM with the same configuration, often as a first step into the cloud.
- **Testing and development**: quickly building and tearing down environments that mirror production.
- Applications that need a specific OS version, custom drivers, or software that cannot run on a managed platform.

## Platform as a service (PaaS)

**PaaS** sits in the middle. The provider manages the physical infrastructure **and** the operating system, runtime, middleware, and often development tools and database management. You bring your application code and data. You do not log on to a server to install patches; the platform handles that.

**Azure examples**: Azure App Service, Azure SQL Database, Azure Functions, Azure Container Apps, Azure Cosmos DB, Azure Kubernetes Service (partially; Microsoft manages the control plane while you manage node configuration and workloads).

**Advantages**:
- No OS patching or server maintenance.
- Built-in features such as autoscaling, deployment slots, backups, and high availability.
- Developers can focus on code rather than infrastructure.

**Disadvantages**:
- Less control: you cannot customize the underlying OS or install arbitrary software on the host.
- Applications may need changes to fit the platform's supported languages and runtime versions.

**Typical use cases**:
- **Development framework**: developers build, test, and deploy web apps and APIs without managing servers.
- **Analytics or business intelligence**: managed data services let teams analyze data without running database servers.
- Modernizing an application by moving its database from a VM to Azure SQL Database.

```bash
# Deploying a web app to App Service: no server to build or patch
az webapp up --name contoso-orders --runtime "DOTNETCORE:8.0" --sku B1
```

## Software as a service (SaaS)

**SaaS** is a complete application delivered over the internet, usually on a subscription. The provider runs and maintains everything: infrastructure, platform, and the application itself, including updates. You simply sign in and use it.

**Examples**: Microsoft 365 (email, Office apps, Teams), Dynamics 365, and many third-party products such as online accounting or CRM software.

**Advantages**:
- Fastest to adopt; no installation or maintenance.
- Pay per user or per month, which makes cost easy to predict.
- Accessible from many devices and locations.

**Disadvantages**:
- Least control and flexibility. You can configure the app's settings but cannot change how it is built or hosted.
- You depend on the provider's feature roadmap and release schedule.

**Typical use cases**:
- Email and messaging.
- Business productivity applications.
- Finance, expense tracking, and customer relationship management.

## What is still your job

Even in SaaS, you remain responsible for:

- **Your data**: what is stored, how it is classified, and who it is shared with.
- **Accounts and identities**: creating users, enforcing multifactor authentication, removing departed staff.
- **Devices**: the laptops and phones used to access the service.

This is why a company using Microsoft 365 still needs to manage Microsoft Entra ID accounts and configure sharing policies; the provider cannot decide on your behalf who should see a file.

## Choosing a service type

Ask two questions:

1. **How much control do we need?** If you need to choose the OS version, install agents, or run legacy software, you need IaaS.
2. **How much management do we want to give up?** If you want the platform patched and scaled for you but still write your own code, choose PaaS. If you just want a finished product, choose SaaS.

| Scenario | Best fit |
|---|---|
| Move a legacy line-of-business app to Azure quickly, unchanged | IaaS |
| Developers want to deploy a web API without patching servers | PaaS |
| A small business needs email and document collaboration | SaaS |
| An app requires a custom kernel driver | IaaS |
| A team needs a managed relational database with automatic backups | PaaS |

## Exam tips

- IaaS gives the **most control and the most responsibility**; SaaS gives the **least of both**. PaaS is in between.
- If the question mentions patching the operating system as the customer's job, it is IaaS.
- Azure Virtual Machines = IaaS. App Service, Azure SQL Database, and Azure Functions = PaaS. Microsoft 365 = SaaS.
- "Lift-and-shift with no code changes" points to IaaS.
- Data, accounts, and devices remain the customer's responsibility in every service type, including SaaS.
