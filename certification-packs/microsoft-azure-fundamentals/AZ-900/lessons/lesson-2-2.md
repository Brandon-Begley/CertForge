Compute and networking are where most Azure workloads start. You need somewhere to run code (a virtual machine, a container, or a function) and a way to connect it to users, other services, and your on-premises network. This objective is broad but shallow: know what each service is for and the scenario that points to it.

## Comparing compute types

| Compute type | What you manage | Starts in | Billing | Good for |
|---|---|---|---|---|
| **Virtual machines** | The guest OS, software, patches | Minutes | While the VM is running (plus disks) | Full control, legacy apps, custom software |
| **Containers** | Your container image and its configuration | Seconds | While containers run | Packaging apps with their dependencies, microservices |
| **Functions** | Only your code | Milliseconds to seconds, on an event | Per execution and duration on consumption-style plans | Event-driven, short tasks |

**Virtual machines** virtualize hardware: each VM runs its own full operating system. **Containers** virtualize the operating system: several containers share the host's OS kernel, so they are lighter and start faster than VMs. **Functions** are serverless: you deploy code and Azure runs it when triggered, scaling automatically and charging only for what runs.

Azure container options include:

- **Azure Container Instances (ACI)**: the simplest way to run a container in Azure with no servers or orchestrator to manage. Good for simple or short-lived tasks.
- **Azure Container Apps**: a serverless container platform with built-in autoscaling (including scale to zero), load balancing, and support for microservices.
- **Azure Kubernetes Service (AKS)**: a managed Kubernetes orchestrator for running large numbers of containers with fine control. Microsoft manages the control plane.

## Virtual machine options

### Azure Virtual Machines

An **Azure VM** is IaaS: you choose the OS image (Windows or Linux), the size (vCPUs and memory), and you manage everything inside. VMs suit situations that need total control: a specific OS version, custom software, or a lift-and-shift migration.

### Virtual Machine Scale Sets

**Azure Virtual Machine Scale Sets** let you create and manage a group of identical, load-balanced VMs. The number of instances can increase or decrease automatically in response to demand or on a schedule. Scale sets also make it easy to update all instances consistently and can spread instances across availability zones.

### Availability sets

An **availability set** groups VMs so that they are not all affected by the same hardware fault or maintenance event. It uses two groupings:

- **Fault domains**: groups of hardware sharing a power source and network switch. VMs in an availability set are spread across up to three fault domains, so a rack failure affects only some of them.
- **Update domains**: groups of VMs that can be rebooted together during planned maintenance. Azure updates one update domain at a time (five by default, configurable up to 20), giving the others time to keep serving.

Availability sets add no cost beyond the VMs themselves. They protect against failures within a datacenter; availability zones protect against the loss of a whole datacenter.

### Azure Virtual Desktop

**Azure Virtual Desktop** is a desktop and application virtualization service. Users connect to a Windows desktop or individual apps running in Azure from almost any device. Benefits include:

- Centralized management and security: data stays in Azure rather than on the user's laptop.
- **Windows multi-session** support, letting several users share one VM efficiently.
- Integration with Microsoft Entra ID and multifactor authentication.

## Resources required for a virtual machine

Creating a VM creates or uses several related resources:

| Resource | Purpose |
|---|---|
| **Size** | vCPU and memory configuration |
| **Disks** | An OS disk, plus optional data disks (managed disks) |
| **Virtual network and subnet** | Where the VM's network interface connects |
| **Network interface (NIC)** | Connects the VM to the subnet |
| **Public IP address** (optional) | Makes the VM reachable from the internet |
| **Network security group** (optional but recommended) | Filters inbound and outbound traffic |

Deleting a VM does not necessarily delete its disks, NIC, or public IP, depending on how it was created. Leftover resources can keep generating charges.

## Application hosting options

| Option | Type | When to choose it |
|---|---|---|
| **Azure App Service** (web apps, API apps, WebJobs) | PaaS | Host web applications, REST APIs, and mobile back ends in .NET, Java, Node.js, Python, PHP, and other languages, on Windows or Linux, with autoscale and deployment slots |
| **Containers** (ACI, Container Apps, AKS) | PaaS / managed | You already package the app as containers or want portability |
| **Virtual machines** | IaaS | You need full OS control or the app cannot run on a managed platform |

App Service is usually the simplest choice for a standard web app because Microsoft handles the OS, patching, and load balancing.

## Virtual networking

### Azure Virtual Network and subnets

An **Azure virtual network (VNet)** is a private network in Azure. It provides isolation and segmentation, lets resources communicate with each other, with the internet, and with on-premises networks, and lets you filter and route traffic.

- A VNet has one or more address spaces (for example, 10.10.0.0/16) and is created in a single region.
- **Subnets** divide the VNet's address space into segments, such as a web tier and a database tier.
- **Network security groups (NSGs)** filter traffic to and from subnets or NICs.
- By default, resources in a VNet can reach the internet outbound. Inbound access from the internet requires a public IP or a public load balancer.

### Virtual network peering

**Peering** connects two VNets so their resources can communicate privately. Traffic travels over Microsoft's backbone network, never the public internet. Peering works within a region and across regions (**global peering**), and it is not transitive by default: if A peers with B and B peers with C, A cannot reach C without additional configuration.

### Azure DNS

**Azure DNS** hosts DNS domains in Azure, using Microsoft's global network of name servers. You can manage your DNS records with the same credentials, billing, and tools as your other Azure resources. Azure DNS also supports **private DNS zones** for name resolution inside VNets. Note that you cannot buy a domain name through Azure DNS itself; you buy it from a registrar (or through App Service domains) and delegate it to Azure DNS.

### Azure VPN Gateway

A **VPN gateway** sends encrypted traffic between an Azure VNet and another location **over the public internet**. It supports:

- **Site-to-site**: connects an on-premises network to Azure.
- **Point-to-site**: connects individual devices (for example, remote workers' laptops) to Azure.
- **Network-to-network** (VNet-to-VNet): connects Azure VNets to each other.

Gateways can be policy-based or route-based (route-based is the common modern choice) and can run **active-standby** (default) or **active-active** for higher availability. Each VNet can have only one VPN gateway.

### Azure ExpressRoute

**ExpressRoute** extends an on-premises network into the Microsoft cloud over a **private connection** provided by a connectivity partner. Traffic **does not travel over the public internet**, which gives more reliability, consistent latency, and higher bandwidth than a typical VPN.

ExpressRoute can connect to Azure services and to Microsoft 365, and **ExpressRoute Global Reach** can link your on-premises sites to each other through the Microsoft backbone. ExpressRoute traffic is not encrypted by default; you can add encryption (for example, IPsec over the circuit or MACsec on ExpressRoute Direct) if required.

| | VPN Gateway | ExpressRoute |
|---|---|---|
| Path | Public internet, encrypted tunnel | Private connection via a provider |
| Setup | Quick, software-defined | Requires a connectivity provider and circuit |
| Bandwidth and latency | Variable | Higher, more predictable |

## Public and private endpoints

A **public endpoint** is a public IP address or URL through which a service (such as a storage account or a SQL database) is reachable over the internet. Access can still be restricted with firewalls and authentication, but the address is internet-facing.

A **private endpoint** is a network interface with a **private IP address from your VNet** that connects privately to a service, powered by **Azure Private Link**. Traffic between your VNet and the service stays on the Microsoft backbone, and you can disable public access to the service entirely. On-premises networks connected through VPN or ExpressRoute can also use the private endpoint.

## Exam tips

- Fault domains protect against hardware failures; update domains protect against planned maintenance reboots.
- Scale sets = many identical VMs with autoscale. Availability sets = spread VMs across hardware in a datacenter.
- "Private connection that does not use the internet" means ExpressRoute; "encrypted tunnel over the internet" means VPN Gateway.
- VNet peering is private and works across regions, but is not transitive by default.
- A private endpoint gives a PaaS service a private IP in your VNet; it is not the same as a service firewall rule.
- Containers share the host OS kernel; VMs each have their own full OS.
