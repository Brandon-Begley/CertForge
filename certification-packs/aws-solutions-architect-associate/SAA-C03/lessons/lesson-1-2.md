Securing a workload means controlling the paths into and out of it, keeping its secrets out of code, and putting the right managed security service in front of each threat. Exam scenarios usually describe an application with a weakness (a public database, hard-coded passwords, an API under attack) and ask for the fix that is most secure or that needs the least effort. Knowing what each component does, and what it does not do, is the whole game.

## VPC building blocks

| Component | Scope | Stateful? | Rules | Key point |
|---|---|---|---|---|
| **Security group** | Elastic network interface (instance, RDS, Lambda in VPC, endpoint) | Yes, return traffic allowed automatically | Allow only | Can reference other security groups as sources |
| **Network ACL** | Subnet | No, return traffic needs its own rule (ephemeral ports) | Allow and deny, evaluated in number order | Use to block specific IP ranges at the subnet edge |
| **Route table** | Subnet | n/a | Destination to target | A subnet is "public" only because its route table sends `0.0.0.0/0` to an internet gateway |
| **Internet gateway** | VPC | n/a | n/a | Two-way internet access for resources with public IPs |
| **NAT gateway** | One AZ, sits in a public subnet | n/a | n/a | Outbound-only IPv4 internet for private subnets; deploy one per AZ for resilience |
| **Egress-only internet gateway** | VPC | n/a | n/a | Outbound-only IPv6 |

Security groups are the main firewall. A typical three-tier rule set chains them: the load balancer security group allows 443 from anywhere; the app security group allows 8080 only from the load balancer security group; the database security group allows 3306 only from the app security group. Referencing security groups instead of CIDR blocks keeps rules correct as instances scale in and out.

Use a network ACL when you need an explicit **deny**, for example blocking a known bad address range, because security groups cannot deny. Remember that NACLs are stateless: if you allow inbound 443, you must also allow outbound to ephemeral ports (1024-65535) for responses.

## Network segmentation

The standard pattern is a VPC across at least two AZs with:

- **Public subnets** for internet-facing load balancers and NAT gateways only.
- **Private application subnets** for EC2, containers, and Lambda functions attached to the VPC.
- **Private data subnets** for databases and caches, with no route to the internet at all.

Further segmentation options:

- **Separate VPCs or accounts** for different environments, connected with AWS Transit Gateway where needed. Transit Gateway route tables can keep production and development isolated while both reach shared services.
- **AWS Network Firewall** for stateful inspection, domain filtering, and intrusion prevention across VPCs, usually in a central inspection VPC.
- **Gateway Load Balancer** to insert third-party firewall appliances transparently.

## AWS service endpoints

By default, calls to AWS APIs such as S3 or Secrets Manager go to public endpoints. Instances in private subnets would need a NAT gateway to reach them. VPC endpoints keep that traffic on the AWS network.

| Endpoint type | Services | How it works | Cost | Choose when |
|---|---|---|---|---|
| **Gateway endpoint** | Amazon S3, DynamoDB only | Prefix-list route in the route table | No hourly charge | Private access to S3 or DynamoDB from within the VPC at lowest cost |
| **Interface endpoint (AWS PrivateLink)** | Most AWS services, S3 too, and partner or your own services | Elastic network interface with a private IP in your subnet, private DNS | Hourly plus per-GB | Access from on premises over VPN or Direct Connect, or services that have no gateway endpoint |

Endpoint policies can restrict which buckets or actions are reachable through the endpoint, and S3 bucket policies can require `aws:SourceVpce` so the bucket is reachable only through your endpoint. Gateway endpoints cannot be reached from on premises or from peered VPCs; interface endpoints can.

## Application configuration and credentials

Credentials should never be stored in source code, AMIs, container images, or plain environment variables.

| Need | Service | Why |
|---|---|---|
| Database passwords, API keys that must rotate automatically | **AWS Secrets Manager** | Built-in rotation with Lambda, native integration for RDS, Aurora, Redshift, and DocumentDB; cross-Region replication of secrets |
| Configuration values and simple secrets with no rotation requirement | **Systems Manager Parameter Store** (SecureString) | Lower cost, hierarchical parameters, KMS encryption |
| Feature flags and dynamic configuration rollouts | **AWS AppConfig** | Validated, staged deployments of configuration |
| AWS credentials for the workload | **IAM role** | Temporary credentials, automatically rotated |

RDS and Aurora can also manage the master user password in Secrets Manager for you, which removes the rotation setup entirely.

## Secure application access

- **Amazon Cognito** handles sign-up and sign-in for customer-facing apps. A **user pool** is the user directory and issues JWTs; it supports social and SAML or OIDC federation, MFA, and a hosted sign-in UI. An **identity pool** exchanges a token for temporary AWS credentials so a mobile app can call S3 or DynamoDB directly.
- **API Gateway** can authorize requests with Cognito user pool authorizers, Lambda authorizers, IAM (SigV4) authorization, or JWT authorizers on HTTP APIs.
- **ALB** can authenticate users with Cognito or any OIDC provider before forwarding to targets.
- **AWS Verified Access** gives zero-trust access to internal web applications without a VPN.
- **IAM Identity Center** is for workforce access to AWS accounts and business apps, not for customer sign-in.

## External threats and the services that address them

| Threat | Mitigation |
|---|---|
| Network and transport-layer DDoS (SYN floods, UDP reflection) | **AWS Shield Standard**, on automatically at no extra charge for all customers |
| Large or targeted DDoS against high-value apps; need expert help and cost protection | **AWS Shield Advanced** on CloudFront, Route 53, Global Accelerator, ALB, or Elastic IPs; includes the Shield Response Team and protection against scaling charges caused by an attack |
| SQL injection, cross-site scripting, bad bots, HTTP floods | **AWS WAF** web ACL with managed rule groups and rate-based rules, on CloudFront, ALB, API Gateway, AppSync, Cognito user pools, App Runner, or Verified Access |
| Exposing the origin directly to the internet | **CloudFront** in front, with origin access control for S3 or a custom header or VPC origin for ALB |

WAF works at layer 7 and inspects HTTP requests. Security groups and NACLs work at layers 3 and 4 and cannot recognise a SQL injection string. Shield and WAF complement each other.

## Detective and data security services

| Service | What it does | Typical exam clue |
|---|---|---|
| **Amazon GuardDuty** | Threat detection using CloudTrail, VPC Flow Logs, DNS logs, and protection plans for S3, EKS, RDS, Lambda, runtime, and malware | "Detect compromised instances, crypto mining, or unusual API calls" with no agents to manage |
| **Amazon Macie** | Discovers and classifies sensitive data (PII, credentials) in S3 | "Find which buckets contain personal data" |
| **Amazon Inspector** | Continuous vulnerability scanning of EC2, ECR images, and Lambda | "Find unpatched CVEs" |
| **AWS Security Hub** | Aggregates findings and checks against standards such as CIS and AWS Foundational Security Best Practices | "Single view of security posture across accounts" |
| **Amazon Detective** | Graph-based investigation of findings | "Investigate root cause of a GuardDuty finding" |
| **AWS Config** | Records resource configuration and evaluates compliance rules | "Detect security groups that allow 0.0.0.0/0 on port 22" |

## Securing connections to and from AWS

| Option | Path | Encryption | Setup time | Best for |
|---|---|---|---|---|
| **AWS Site-to-Site VPN** | Internet, two IPsec tunnels per connection | Yes (IPsec) | Minutes to hours | Quick, low-cost encrypted link; backup for Direct Connect |
| **AWS Direct Connect** | Dedicated private circuit through a Direct Connect location | Not by default; add MACsec on supported dedicated connections or run IPsec VPN over it | Weeks | Consistent latency, high bandwidth, lower data transfer cost |
| **Direct Connect + VPN** | Private circuit with IPsec on top | Yes | Weeks | Compliance needs both private path and encryption |
| **AWS Client VPN** | Users' devices over the internet | Yes (TLS) | Quick | Remote staff reaching VPC resources |

For resilience, pair Direct Connect with a Site-to-Site VPN backup or use two Direct Connect connections at different locations. Terminate VPNs on a virtual private gateway for one VPC or on a Transit Gateway for many.

For administrative access to instances, **Systems Manager Session Manager** removes the need for bastion hosts, open port 22, and SSH keys, and logs sessions. **EC2 Instance Connect Endpoint** is another option for SSH or RDP into private instances without a public IP.

## Exam tips

- Security groups cannot deny traffic. If the scenario needs to block a specific IP range, use a **network ACL** or WAF IP set.
- Private instances reaching S3 or DynamoDB at the lowest cost: **gateway VPC endpoint**, not a NAT gateway.
- "Rotate database credentials automatically" means **Secrets Manager**, not Parameter Store.
- SQL injection or XSS is a **WAF** problem; Shield handles DDoS; GuardDuty detects, it does not block.
- Direct Connect alone is not encrypted. If the question says "private and encrypted", look for VPN over Direct Connect or MACsec.
- Replace bastion hosts with **Session Manager** when the question asks for the least operational overhead and no inbound ports.
