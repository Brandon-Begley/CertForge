Secure access design is about answering one question for every request made in AWS: who is calling, and should this call be allowed? On the Solutions Architect exam the answer is rarely "create an IAM user and give it a policy". Most scenarios want temporary credentials, central identity, guardrails that work across many accounts, and the smallest set of permissions that still lets the workload run. This lesson walks through the building blocks and, more importantly, when to pick each one.

## The shared responsibility model

AWS secures the cloud itself: data centres, hardware, the hypervisor, the global network, and the software that runs managed services. You secure what you put in the cloud: identities, permissions, data, network configuration, guest operating systems, and application code.

Where the line sits depends on how managed the service is.

| Service style | AWS handles | You still handle |
|---|---|---|
| EC2 (infrastructure) | Physical hosts, hypervisor, network | Guest OS patching, firewall (security groups), IAM, data encryption, application |
| RDS (managed database) | OS and database engine patching, backups infrastructure | Database users, network access, encryption settings, parameter choices |
| Lambda, S3, DynamoDB (abstracted) | Nearly all platform operation | IAM permissions, resource policies, data classification, code |

Identity and access management is always the customer's job, whatever the service. An exam option that says "AWS is responsible for configuring the bucket policy" is always wrong.

## AWS global infrastructure and why it matters for access

A **Region** is a separate geographic area containing multiple isolated **Availability Zones** (AZs), each made of one or more data centres with independent power and networking. IAM is a global service, so users, roles, and policies apply in every Region of an account. Many other resources (KMS keys, VPCs, secrets) are Regional.

This matters for security design in two ways:

- **Data residency.** You can restrict which Regions may be used with an SCP that denies actions when `aws:RequestedRegion` is outside an approved list, or with the Region deny control in AWS Control Tower.
- **Blast radius.** Separate accounts, not just separate Regions, are the strongest isolation boundary for workloads.

## Root user and IAM user hygiene

The root user can do everything, including closing the account and changing billing settings, and policies attached to IAM principals cannot limit it inside its own account. Best practice:

- Enable MFA on the root user (a FIDO2 security key or passkey is the strongest option) and do not create root access keys.
- Use the root user only for the few tasks that require it.
- In AWS Organizations, use **centralized root access management** to remove long-term root credentials from member accounts and perform the rare privileged root tasks from the management or delegated administrator account.

For human users, the modern pattern is to avoid long-term IAM users entirely and sign people in through IAM Identity Center or a federated identity provider. Where IAM users must exist (for example, a legacy tool that only supports access keys), enforce MFA, rotate keys, and scope permissions tightly.

## Building a flexible authorization model

IAM gives you four building blocks:

| Element | What it is | Typical use |
|---|---|---|
| **User** | A long-term identity with a password and/or access keys | Break-glass or legacy cases only |
| **Group** | A collection of users; policies attached to the group apply to all members | Managing permissions for IAM users by job function |
| **Role** | An identity with no long-term credentials, assumed to get temporary credentials | EC2 instances, Lambda functions, federated users, cross-account access |
| **Policy** | A JSON document that allows or denies actions on resources | Attached to identities (identity-based) or resources (resource-based) |

Policy evaluation follows a simple rule set: everything starts as an implicit deny, an explicit `Allow` grants access, and an explicit `Deny` anywhere always wins. Within one account, a request is allowed if either the identity policy or the resource policy allows it and nothing denies it. Permission boundaries, SCPs, and resource control policies (RCPs) set maximums; they never grant anything on their own.

**Least privilege** means granting only the actions and resources a principal needs. Practical tools:

- IAM Access Analyzer can generate a policy from CloudTrail activity and flag resources shared outside your account or organization, as well as unused access.
- Conditions such as `aws:SourceIp`, `aws:PrincipalOrgID`, `aws:SecureTransport`, and `aws:MultiFactorAuthPresent` narrow when a permission applies.
- **Permission boundaries** let you delegate role creation to developers while capping what those roles can ever do.
- Attribute-based access control (ABAC) uses tags on principals and resources (for example, `Project=Blue`) so a single policy scales as teams grow.

## Roles, AWS STS, and cross-account access

AWS Security Token Service (STS) issues temporary credentials when a principal assumes a role. Common calls:

| STS call | Who uses it |
|---|---|
| `AssumeRole` | An IAM principal in the same or another account; role switching in the console |
| `AssumeRoleWithSAML` | Users authenticated by a SAML 2.0 identity provider |
| `AssumeRoleWithWebIdentity` | Apps using an OpenID Connect provider (often via Amazon Cognito or EKS service accounts) |
| `GetSessionToken` | IAM users who need MFA-protected temporary credentials |

A **role** has two policies: a **trust policy** that says who may assume it, and a **permissions policy** that says what it can do. For cross-account access, account B creates a role that trusts account A; a principal in account A needs permission to call `sts:AssumeRole` on that role ARN. When a third party (for example, a monitoring vendor) assumes a role in your account, require an **external ID** in the trust policy to prevent the confused-deputy problem.

Workloads should always use roles: an **instance profile** for EC2, an **execution role** for Lambda, a **task role** for ECS, and **EKS Pod Identity** or IRSA for Kubernetes pods. Hard-coding access keys in code or AMIs is the classic wrong answer.

## Resource-based policies: when to use them

Some services let you attach a policy directly to the resource: S3 bucket policies, SQS queue policies, SNS topic policies, KMS key policies, Lambda function policies, Secrets Manager secret policies, and others.

Choose a resource policy when:

- **Another account or service needs access and you do not want it to assume a role.** For example, a central logging bucket that accepts CloudTrail and other accounts' writes.
- **You want a guard on the resource itself**, such as denying any S3 request that is not over TLS, or denying access unless `aws:PrincipalOrgID` matches your organization.
- **A service must invoke your resource**, such as S3 or EventBridge invoking a Lambda function.

A key difference: with role assumption, the caller gives up its own permissions while using the role. With a resource policy, the caller keeps its own identity and permissions. For cross-account access, the caller's own account must also allow the action in its identity policy.

KMS is special: the **key policy** is the primary control. If the key policy does not allow the account (or a principal) to use the key, no IAM policy can grant it.

## Multi-account strategy

A single account with many teams is hard to secure. AWS recommends many accounts grouped by function in **AWS Organizations**.

| Tool | What it does | Choose it when |
|---|---|---|
| **AWS Organizations** | Groups accounts into organizational units (OUs), consolidated billing, policy types | You need a hierarchy of accounts and central policy |
| **Service control policies (SCPs)** | Set the maximum permissions for IAM users and roles (including the root user) in member accounts | You must stop anyone in an OU from, for example, leaving the organization, disabling CloudTrail, or using unapproved Regions |
| **Resource control policies (RCPs)** | Set the maximum permissions on resources (such as S3 buckets, KMS keys, secrets) in member accounts | You must stop resources from being shared with identities outside the organization, whatever the bucket policy says |
| **AWS Control Tower** | Sets up and governs a landing zone: log archive and audit accounts, account factory, managed controls | You want a ready-made, best-practice multi-account baseline with the least effort |
| **IAM Identity Center** | Central sign-in and permission sets across all accounts | Your workforce needs access to many accounts |

Important SCP facts:

- SCPs never grant permissions. They filter what identity policies may allow.
- SCPs do not affect the management account. Do not run workloads there.
- SCPs do not restrict service-linked roles.

Control Tower controls come in three behaviours: **preventive** (implemented mostly with SCPs or RCPs), **detective** (implemented with AWS Config rules), and **proactive** (CloudFormation hooks that check resources before they are created).

## Federation and directory services

Federation lets users sign in with an identity they already have instead of a new IAM password.

| Requirement | Best fit |
|---|---|
| Workforce users in an external IdP (Microsoft Entra ID, Okta, Ping) need access to many AWS accounts | IAM Identity Center connected to the IdP with SAML 2.0, users and groups provisioned with SCIM |
| Users are in on-premises Active Directory | IAM Identity Center with AWS Directory Service (AWS Managed Microsoft AD or AD Connector) as the identity source, or the IdP that already syncs from AD |
| One account, an existing SAML IdP, a simple role mapping | IAM SAML identity provider plus roles (`AssumeRoleWithSAML`) |
| Customers of a web or mobile app | Amazon Cognito user pools (sign-in) and identity pools (temporary AWS credentials) |
| Kubernetes pods or CI/CD (for example, GitHub Actions) | OIDC provider with `AssumeRoleWithWebIdentity` |

Federate a directory with IAM roles when users already have corporate identities, when you want joiners and leavers handled in one place, and when you must avoid long-term AWS credentials. **AD Connector** is a proxy that sends authentication to your on-premises AD without storing data in AWS; **AWS Managed Microsoft AD** is a real AD in AWS that can trust your on-premises domain and supports AD-aware workloads such as Windows servers and Amazon FSx for Windows File Server.

## Putting it together: a reference design

A mid-size company might build:

1. Control Tower landing zone with OUs for Security, Infrastructure, Workloads (Prod and Non-prod), and Sandbox.
2. SCPs on Workloads that deny disabling CloudTrail, GuardDuty, and Config, and deny Regions outside the approved list.
3. An RCP that denies access to S3 and KMS resources by principals outside the organization.
4. IAM Identity Center federated to the corporate IdP, with permission sets such as `ReadOnly`, `Developer`, and `NetworkAdmin` assigned per account to IdP groups.
5. Workload roles only, no IAM users, and root credentials removed from member accounts.

## Exam tips

- "LEAST operational overhead" plus many accounts and a corporate IdP almost always points to **IAM Identity Center**, not per-account IAM users or per-account SAML providers.
- An SCP cannot grant access. If a question says users still cannot act after an SCP allows it, the identity policy is missing an `Allow`.
- Third-party cross-account access should use a role with an **external ID**, never shared access keys.
- Applications on EC2, Lambda, or ECS get credentials from **roles**. Any option storing access keys in code, user data, or environment variables is a trap.
- If a KMS key policy does not grant access, IAM policies alone will not work.
- To stop data being shared outside the organization at scale, look for `aws:PrincipalOrgID` conditions or an **RCP**, not manual bucket reviews.
