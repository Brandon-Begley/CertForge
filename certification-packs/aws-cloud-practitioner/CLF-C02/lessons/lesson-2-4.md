Beyond identity and logging, AWS offers a set of services that block attacks, detect threats, and point out risky configurations, plus a body of documentation and third-party tooling. For the Cloud Practitioner exam you need to know what each security service is for, where to look for security guidance, and how tools like AWS Trusted Advisor surface problems.

## Security capabilities AWS provides

AWS security tools fall roughly into four groups:

| Goal | Services |
|---|---|
| **Protect the network edge** | AWS WAF, AWS Shield, AWS Firewall Manager, AWS Network Firewall, security groups and network ACLs |
| **Detect threats and vulnerabilities** | Amazon GuardDuty, Amazon Inspector, Amazon Macie, Amazon Detective |
| **Centralize and prioritize findings** | AWS Security Hub |
| **Protect data and identities** | AWS KMS, AWS Certificate Manager, AWS Secrets Manager, IAM, IAM Identity Center |

## Network and application protection

### AWS WAF

AWS WAF is a **web application firewall**. It inspects HTTP and HTTPS requests (layer 7) and allows, blocks, or counts them based on rules. Rules can match SQL injection patterns, cross-site scripting, bad IP addresses, geographic origin, or request rates. You attach a web ACL to Amazon CloudFront, an Application Load Balancer, Amazon API Gateway, or AWS AppSync. **Managed rule groups** from AWS and from AWS Marketplace sellers give you ready-made protections.

### AWS Shield

| Tier | Cost | What you get |
|---|---|---|
| **Shield Standard** | Included for all customers automatically | Protection against common network and transport layer (layer 3 and 4) DDoS attacks |
| **Shield Advanced** | Paid subscription | Enhanced detection for EC2, ELB, CloudFront, Global Accelerator and Route 53; access to the Shield Response Team (with Business or Enterprise support); cost protection for scaling charges caused by a DDoS attack; included AWS WAF usage for protected resources |

### AWS Firewall Manager

Firewall Manager lets a security team **centrally configure and enforce** firewall rules across all accounts in AWS Organizations. It can deploy AWS WAF rules, Shield Advanced protections, security group policies, and AWS Network Firewall policies, and it automatically applies them to new accounts and resources as they appear. Think of it as the management layer on top of WAF and Shield, not a firewall itself.

## Threat detection

- **Amazon GuardDuty** continuously analyzes data sources such as CloudTrail events, VPC Flow Logs, and DNS query logs, with optional protection plans for S3, EKS, RDS, Lambda, and malware scanning. It uses threat intelligence and machine learning to flag activity such as an EC2 instance talking to a known command-and-control server, or API calls from an unusual location. You turn it on with a click; there are no agents to deploy for the basic data sources.
- **Amazon Inspector** scans workloads for known software vulnerabilities (CVEs) and unintended network exposure.
- **Amazon Macie** finds sensitive data in S3.
- **Amazon Detective** helps investigate the root cause of a finding by building linked views of activity over time.
- **AWS Security Hub** gathers and correlates findings from these services and partner tools into one place. Automated checks against standards such as the AWS Foundational Security Best Practices and CIS benchmarks are run by **Security Hub CSPM**, the name the original Security Hub has carried since 2025.

## AWS Trusted Advisor

Trusted Advisor inspects your account and recommends improvements in categories including **cost optimization, performance, security, fault tolerance, service limits (quotas), and operational excellence**. Security checks include:

- Security groups that allow unrestricted access (0.0.0.0/0) to specific ports
- Whether MFA is enabled on the root user
- Amazon S3 bucket permissions that allow public access
- Use of IAM (whether IAM users exist rather than everything being done as root)
- Publicly shared EBS or RDS snapshots

All customers get a core set of checks. The **full set** of checks, plus programmatic access through the AWS Support API, requires a paid plan: **Business Support+, Enterprise Support, or Unified Operations** (the legacy Business and Enterprise On-Ramp plans, retiring January 1, 2027, also include them).

Example of reading a Trusted Advisor result:

```
Check: Security Groups - Specific Ports Unrestricted
Status: Red (action recommended)
Flagged: sg-0a12b3c4 allows 0.0.0.0/0 on TCP 3389 (RDP)
Recommendation: restrict the source to known administrator IP ranges
```

## Third-party security products in AWS Marketplace

**AWS Marketplace** is a curated digital catalog where you can find, buy, and deploy software from independent vendors, including firewalls, endpoint protection, SIEM tools, vulnerability scanners, and managed WAF rule sets. Billing goes through your AWS bill, and many products deploy as AMIs, containers, or SaaS subscriptions. If a company already uses a particular firewall vendor on premises, Marketplace is the usual place to get the same product for AWS.

## Security documentation and information sources

| Source | What you find there |
|---|---|
| **AWS Security Center** (aws.amazon.com/security) | Overview of AWS security, compliance, and best-practice resources, plus security bulletins |
| **AWS Security Blog** | Articles from AWS on new security features, how-to guides, and architecture examples |
| **AWS Knowledge Center** (part of AWS re:Post) | Answers to the most frequent questions and requests that AWS Support receives |
| **AWS re:Post** | Community question-and-answer site, moderated by AWS experts |
| **AWS documentation** | Each service's user guide has a "Security" chapter describing encryption, access control, and logging for that service |
| **AWS Well-Architected Framework, Security pillar** | Design principles and best practices for securing workloads |
| **AWS Artifact** | Compliance reports and agreements |
| **Security bulletins** | Notices about vulnerabilities and how they affect AWS services |

If a customer believes an AWS resource is being used for abuse (spam, attacks), they report it to the **AWS Trust & Safety** team. Customers may also run penetration tests against their own resources for many services without prior approval, following the published AWS policy.

## Putting it together

A retail company runs a web store on Application Load Balancers in several accounts. The security team uses Firewall Manager to push the same AWS WAF rules to every account, subscribes to Shield Advanced for its customer-facing endpoints, enables GuardDuty and Inspector organization-wide, and reviews everything in Security Hub. Trusted Advisor highlights an S3 bucket that was accidentally made public. When they need a niche intrusion detection product, they buy it through AWS Marketplace.

## Exam tips

- **WAF** filters web requests (SQL injection, XSS, bad IPs) at layer 7; **Shield** is about DDoS.
- **Firewall Manager** manages WAF, Shield Advanced, and security group rules **across accounts**; it is not a firewall by itself.
- Shield **Standard** is free and automatic; **Advanced** adds the response team and cost protection.
- **Trusted Advisor** covers more than security; full checks need a paid plan (Business Support+ or higher).
- Third-party security tools point to **AWS Marketplace**.
- "Find answers to common support questions" is the **Knowledge Center**; "read about new AWS security features" is the **Security Blog**.
