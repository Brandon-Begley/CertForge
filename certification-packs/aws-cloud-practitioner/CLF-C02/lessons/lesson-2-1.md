Security in the cloud is a partnership. AWS secures the physical facilities, hardware, and global network; the customer secures what it builds and stores on top of them. The **AWS shared responsibility model** describes exactly where that line falls. It is one of the most heavily tested ideas on the Cloud Practitioner exam, usually through questions such as "Which task is the customer's responsibility when using Amazon EC2?"

## The core idea: security "of" the cloud versus "in" the cloud

AWS sums up the model in two phrases:

- **AWS is responsible for security *of* the cloud**: the infrastructure that runs all AWS services.
- **The customer is responsible for security *in* the cloud**: what the customer puts in the cloud and how it is configured.

Think of renting an apartment. The landlord maintains the building structure, the front door lock, the wiring, and the plumbing in the walls. You decide who gets a key to your unit, whether you lock your door, and what you leave on the table.

## AWS responsibilities

AWS is responsible for protecting the infrastructure that runs every service it offers:

- **Physical security of data centers**: guards, access controls, video surveillance, and environmental protections at facilities whose locations are not publicly disclosed.
- **Hardware**: servers, storage devices, and network equipment, including secure decommissioning of storage media.
- **Global network infrastructure**: Regions, Availability Zones, edge locations, and the links between them.
- **The virtualization layer**: the hypervisor (the AWS Nitro System) that isolates one customer's instances from another's.
- **Software of managed services**: for managed and serverless services, the operating system, platform, and runtime patching underneath the service.

AWS proves it meets these responsibilities through independent audits. Customers can download the reports (for example, SOC reports and ISO certifications) from **AWS Artifact**.

## Customer responsibilities

The customer is always responsible for:

- **Its data**: what data is stored, its classification, and whether it is encrypted.
- **Identity and access management**: who can access the AWS account and resources, using IAM users and roles, AWS IAM Identity Center, multi-factor authentication, and least-privilege policies. Protecting the root user is always the customer's job.
- **Configuration of the services it uses**: for example, whether an Amazon S3 bucket is public, which ports a security group allows, and whether logging is turned on.
- **Client-side and application-level security**: the code it deploys and how its applications handle data.

Depending on the service, the customer may also be responsible for:

- **Guest operating system** patching and hardening (on EC2).
- **Application software** installed on instances, and its patching.
- **Network traffic protection**: encryption in transit, network access control lists, and security group rules.
- **Server-side encryption** choices and key management (for example, with AWS Key Management Service).

## Shared responsibilities

Some controls are split, with each party handling its own layer. AWS calls these **shared controls**:

| Control | AWS's part | Customer's part |
|---|---|---|
| **Patch management** | Patches and fixes flaws in the infrastructure and managed-service software | Patches guest operating systems and applications it manages |
| **Configuration management** | Configures its infrastructure devices | Configures its own operating systems, databases, and applications |
| **Awareness and training** | Trains AWS employees | Trains its own employees |

AWS also lists **inherited controls** (controls the customer gets entirely from AWS, such as physical and environmental controls) and **customer-specific controls** (controls that are entirely the customer's, such as how its own applications route or zone data).

## How responsibility shifts by service type

The line moves depending on how much of the stack AWS manages. The more managed the service, the more AWS takes on, and the less the customer has to do. The customer never gives up responsibility for its data and access.

### Amazon EC2 (infrastructure as a service)

With EC2 you rent virtual machines. AWS handles the physical host and hypervisor. The customer handles:

- Choosing and patching the guest operating system (for example, applying monthly Windows or Linux updates).
- Installing, configuring, and patching application software.
- Configuring security groups and network ACLs.
- Encrypting EBS volumes and data.
- Managing IAM permissions and SSH keys or Session Manager access.

### Amazon RDS (managed database)

With RDS, AWS manages the database host, the operating system, and database engine patching (applied during a maintenance window the customer chooses). The customer handles:

- Database users, passwords, and permissions inside the database.
- Network access to the database (security groups, whether it is publicly accessible).
- Turning on encryption at rest and backups settings, and choosing whether to use Multi-AZ.
- The data and schema, and the queries its applications run.

The customer cannot log in to the underlying operating system of a standard RDS instance, so it is not responsible for patching it.

### AWS Lambda (serverless)

With Lambda, AWS manages servers, operating system, runtime patching, and scaling. The customer handles:

- Its function code and the libraries packaged with it (including fixing vulnerable dependencies).
- The IAM execution role and its permissions.
- Environment variables and secrets handling.
- Data the function reads and writes.

### Summary table

| Task | EC2 | RDS | Lambda |
|---|---|---|---|
| Physical security, hardware, hypervisor | AWS | AWS | AWS |
| Operating system patching | Customer | AWS | AWS |
| Database engine or runtime patching | Customer (if self-installed) | AWS | AWS |
| Application code | Customer | Customer | Customer |
| Network access rules (security groups) | Customer | Customer | Customer (if in a VPC) |
| Data, encryption choices, IAM | Customer | Customer | Customer |

For fully managed storage services such as Amazon S3 and Amazon DynamoDB, AWS operates everything below the service interface; the customer controls bucket and table policies, encryption settings, and the data.

## A short scenario

A company stores customer records in an S3 bucket. An employee changes the bucket policy to allow public read access and the records are exposed. Under the shared responsibility model, this is the **customer's** failure: AWS provided the controls (Block Public Access, bucket policies, IAM), but the customer configured them. Tools such as AWS Config, Amazon Macie, and IAM Access Analyzer can help the customer detect this kind of mistake.

## Exam tips

- "Security **of** the cloud" is AWS; "security **in** the cloud" is the customer. Memorize which preposition goes with whom.
- Physical data center security, hardware disposal, and the hypervisor are always AWS. Customer data, IAM, and the root user's credentials are always the customer.
- Guest OS patching on **EC2** is the customer's job. On **RDS** and **Lambda**, OS patching moves to AWS.
- Patch management, configuration management, and awareness and training are the classic **shared** controls.
- Audit reports showing AWS meets its side come from **AWS Artifact**.
