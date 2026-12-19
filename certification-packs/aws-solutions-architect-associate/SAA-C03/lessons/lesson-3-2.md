Compute questions describe a workload's shape (steady or spiky, short tasks or long jobs, containers or functions, CPU-bound or memory-bound) and ask for the option that performs well and scales with the least effort. This lesson walks through the main decisions: which compute service, how to decouple components, how to scale, and how to size resources.

## Choosing a compute service

| Service | What you manage | Choose it when |
|---|---|---|
| **Amazon EC2** | Instances, OS, patching, scaling configuration | Full control of OS or hardware, licensing tied to cores, long-running stateful software, specialised instance types (GPU, high memory) |
| **AWS Lambda** | Only code and configuration | Event-driven tasks that finish within 15 minutes, unpredictable or bursty traffic, scale to zero when idle |
| **Amazon ECS** | Task definitions and services; AWS runs the orchestrator | Containers with AWS-native tooling and minimal orchestration overhead |
| **Amazon EKS** | Kubernetes workloads; AWS runs the control plane | Teams standardised on Kubernetes, portability across clouds or on-premises, Kubernetes ecosystem tools |
| **AWS Fargate** | Nothing below the container | Serverless capacity for ECS or EKS: no EC2 hosts to patch or scale |
| **AWS Batch** | Job definitions and queues | Large numbers of batch jobs (rendering, simulations, genomics) that need queueing, scheduling, and automatic provisioning of EC2 or Fargate capacity, including Spot |
| **Amazon EMR** | Cluster or serverless application settings | Big data frameworks: Apache Spark, Hive, Presto/Trino, HBase, Flink. Runs on EC2, on EKS, or as EMR Serverless |
| **AWS Elastic Beanstalk** | Application code and environment settings | Quickly deploying a web app on EC2 with managed provisioning, load balancing, and scaling |

The phrase **"least operational overhead"** pushes the answer toward managed and serverless choices: Lambda over EC2 for short event-driven tasks, Fargate over ECS on EC2 when you do not need host control, EMR Serverless over a self-managed Spark cluster.

Lambda limits drive many questions. A function runs for at most 15 minutes, gets 128 MB to 10,240 MB of memory, and up to 10 GB of ephemeral `/tmp` storage. A job that takes hours belongs in Batch, ECS/Fargate, or EC2, not Lambda.

## Containers: ECS vs EKS, EC2 vs Fargate launch

Two separate choices are involved:

1. **Orchestrator.** ECS is simpler and deeply integrated with AWS (IAM roles per task, ALB target groups, CloudWatch). EKS is the answer when the requirement mentions Kubernetes, existing Helm charts, or running the same manifests on-premises (EKS Anywhere, EKS Hybrid Nodes).
2. **Capacity.** Fargate removes host management and bills per task vCPU and memory. EC2 capacity (managed through capacity providers or managed node groups) is cheaper at high steady utilisation, supports GPUs and special instance types, and allows daemon-style agents. EKS Auto Mode also manages nodes for you.

## Distributed computing and the global infrastructure

AWS Regions contain multiple isolated **Availability Zones**. Spreading an Auto Scaling group across at least two AZs behind a load balancer is the baseline for scalable and resilient compute. For users in many countries, run copies of the stack in multiple Regions or push work to the edge:

- **Amazon CloudFront** caches content and can run lightweight code at edge locations with **CloudFront Functions** (very short header and URL manipulation) or **Lambda@Edge** (more complex logic, network calls).
- **AWS Local Zones** place compute close to large metro areas for single-digit millisecond latency; **AWS Wavelength** puts compute inside telecom 5G networks; **AWS Outposts** runs AWS infrastructure on-premises.

For tightly coupled HPC, the **cluster placement group** packs instances close together in one AZ for low latency and high throughput between nodes; add **Elastic Fabric Adapter (EFA)** for MPI workloads. **Spread placement groups** put each instance on distinct hardware (limited to seven running instances per AZ per group) for a small number of critical instances. **Partition placement groups** separate groups of instances onto different racks for large distributed systems such as HDFS, Cassandra, and Kafka.

## Decoupling with queues and messaging

Tightly coupled tiers fail together and scale together. Putting a buffer between them lets each scale independently and absorbs spikes.

| Service | Pattern | Key characteristics |
|---|---|---|
| **Amazon SQS** | Queue (point-to-point). Producers send, consumers poll and delete | Standard queues: nearly unlimited throughput, at-least-once delivery, best-effort ordering. FIFO queues: ordering and exactly-once processing within a message group, lower throughput (higher with high-throughput mode). Visibility timeout hides a message while it is processed; dead-letter queues capture failures |
| **Amazon SNS** | Publish/subscribe. One message pushed to many subscribers | Subscribers can be SQS, Lambda, HTTP endpoints, email, SMS. Message filtering per subscription. FIFO topics exist for ordered fan-out to SQS FIFO |
| **Amazon EventBridge** | Event bus with content-based rules | Routes events from AWS services, SaaS partners, and custom apps to many targets; schema registry; scheduler; Pipes for point-to-point integrations |
| **Amazon Kinesis Data Streams** | Ordered stream, multiple consumers replay data | Real-time analytics, retain records for replay (covered in 3.5) |
| **Amazon MQ** | Managed ActiveMQ or RabbitMQ | Migrating apps that already use JMS, AMQP, MQTT, or STOMP without code changes |

The **fan-out** pattern publishes once to an SNS topic that delivers to several SQS queues, so each downstream system processes the message at its own pace. A common scenario: an order service must notify billing, shipping, and analytics independently; SNS plus one SQS queue per consumer is the answer.

Decoupling also changes how to scale: a worker fleet behind SQS should scale on **queue depth per instance** (backlog per worker), not CPU, because CPU does not tell you how much work is waiting.

## Scaling: EC2 Auto Scaling and AWS Auto Scaling

**Amazon EC2 Auto Scaling** maintains a group of instances between a minimum and maximum, replaces unhealthy instances, and adjusts capacity with policies:

| Policy | How it works | Use when |
|---|---|---|
| **Target tracking** | Keep a metric at a target (for example, average CPU 50%, ALB requests per target 1,000) | Default choice; simplest to operate |
| **Step scaling** | Add or remove different amounts depending on how far an alarm is breached | Need graduated responses to large spikes |
| **Simple scaling** | One adjustment per alarm, then wait for cooldown | Legacy; usually replaced by target tracking or step |
| **Scheduled** | Change capacity at set times | Known patterns (business hours, nightly batch, a sale starting at 09:00) |
| **Predictive** | Uses machine learning on history to scale ahead of forecast load | Recurring daily or weekly cycles where instance warm-up is long |

Supporting features: **warm pools** keep pre-initialised instances stopped or hibernated so scale-out is faster; **instance warm-up** and **lifecycle hooks** let instances finish bootstrapping before receiving traffic; **mixed instances policies** combine On-Demand and Spot across several instance types.

**AWS Auto Scaling** (the scaling plans service) and **Application Auto Scaling** scale other resources: ECS service task counts, DynamoDB provisioned capacity, Aurora replicas, Lambda provisioned concurrency, Spot Fleets. If a question asks to scale "EC2 instances, DynamoDB tables, and Aurora replicas together from one place", the answer is AWS Auto Scaling.

### Picking the right metric

- Web tier behind an ALB: `RequestCountPerTarget` or CPU utilisation.
- Queue workers: SQS `ApproximateNumberOfMessagesVisible` divided by running instances (backlog per instance).
- Memory-bound apps: memory is not a default EC2 metric; install the CloudWatch agent to publish it as a custom metric.
- Containers: ECS service CPU or memory utilisation, or ALB requests per target.

## Selecting instance types and sizes

| Family | Optimised for | Examples of use |
|---|---|---|
| **M, T** | General purpose (T is burstable with CPU credits) | Web servers, small databases, dev/test |
| **C** | Compute | Batch processing, high-performance web servers, video encoding, scientific modelling |
| **R, X, z** | Memory | In-memory databases and caches, real-time big data analytics |
| **P, G, Trn, Inf** | Accelerated (GPU, AWS Trainium, AWS Inferentia) | ML training and inference, graphics rendering |
| **I, D, H** | Storage (local NVMe or HDD) | NoSQL databases, data warehousing, distributed file systems |
| **Hpc** | HPC | Tightly coupled simulations |

AWS Graviton (Arm-based) instances, marked with "g" in the name (for example, `m7g`, `c8g`), usually give better price performance when the software runs on Arm. T-family instances that run at sustained high CPU will exhaust credits (standard mode) or incur extra charges (unlimited mode); move steady workloads to M or C.

Purchase options affect cost more than performance: **Spot Instances** for fault-tolerant, interruptible work (Batch, CI, stateless web tiers in mixed groups); **Savings Plans** or **Reserved Instances** for steady baselines; **On-Demand** for the variable remainder.

### Sizing Lambda

Lambda allocates CPU in proportion to memory, so a CPU-bound function that runs slowly often gets faster and cheaper with more memory, because duration drops. At about 1,769 MB a function gets the equivalent of one full vCPU. Other levers:

- **Provisioned concurrency** keeps initialised environments ready, removing cold starts for latency-sensitive APIs.
- **SnapStart** (Java, Python, .NET) reduces start-up time from a snapshot.
- **Reserved concurrency** caps a function so it cannot overwhelm a downstream database, and guarantees it capacity.
- **Arm64 (Graviton)** architecture often lowers cost for the same work.

Example: an image-processing function takes 9 seconds at 512 MB. Raising memory to 2,048 MB gives it about four times the CPU; if duration falls to around 2.5 seconds, the cost per invocation is similar or lower and users wait far less.

## Exam tips

- Anything longer than 15 minutes rules out Lambda; look for Batch, Fargate, or EC2.
- "Scale workers based on the amount of pending work" means scale on SQS backlog per instance, not CPU.
- "Known traffic spike at a fixed time" calls for scheduled scaling; "recurring daily pattern with slow-booting instances" calls for predictive scaling or warm pools.
- SNS pushes to many subscribers; SQS holds messages for one consumer group to pull. Fan-out uses both together.
- "Kubernetes" in the requirement means EKS; otherwise ECS with Fargate is usually the lowest-overhead container answer.
- Lambda memory controls CPU too: increasing memory is the fix for a slow CPU-bound function.
