Compute is usually the largest line on an AWS bill. Most compute cost questions come down to four choices: **what to run on** (EC2, containers or serverless), **which instance family and size**, **how to pay** (On-Demand, Savings Plans, Reserved Instances or Spot), and **how to scale** so you are not paying for idle capacity. The exam scenario gives you enough clues to make each choice, for example interruptible or not, steady or spiky, production or test, and minutes or hours of runtime.

## Choosing the compute service

| Service | You pay for | Best fit | Watch out for |
|---|---|---|---|
| **AWS Lambda** | Requests plus GB-seconds of execution, nothing when idle | Event-driven, short, spiky or infrequent work, glue code, APIs with low or bursty traffic | 15-minute maximum run time. At very high steady volume it can cost more than containers or EC2. |
| **AWS Fargate** (with ECS or EKS) | vCPU and memory per second while tasks run | Containers without managing servers, steady or long-running services, batch jobs longer than 15 minutes | Higher unit price than well-utilized EC2. **Fargate Spot** cuts cost for interruptible tasks. |
| **Amazon EC2** | Instance time (per second for most Linux), plus EBS | Full OS control, licensing tied to hosts, GPUs, steady high utilization, specialized hardware | You manage patching, scaling and utilization. Idle instances still bill. |
| **ECS or EKS on EC2** | Underlying EC2 instances | Many containers packed onto discounted (Savings Plans or Spot) instances | Cluster management overhead |

The question wording often decides the answer. "LEAST operational overhead" pushes toward Lambda or Fargate. "MOST cost-effective for a steady, always-on, highly utilized workload" often points to EC2 or containers on EC2 with a Savings Plan. A job that runs 2 minutes every hour is a natural Lambda workload. Running an EC2 instance for it means paying for 58 idle minutes of every hour.

**Containers, microservices and serverless** all improve utilization. Several small services share hosts instead of each owning a mostly idle VM. Breaking a monolith into microservices lets each piece scale independently, so you scale only the hot path.

## Instance families, sizes and virtualization

| Family prefix | Optimized for | Example workloads |
|---|---|---|
| **M** | General purpose, balanced | Application servers, small and mid-size databases |
| **T** | Burstable general purpose (CPU credits) | Dev/test, low-traffic web servers, microservices with spiky CPU |
| **C** | Compute | Batch processing, media encoding, high-performance web servers, scientific modeling |
| **R, X, z** | Memory | In-memory databases and caches, real-time big data analytics |
| **I, D, Im/Is** | Storage (local NVMe or HDD instance store) | NoSQL databases, data warehousing, high random I/O |
| **P, G, Trn, Inf** | Accelerated computing (GPU or AWS ML chips) | ML training and inference, graphics rendering |
| **Hpc** | High-performance computing | Tightly coupled simulations |

Suffix letters matter too. **g** means AWS Graviton (Arm). Graviton usually offers better price-performance for code that runs on Arm, such as most Java, Python, Node.js and containerized workloads. **a** means AMD, **i** means Intel, **n** means enhanced networking, and **d** means local NVMe storage. Modern instances run on the **AWS Nitro System**, which offloads virtualization to dedicated hardware so nearly all host resources go to your instance.

**T instances** run at a baseline CPU level and earn credits to burst above it. In **unlimited** mode (the default for T3 and later), sustained bursting above baseline adds charges. If a T instance runs near 100 percent CPU all day, an M or C instance is cheaper and faster.

**Sizing.** Each size step (large → xlarge → 2xlarge) roughly doubles vCPU, memory and price. Use **AWS Compute Optimizer**, which analyzes CloudWatch metrics and recommends a better family or size, and the right-sizing recommendations in Cost Explorer. Memory use is not a default EC2 metric. You need the **CloudWatch agent** to collect it before you can right-size memory-bound workloads with confidence.

## Purchasing options

| Option | Commitment | Discount vs On-Demand | Flexibility | Use for |
|---|---|---|---|---|
| **On-Demand** | None | None | Total | Short-term, unpredictable, or new workloads you cannot yet size |
| **Compute Savings Plans** | $/hour for 1 or 3 years | Large | Any instance family, size, OS, tenancy or Region. Also covers **Fargate and Lambda**. | Steady baseline spend that may change shape or move between services |
| **EC2 Instance Savings Plans** | $/hour for 1 or 3 years, one instance family in one Region | Larger | Any size, OS or AZ within that family and Region | Steady baseline on a known family |
| **Standard Reserved Instances** | Specific instance attributes, 1 or 3 years | Large | Can be sold on the RI Marketplace. Regional RIs allow size flexibility (Linux). | Steady, well-understood workloads. Also used for RDS, ElastiCache, OpenSearch and Redshift, which Compute and EC2 Instance Savings Plans do not cover. |
| **Convertible Reserved Instances** | 1 or 3 years | Smaller than Standard | Can be exchanged for different attributes | Steady workloads where the instance type may change |
| **Spot Instances** | None | Largest | Can be reclaimed with a **two-minute interruption notice** | Fault-tolerant, stateless, flexible-timing work: batch, CI/CD, rendering, big data, containers |
| **On-Demand Capacity Reservations** | None (pay On-Demand rate whether used or not) | None by itself, but can combine with Savings Plans or regional RIs | Reserve capacity in a specific AZ | Guaranteed capacity for a known event or DR |

Practical patterns:
- **Cover the steady baseline** with Savings Plans or RIs, run **predictable peaks** On-Demand, and run **interruptible overflow** on Spot.
- **Zonal Reserved Instances** reserve capacity in an AZ. **Regional** RIs and Savings Plans give a discount but no capacity guarantee. When the scenario needs both a discount and guaranteed capacity, combine an On-Demand Capacity Reservation with a Savings Plan.
- For Spot, diversify across many instance types and AZs. Use an Auto Scaling group with a **mixed instances policy** and the **price-capacity-optimized** allocation strategy, and handle the two-minute notice or the earlier **rebalance recommendation** gracefully (checkpoint work, drain from the load balancer).
- Spot is wrong for a single stateful database or anything that cannot tolerate interruption.
- **Dedicated Hosts** cost more. Choose them only for bring-your-own-license software that is licensed per socket or per core, or for compliance needs.

## Scaling strategies

**Horizontal scaling** (adding instances) is generally more cost-effective and more available than **vertical scaling** (bigger instances). You add small units only when needed, and no single instance is a point of failure. Vertical scaling suits legacy applications that cannot run as multiple copies, and it requires a stop and restart to change instance type.

EC2 Auto Scaling policy types:
- **Target tracking:** keep a metric such as average CPU at 50 percent. Simplest and usually best.
- **Step scaling:** scale by different amounts as an alarm breaches different thresholds.
- **Scheduled scaling:** set capacity ahead of known patterns (business hours, month-end).
- **Predictive scaling:** forecasts load from history and launches capacity ahead of time.

**Hibernation** saves the contents of RAM to the encrypted EBS root volume and stops the instance. You pay for EBS storage but not for instance time while it is hibernated. On resume, the application continues with memory intact, which avoids long warm-up such as cache loading or JVM start. **Warm pools** for Auto Scaling groups can keep pre-initialized instances in a Stopped or Hibernated state. That cuts scale-out time without paying for running instances.

## Load balancing strategy

| Load balancer | Layer | Choose when | Cost notes |
|---|---|---|---|
| **Application Load Balancer** | 7 (HTTP/HTTPS/gRPC) | Path- or host-based routing, many microservices behind one balancer, Lambda targets, authentication with OIDC or Cognito, WAF integration | One ALB with listener rules can replace many separate load balancers |
| **Network Load Balancer** | 4 (TCP/UDP/TLS) | Extreme throughput, very low latency, static IP per AZ or Elastic IPs, non-HTTP protocols, PrivateLink service endpoints | Billed by NLCUs. No Layer 7 features. |
| **Gateway Load Balancer** | 3 (IP packets, GENEVE encapsulation) | Inserting fleets of third-party virtual appliances (firewalls, IDS/IPS) transparently into traffic paths | Used with Gateway Load Balancer endpoints |

Consolidating many Classic or single-purpose load balancers into one ALB with host- and path-based rules is a common cost optimization. Each load balancer has an hourly charge plus capacity units.

## Global infrastructure, edge and hybrid compute

- **Regions** differ in price. If there are no latency or data-residency constraints, a cheaper Region can lower cost. Running across several **Availability Zones** improves availability, but cross-AZ data transfer is charged.
- **Edge processing:** **CloudFront Functions** (lightweight JavaScript, very cheap, for header and URL manipulation) and **Lambda@Edge** (more capable, higher cost) run code close to users. Processing at the edge can shrink origin load and data transfer. **AWS Local Zones** place compute near large metro areas for single-digit millisecond latency. **AWS Wavelength** embeds compute in 5G carrier networks.
- **AWS Outposts** brings AWS-managed racks or servers into your data center for workloads that need local data processing, low latency to on-premises systems, or data residency. Choose it when the requirement is "AWS APIs and services, but on premises." It is not a cost-saving play for workloads that could simply run in a Region.

## Availability by workload class

Not every workload deserves multi-AZ, always-on capacity.

| Workload | Reasonable design |
|---|---|
| Production, customer-facing | Multi-AZ, Auto Scaling, Savings Plans for baseline |
| Production batch with flexible deadlines | Spot with retries, possibly single AZ per job |
| Dev/test | Smaller instances, single AZ, **stopped outside business hours** (for example with the Instance Scheduler on AWS or EventBridge Scheduler), Spot where possible |
| Disaster recovery standby | Pilot light or warm standby sized down until needed |

Stopping development instances for nights and weekends cuts their running hours by well over half. That often saves more than any purchasing discount.

## Tracking compute spend

Apply **cost allocation tags** (for example `Environment` and `Team`) and activate them, so Cost Explorer can split spend by environment. Use **AWS Budgets** to alert when the dev account's monthly forecast exceeds a threshold, or when Savings Plans coverage drops. Use **consolidated billing** in AWS Organizations so Savings Plans and RIs bought in one account apply to matching usage in other accounts. Use the **Cost and Usage Report** when you need per-resource, per-hour detail. Cost Explorer also shows Savings Plans and RI purchase recommendations based on past usage.

## Exam tips

- Interruptible plus fault-tolerant plus "most cost-effective" means Spot. Steady 24/7 means Savings Plans or RIs. Unknown or short-term means On-Demand.
- Compute Savings Plans are the only commitment that also discounts Fargate and Lambda and survives a change of instance family or Region.
- Regional RIs and Savings Plans do not reserve capacity. Zonal RIs and On-Demand Capacity Reservations do.
- Short, event-driven work belongs on Lambda. Jobs longer than 15 minutes need Fargate, AWS Batch or EC2.
- Burstable T instances that run hot all day cost more than a fixed-performance instance.
- ALB is for HTTP routing, NLB for TCP/UDP with static IPs and extreme performance, GWLB for inline security appliances.
