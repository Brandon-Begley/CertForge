Knowing how AWS prices services is only half the story. The other half is the set of tools that let you estimate costs before you build, watch spending as it happens, split the bill between teams, and set guardrails so nobody gets a surprise invoice. The exam regularly asks which tool fits a goal: "estimate," "forecast," "alert," "analyze," or "allocate." This lesson walks through each tool and the billing features of AWS Organizations.

## Where billing information lives

The **AWS Billing and Cost Management console** is the central place for invoices, payment methods, tax settings, bills broken down by service and Region, and access to the cost tools below. Access to billing data can be granted to IAM users and roles through IAM policies (the root user must first activate IAM access to billing information for that to work).

For pricing information on any service, use the public **AWS pricing pages** for each service and the **AWS Pricing Calculator**. Programmatic access is available through the AWS Price List API. The **AWS Free Tier** gives new customers limited free usage of many services, and AWS Budgets can alert you when you approach Free Tier limits.

## The core cost tools

| Tool | Question it answers | Timing |
|---|---|---|
| **AWS Pricing Calculator** | "What will this architecture cost before we build it?" | Before deployment, planning |
| **AWS Budgets** | "Tell me (or act) when spending or usage crosses a threshold" | Ongoing, proactive alerts |
| **AWS Cost Explorer** | "Where did our money go, what are the trends, and what is the forecast?" | After the fact, analysis and forecasting |
| **AWS Cost and Usage Report (CUR)** | "Give me every line item of usage and cost for detailed analysis" | Most detailed raw data |
| **AWS Cost Anomaly Detection** | "Warn me when spending suddenly behaves unusually" | Ongoing, machine-learning based |

### AWS Pricing Calculator

A free web tool where you add services, describe the configuration (instance types, storage amounts, data transfer, Region), and get a monthly and annual estimate. You can group estimates, share them by link, and export them. It is used for planning, business cases, and comparing options such as On-Demand versus Savings Plans. It does not look at your actual usage; for estimates that factor in your existing discounts, there is also a version inside the Billing console.

### AWS Budgets

AWS Budgets lets you set a custom amount and get notified by email or Amazon SNS when actual or **forecasted** cost or usage exceeds it. Budget types include:

- **Cost budgets** (dollars spent)
- **Usage budgets** (for example, hours of EC2 or GB of S3)
- **Savings Plans and Reserved Instance utilization and coverage budgets** (are you using what you committed to?)

**Budget actions** can respond automatically, for example by applying an IAM policy or service control policy that blocks launching new resources, or stopping specific EC2 or RDS instances. Budgets can be filtered by account, service, tag, and more.

### AWS Cost Explorer

Cost Explorer provides graphs and reports of past cost and usage (up to about the last 13 months at default granularity) and a **forecast** of future spending. You can group and filter by service, account, Region, instance type, and cost allocation tag. It also shows Reserved Instance and Savings Plans recommendations, utilization, and coverage, and rightsizing recommendations for EC2.

Remember the difference: **Budgets** alerts you when a threshold is crossed; **Cost Explorer** helps you *investigate* and visualize. Both can forecast.

### AWS Cost and Usage Report

The Cost and Usage Report is the most granular billing dataset AWS produces: hourly or daily line items for every resource, including tags, pricing, and discounts. It is delivered to an Amazon S3 bucket. The current version (CUR 2.0) is created through **AWS Data Exports** in the Billing console. Organizations typically query it with Amazon Athena or load it into AWS Quick Sight (formerly Amazon QuickSight) or another BI tool for chargeback and deep analysis.

## AWS Organizations and consolidated billing

**AWS Organizations** lets you centrally manage many AWS accounts. One account is the **management account**; the others are **member accounts**, grouped into **organizational units (OUs)**. For billing, Organizations provides **consolidated billing**:

- **One bill.** The management account pays for all member accounts; each account's charges remain visible separately.
- **Combined usage for volume pricing.** Usage across accounts is added together, so tiered prices (for example, S3 storage tiers or data transfer tiers) are reached sooner.
- **Shared discounts.** Reserved Instance and Savings Plans discounts apply across accounts by default.
- **No extra cost** for consolidated billing itself.

Organizations also provides governance features such as **service control policies (SCPs)**, which restrict what member accounts can do. AWS Control Tower builds on Organizations to set up a governed multi-account environment.

### Allocating costs

Splitting a combined bill fairly between teams, projects, or customers is called **cost allocation** (or chargeback and showback). Tools for it:

- **Separate accounts** per team or workload: the simplest boundary, visible by linked account in every tool.
- **Cost allocation tags** (next section).
- **AWS Cost Categories**: rules that group costs (by account, tag, service) into business-friendly buckets like "Marketing" or "Project Phoenix."
- **AWS Billing Conductor**: custom pricing and billing groups for showback or for resellers billing their own customers.

## Cost allocation tags

A **tag** is a key-value label on a resource, such as `Project=Phoenix` or `CostCenter=4410`. Tags only appear in billing tools after they are **activated as cost allocation tags** in the Billing console (by the management account in an organization). They are not applied retroactively: a tag shows up in billing data only from the time it is activated forward.

There are two types:

| Type | Who creates it | Key prefix example |
|---|---|---|
| **AWS-generated** | AWS creates it automatically, such as the creator of a resource | `aws:createdBy` |
| **User-defined** | You or your tools create it | `user:Project` in reports |

Once activated, tags become columns in the **Cost and Usage Report** and filter or group-by options in Cost Explorer and Budgets. Example of how a tag appears in CUR data:

```
line_item_product_code  line_item_unblended_cost  resource_tags_user_project
AmazonEC2               12.48                     Phoenix
AmazonS3                 3.07                     Phoenix
AmazonEC2                8.91                     Atlas
```

A tagging policy (enforced with **tag policies** in AWS Organizations) keeps tag keys and values consistent across accounts, which matters because `project`, `Project`, and `PROJECT` would otherwise be counted as different keys.

## Choosing the right tool: quick scenarios

- A startup wants to know the monthly cost of a planned three-tier web app: **AWS Pricing Calculator**.
- A finance team wants an email when the month's spend is projected to exceed a set amount: **AWS Budgets** (forecasted alert).
- A manager wants a chart of last six months' EC2 spending by Region: **AWS Cost Explorer**.
- A data team wants hourly, resource-level billing data in S3 to query with SQL: **Cost and Usage Report** through Data Exports.
- A company with 40 accounts wants one invoice and volume discounts: **AWS Organizations consolidated billing**.
- Engineering wants costs split by project: **cost allocation tags** (activated) plus Cost Explorer or CUR.

## Exam tips

- **Pricing Calculator** estimates *before* you build; it does not read your account's real usage.
- **Budgets** alerts and can take actions; **Cost Explorer** visualizes, analyzes, and forecasts.
- Tags must be **activated** as cost allocation tags before they appear in billing reports, and they are not backfilled.
- Consolidated billing combines usage for **volume discounts** and shares RI and Savings Plans benefits, at no extra charge.
- The **Cost and Usage Report** is the most detailed billing data and is delivered to S3.
