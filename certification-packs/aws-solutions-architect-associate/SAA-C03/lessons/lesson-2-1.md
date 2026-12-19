A loosely coupled system is one where components talk through well-defined interfaces and buffers, so that one part can scale, fail, or be replaced without breaking the others. This is the largest task statement on the exam. Questions describe a monolith that falls over under load, a batch process that loses messages, or a team that wants to stop managing servers, and ask which combination of services fixes it. The skill is matching each requirement to a purpose-built service.

## Scaling: horizontal or vertical

| Approach | What changes | Pros | Cons |
|---|---|---|---|
| **Vertical** (scale up) | Bigger instance type | No code change | Upper limit, usually needs a restart, single point of failure remains |
| **Horizontal** (scale out) | More instances behind a load balancer | Near-unlimited, improves availability | Application should be stateless |

Horizontal scaling is preferred. To make a tier stateless, move session state to **ElastiCache** or **DynamoDB**, store uploads in **S3**, and keep nothing important on the instance's local disk.

**EC2 Auto Scaling** policies:

- **Target tracking**: keep a metric (for example, average CPU at 50% or requests per target) at a value. Simplest choice for most cases.
- **Step scaling**: add or remove capacity in steps based on alarm size.
- **Scheduled scaling**: known patterns, such as scaling up at 08:00 on weekdays.
- **Predictive scaling**: forecasts recurring daily or weekly patterns and launches capacity ahead of demand.

Scaling a queue consumer tier on **backlog per instance** (queue depth divided by instances) is more accurate than CPU.

## Load balancing

| Load balancer | Layer | Choose when |
|---|---|---|
| **Application Load Balancer** | 7 (HTTP/HTTPS, gRPC, WebSocket) | Path- or host-based routing to microservices, Lambda targets, OIDC or Cognito authentication, WAF integration |
| **Network Load Balancer** | 4 (TCP, UDP, TLS) | Extreme performance, static IP per AZ or Elastic IPs, non-HTTP protocols, exposing a service through PrivateLink |
| **Gateway Load Balancer** | 3 (GENEVE) | Inserting third-party firewalls or inspection appliances |

Load balancers spread traffic across AZs, run health checks, and remove unhealthy targets. Combined with an Auto Scaling group, they give both scaling and self-healing.

## Multi-tier architecture

The classic pattern is presentation (CloudFront and ALB), application (EC2, containers, or Lambda in private subnets), and data (RDS, Aurora, or DynamoDB in isolated subnets). Each tier scales independently and is reachable only from the tier in front of it. Placing an SQS queue between the web tier and a worker tier adds a buffer so spikes do not overwhelm the workers.

## Queues, pub/sub, and events

| Service | Pattern | Key characteristics | Choose when |
|---|---|---|---|
| **Amazon SQS Standard** | Queue, one consumer group | Nearly unlimited throughput, at-least-once delivery, best-effort ordering | Decouple producers from consumers, buffer spikes |
| **Amazon SQS FIFO** | Queue | Ordered (per message group), exactly-once processing, high but limited throughput | Order matters, such as financial transactions |
| **Amazon SNS** | Publish/subscribe push | Fan out to SQS, Lambda, HTTP, email, SMS; FIFO topics available | One event must reach many subscribers |
| **Amazon EventBridge** | Event bus with rules | Content-based filtering, SaaS and AWS service events, schema registry, archive and replay, Scheduler, Pipes | Event-driven integration across services and SaaS apps |
| **Amazon Kinesis Data Streams** | Ordered streaming log | Shards, replay within retention period, multiple consumers read the same data | Real-time analytics on high-volume streams |
| **Amazon Data Firehose** | Managed delivery | Loads streaming data into S3, Redshift, OpenSearch and others | Near-real-time delivery without writing consumers |
| **Amazon MQ** | Managed ActiveMQ or RabbitMQ | Standard protocols (AMQP, MQTT, STOMP, JMS) | Migrating apps that already use those protocols |

Important SQS ideas:

- **Visibility timeout** hides a message while a consumer works on it; set it longer than the processing time or the message will be processed twice.
- **Dead-letter queue** captures messages that fail repeatedly so they do not block the queue.
- **Long polling** reduces empty responses and cost.
- Messages are retained up to 14 days.

The **SNS-to-SQS fan-out** pattern sends one message to several queues so that, for example, order processing, analytics, and email each get their own copy and can fail independently.

## Workflow orchestration

**AWS Step Functions** coordinates multi-step workflows as state machines, with built-in retries, error handling, parallel branches, wait states, and human approval steps. It integrates directly with more than 200 AWS services.

| Workflow type | Duration | Execution semantics | Choose when |
|---|---|---|---|
| **Standard** | Up to one year | Exactly-once, full history | Long-running business processes, human approval |
| **Express** | Up to five minutes | At-least-once, high volume | High-rate event processing, IoT ingestion |

Use Step Functions instead of chaining Lambda functions that call each other, which is hard to debug and retry. Use **Amazon MWAA** (managed Apache Airflow) when the team already has Airflow DAGs.

## APIs

**Amazon API Gateway** creates, secures, and scales APIs.

| API type | Choose when |
|---|---|
| **REST API** | Need API keys and usage plans, request validation, caching, AWS WAF, private APIs, or request/response transformation |
| **HTTP API** | Simple, low-latency proxy to Lambda or HTTP backends with JWT authorization at lower cost |
| **WebSocket API** | Two-way, persistent connections such as chat or live dashboards |

API Gateway offers throttling to protect backends and stage-level caching on REST APIs. **AWS AppSync** is the managed GraphQL option.

## Serverless and containers

| Option | You manage | Limits and traits | Choose when |
|---|---|---|---|
| **AWS Lambda** | Code only | Up to 15 minutes per invocation, up to 10 GB memory, scales per request, pay per use | Event-driven, short tasks, spiky or unpredictable traffic |
| **Amazon ECS on AWS Fargate** | Task definitions | No servers or clusters to patch, per-task billing | Containers without managing EC2, long-running services |
| **Amazon ECS on EC2** | Container instances too | Full control over instance types, GPUs, Spot | Cost optimisation at steady scale, special hardware |
| **Amazon EKS** | Kubernetes workloads (control plane managed) | Kubernetes API compatibility; EKS Auto Mode or Fargate reduce node management | Team already uses Kubernetes, needs portability or its ecosystem |
| **AWS App Runner** | Source or image | Fully managed web service with automatic scaling | Simple web apps with the least operational effort |
| **AWS Batch** | Job definitions | Queues and schedules batch jobs on EC2, Spot, or Fargate | Large batch or HPC jobs that exceed Lambda limits |

**When to use containers:** the app runs longer than 15 minutes, needs a specific runtime or OS packages, is being lifted from on premises, or needs consistent behaviour from laptop to production. **When to use serverless:** event-driven processing, unpredictable traffic, and a desire to pay nothing when idle.

**Migrating into containers:** package the app and its dependencies into an image, push it to **Amazon ECR**, write a task definition (ECS) or manifest (EKS), externalise configuration and secrets to Parameter Store or Secrets Manager, store state outside the container (RDS, EFS, S3), and run behind an ALB. Tools can help containerise existing Java and .NET apps, but the target pattern is the same.

## Storage types

| Type | Service | Access | Choose when |
|---|---|---|---|
| **Object** | Amazon S3 | HTTP API, virtually unlimited, very high durability | Static assets, data lakes, backups, shared files accessed by API |
| **Block** | Amazon EBS | Attached to one instance in one AZ (Multi-Attach on io1/io2 for clustered apps) | Boot volumes, databases on EC2, low-latency random I/O |
| **Block (ephemeral)** | Instance store | Physically attached, lost on stop | Temporary caches, scratch data |
| **File (NFS, Linux)** | Amazon EFS | Many instances across AZs, elastic size | Shared content for a scaled-out Linux web tier, containers |
| **File (SMB, Windows)** | Amazon FSx for Windows File Server | AD-integrated SMB shares | Windows apps needing shared drives |
| **File (high performance)** | Amazon FSx for Lustre | Parallel file system linked to S3 | HPC and machine learning |
| **File (multi-protocol)** | Amazon FSx for NetApp ONTAP, FSx for OpenZFS | NFS, SMB, iSCSI; snapshots, clones | Migrating NAS workloads |

**AWS Transfer Family** provides managed SFTP, FTPS, FTP, and AS2 endpoints that store files in S3 or EFS, so partners keep their existing file-transfer clients while you drop the self-managed FTP server.

## Caching and edge acceleration

| Layer | Service | Use |
|---|---|---|
| Edge, HTTP content | **Amazon CloudFront** | Cache static and dynamic content near users, TLS termination, origin protection, Lambda@Edge and CloudFront Functions |
| Edge, any TCP/UDP | **AWS Global Accelerator** | Two static anycast IPs, routes over the AWS backbone to the nearest healthy Regional endpoint, fast failover; no caching |
| API | API Gateway caching | Cache responses on REST APIs |
| Database, key-value | **Amazon ElastiCache** (Valkey, Redis OSS, Memcached) | Session store, query results, leaderboards |
| DynamoDB | **DynamoDB Accelerator (DAX)** | Microsecond reads for DynamoDB with no application rewrite beyond the client |

Caching strategies: **lazy loading (cache-aside)** fills the cache on a miss and may return stale data; **write-through** updates the cache on each write, so data stays fresh but unused data is cached too. Set a **TTL** to bound staleness.

## Read replicas

Read replicas offload read traffic from the primary database. They use asynchronous replication, so reads may lag slightly.

- **RDS read replicas**: up to 15 for most engines, can be in another Region, can be promoted to a standalone database. Applications must send reads to the replica endpoint.
- **Aurora replicas**: up to 15, share the cluster storage volume, typically very low lag, and the **reader endpoint** load-balances across them. They also act as failover targets.

Use read replicas for read-heavy workloads and reporting. They are not the main answer for high availability of writes; that is Multi-AZ (covered in the next lesson).

## Microservices and purpose-built services

Microservices are small, independently deployable services that own their data and communicate through APIs or events. Design them to be stateless where possible so any instance can serve any request. Stateful components (databases, caches) should be managed services.

Pick the purpose-built database: **DynamoDB** for key-value access at any scale, **Aurora or RDS** for relational transactions, **ElastiCache** for in-memory data, **Amazon Neptune** for graphs, **Amazon Timestream** for time series, **Amazon OpenSearch Service** for search, **Amazon DocumentDB** for MongoDB-compatible documents, and **Amazon Keyspaces** for Cassandra-compatible workloads.

## Exam tips

- "Decouple" plus "do not lose orders during spikes" means **SQS** between tiers; "one event to many consumers" means **SNS fan-out** or **EventBridge**.
- Lambda cannot run longer than 15 minutes. Longer jobs belong in **Fargate**, **AWS Batch**, or Step Functions that split the work.
- Global Accelerator does not cache; CloudFront does. Non-HTTP traffic or static IPs point to Global Accelerator.
- Messages processed twice usually means the **visibility timeout** is shorter than the processing time.
- Shared file storage for many Linux instances across AZs is **EFS**, not EBS.
- Read replicas scale reads; they do not give automatic failover on standard RDS.
