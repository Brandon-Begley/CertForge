Every AWS workload that talks to the internet, to other services or to an office network depends on AWS networking. For the Cloud Practitioner exam you need to know the building blocks of a virtual private cloud, the difference between the two main firewall features, what Amazon Route 53 does, and how a company connects its own network to AWS.

## Amazon VPC and its components

An **Amazon Virtual Private Cloud (Amazon VPC)** is a logically isolated section of the AWS Cloud where you launch resources into a network you define. Each VPC belongs to one Region and has an IP address range, written in CIDR notation such as `10.0.0.0/16`.

| Component | Purpose |
|---|---|
| **Subnet** | A range of addresses inside the VPC that lives in exactly one Availability Zone |
| **Public subnet** | A subnet whose route table sends internet traffic to an internet gateway |
| **Private subnet** | A subnet with no direct route to an internet gateway |
| **Route table** | Rules that decide where traffic from a subnet goes |
| **Internet gateway** | Lets resources with public IP addresses communicate with the internet, in both directions |
| **NAT gateway** | Lets resources in a private subnet start outbound connections to the internet (for updates) while blocking inbound connections from the internet |
| **Virtual private gateway** | The AWS-side endpoint for a Site-to-Site VPN or Direct Connect into a VPC |
| **AWS Transit Gateway** | A central hub that connects many VPCs and on-premises networks |
| **VPC peering** | A private connection between two VPCs |
| **VPC endpoint** | Private access to AWS services such as S3 without going over the internet |

A common design: web servers sit in public subnets behind a load balancer; application servers and databases sit in private subnets and reach the internet only through a NAT gateway, if at all. Spreading subnets across two or more Availability Zones adds resilience.

Example route table for a public subnet:

```
Destination     Target
10.0.0.0/16     local
0.0.0.0/0       igw-0a1b2c3d
```

The `local` route allows traffic within the VPC; the default route sends everything else to the internet gateway. A private subnet would point `0.0.0.0/0` at a NAT gateway instead, or have no default route.

## Security in a VPC

Two built-in traffic filters work at different levels:

| Feature | Security group | Network ACL |
|---|---|---|
| Applies to | An instance's network interface | An entire subnet |
| Rule types | Allow only | Allow and deny |
| State | **Stateful**: return traffic is allowed automatically | **Stateless**: return traffic must be explicitly allowed |
| Rule evaluation | All rules considered together | Rules processed in number order, first match wins |
| Default | New group denies all inbound, allows all outbound | Default ACL allows all traffic in and out |

Think of a network ACL as a checkpoint at the border of a neighborhood (subnet) and a security group as the lock on each house (instance). Blocking a specific malicious IP address range is a job for a network ACL because security groups cannot deny.

Other services strengthen network security:

- **Amazon Inspector** automatically scans EC2 instances, container images in Amazon ECR, and Lambda functions for software vulnerabilities and unintended network exposure, then produces prioritized findings. It finds problems; it does not block traffic.
- **AWS Network Firewall** provides managed stateful inspection and filtering for a VPC.
- **AWS WAF** filters web requests (for example SQL injection attempts) in front of CloudFront, an Application Load Balancer or API Gateway.
- **AWS Shield** protects against distributed denial-of-service attacks; Shield Standard is included at no extra cost.
- **VPC Flow Logs** record information about IP traffic going to and from network interfaces, useful for troubleshooting and investigations.

## Amazon Route 53

**Amazon Route 53** is AWS's highly available and scalable **Domain Name System (DNS)** service. Its jobs:

- **Domain registration**: buy and manage domain names such as `example.com`.
- **DNS resolution**: answer queries that turn names into IP addresses or AWS resource endpoints.
- **Health checks**: monitor endpoints and stop sending users to unhealthy ones.
- **Routing policies** that decide which answer to return:

| Policy | Behavior |
|---|---|
| Simple | One record, no special logic |
| Weighted | Split traffic by percentage, for example 90/10 for testing a new version |
| Latency-based | Send users to the Region that gives them the lowest latency |
| Failover | Send traffic to a standby site when the primary fails its health check |
| Geolocation | Answer based on the user's country or continent |
| Geoproximity | Route based on distance to resources, with adjustable bias |
| Multivalue answer | Return several healthy records |

Route 53 is often paired with **Amazon CloudFront**, the content delivery network that caches content at edge locations close to users, and **AWS Global Accelerator**, which routes traffic over the AWS global network to improve performance for global users.

## Connecting to AWS

Companies with offices or data centers need private, secure paths into their VPCs.

| Option | How it works | Strengths | Limits |
|---|---|---|---|
| **AWS Site-to-Site VPN** | Encrypted IPsec tunnels over the public internet between your router and AWS | Quick to set up, low cost | Performance varies with internet conditions |
| **AWS Client VPN** | Individual users connect from their devices with a VPN client | Remote workers | Per-user, not site-wide |
| **AWS Direct Connect** | A dedicated private network connection from your premises to AWS through a Direct Connect location | Consistent performance, high bandwidth, traffic does not cross the public internet | Takes longer to provision; not encrypted by default |

A typical pattern uses Direct Connect as the primary link and a Site-to-Site VPN as a backup. When encryption is required over Direct Connect, companies can run a VPN over it or use MACsec on supported connections.

Example scenario: a hospital transfers large imaging files to AWS every night and needs predictable throughput without traversing the internet. Direct Connect fits. A small branch office that needs encrypted access this week fits Site-to-Site VPN.

## Exam tips

- Security groups are stateful and allow-only at the instance level; network ACLs are stateless, support deny rules, and apply at the subnet level.
- An internet gateway gives two-way internet access for public subnets; a NAT gateway gives private subnets outbound-only access.
- A subnet lives in one Availability Zone; a VPC spans all Availability Zones in its Region.
- Route 53 is DNS (plus domain registration and health checks); CloudFront is content caching. Do not swap them.
- Direct Connect is a private dedicated line with consistent performance; Site-to-Site VPN is an encrypted tunnel over the internet.
- Amazon Inspector identifies vulnerabilities and network exposure; it does not filter traffic like a security group or WAF.
