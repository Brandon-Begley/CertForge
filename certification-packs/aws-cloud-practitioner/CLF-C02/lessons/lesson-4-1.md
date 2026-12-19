AWS charges mainly along three dimensions: compute, storage, and data transfer out. For each, AWS offers several ways to pay, and choosing the right one can cut a bill dramatically. The exam presents workloads ("steady 24/7 database," "batch job that can be interrupted," "software licensed per physical core") and asks which purchasing option or storage tier fits. This lesson covers the EC2 purchasing options, Reserved Instance flexibility and sharing, data transfer charges, and storage pricing.

## Compute purchasing options

| Option | Commitment | Discount vs On-Demand | Best for |
|---|---|---|---|
| **On-Demand Instances** | None; pay per second or hour while running | None (baseline price) | Short-term, unpredictable, or new workloads; testing; anything that cannot be interrupted and has no usage history |
| **Reserved Instances (RIs)** | 1 or 3 years for a specific instance configuration | Large (up to roughly 70%+ at the time of writing) | Steady, predictable workloads such as a production database running all the time |
| **Savings Plans** | 1 or 3 years for a dollar-per-hour spend amount | Similar to RIs | Steady spend where you want flexibility to change instance types, Regions, or move to containers and serverless |
| **Spot Instances** | None; uses spare EC2 capacity | Largest (up to about 90%) | Fault-tolerant, flexible, interruptible work: batch processing, big data, CI builds, rendering |
| **Dedicated Hosts** | On-Demand or reserved | Most expensive | A whole physical server for you; needed for bring-your-own-license software tied to sockets or cores, or strict compliance |
| **Dedicated Instances** | On-Demand or reserved | Higher than shared | Instances on hardware not shared with other customers, without host-level visibility or control |
| **On-Demand Capacity Reservations** | None required; billed at On-Demand rate whether used or not | None by itself (can be combined with Savings Plans or Regional RIs) | Guaranteeing capacity in a specific Availability Zone for a critical event or disaster recovery |

### Choosing among them

- **Spot** instances can be reclaimed by AWS with a two-minute warning when capacity is needed. Never choose Spot for a workload that must not be interrupted, such as a primary database.
- **Savings Plans** come in types. **Compute Savings Plans** apply automatically to EC2 in any Region, family, size, or operating system, and also to AWS Fargate and AWS Lambda. **EC2 Instance Savings Plans** give a bigger discount but are tied to one instance family in one Region. There are also plans for Amazon SageMaker AI usage.
- **Dedicated Host vs Dedicated Instance**: both mean single-tenant hardware. Only a Dedicated Host gives you visibility into sockets and physical cores and lets you place instances on a specific server, which is what per-core licensing requires.
- **Capacity Reservations** are about *availability*, not price. A Zonal Reserved Instance also reserves capacity in one Availability Zone.

Payment options for RIs and Savings Plans: **All Upfront** (largest discount), **Partial Upfront**, and **No Upfront** (smallest discount). Longer terms (3 years) give bigger discounts than 1 year.

## Reserved Instance flexibility

A Reserved Instance is not a server. It is a billing discount applied to running instances that match its attributes.

- **Standard RIs** give the biggest discount. You can change some attributes (such as Availability Zone or size within the same family) but cannot exchange for a different family. You can sell unused Standard RIs on the Reserved Instance Marketplace.
- **Convertible RIs** give a smaller discount but can be **exchanged** for RIs with a different instance family, operating system, or tenancy, as long as the new value is equal or greater.
- **Regional vs Zonal scope.** A Regional RI applies the discount to matching usage in any Availability Zone in the Region and does not reserve capacity. A Zonal RI applies to one AZ and also reserves capacity there.
- **Instance size flexibility.** Regional RIs for Linux/Unix with default tenancy apply across sizes in the same family. For example, a reservation for one `m7g.large` can cover half of an `m7g.xlarge`, or two `m7g.medium` instances, based on normalized size units.

## Reserved Instances and Savings Plans in AWS Organizations

With **consolidated billing** in AWS Organizations, all member accounts are treated as one bill for discount purposes. By default:

- An RI or Savings Plan bought in one account can apply to matching usage in **any other account** in the organization if the purchasing account is not using it.
- The purchasing account gets the first chance to use its own discount.
- The management account can turn off RI and Savings Plans discount sharing for specific accounts in billing preferences.

So if the development account bought an RI but shut down its instances, a production account running the same instance type can still benefit.

## Data transfer costs

Data transfer is a frequent source of surprise bills. The general rules (always check current pricing for details):

| Traffic | Typical charge |
|---|---|
| Inbound from the internet into AWS | Free |
| Outbound from AWS to the internet | Charged per GB (a small monthly free allowance applies at the time of writing) |
| Between two AWS Regions | Charged per GB, billed on the sending side |
| Between Availability Zones in the same Region | Charged per GB, typically in each direction |
| Within the same Availability Zone using private IP addresses | Free |
| From an AWS origin (such as S3 or EC2) to Amazon CloudFront | Free; you pay CloudFront's own delivery rates instead |

Design consequences: keep chatty resources in the same AZ when resilience allows, use CloudFront to serve global users (often cheaper and faster than direct internet egress), and be aware that cross-Region replication adds transfer cost.

## Storage options and pricing

### Amazon S3 storage classes

S3 charges for storage (GB-month), requests, data retrieval for some classes, and data transfer out. Cheaper storage classes trade lower storage price for retrieval fees, minimum storage durations, or slower access.

| Class | Use case | Notes |
|---|---|---|
| S3 Standard | Frequently accessed data | No retrieval fee; data in at least three AZs |
| S3 Intelligent-Tiering | Unknown or changing access patterns | Moves objects between tiers automatically; small monitoring fee per object |
| S3 Standard-Infrequent Access | Accessed less than monthly but needs fast access | Retrieval fee, minimum duration |
| S3 One Zone-Infrequent Access | Re-creatable infrequent data | Single AZ, cheaper, less resilient |
| S3 Express One Zone | Highest-performance, latency-sensitive workloads | Single AZ, higher storage price |
| S3 Glacier Instant Retrieval | Archive needing millisecond access | Rarely accessed, e.g. medical images |
| S3 Glacier Flexible Retrieval | Archive, retrieval in minutes to hours | Lower cost |
| S3 Glacier Deep Archive | Long-term retention, retrieval within hours (12 to 48) | Lowest-cost storage in AWS |

**S3 Lifecycle policies** can move objects to cheaper classes as they age, or delete them.

### Block and file storage

- **Amazon EBS** volumes are billed for the **provisioned** size (and provisioned IOPS or throughput for some types), whether or not you fill them. Snapshots are billed for stored data. Types include general-purpose SSD (gp3), provisioned IOPS SSD (io2), and lower-cost HDD (st1, sc1).
- **Amazon EFS** is billed for the storage **actually used**, with Standard, Infrequent Access, and Archive classes and lifecycle management between them.
- **EC2 instance store** has no separate charge (included in the instance price) but is temporary.
- **AWS Backup** and snapshots add storage cost for retained copies.

## Exam tips

- Interruptible and flexible work means **Spot**; steady 24/7 work means **Reserved Instances or Savings Plans**; short or unpredictable work means **On-Demand**.
- Per-socket or per-core software licensing (bring your own license) requires a **Dedicated Host**, not a Dedicated Instance.
- A Capacity Reservation guarantees capacity but gives **no discount** on its own.
- **Convertible** RIs can be exchanged for other families; **Standard** RIs cannot but give a larger discount.
- RI and Savings Plans discounts are **shared across accounts** in an organization with consolidated billing unless sharing is turned off.
- Data **into** AWS is free; data **out** to the internet and **between Regions** costs money.
