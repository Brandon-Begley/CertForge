There are many ways to create and manage resources in AWS, from clicking through a web console to describing an entire environment in a template file. Choosing the right method depends on whether a task is a one-off or must be repeated reliably. This lesson also covers the deployment models (cloud, hybrid, on-premises) and how AWS supports each.

## Ways to access AWS services

Every action in AWS is ultimately an **API call** to a service endpoint. The access methods are different front ends for those calls.

| Method | What it is | Best for |
|---|---|---|
| **AWS Management Console** | Web-based graphical interface | Learning, exploring, one-time tasks, viewing dashboards |
| **AWS Console Mobile Application** | Phone app | Checking alarms, health, and billing on the go |
| **AWS Command Line Interface (CLI)** | Commands typed in a terminal or used in scripts | Quick automation, scripting repeated admin tasks |
| **AWS CloudShell** | Browser-based shell, launched from the console, with the CLI preinstalled and already authenticated | Running CLI commands without installing anything locally |
| **AWS SDKs** | Libraries for languages such as Python (Boto3), JavaScript, Java, .NET, Go | Building AWS calls into applications |
| **Direct API calls** | Signed HTTPS requests to service endpoints | Custom tooling; rarely used directly |
| **Infrastructure as code (IaC)** | Templates or code that describe resources | Repeatable, consistent environments |

A CLI example that lists S3 buckets:

```
$ aws s3 ls
2026-08-14 09:12:33 company-logs
2026-10-02 16:40:01 marketing-assets
```

The same request from Python with an SDK:

```python
import boto3
s3 = boto3.client("s3")
for b in s3.list_buckets()["Buckets"]:
    print(b["Name"])
```

The console, CLI, and SDKs all use the same IAM permissions. The console uses a sign-in session; the CLI and SDKs use credentials such as temporary role credentials or access keys.

Amazon Q Developer can also help inside the console and IDEs by answering questions about AWS and suggesting commands or code, but the actions still run as API calls under your permissions.

## Infrastructure as code

IaC means describing infrastructure in files that can be version-controlled, reviewed, and deployed repeatedly.

- **AWS CloudFormation** uses JSON or YAML templates. You deploy a template as a **stack**; CloudFormation creates, updates, or deletes the resources in the right order and can roll back on failure.
- **AWS Cloud Development Kit (AWS CDK)** lets developers define infrastructure in familiar programming languages; it synthesizes CloudFormation templates.
- Third-party tools such as Terraform are also widely used.

A small CloudFormation snippet:

```yaml
Resources:
  ReportsBucket:
    Type: AWS::S3::Bucket
    Properties:
      VersioningConfiguration:
        Status: Enabled
```

Benefits of IaC: the same template builds identical development, test, and production environments; changes are tracked in source control; environments can be rebuilt quickly after a disaster; and human error from manual clicking is reduced.

## Ways of provisioning and operating

Besides raw access methods, AWS offers higher-level services for deploying and running workloads:

- **AWS Elastic Beanstalk:** upload application code and Beanstalk provisions and manages the EC2 instances, load balancing, and scaling for you, while you keep access to the underlying resources.
- **AWS Systems Manager:** operate fleets of servers, both in AWS and on premises, with patching, remote command execution (Run Command), secure shell-free access (Session Manager), and parameter storage.
- **AWS OpsWorks** has been retired; do not choose it for new designs.
- **Managed and serverless services** such as AWS Lambda, Amazon RDS, and AWS Fargate reduce how much you must operate yourself.
- **AWS Organizations and AWS Control Tower** help provision and govern many accounts consistently.

## One-time operations versus repeatable processes

Ask two questions: *Will this be done again?* and *Must it be identical every time?*

| Situation | Suitable approach |
|---|---|
| Exploring a new service, checking a single setting, viewing a bill | Management Console |
| Creating one test bucket to try a feature | Console or a single CLI command |
| Rotating tags on hundreds of resources each week | CLI script or SDK program |
| Building the same three-tier environment for dev, test, and production | Infrastructure as code (CloudFormation or CDK) |
| An application that needs to upload files to S3 as part of its logic | SDK |
| Rebuilding an environment in another Region for disaster recovery | Infrastructure as code |

The console is fast for one-off tasks but error-prone and hard to audit when repeated. Scripts and IaC take more effort up front but pay off whenever consistency, speed, or auditability matters.

## Cloud deployment models

| Model | Description | Example |
|---|---|---|
| **Cloud (cloud-native or all-in)** | All parts of the application run in the cloud | A startup that builds its product entirely on AWS managed services |
| **Hybrid** | Cloud resources are connected to infrastructure that stays on premises | A bank keeps a core mainframe in its data center but runs new customer apps on AWS |
| **On-premises (private cloud)** | Resources are deployed in the organization's own data center, often using virtualization and resource management tools | A factory that must keep systems local for regulatory reasons |

### AWS services that support hybrid

- **AWS Direct Connect:** a dedicated private network connection from your premises to AWS.
- **AWS Site-to-Site VPN:** an encrypted tunnel over the internet between your network and a VPC.
- **AWS Outposts:** AWS-managed racks or servers installed in your own data center that run AWS services locally, with the same APIs and tools.
- **AWS Storage Gateway:** gives on-premises applications access to cloud storage.
- **AWS Systems Manager:** manages on-premises servers alongside EC2 instances.

Hybrid is common during migrations, when data must stay on premises for latency or regulatory reasons, or when existing hardware has not yet reached end of life.

## Exam tips

- All access methods (console, CLI, SDK) call the same **APIs** and are governed by the same **IAM** permissions.
- "Repeatable, consistent, version-controlled environment" means **infrastructure as code**, usually **CloudFormation**.
- "Developer wants to call AWS from application code" means an **SDK**; "run commands without installing the CLI" means **CloudShell**.
- Keeping some systems on premises while using AWS is **hybrid**; **Outposts** brings AWS infrastructure into your data center.
- Elastic Beanstalk handles provisioning for you, but you still own the application code.
