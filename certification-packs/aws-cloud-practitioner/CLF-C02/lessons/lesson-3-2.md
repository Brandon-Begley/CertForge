The AWS global infrastructure is the physical network of data centers and points of presence that every AWS service runs on. Understanding how Regions, Availability Zones, and edge locations relate to one another explains how you design for high availability, disaster recovery, low latency, and data sovereignty.

## Regions

An **AWS Region** is a separate geographic area, such as US East (N. Virginia), Europe (Frankfurt), or Asia Pacific (Sydney). Key facts:

- Regions are **isolated** from each other. A failure in one Region does not spread to another.
- Your data **stays in the Region you choose** unless you explicitly copy or move it. This is central to data sovereignty.
- Most services are **Regional**: an EC2 instance or an RDS database lives in one Region. A few are **global**, such as IAM, Amazon Route 53, Amazon CloudFront, and AWS Organizations.
- Not every service or feature is available in every Region, and **prices differ between Regions**.

### Choosing a Region

| Factor | Question to ask |
|---|---|
| **Compliance and data residency** | Does law or contract require data to stay in a particular country? |
| **Latency** | Where are most of my users? Closer Regions mean faster responses |
| **Service availability** | Does this Region offer every service and feature I need? |
| **Cost** | How do prices compare between candidate Regions? |

Compliance usually takes priority: a fast, cheap Region is no use if the data is not allowed to be stored there.

## Availability Zones

Each Region contains multiple **Availability Zones (AZs)**; AWS designs new Regions with at least three. An AZ is **one or more discrete data centers** with redundant power, networking, and connectivity.

- AZs in a Region are physically separated by a meaningful distance, so a fire, flood, or power failure in one is unlikely to affect another, yet they are close enough (within about 100 km of each other) to be connected by **high-bandwidth, low-latency** private fiber.
- AZs **do not share single points of failure** such as the same power substation or network uplink.
- AZ names look like `us-east-1a`, `us-east-1b`. The letter is mapped differently per account, so use AZ IDs (for example `use1-az1`) when coordinating across accounts.

## Edge locations and other infrastructure

**Edge locations** are points of presence in many more cities than there are Regions. They are not full Regions; they run a subset of services close to end users:

- **Amazon CloudFront** caches content (images, video, web pages, API responses) near viewers, reducing latency and load on the origin.
- **Amazon Route 53** answers DNS queries from edge locations.
- **AWS Global Accelerator** routes user traffic onto the AWS private backbone at the nearest edge for better performance.
- **AWS Shield** and **AWS WAF** can protect traffic at the edge when used with CloudFront.

**Benefits of edge locations:** lower latency for users far from a Region, reduced origin load and data transfer, and absorption of DDoS traffic before it reaches your application.

Related infrastructure you may see:

| Type | Purpose |
|---|---|
| **Local Zones** | Extensions of a Region placed in a large metro area for single-digit millisecond latency |
| **Wavelength Zones** | AWS compute inside telecom 5G networks for ultra-low-latency mobile apps |
| **AWS Outposts** | AWS infrastructure installed in your own data center |

## How they relate

```
AWS global infrastructure
 ├─ Region (e.g. eu-central-1)
 │    ├─ Availability Zone A  (one or more data centers)
 │    ├─ Availability Zone B
 │    └─ Availability Zone C
 ├─ Region (e.g. ap-southeast-2)
 │    └─ ... at least three AZs
 └─ Edge locations in many cities, connected to Regions by the AWS backbone
```

Regions contain AZs; AZs contain data centers; edge locations sit outside Regions and connect back to them over the AWS global network.

## High availability with multiple Availability Zones

**High availability** means a system keeps working when components fail. Within a Region, the standard approach is to spread resources across at least two AZs:

- **Elastic Load Balancing** distributes traffic to instances in several AZs and stops sending traffic to unhealthy ones.
- **Amazon EC2 Auto Scaling** launches replacement instances, balancing them across AZs.
- **Amazon RDS Multi-AZ** keeps a synchronous standby database in another AZ and fails over automatically.
- Many services are **multi-AZ by design**, such as Amazon S3 (Standard storage classes), Amazon DynamoDB, and AWS Lambda.

Example: a web application runs four EC2 instances, two in `us-east-1a` and two in `us-east-1b`, behind an Application Load Balancer. If AZ `a` loses power, the load balancer routes all traffic to AZ `b` and Auto Scaling replaces the lost capacity. Users see little or no interruption.

Placing all instances in a single AZ, however many there are, leaves the application exposed to an AZ-wide outage.

## When to use multiple Regions

Multi-Region designs add cost and complexity, so use them for a clear reason:

| Reason | Example |
|---|---|
| **Disaster recovery** | Replicate data and keep a recovery environment in a second Region in case an entire Region becomes unavailable |
| **Business continuity** | Critical systems must keep running even during a large-scale event |
| **Low latency for global users** | Serve European users from Frankfurt and Australian users from Sydney |
| **Data sovereignty** | Store German customer data in a German Region and Canadian data in a Canadian Region to meet local laws |

Services that help include S3 Cross-Region Replication, Amazon DynamoDB global tables, Amazon Aurora Global Database, Route 53 routing policies (latency-based, geolocation, failover), and AWS Elastic Disaster Recovery.

## Exam tips

- **Multiple AZs** give high availability against a data-center failure; **multiple Regions** protect against a Region-wide event or meet latency and sovereignty needs.
- An AZ is **one or more** data centers, not a single building; a Region has multiple AZs.
- Edge locations are for **caching and DNS** (CloudFront, Route 53), not for running your EC2 instances.
- Data does not leave a Region unless **you** move it.
- When choosing a Region, consider compliance, latency, service availability, and price, with compliance usually first.
