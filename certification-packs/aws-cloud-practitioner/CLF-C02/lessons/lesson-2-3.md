Access management decides who can sign in to AWS and what they can do once they are in. Most real-world cloud breaches involve leaked credentials or overly broad permissions, so the exam spends a lot of time on identities, policies, the root user, and the different ways people and applications authenticate.

## AWS Identity and Access Management (IAM)

IAM is a global, no-extra-cost service that controls access to AWS resources in an account. Its building blocks:

| Element | What it is | Notes |
|---|---|---|
| **IAM user** | An identity for one person or application with long-term credentials | Password for the console, access keys for programmatic use |
| **IAM group** | A collection of users | Attach policies to the group; users inherit them. Groups cannot contain other groups |
| **IAM role** | An identity with permissions that is **assumed** temporarily | No long-term credentials; issues temporary security credentials through AWS STS |
| **Policy** | A JSON document that allows or denies actions on resources | Attached to users, groups, or roles (identity-based) or to resources such as S3 buckets (resource-based) |

A minimal identity-based policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::sales-reports/*"
  }]
}
```

By default everything is **denied**. An explicit `Allow` grants access, and an explicit `Deny` always overrides any allow.

### Managed and custom policies

- **AWS managed policies** are written and maintained by AWS, such as `ReadOnlyAccess` or job-function policies. Convenient, but often broader than needed.
- **Customer managed policies** are policies you write and can attach to many identities. Use them to tailor permissions tightly.
- **Inline policies** are embedded directly in a single user, group, or role and are deleted with it. Use sparingly.

## Principle of least privilege

Grant only the permissions needed to do the job, and nothing more. In practice:

1. Put users into groups by job function (for example `Developers`, `BillingViewers`) and attach policies to the groups rather than to individual users.
2. Start with narrow customer managed policies; widen only when a real need appears.
3. Review access with IAM last accessed information and IAM Access Analyzer, then remove unused permissions.
4. Prefer roles with temporary credentials over long-lived access keys.

## The root user

When you create an AWS account, you create the **root user**, identified by the account's email address. It has complete, unrestricted access to everything in the account, and IAM policies cannot limit it within its own account (although an SCP from AWS Organizations can restrict a member account's root user).

### Tasks that only the root user can perform

- Change the root email address, root password, or root access keys of a standalone account (other settings such as the account name and contacts no longer need root)
- Close a standalone AWS account (accounts in AWS Organizations can be closed from the management account)
- Restore IAM permissions when the only administrator has accidentally locked themselves out
- Activate IAM user and role access to the Billing and Cost Management console
- Register as a seller in the Reserved Instance Marketplace
- Configure MFA delete on an Amazon S3 bucket
- Edit or delete an S3 bucket policy that denies all principals
- Sign up for AWS GovCloud (US)

### Protecting the root user

- Enable **MFA** on the root user (AWS now requires MFA for root users in most account types).
- **Do not create root access keys**; delete any that exist.
- Use a strong, unique password and keep the root email address on a monitored, protected mailbox.
- Create an administrative identity (in IAM Identity Center or IAM) for daily work and use root only for the tasks above.
- In AWS Organizations, you can centrally manage root access for member accounts and remove their root credentials entirely.

## Credentials: passwords, access keys, and storage

- **Password policy:** an account-level IAM setting that enforces minimum length, character types, expiration, and prevents password reuse for IAM users.
- **Access keys:** an access key ID plus a secret access key, used by the AWS CLI, SDKs, and direct API calls. Treat the secret like a password. Rotate it, never commit it to source code, and prefer roles instead.
- **AWS Secrets Manager:** stores database passwords, API keys, and other secrets, with **automatic rotation** and fine-grained access control. Applications retrieve the secret at runtime instead of hard-coding it.
- **AWS Systems Manager Parameter Store:** stores configuration values and secrets (as encrypted `SecureString` parameters). Simpler and often cheaper, but without the built-in rotation that Secrets Manager offers.

## Authentication methods

| Method | Use it when |
|---|---|
| **Multi-factor authentication (MFA)** | Adding a second factor (passkey or security key, authenticator app, hardware token) to a password for root and human users |
| **IAM Identity Center** | Giving a workforce single sign-on to many AWS accounts and applications |
| **IAM roles (including cross-account roles)** | Letting an application, AWS service, or a user from another account obtain temporary credentials |
| **Access keys** | Programmatic access where a role is not possible; use with care |

A **cross-account role** lets users in account A assume a role in account B without creating separate users in B. The role's trust policy names who may assume it.

## AWS IAM Identity Center

IAM Identity Center (successor to AWS Single Sign-On) is the recommended way to manage human access to multiple AWS accounts. It works with AWS Organizations and provides:

- One sign-in portal where users pick the account and role they need.
- **Permission sets** that define what users can do in each account, provisioned as roles automatically.
- Either its own built-in identity store or connection to an **external identity provider** such as Microsoft Entra ID or Okta through SAML 2.0, with user and group sync through SCIM.

## Types of identity management

- **Centralized identities in AWS:** IAM users and groups inside each account. Simple but hard to manage at scale.
- **Federated identity:** users authenticate with an existing identity provider (corporate directory, SAML or OIDC provider) and receive temporary AWS access through a role. No separate AWS password to manage, and leaving the company disables access everywhere at once.
- **Customer (app user) identity:** **Amazon Cognito** handles sign-up and sign-in for users of your web and mobile applications, including social logins. This is different from workforce access to the AWS console.

## Exam tips

- "Daily administrative work" should never use the root user; create an admin identity and lock root down with MFA.
- Closing a standalone account, changing the root email or password, and activating IAM access to billing are classic **root-only** tasks. Changing the AWS Support plan does **not** require root.
- Applications on EC2 or Lambda should use an **IAM role**, not stored access keys.
- "Rotate database credentials automatically" points to **Secrets Manager**, not Parameter Store.
- Workforce SSO across many accounts is **IAM Identity Center**; app end-user sign-in is **Amazon Cognito**.
- An explicit deny always beats an allow.
