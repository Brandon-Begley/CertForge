Network performance questions ask how to get traffic to the right place quickly, how to spread it across resources, and how to connect VPCs, data centres, and services without hitting a scaling wall later. The decisions break down into four layers: the edge, load balancing, VPC design, and connectivity.

## Edge services: CloudFront vs Global Accelerator

| | **Amazon CloudFront** | **AWS Global Accelerator** |
|---|---|---|
| What it does | Content delivery network: caches content at edge locations and proxies dynamic requests | Gives two static anycast IP addresses; routes TCP/UDP traffic over the AWS backbone to the nearest healthy endpoint |
| Protocols | HTTP and HTTPS (including WebSocket) | TCP and UDP |
| Caching | Yes | No |
| Typical use | Websites, APIs, video streaming, S3 static content | Gaming, VoIP, IoT, non-HTTP apps, apps that need fixed IPs for allow-listing, fast multi-Region failover |
| Endpoints | S3, ALB, EC2, API Gateway, any HTTP origin; VPC origins for private ALB/NLB/EC2 | ALB, NLB, EC2, Elastic IP addresses in one or more Regions |

Rules of thumb: cacheable HTTP content → CloudFront. Non-HTTP protocols, static IPs, or deterministic Regional failover within seconds → Global Accelerator. Both use the AWS global network, both integrate with AWS Shield for DDoS protection.

CloudFront features that improve performance: origin groups for failover, Origin Shield as an extra caching layer to reduce origin load, cache policies that control which headers and query strings form the cache key, and edge compute with CloudFront Functions or Lambda@Edge.

## Load balancing

| Load balancer | OSI layer | Choose it when |
|---|---|---|
| **Application Load Balancer (ALB)** | 7 (HTTP/HTTPS, gRPC, WebSocket) | Routing by path, host, header, query string; microservices and containers; Lambda targets; authentication with Amazon Cognito or OIDC; AWS WAF integration |
| **Network Load Balancer (NLB)** | 4 (TCP, UDP, TLS) | Millions of requests per second with very low latency, static IP or Elastic IP per AZ, preserving source IP, non-HTTP protocols, PrivateLink endpoint services |
| **Gateway Load Balancer (GWLB)** | 3 (IP packets, GENEVE) | Inserting fleets of third-party virtual appliances (firewalls, IDS/IPS) transparently into traffic paths |

Strategies to know:

- **Cross-zone load balancing** spreads traffic evenly across targets in all enabled AZs. It is on by default for ALB and off by default for NLB and GWLB.
- **Routing algorithms**: ALB defaults to round robin and also supports least outstanding requests (good when request durations vary) and weighted random with anomaly mitigation.
- **Sticky sessions** bind a client to one target; they hurt even distribution. Prefer externalising session state (ElastiCache, DynamoDB) so any target can serve any request.
- **Weighted target groups** on ALB support blue/green and canary releases.
- **Connection draining (deregistration delay)** lets in-flight requests finish when a target leaves.
- **DNS-level balancing with Amazon Route 53**: latency-based routing sends users to the Region with lowest latency; geolocation and geoproximity routing route by user location; weighted routing splits traffic; failover routing uses health checks.

## Designing the VPC

### IP addressing

A VPC has a primary IPv4 CIDR block between /16 and /28, and you can add secondary CIDR blocks later. AWS reserves five addresses in every subnet (the first four and the last), so a /24 subnet provides 251 usable addresses. Plan for growth:

- Use large, non-overlapping ranges from RFC 1918 space, coordinated with on-premises networks and other VPCs, because peering, Transit Gateway, and VPN all require non-overlapping CIDRs.
- Size subnets generously for services that consume many IPs: EKS pods (VPC CNI gives each pod a VPC IP), Lambda in a VPC, and load balancers.
- Use **Amazon VPC IP Address Manager (IPAM)** to plan and allocate CIDRs across accounts.
- **IPv6** (dual-stack) removes address exhaustion concerns; use an egress-only internet gateway for outbound-only IPv6.

### Subnet tiers and routing

A classic three-tier design repeats this pattern in each of at least two AZs:

| Tier | Route table | Contents |
|---|---|---|
| Public | 0.0.0.0/0 → internet gateway | Load balancers, NAT gateways, bastion hosts |
| Private (application) | 0.0.0.0/0 → NAT gateway in the same AZ | EC2 instances, containers, Lambda ENIs |
| Private (data) | No internet route | RDS, ElastiCache |

Deploy one NAT gateway per AZ so an AZ failure does not cut off outbound traffic in the others and to avoid cross-AZ data charges. Use **gateway VPC endpoints** for S3 and DynamoDB (free, added as route table entries) so heavy data traffic does not pass through NAT gateways.

## Connectivity options

| Option | What it connects | Performance and trade-offs |
|---|---|---|
| **AWS Site-to-Site VPN** | On-premises network to VPC or Transit Gateway over IPsec on the internet | Quick to set up, encrypted, but internet-dependent latency and limited per-tunnel bandwidth (scale with ECMP over Transit Gateway). Accelerated VPN uses Global Accelerator |
| **AWS Client VPN** | Individual users to AWS | Managed OpenVPN-based remote access |
| **AWS Direct Connect** | Dedicated private connection from data centre to AWS | Consistent latency, high bandwidth (dedicated connections from 1 Gbps upwards, hosted connections at smaller speeds), lower data transfer out cost. Takes weeks to provision. Not encrypted by default: add MACsec (on supported dedicated ports) or run VPN over it |
| **VPC peering** | Two VPCs, same or different Region/account | Low latency, no bandwidth bottleneck, but non-transitive: a full mesh becomes unmanageable beyond a handful of VPCs |
| **AWS Transit Gateway** | Hub for many VPCs, VPNs, and Direct Connect gateways | Transitive hub-and-spoke routing, route tables for segmentation, inter-Region peering. The scalable answer for dozens to thousands of VPCs |
| **AWS Cloud WAN** | Global network across Regions and on-premises, defined by policy | Centrally managed global WAN built on the AWS backbone |
| **AWS PrivateLink (interface endpoints)** | Private access to a single service in another VPC or to AWS services | One-way, service-level access; works with overlapping CIDRs; provider exposes an NLB-fronted endpoint service |
| **Amazon VPC Lattice** | Service-to-service connectivity across VPCs and accounts | Application-layer networking with auth policies, no need to manage routing between VPCs |

Combining options is common: Direct Connect for primary connectivity with Site-to-Site VPN as a backup, or two Direct Connect connections at different locations for maximum resilience.

## Topologies

- **Multi-tier**: public load balancer → private application tier → isolated data tier, spread across AZs.
- **Hub and spoke**: Transit Gateway connecting many application VPCs, a shared services VPC, an inspection VPC (with Network Firewall or GWLB appliances), and on-premises connections.
- **Hybrid**: Direct Connect gateway or VPN attached to Transit Gateway, Route 53 Resolver inbound and outbound endpoints for DNS between on-premises and AWS.
- **Global**: Route 53 latency routing or Global Accelerator in front of stacks in several Regions; CloudFront for static and cacheable content; data replicated with Aurora Global Database, DynamoDB global tables, or S3 Replication.

Example: a company with 60 VPCs across several accounts uses a mesh of VPC peering and is adding 20 more VPCs plus a Direct Connect link. Peering connections grow roughly with the square of the number of VPCs, and peering does not carry on-premises traffic transitively. Transit Gateway with a Direct Connect gateway scales to the new requirement with one attachment per VPC.

## Placement of resources

- Put compute close to its users (Region choice, Local Zones for metro latency, edge caching) and close to its data (same Region, same AZ for chatty tiers).
- Cluster placement groups give the lowest inter-instance latency for HPC.
- Use Enhanced Networking (ENA) and instance types with higher network bandwidth for network-bound workloads; EFA for MPI.
- Keep the load balancer, NAT gateway, and targets in the same set of AZs.

## Exam tips

- Static IP addresses for a global application with fast failover: Global Accelerator. Static IP per AZ for one Regional app: NLB.
- Path-based or host-based routing to microservices: ALB.
- Many VPCs plus on-premises needing transitive routing: Transit Gateway, not VPC peering.
- Exposing one service to many consumer VPCs, possibly with overlapping CIDRs: PrivateLink.
- Direct Connect is not encrypted by default and takes time to provision; VPN is the quick or backup option.
- Large S3 or DynamoDB traffic from private subnets: gateway endpoints instead of NAT gateways.
