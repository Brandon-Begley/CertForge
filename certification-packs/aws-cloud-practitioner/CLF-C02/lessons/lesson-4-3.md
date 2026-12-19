AWS offers a lot of help, some free and some paid. The exam checks that you know where to find documentation and guidance, which Support plan includes which features, what partners and AWS Marketplace do, and who to contact for specific needs such as reporting abuse. Many questions are phrased as "A company needs X. Which AWS resource or plan provides it at the lowest cost?" so knowing what is free and what requires a paid plan matters.

## Self-service resources on official AWS sites

| Resource | What you find there |
|---|---|
| **AWS Documentation** (docs.aws.amazon.com) | User guides, API references, and developer guides for every service |
| **AWS Whitepapers and Guides** | In-depth papers on architecture, security, cost, and the **AWS Well-Architected Framework** |
| **AWS Blogs** | Announcements, how-to articles, and architecture examples |
| **AWS Prescriptive Guidance** | Proven strategies, patterns, and step-by-step guides, often for migration and modernization, written by AWS and partner experts |
| **AWS re:Post** | AWS's community question-and-answer site; questions are answered by the community and AWS experts. It hosts the **AWS Knowledge Center** (re:Post Knowledge Center), a collection of articles answering the most common customer questions |
| **AWS Skill Builder** and AWS Training | Free and paid courses and labs |
| **Amazon Q** | Generative AI assistant in the console and documentation that answers questions about AWS |

If a scenario says "find answers to frequently asked technical questions" the Knowledge Center fits; "ask the community" is re:Post; "proven migration patterns" is Prescriptive Guidance; "best-practice architecture guidance" points to whitepapers and the Well-Architected Framework.

## AWS Support plans

All customers get **Basic Support** at no cost. Paid plans add technical support from AWS engineers and more proactive features. AWS has reorganized its paid plans into the three listed below. The older Developer and Business plans closed to new subscriptions in December 2025, Enterprise On-Ramp customers are being moved to Enterprise Support, and all three legacy plans are discontinued on January 1, 2027 (they remain in AWS GovCloud (US)). Always confirm details on the AWS Support plans page.

| Plan | Who it suits | Key features |
|---|---|---|
| **Basic** | Every account | Customer service for account and billing questions, documentation, whitepapers, re:Post, AWS Health Dashboard, core Trusted Advisor checks. No technical case support from engineers. |
| **AWS Business Support+** | Businesses running production workloads | 24/7 technical support by phone, chat, and email with AI-assisted help and access to engineers; fast response for production-down issues; full set of Trusted Advisor checks; AWS Health API access |
| **AWS Enterprise Support** | Business-critical and large workloads | Everything in Business Support+, response within 15 minutes for production-critical cases, a designated **Technical Account Manager (TAM)**, strategic business reviews, AWS Security Incident Response at no extra cost, and AWS Countdown support for critical business events |
| **AWS Unified Operations** | Mission-critical operations | Everything in Enterprise Support plus the fastest response times (about 5 minutes for critical cases), a designated TAM and Domain Specialist Engineers, Infrastructure Event Management, AWS Countdown Premium, and critical workload reviews with personalized runbooks |

General patterns to remember:

- **Response times get faster** as you move up the plans; the top tiers target critical cases in minutes.
- A **TAM** (named technical contact who provides proactive guidance) comes with **Enterprise Support** and above.
- The **full set of Trusted Advisor checks** and the **AWS Health API** require a paid plan (Business Support+ or higher).
- **Account and billing questions** are answered free under every plan, including Basic.

## AWS Support Center

The **AWS Support Center** (in the console) is where you open and track support cases, view case history, and request service quota increases. Basic Support customers can open account and billing cases and some quota requests; technical cases need a paid plan.

## Trusted Advisor and AWS Health

**AWS Trusted Advisor** inspects your account and gives recommendations in five categories: **cost optimization**, **performance**, **security**, **fault tolerance**, and **service limits** (plus operational excellence). Examples: idle EC2 instances or unattached EBS volumes (cost), open security group ports or root account without MFA (security), resources close to service quotas (service limits). Basic Support includes a core set of security and service-limit checks; paid plans unlock all checks.

The **AWS Health Dashboard** shows the health of AWS services in general and, more importantly, **events that affect your account**, such as scheduled maintenance on your EC2 instances or an outage in a Region you use. The **AWS Health API** gives programmatic access to the same information so you can automate responses, for example sending events to Amazon EventBridge.

Together these help you monitor your environment and act on issues, including cost issues flagged by Trusted Advisor.

## Reporting abuse: AWS Trust and Safety

If AWS resources are being used for something abusive or illegal, such as spam, port scanning, denial-of-service attacks, phishing sites, malware hosting, or content that infringes copyright, the **AWS Trust and Safety team** handles it. Anyone can report suspected abuse through the abuse report form or the abuse contact email on the AWS website, even if they are not an AWS customer. If AWS contacts *you* about abuse from your account, respond promptly; your resources may have been compromised.

## AWS Partners and the AWS Partner Network

The **AWS Partner Network (APN)** is the global program for companies that build on or with AWS.

- **Independent software vendors (ISVs)** build software products that run on or integrate with AWS, such as security tools, databases, or SaaS applications.
- **System integrators (SIs)** and consulting partners provide services: designing, migrating, building, and managing customer workloads. Large global SIs and smaller regional firms both participate.
- Partners can earn AWS **specializations and competencies** that show validated expertise in an area (for example, migration or security).

Benefits of being a partner include **partner training and certification** resources, **partner events**, marketing and co-selling support, funding programs, and **volume or program-based discounts** on AWS usage and offerings.

## AWS Marketplace

**AWS Marketplace** is a curated digital catalog where customers find, buy, deploy, and manage third-party software, data, and services that run on AWS. Key features:

- **Consolidated billing**: Marketplace purchases appear on your AWS bill, simplifying procurement.
- **Flexible pricing**: free trials, hourly or annual pricing, bring-your-own-license, and **private offers** with negotiated terms.
- **Governance**: **Private Marketplace** lets administrators control which products employees may buy.
- **Entitlement and license management**: track what you are entitled to use (integrates with AWS License Manager).
- **Cost management**: view and manage software spend alongside AWS spend.

## Getting hands-on expert help

- **AWS Professional Services** is AWS's own consulting organization. It works with customers (often alongside partners) on large projects such as data center migrations.
- **AWS solutions architects** are AWS technical experts who help customers design architectures; account teams can engage them.
- A **TAM** (Enterprise Support and above) provides ongoing technical guidance specific to your environment.
- **AWS Partners** (SIs and consulting partners) can be hired for design, build, and managed services.

## Exam tips

- Billing and account questions are free on **Basic Support**; technical cases need a paid plan.
- A **Technical Account Manager** is an Enterprise Support (and Unified Operations) feature, not Business Support+.
- Full **Trusted Advisor** checks and the **AWS Health API** require a paid plan.
- Report abusive use of AWS resources to the **AWS Trust and Safety** team, not AWS Support or a TAM.
- Buy third-party software billed through your AWS account in **AWS Marketplace**; hire consultants through **AWS Partners** or **AWS Professional Services**.
- **re:Post** is community Q&A; the **Knowledge Center** has answers to common questions; **Prescriptive Guidance** has proven patterns.
