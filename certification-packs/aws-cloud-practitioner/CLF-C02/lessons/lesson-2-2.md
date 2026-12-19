Moving to the cloud does not remove the need to prove that systems are secure and compliant. It changes how you do it. AWS supplies audited infrastructure, compliance documentation, and services that record, check, and report on what happens in your account. This lesson covers where compliance information lives, how encryption fits in, where security logs are kept, and which services help with governance.

## Governance and compliance in plain terms

- **Governance** is the set of rules and controls an organization uses to direct how its cloud is used: who may create resources, which Regions are allowed, how resources must be tagged, and how changes are approved.
- **Compliance** means meeting the requirements of an external law, regulation, or standard (for example PCI DSS for card payments, HIPAA for US health data, GDPR for EU personal data) or an internal policy.

Under the shared responsibility model, AWS is audited for the security **of** the cloud (data centers, hardware, the virtualization layer). You remain responsible for compliance **in** the cloud: how you configure services, who has access, and how you protect your data. An AWS service that is in scope for a standard does not make your workload compliant automatically; it means you *can* build a compliant workload on it.

## Benefits of cloud security

Security on AWS can be stronger and cheaper than building every control yourself:

- **Encryption is built in.** Most storage and database services offer encryption at rest with a checkbox or by default, using keys managed in AWS Key Management Service (AWS KMS).
- **Inherited controls.** Physical security, hardware disposal, and environmental controls are handled and audited by AWS.
- **Automation.** Rules can be checked continuously instead of once a year during an audit.
- **Visibility.** Every API call can be logged, so you can answer "who did what, when, and from where".
- **Scale.** Services such as AWS Shield Standard protect every customer against common network-layer DDoS attacks at no extra cost.

## Encryption options

| Type | What it protects | AWS examples |
|---|---|---|
| **Encryption in transit** | Data moving across a network | TLS (HTTPS) to service endpoints, certificates from AWS Certificate Manager (ACM), VPN tunnels |
| **Encryption at rest** | Data stored on disk | Amazon S3 server-side encryption, encrypted Amazon EBS volumes, Amazon RDS encryption, all using AWS KMS keys |

Key management choices:

- **AWS managed keys** are created and rotated by AWS on your behalf for a specific service.
- **Customer managed keys** in AWS KMS give you control over key policies, rotation, and disabling the key.
- **AWS CloudHSM** provides dedicated hardware security modules for organizations that must control the hardware holding their keys.
- **Client-side encryption** means you encrypt data before sending it to AWS.

Since early 2023, Amazon S3 encrypts all new objects at rest by default with S3 managed keys (SSE-S3).

## Where security logs live

| Question you need to answer | Service | What it records |
|---|---|---|
| Who made this API call and when? | **AWS CloudTrail** | Account activity: API calls from the console, CLI, SDKs, and services |
| What did this resource look like last week, and is it compliant now? | **AWS Config** | Configuration history of resources and evaluation against rules |
| Is the CPU high, are there application errors? | **Amazon CloudWatch** | Metrics, log groups (CloudWatch Logs), alarms, dashboards |
| What network traffic reached this subnet? | **VPC Flow Logs** | IP traffic metadata for network interfaces, sent to CloudWatch Logs or S3 |

CloudTrail **Event history** shows the last 90 days of management events in a Region without any setup. For longer retention, create a **trail** that delivers log files to an Amazon S3 bucket, or use **CloudTrail Lake** to store and query events. A simple CloudTrail record looks like this:

```json
{
  "eventTime": "2026-11-03T14:22:05Z",
  "eventName": "DeleteBucket",
  "userIdentity": { "type": "IAMUser", "userName": "dana" },
  "sourceIPAddress": "203.0.113.25",
  "requestParameters": { "bucketName": "finance-reports" }
}
```

## Finding compliance information

- **AWS Artifact** is a self-service portal in the console for downloading AWS compliance **reports** (for example SOC 1, SOC 2, PCI DSS attestation, ISO certifications) and reviewing and accepting **agreements** such as the Business Associate Addendum (BAA) needed for HIPAA workloads. Auditors often ask for these documents.
- **AWS Compliance Programs** web pages list the standards AWS supports, organized by geography and industry.
- **AWS Services in Scope by Compliance Program** shows which services are covered by each program. This is important because **compliance varies by service**: a service may be in scope for SOC 2 but not yet for FedRAMP High, or may be HIPAA eligible while a newer service is not.
- **AWS Audit Manager** continuously collects evidence from your accounts and maps it to frameworks to help you prepare for audits.

## Geographic and industry requirements

Requirements differ by where you operate and what you do:

- **Geography:** data protection laws such as GDPR (EU), or national rules that require certain data to stay within a country. You control which AWS Region stores your data, and AWS does not move it out of that Region without your action. AWS GovCloud (US) Regions serve US government workloads with specific requirements.
- **Industry:** healthcare (HIPAA), payments (PCI DSS), US federal (FedRAMP), finance (various regulators).

A company storing EU customer data might choose the Europe (Frankfurt) Region, enable encryption with KMS, and download the relevant ISO and SOC reports from Artifact for its auditors.

## How customers secure resources

| Service | Purpose |
|---|---|
| **Amazon Inspector** | Automatically scans EC2 instances, container images in Amazon ECR, and Lambda functions for software vulnerabilities and unintended network exposure |
| **Amazon GuardDuty** | Threat detection using machine learning on CloudTrail events, VPC Flow Logs, DNS logs and more; flags things like crypto-mining or credential misuse |
| **AWS Security Hub** | A single place to view, correlate, and prioritize security findings from many services. Its posture checks against best-practice standards now run as **Security Hub CSPM** (the original Security Hub, renamed in 2025) |
| **AWS Shield** | DDoS protection; Standard is automatic and free, Advanced adds enhanced protection and response support |
| **Amazon Macie** | Discovers sensitive data such as personal information in S3 buckets |

## Services that aid governance and compliance

- **Monitoring:** Amazon CloudWatch metrics, logs, and alarms.
- **Auditing:** AWS CloudTrail (actions) and AWS Config (resource state and rule compliance, including conformance packs of rules).
- **Reporting with access reports:** IAM **credential reports** list every user and the status of their passwords, access keys, and MFA; **last accessed information** (access advisor) shows which services a user or role actually used, so unused permissions can be removed; **IAM Access Analyzer** reports resources shared outside your account or organization and unused access.
- **Organization-wide control:** AWS Organizations with service control policies (SCPs), and AWS Control Tower for a governed multi-account landing zone with guardrails.

## Exam tips

- "Download a SOC 2 or PCI report" or "accept a BAA" points to **AWS Artifact**, not AWS Config or Audit Manager.
- **CloudTrail** answers *who did what*; **Config** answers *what changed and is it compliant*; **CloudWatch** answers *how is it performing*.
- **Inspector** finds vulnerabilities in your software; **GuardDuty** detects active threats and suspicious behavior. Do not swap them.
- Being "in scope" for a compliance program is per service; always check the services-in-scope list.
- Encryption in transit uses TLS; encryption at rest usually uses AWS KMS keys.
