Compute is the part of the cloud that actually runs your code. AWS offers several ways to do that, from full virtual servers you manage yourself to functions that run only when an event arrives. The Cloud Practitioner exam does not ask you to configure any of them; it asks you to pick the right option for a described need. The key question in most scenarios is how much of the underlying server the customer wants to manage.

## The compute spectrum

| Option | What you manage | What AWS manages | Typical fit |
|---|---|---|---|
| **Amazon EC2** | Operating system, patches, software, scaling settings | Physical hardware, hypervisor, data center | Full control, lift-and-shift of existing servers, custom software |
| **Amazon Lightsail** | Your application on a simple bundled server | Most of the networking, storage and pricing setup | Simple websites, small apps, users new to the cloud |
| **AWS Elastic Beanstalk** | Your application code | Provisioning EC2, load balancing, scaling, health monitoring | Developers who want to upload code and let AWS build the environment |
| **Containers (ECS, EKS)** | Container images and task definitions | Orchestration control plane | Microservices, portable packaged applications |
| **AWS Fargate** | Container images and resource sizes | The servers the containers run on | Containers without managing EC2 hosts |
| **AWS Lambda** | Function code | Everything else, including scaling to zero | Short, event-driven tasks |

Moving down the table, the customer manages less and AWS manages more. This links directly to the shared responsibility model: with EC2 the customer patches the guest operating system; with Lambda, AWS does.

Other compute-related services you may see: **AWS Batch** runs large numbers of batch jobs and handles queueing and scheduling; **AWS Outposts** puts AWS-managed racks in your own data center for low-latency or data-residency needs.

## Amazon EC2 instance types

An EC2 instance type name such as `m7g.large` encodes the **family** (m), **generation** (7), optional attributes (g for AWS Graviton processor), and **size** (large). For the exam, focus on families and what they are optimized for.

| Family category | Example families | Optimized for | Example workloads |
|---|---|---|---|
| **General purpose** | M, T | Balance of CPU, memory, networking | Web servers, small databases, development environments |
| **Compute optimized** | C | High CPU relative to memory | Batch processing, media transcoding, scientific modeling, dedicated game servers, high-performance web servers |
| **Memory optimized** | R, X, z | Large amounts of RAM | In-memory databases and caches, real-time big data analytics |
| **Accelerated computing** | P, G, Inf, Trn | GPUs or custom chips | Machine learning training and inference, graphics rendering |
| **Storage optimized** | I, D, H | High, low-latency local disk throughput (IOPS) | Data warehousing, distributed file systems, high-transaction NoSQL databases |
| **HPC optimized** | Hpc | Tightly coupled high performance computing | Large simulations, weather modeling |

T instances are "burstable": they earn CPU credits while idle and spend them during short spikes, which suits workloads that are usually quiet.

A quick way to answer a scenario: find the word that names the bottleneck. "Processor-intensive" points to compute optimized. "Large data set in memory" points to memory optimized. "Very high sequential read and write to local storage" points to storage optimized. "GPU" or "train a model" points to accelerated computing. If nothing stands out, general purpose is the default.

## Containers: Amazon ECS and Amazon EKS

A **container** packages an application with its libraries so that it runs the same way on a laptop, a test server and production. Running many containers needs an **orchestrator** that starts them, restarts failed ones and spreads them across hosts.

- **Amazon Elastic Container Service (Amazon ECS)** is AWS's own orchestrator. It is simpler to learn and tightly integrated with other AWS services. Choose it when the team wants containers without needing Kubernetes specifically.
- **Amazon Elastic Kubernetes Service (Amazon EKS)** runs managed **Kubernetes**, the open-source orchestrator. Choose it when the company already uses Kubernetes, wants to use Kubernetes tools, or wants to move workloads between clouds and on-premises with the same platform.
- **Amazon Elastic Container Registry (Amazon ECR)** stores container images that ECS and EKS pull from.

Both ECS and EKS can run containers on two kinds of capacity: EC2 instances that you manage, or AWS Fargate.

## Serverless compute: AWS Fargate and AWS Lambda

**Serverless** means you do not provision or manage servers, you do not pay for idle servers, and scaling is handled for you.

- **AWS Fargate** is a serverless compute engine for containers. You define how much CPU and memory each task or pod needs; AWS supplies and patches the underlying hosts. Fargate works with both ECS and EKS. It suits long-running containerized services where the team does not want to manage EC2 hosts.
- **AWS Lambda** runs functions in response to events, such as a file landing in Amazon S3, a message on a queue, or an HTTP request through Amazon API Gateway. You pay for the number of requests and the compute time used, measured in milliseconds. A single invocation can run for at most 15 minutes, so Lambda is for short tasks, not for a process that must run for hours.

Example: a company wants to create a thumbnail every time a user uploads a photo to S3. An S3 event triggers a Lambda function that resizes the image. No server sits idle waiting for uploads.

## Auto scaling provides elasticity

**Elasticity** is the ability to add capacity when demand rises and remove it when demand falls, automatically. **Amazon EC2 Auto Scaling** manages a group of instances called an Auto Scaling group:

- **Minimum** capacity: never fewer than this many instances.
- **Desired** capacity: how many it aims to run right now.
- **Maximum** capacity: never more than this, which caps cost.

Scaling can be **dynamic** (for example, keep average CPU near 50 percent), **scheduled** (add instances every weekday at 08:00), or **predictive** (forecast from past traffic). Auto Scaling also replaces unhealthy instances, which improves availability. The broader **AWS Auto Scaling** service can scale other resources such as DynamoDB tables and ECS services.

Elasticity is the reason the cloud avoids overprovisioning: instead of buying for the busiest day of the year, you pay for what you use each hour.

## Load balancers

**Elastic Load Balancing (ELB)** distributes incoming traffic across multiple targets, such as EC2 instances, containers, IP addresses or Lambda functions, often in several Availability Zones. Its purposes:

- Spread load so no single instance is overwhelmed.
- Perform **health checks** and stop sending traffic to unhealthy targets.
- Provide a single DNS endpoint for clients while instances come and go behind it.
- Work with Auto Scaling, registering new instances automatically.

| Type | Layer | Use it for |
|---|---|---|
| **Application Load Balancer (ALB)** | 7 (HTTP/HTTPS) | Web apps, routing by URL path or host name, microservices |
| **Network Load Balancer (NLB)** | 4 (TCP/UDP/TLS) | Very high performance, static IP addresses, non-HTTP protocols |
| **Gateway Load Balancer (GWLB)** | 3 | Inserting third-party virtual appliances such as firewalls |

The usual pattern pairs them: a load balancer in front of an Auto Scaling group spread across at least two Availability Zones gives both high availability and elasticity.

## Exam tips

- "Least operational overhead" or "no servers to manage" points to serverless: Lambda for short event-driven code, Fargate for containers.
- Lambda has a 15-minute maximum run time. A job that runs for hours belongs on EC2, ECS/EKS with Fargate, or AWS Batch.
- Choose EKS when the scenario mentions Kubernetes; otherwise ECS is usually the simpler container answer.
- Auto Scaling adds and removes capacity (elasticity); a load balancer distributes traffic and checks health. They are different services that are often used together.
- Match the EC2 family to the bottleneck: CPU means compute optimized, RAM means memory optimized, local disk I/O means storage optimized, GPU means accelerated computing.
