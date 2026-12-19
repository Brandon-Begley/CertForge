Network costs are easy to overlook because they rarely show up as a single large item. Instead they build up as data transfer between AZs, NAT gateway processing fees, Transit Gateway attachments and internet egress. Exam questions in this area usually describe traffic flowing somewhere expensive and ask how to reroute it, or ask you to pick the cheapest connection type that still meets a bandwidth or reliability requirement. The rule of thumb is simple. Keep traffic private, local and cached wherever you can.

## How AWS charges for data transfer

Exact rates change, but the shape of the pricing is stable.

| Traffic path | Typical charge |
|---|---|
| Internet → AWS (inbound) | No data transfer charge |
| Within the same AZ using private IPs | No charge |
| Between AZs in the same Region | Charged per GB **in each direction** |
| Through a public or Elastic IP, even within a Region | Charged as if it crossed AZs |
| Between Regions | Charged per GB (higher than inter-AZ) |
| AWS → internet (egress) | Highest per-GB rate, tiered by volume |
| AWS origin → Amazon CloudFront | No charge. You pay CloudFront's own (usually lower) egress rates instead. |
| Over AWS Direct Connect (out of AWS) | Lower per-GB rate than internet egress, plus port-hour charges |

Since 2024, AWS also charges hourly for **every public IPv4 address**, whether attached or idle. Removing unneeded public IPs, using IPv6 where possible, and putting instances in private subnets behind a load balancer all reduce this charge.

Design implications:
- Use **private IPs** for service-to-service traffic, not public DNS names that resolve to public addresses.
- Keep chatty components (an app tier and its cache, for example) in the same AZ where availability allows. **Availability Zone affinity** in load balancers and service meshes reduces cross-AZ traffic.
- Replicate data across Regions only when a requirement demands it.

## NAT gateways versus NAT instances

Private subnets need NAT to reach the internet for updates or external APIs. A **NAT gateway** is managed, scales automatically and is highly available within its AZ. It charges an hourly fee **plus a per-GB data processing fee**. A **NAT instance** is an EC2 instance you manage yourself. It is cheaper for very small traffic volumes, but you must patch it, size it, disable source/destination checks and build your own failover. On the exam, NAT instances are rarely the right answer unless the question stresses the lowest possible cost for a tiny, non-critical workload.

### One shared NAT gateway or one per AZ?

| Design | Cost | Availability |
|---|---|---|
| **Single NAT gateway** in one AZ, shared by all private subnets | One hourly charge, but traffic from other AZs pays **cross-AZ transfer** plus processing | If that AZ fails, private subnets in every AZ lose outbound access |
| **One NAT gateway per AZ**, each private subnet routes to its local gateway | More hourly charges | AZ-independent, no cross-AZ NAT traffic |

Production generally uses one per AZ. A dev or test VPC with light outbound traffic can save money with a single shared gateway.

### Remove traffic from the NAT path entirely

The biggest NAT saving is often to stop sending AWS service traffic through it:
- **Gateway VPC endpoints** for **Amazon S3** and **Amazon DynamoDB** are **free**. Add them to the route tables, and traffic to those services bypasses the NAT gateway. This is a very common exam answer.
- **Interface VPC endpoints (AWS PrivateLink)** for other services (ECR, CloudWatch, Secrets Manager, SQS and many more) charge per hour per AZ plus per GB. That is usually less than NAT processing for heavy traffic, and it keeps traffic off the internet.

```text
Route table: private-subnet-a
Destination        Target
10.0.0.0/16        local
pl-xxxx (S3)       vpce-0abc...   <- gateway endpoint, no data processing fee
0.0.0.0/0          nat-0aaa...    <- NAT gateway in the same AZ
```

## Connecting VPCs: peering versus Transit Gateway

| Option | Pricing shape | Strengths | Limits |
|---|---|---|---|
| **VPC peering** | No hourly charge. Data transfer charged as normal inter-AZ or inter-Region (same-AZ traffic over peering is free). | Cheapest for a few VPCs, lowest latency, no bandwidth bottleneck | Not transitive. Full mesh grows as n(n−1)/2 connections. No overlapping CIDRs. |
| **AWS Transit Gateway** | Hourly charge **per attachment** plus **per-GB data processing** | Hub-and-spoke for many VPCs and on-premises networks, central routing, route table segmentation, inter-Region peering | Adds cost for every GB that passes through |
| **AWS PrivateLink** | Per endpoint hour and per GB | Exposes one service to many consumer VPCs without full network connectivity, works with overlapping CIDRs | Service-specific, one direction |
| **AWS Cloud WAN** | Core network and attachment charges | Global, policy-driven WAN across many Regions | More than most small networks need |

Decision guide: two or three VPCs that need to talk, with heavy traffic between a specific pair, should use **peering**. Dozens of VPCs plus VPN and Direct Connect should use **Transit Gateway**. Many teams already use a Transit Gateway and then **add a direct peering connection** for a high-volume VPC pair, which avoids TGW processing charges on that traffic.

## Hybrid connectivity: VPN, Direct Connect or internet

| Option | Bandwidth | Cost shape | Lead time | Choose when |
|---|---|---|---|---|
| **AWS Site-to-Site VPN** | Up to 1.25 Gbps per standard tunnel, or up to 5 Gbps with Large Bandwidth Tunnels on Transit Gateway or Cloud WAN attachments (each connection has two tunnels for redundancy) | Hourly per connection plus standard egress | Minutes | Fast setup, modest bandwidth, backup path, encrypted over internet |
| **Multiple VPNs with ECMP on Transit Gateway** | Aggregate bandwidth across tunnels | More connection hours | Minutes | Need more than one tunnel's throughput without Direct Connect |
| **AWS Direct Connect, dedicated** | 1, 10, 100 or 400 Gbps ports | Port hours plus **reduced** data transfer out rate | Weeks to months | Large steady transfer volumes, consistent latency, private path |
| **AWS Direct Connect, hosted** (via a partner) | 50 Mbps up to 25 Gbps | Port hours plus reduced DTO | Days to weeks | Need a dedicated line at smaller capacity |
| **Internet / client VPN** | Varies | Lowest fixed cost | Immediate | Low volume, non-sensitive, or per-user remote access |

Cost reasoning:
- Direct Connect has a fixed monthly port cost, but **lower per-GB egress**. With large, steady outbound volumes, the egress savings can outweigh the port fee. With small or occasional traffic, a VPN is cheaper.
- Pick a **Direct Connect speed** that matches sustained demand with headroom. Paying for 10 Gbps to move 400 Mbps wastes money. Hosted connections let you buy a smaller slice. Link aggregation groups (LAGs) combine ports when one is not enough.
- A **Site-to-Site VPN as backup** to Direct Connect is the cost-effective way to add resilience. A second Direct Connect at a different location is the higher-cost, higher-resilience option.
- Direct Connect is not encrypted by default. Add **MACsec** on supported ports, or run a VPN over the Direct Connect connection, if encryption is required.

## Content delivery and edge

**Amazon CloudFront** caches content at edge locations. It lowers origin load, so you need fewer or smaller origin servers. It lowers egress cost, because origin-to-CloudFront transfer from AWS origins is free and CloudFront's rates are typically lower than direct internet egress. It also improves latency. You can restrict **price classes** to exclude the most expensive edge regions when your audience is concentrated elsewhere. Higher cache hit ratios (sensible TTLs, fewer cache-key variations, **Origin Shield**) increase the savings.

Choose a CDN when content is read many times by users who are spread out geographically: static assets, video, software downloads, cacheable API responses. A CDN helps little for unique, per-user, write-heavy traffic.

**AWS Global Accelerator** gives two static anycast IP addresses and routes users over the AWS backbone to the nearest healthy endpoint. It improves performance and failover for TCP/UDP applications (gaming, VoIP, non-HTTP protocols) and for HTTP applications that need static IPs. It **does not cache**, and it adds a fixed hourly fee plus a data transfer premium. For cacheable HTTP content, CloudFront is the cheaper answer.

## DNS and load balancing

- **Amazon Route 53 alias records** to AWS resources (ELB, CloudFront, S3 websites, API Gateway) are free to query. CNAME queries are charged. Alias records also work at the zone apex.
- Routing policies (latency, geolocation, geoproximity, weighted, failover) steer users to the closest or cheapest healthy endpoint.
- **Route 53 Resolver endpoints** for hybrid DNS charge per ENI-hour. Share them centrally across VPCs with Resolver rules and AWS RAM instead of deploying them in every VPC.
- One **Application Load Balancer** with host- and path-based rules can serve many applications. That removes the hourly cost of separate load balancers. Cross-zone load balancing is on by default for ALB and off by default for NLB. On NLB, enabling it creates cross-AZ data charges.

## Throttling strategies

Throttling protects back ends from overload so you do not have to over-provision for spikes, and it stops runaway clients from generating cost.
- **Amazon API Gateway**: account-level, stage-level and method-level throttles (a steady rate plus a burst, using a token bucket). **Usage plans with API keys** set per-client quotas and rates.
- **AWS WAF rate-based rules** block or challenge IPs that exceed a request rate.
- **Amazon SQS** buffers requests so consumers process at a steady rate, instead of scaling up for momentary peaks.
- **Lambda reserved concurrency** caps how many copies of a function run at once. That protects a downstream database and limits cost.
- Clients should use **exponential backoff with jitter** when they receive HTTP 429 or throttling errors.

## Reviewing existing workloads

Use the tools together:
- **Cost Explorer** grouped by usage type (for example `DataTransfer-Regional-Bytes`, `NatGateway-Bytes`) to find expensive paths.
- **Cost and Usage Report / Data Exports** for per-resource detail, queried with Athena.
- **VPC Flow Logs** to see which sources and destinations generate the traffic.
- **Cost allocation tags** on NAT gateways, Transit Gateway attachments and load balancers to charge network cost back to teams. Under **consolidated billing**, data transfer volume tiers are pooled across accounts.
- **AWS Budgets** alerts on data transfer spend, and **Cost Anomaly Detection** for sudden spikes.

Typical findings: S3 traffic flowing through NAT (fix with a gateway endpoint), cross-AZ chatter (fix with AZ-aware design), a Transit Gateway carrying bulk traffic between two VPCs (fix with peering), and internet egress for downloadable content (fix with CloudFront).

## Exam tips

- Private subnet to S3 or DynamoDB is expensive through a NAT gateway. A gateway VPC endpoint is free and is almost always the answer.
- One NAT gateway per AZ for production resilience. A single shared NAT gateway only when cost matters more than AZ independence.
- VPC peering has no hourly charge and is non-transitive. Transit Gateway charges per attachment and per GB but scales to many VPCs.
- Direct Connect lowers per-GB egress and gives consistent performance, but takes weeks to provision. VPN is quick and cheap for modest bandwidth or as a backup.
- CloudFront caches and cuts egress. Global Accelerator provides static IPs and fast failover for non-cacheable or non-HTTP traffic, and costs extra.
- Inbound data transfer is free. Cross-AZ, cross-Region and internet egress are not.
