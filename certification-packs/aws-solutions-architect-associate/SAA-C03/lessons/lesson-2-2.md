High availability means a workload keeps serving users when a component fails; fault tolerance means users do not notice the failure at all. Disaster recovery extends the idea to losing a whole Region. Exam questions in this area give you business targets (an RTO, an RPO, a budget, "cannot change the application") and ask which design meets them with the least cost or effort. The trick is to avoid over-engineering: a multi-Region active-active design is rarely the right answer when a Multi-AZ design meets the stated requirement.

## Global infrastructure as the foundation

- **Availability Zones** are isolated failure domains within a Region, connected by low-latency links. Spreading a workload across at least two AZs protects against data centre failures and is the default for production.
- **Regions** are independent of each other. Multi-Region designs protect against Regional events and help with latency or data residency, but they add cost and complexity.
- **Amazon Route 53** is a global DNS service with health checks that can steer traffic away from failed endpoints.

### Route 53 routing policies

| Policy | Behaviour | Use |
|---|---|---|
| **Simple** | One record, no health checks on multiple values | Single resource |
| **Failover** | Primary while healthy, secondary when the health check fails | Active-passive DR |
| **Weighted** | Splits traffic by weight | Blue/green, canary, gradual migration |
| **Latency** | Sends users to the Region with the lowest latency | Multi-Region active-active |
| **Geolocation** | Based on user location | Localisation, compliance |
| **Geoproximity** | Based on distance, adjustable with bias | Shifting load between Regions |
| **Multivalue answer** | Returns up to eight healthy records | Simple client-side load spreading |
| **IP-based** | Based on client CIDR | Routing specific networks |

Alias records point to AWS resources (ALB, CloudFront, S3 website) and can evaluate target health. **Route 53 Application Recovery Controller** adds readiness checks and routing controls for highly reliable manual or automated failover.

## Removing single points of failure

| Single point of failure | HA design |
|---|---|
| One EC2 instance | Auto Scaling group across two or more AZs behind an ALB or NLB |
| One NAT gateway | One NAT gateway per AZ, each private subnet routed to its own AZ's gateway |
| Single-AZ RDS | **RDS Multi-AZ** (synchronous standby with automatic failover) |
| One database writer under connection storms | **RDS Proxy** pooling connections and speeding failover |
| One VPN tunnel or Direct Connect link | Two tunnels, two connections at different locations, or VPN backup |
| EBS volume in one AZ | Snapshots, or a shared file system such as EFS for cross-AZ data |
| Hard-coded IP address | DNS names, load balancer endpoints, Elastic IP remapping |

### Database availability options

| Option | Replication | Failover | Readable standby? | Choose when |
|---|---|---|---|---|
| **RDS Multi-AZ instance deployment** | Synchronous to one standby in another AZ | Automatic, typically one to two minutes | No | Standard HA for RDS |
| **RDS Multi-AZ DB cluster deployment** | Two readable standbys in different AZs | Automatic, typically faster | Yes | HA plus read scaling for MySQL or PostgreSQL |
| **Aurora** | Six copies across three AZs in the storage layer | Promotes an Aurora replica, usually in well under a minute | Yes, replicas | High performance and resilience |
| **Aurora Global Database** | Storage-based replication to up to several secondary Regions, typically under a second of lag | Managed switchover or failover to a secondary Region | Yes, in secondary Regions | Cross-Region DR with low RPO and RTO |
| **DynamoDB global tables** | Multi-Region, multi-active | Applications write in any Region | Yes | Global apps needing local reads and writes |

### RDS Proxy

**Amazon RDS Proxy** sits between the application and an RDS or Aurora database. It pools and reuses connections, which protects the database from connection exhaustion caused by many Lambda functions or short-lived clients. It also keeps client connections open during a failover and routes them to the new primary, cutting failover time seen by the application. It can enforce IAM authentication and fetch credentials from Secrets Manager.

## Storage durability and replication

| Storage | Durability and availability design |
|---|---|
| **S3 Standard** | Data stored across at least three AZs; very high durability |
| **S3 One Zone-IA** | One AZ only; cheaper; lost if the AZ is destroyed; use for re-creatable data |
| **EBS** | Replicated within one AZ; protect with snapshots (stored in S3, Regional) |
| **EFS Standard** | Stored across multiple AZs; EFS replication to another Region available |
| **FSx** | Single-AZ or Multi-AZ deployment options |

Use **S3 Cross-Region Replication**, **EBS snapshot copy**, **AWS Backup cross-Region copy**, or **EFS replication** to keep data in a second Region.

## Disaster recovery strategies

| Strategy | What runs in the DR Region | RPO | RTO | Cost |
|---|---|---|---|---|
| **Backup and restore** | Only backups | Hours | Hours to a day | Lowest |
| **Pilot light** | Core data replicated live (database replica), servers off or defined in templates | Minutes | Tens of minutes to hours | Low |
| **Warm standby** | A scaled-down but fully working copy of the whole stack | Seconds to minutes | Minutes | Medium |
| **Multi-site active-active** | Full production in two or more Regions serving traffic | Near zero | Near zero | Highest |

**RPO** is the maximum acceptable data loss measured in time; **RTO** is the maximum acceptable downtime. Pick the cheapest strategy that meets both. For example, an RTO of four hours and an RPO of one hour fits pilot light; an RTO of 10 minutes needs at least warm standby.

**AWS Elastic Disaster Recovery (AWS DRS)** continuously replicates servers (on premises or EC2) at the block level into a low-cost staging area and launches recovery instances on demand. It gives RPOs in seconds and RTOs in minutes without changing the application, which suits legacy servers.

### Service quotas and throttling in DR

A DR Region only helps if you can actually launch the capacity you need there. Service quotas (such as running On-Demand vCPUs, Elastic IPs, or Lambda concurrency) are per Region and per account. Before an event:

- Use **Service Quotas** to compare quotas in the DR Region with production and request increases in advance.
- Consider **On-Demand Capacity Reservations** for capacity that must be guaranteed.
- Watch throttling (API rate limits) during a failover, when many resources are created at once; use retries with exponential backoff and jitter.

## Failover strategies and distributed design patterns

- **Active-passive**: one site serves traffic; the other takes over on failure (Route 53 failover records).
- **Active-active**: all sites serve traffic (Route 53 latency or weighted records, Global Accelerator).
- **Health checks at every layer**: load balancer target health, Route 53 health checks, and Auto Scaling health checks replacing failed instances.
- **Retries with exponential backoff and jitter** for transient errors.
- **Circuit breaker**: stop calling a failing dependency for a while.
- **Queue-based load leveling**: put SQS between tiers so a slow consumer does not cause failures upstream.
- **Idempotency**: make operations safe to retry.
- **Static stability**: provision enough capacity in each AZ that losing one AZ does not require launching new resources.

## Immutable infrastructure and automation

Immutable infrastructure means you never patch or change running servers. You build a new image (for example with **EC2 Image Builder**), deploy new instances, and terminate old ones. This removes configuration drift and makes rollback a matter of redeploying the previous version.

Automation strategies for integrity:

- Define everything in **AWS CloudFormation** or **AWS CDK** so environments, including the DR Region, can be recreated consistently. **Drift detection** finds manual changes.
- Use blue/green or rolling deployments (**CodeDeploy**, ECS deployments, ASG instance refresh).
- Use **AWS Config** rules to detect non-compliant changes and **Systems Manager Automation** to remediate.

## Metrics and workload visibility

Choose metrics that reflect what the business cares about, not only server health:

- Availability and error rate (for example, ALB `HTTPCode_Target_5XX_Count`, `HealthyHostCount`).
- Latency percentiles (p95, p99) from ALB `TargetResponseTime` or application metrics.
- Business metrics such as orders per minute, published as custom CloudWatch metrics.
- Queue depth and age of the oldest message (`ApproximateAgeOfOldestMessage`).

**Amazon CloudWatch** collects metrics, logs, and alarms; **CloudWatch Synthetics** canaries test endpoints from outside like a user would. **AWS X-Ray** traces requests across distributed services (API Gateway, Lambda, ECS, EC2) to show where latency and errors occur, displayed as a service map; it can receive traces through the AWS Distro for OpenTelemetry, and **CloudWatch Application Signals** builds service-level objectives on top of this telemetry.

## Improving reliability of legacy applications

When the application cannot be changed:

- Put a single instance in an **Auto Scaling group with minimum and maximum of one** so it is replaced automatically if it fails, optionally across AZs.
- Use **EC2 automatic recovery** to move an instance to healthy hardware on system status check failure.
- Place an **ALB** or **NLB** in front for health checks and stable endpoints.
- Use **RDS Proxy** to absorb connection spikes without code changes beyond the endpoint.
- Use **AWS Elastic Disaster Recovery** for cross-Region or on-premises-to-AWS recovery.
- Use **Route 53 failover** to redirect users to a standby.

## Purpose-built managed services

Managed AI services remove the need to run your own models and scale automatically: **Amazon Comprehend** (sentiment, entities, PII detection in text), **Amazon Polly** (text to speech), **Amazon Transcribe** (speech to text), **Amazon Translate**, **Amazon Rekognition** (image and video analysis), and **Amazon Textract** (extract text and forms from documents). Their availability is managed by AWS, which is usually more resilient than a self-hosted model on a single instance.

## Exam tips

- Multi-AZ is for availability; read replicas are for read scaling. Standard RDS read replicas do not fail over automatically.
- Choose the cheapest DR strategy that meets both RTO and RPO; do not pick active-active unless near-zero downtime is required.
- One NAT gateway is a single point of failure for all private subnets; deploy one per AZ.
- Many Lambda functions exhausting database connections points to **RDS Proxy**.
- Pre-request **service quota** increases in the DR Region; quotas are not shared between Regions.
- "Cannot modify the application" plus "recover servers quickly in another Region" points to **AWS Elastic Disaster Recovery**.
