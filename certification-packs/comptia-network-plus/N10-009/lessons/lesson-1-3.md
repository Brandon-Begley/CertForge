Most organizations now run at least part of their infrastructure in the cloud, and network administrators are the ones who must connect it, secure it, and explain what it costs in performance. This objective checks that you understand the building blocks of cloud networking and the vocabulary used to describe cloud services.

## Network functions virtualization (NFV)

**Network functions virtualization** means running network services such as routing, firewalling, load balancing, and VPN termination as software on general-purpose servers instead of dedicated hardware. Cloud providers depend on NFV: when you add a "virtual firewall" or "virtual router" to a cloud network, you are deploying a virtualized network function.

Benefits include fast deployment, the ability to scale up or down, and lower hardware costs. The tradeoff is that performance depends on the underlying compute resources, and you may lose some of the specialized hardware acceleration a physical appliance offers.

## Virtual private cloud (VPC)

A **virtual private cloud (VPC)** is a logically isolated section of a public cloud that belongs to one customer. (Some providers use the name *virtual network* or *VNet* for the same idea.) Inside it you control:

- The **IP address range**, usually chosen from private RFC 1918 space such as `10.0.0.0/16`.
- **Subnets**, which divide the VPC. A **public subnet** has a route to the internet through an internet gateway. A **private subnet** does not have a direct inbound path from the internet.
- **Route tables**, which decide where traffic from each subnet goes.
- **Gateways** and **security controls**, covered next.

Think of a VPC as your own data center network, drawn in software on top of the provider's shared infrastructure.

## Securing cloud networks

Cloud providers offer two common layers of traffic filtering. The names vary by vendor, but the exam uses these general terms.

| Control | Applied to | Typical behavior |
|---|---|---|
| **Network security group** | Individual virtual machines or network interfaces (instance level) | Usually **stateful**: if outbound traffic is allowed, the reply is allowed automatically |
| **Network security list** (often similar to a network ACL) | An entire subnet | Often **stateless**: return traffic must be allowed by its own rule |

Using both gives defense in depth: the subnet-level list acts as a broad boundary, and the instance-level group controls exactly which ports each server exposes. Exact behavior differs between providers, so always check how a specific platform evaluates rules.

## Cloud gateways

### Internet gateway

An **internet gateway** connects a VPC to the internet. Resources in a public subnet that have public IP addresses can send and receive internet traffic through it. Without an internet gateway attached and a matching route, nothing in the VPC can reach the internet directly.

### NAT gateway

A **NAT gateway** lets resources in a **private subnet** start **outbound** connections to the internet (for example, to download software updates) while preventing unsolicited inbound connections from the internet. It translates the private source addresses to its own public address. The NAT gateway itself sits in a public subnet and uses the internet gateway to reach the internet.

A quick way to remember the difference: an internet gateway is a two-way door for public resources; a NAT gateway is a one-way exit for private ones.

## Cloud connectivity options

How does your on-premises network reach your VPC?

### VPN

A **site-to-site VPN** builds an encrypted IPsec tunnel from your on-premises firewall or router to a virtual gateway in the cloud, over the public internet. It is fast to set up and inexpensive. Because it rides the internet, bandwidth and latency can vary, and throughput is limited by the tunnel endpoints.

### Direct connection

A **direct connection** is a private, dedicated circuit from your facility (or a colocation facility) into the provider's network, bypassing the public internet. Providers sell this under different product names. It offers more consistent latency, higher bandwidth, and often lower data-transfer costs at volume, but it takes longer to provision and costs more up front. Because the link itself is not necessarily encrypted, some organizations also run a VPN over it.

| | Site-to-site VPN | Direct connection |
|---|---|---|
| Path | Public internet | Private dedicated link |
| Setup time | Minutes to hours | Weeks, often |
| Performance | Variable | Predictable |
| Cost | Low | Higher |
| Encryption | Built in (IPsec) | Not inherent; add if required |

## Deployment models

| Model | Description | Example scenario |
|---|---|---|
| **Public cloud** | Infrastructure owned by a provider and shared by many customers | A startup hosts its web app on a major cloud platform |
| **Private cloud** | Cloud-style infrastructure dedicated to one organization, on premises or hosted | A bank runs its own virtualized platform for regulatory reasons |
| **Hybrid cloud** | A combination of public and private (or on-premises) that work together | A company keeps sensitive databases in house but bursts web servers to the public cloud |

You may also see **community cloud**, which is shared by organizations with similar requirements, such as several government agencies.

## Service models

The service model tells you **who manages what**. As you move from IaaS to SaaS, the provider takes on more responsibility and the customer has less control.

| Model | Provider manages | Customer manages | Example |
|---|---|---|---|
| **IaaS** (infrastructure as a service) | Physical hardware, storage, networking, virtualization | Operating system, runtime, applications, data | Renting virtual machines and virtual networks |
| **PaaS** (platform as a service) | Everything in IaaS plus the operating system and runtime | Applications and data | A managed platform where developers just deploy code |
| **SaaS** (software as a service) | The entire application stack | Their data, users, and settings | Web-based email or office suites |

This division is part of the **shared responsibility model**: security and maintenance are split between the provider and the customer, and the split depends on the service model.

## Scalability, elasticity, and multitenancy

- **Scalability** is the ability to add capacity to handle growth. **Vertical scaling** (scaling up) gives a server more CPU or memory. **Horizontal scaling** (scaling out) adds more servers, usually behind a load balancer.
- **Elasticity** is scaling that happens **automatically and in both directions**: resources grow during a spike and shrink when demand drops, so you pay only for what you use. All elastic systems are scalable, but a scalable system is not necessarily elastic.
- **Multitenancy** means many customers (tenants) share the same physical infrastructure while being logically isolated from each other. It is what makes public cloud economical. The risks are a weakness in isolation and the "noisy neighbor" effect, where one tenant's heavy use affects others' performance.

## Exam tips

- VPC = your isolated private network inside a public cloud, with your own subnets and route tables.
- Internet gateway allows two-way internet access for public resources; NAT gateway allows outbound-only access for private resources.
- Security groups attach to instances and are typically stateful; security lists or network ACLs attach to subnets and are often stateless.
- VPN to the cloud is cheap and quick but uses the internet; a direct connection is private and consistent but slower to provision and more expensive.
- Elasticity means automatic scale up **and** down; scalability alone does not imply automation.
- IaaS gives you the most control; SaaS gives you the least.

## Check yourself

1. Servers in a private subnet need to download patches from the internet but must never accept inbound connections from it. What should you deploy?
**Answer:** A NAT gateway (placed in a public subnet), with a route from the private subnet pointing to it.

2. Which service model lets developers deploy code without managing operating systems?
**Answer:** PaaS.

3. A retailer's web tier automatically adds servers during holiday traffic and removes them afterward. Which cloud concept is this?
**Answer:** Elasticity.

4. Which connectivity option gives predictable latency without traversing the public internet?
**Answer:** A direct connection (a dedicated private circuit to the cloud provider).
