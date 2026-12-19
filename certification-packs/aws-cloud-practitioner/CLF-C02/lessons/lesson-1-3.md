Most organizations do not start in the cloud; they move there from existing data centers. Migration is as much a business and people problem as a technical one, so AWS offers frameworks, programs, and tools to plan it. The Cloud Practitioner exam asks you to recognize the AWS Cloud Adoption Framework (AWS CAF), the common migration strategies (often called the "7 Rs"), and the services that help move servers, databases, and large amounts of data.

## Cloud adoption strategies

A company rarely moves everything at once. Typical approaches include:

- **Phased migration**: move workloads in waves, starting with lower-risk applications to build skills and confidence.
- **Cloud-first for new work**: new applications are built in the cloud while legacy systems move over time.
- **Hybrid**: some workloads stay on premises (for latency, regulation, or depreciation reasons) and connect to AWS through AWS Site-to-Site VPN or AWS Direct Connect. AWS Outposts can bring AWS infrastructure into the company's own data center.
- **Data center exit**: a deadline-driven move, such as before a colocation lease expires.

AWS describes a migration as three phases: **Assess** (build the business case and check readiness), **Mobilize** (plan in detail, build a secure landing zone, close skill gaps, migrate pilot workloads), and **Migrate and modernize** (move workloads at scale and improve them afterward).

## The AWS Cloud Adoption Framework (AWS CAF)

AWS CAF organizes guidance around **six perspectives**, each with its own group of stakeholders and capabilities.

| Perspective | Focus | Typical stakeholders |
|---|---|---|
| **Business** | Ensure cloud investments accelerate business outcomes | CEO, CFO, COO, strategy owners |
| **People** | Culture, organizational structure, leadership, training, change management | CHRO, HR, people managers |
| **Governance** | Orchestrate cloud initiatives while maximizing benefits and minimizing risk; includes cloud financial management | Chief data officer, program managers, risk and compliance |
| **Platform** | Build an enterprise-grade, scalable hybrid cloud platform | CTO, solutions architects, engineers |
| **Security** | Confidentiality, integrity, and availability of data and workloads | CISO, security engineers, auditors |
| **Operations** | Deliver cloud services at agreed service levels | Infrastructure and operations leaders, site reliability engineers |

A quick memory aid: the first three (Business, People, Governance) are business capabilities; the last three (Platform, Security, Operations) are technical capabilities.

### Business outcomes of the CAF

AWS describes four kinds of business outcomes that a well-run cloud transformation produces:

- **Reduced business risk**: improved reliability, security, and resilience; easier compliance.
- **Improved environmental, social, and governance (ESG) performance**: for example, a smaller carbon footprint by using more efficient infrastructure.
- **Increased revenue**: faster launch of new products and entry to new markets.
- **Increased operational efficiency**: lower operating costs, higher staff productivity, more automation.

CAF also describes four **transformation domains** (technology, process, organization, product) that the perspectives support, and an iterative journey of **Envision, Align, Launch, and Scale**.

## Migration strategies: the 7 Rs

Each application gets its own strategy, based on its value, complexity, and constraints.

| Strategy | What happens | Example |
|---|---|---|
| **Retire** | Turn it off; it is no longer needed | An old reporting tool nobody has opened in a year |
| **Retain** | Keep it where it is for now | A mainframe system with a pending replacement project |
| **Rehost** ("lift and shift") | Move it to AWS as-is, usually onto EC2 | A web server migrated with AWS Application Migration Service |
| **Relocate** | Move a whole virtualized environment without changing it | Moving VMware workloads to VMware Cloud on AWS |
| **Replatform** ("lift, tinker, and shift") | Make a few optimizations without changing core architecture | Moving a self-managed MySQL database to Amazon RDS for MySQL |
| **Repurchase** ("drop and shop") | Replace with a different product, often SaaS | Moving from an on-premises CRM to a SaaS CRM |
| **Refactor / re-architect** | Redesign using cloud-native features | Breaking a monolith into containers and AWS Lambda functions |

Rehosting is usually the fastest and least risky first step. Refactoring takes the most effort but can deliver the most cloud benefit.

## Resources that support the migration journey

### Programs and people

- **AWS Migration Acceleration Program (MAP)**: a program offering methodology, tools, training, and in some cases funding credits for large migrations.
- **AWS Professional Services** and **AWS Partners**: consultants who plan and perform migrations.
- **AWS Skill Builder** and AWS Training and Certification: training to close skill gaps (the CAF People perspective).
- **AWS Prescriptive Guidance**: published strategies, guides, and patterns.

### Planning and tracking tools

- **AWS Migration Hub**: a central place to track migration progress across tools and to get strategy recommendations.
- **AWS Application Discovery Service**: collects data about on-premises servers, utilization, and dependencies to plan migration waves.
- Note: Migration Hub and Application Discovery Service stopped accepting new customers on November 7, 2025. AWS now points new migrations to **AWS Transform**, which provides AI-assisted discovery, planning, and migration. Existing customers can keep using the older tools.
- **Migration Evaluator**: builds a data-driven business case estimating the cost of running the current estate on AWS.

### Moving servers and applications

- **AWS Application Migration Service (AWS MGN)**: the primary service for rehosting. It continuously replicates source servers to AWS, then lets you test and cut over with minimal downtime.

### Moving databases

- **AWS Database Migration Service (AWS DMS)**: migrates databases to AWS. The source database stays fully operational during migration, and DMS uses **ongoing replication** (change data capture) to keep the target in sync until cutover, which minimizes downtime. It supports homogeneous (Oracle to Oracle) and heterogeneous (Oracle to Amazon Aurora) migrations.
- **AWS Schema Conversion Tool (AWS SCT)** and **DMS Schema Conversion**: convert schema and code objects for heterogeneous migrations.

The database replication approach is a common exam answer: replicate data continuously, test against the target, then switch the application over during a short window.

### Moving large amounts of data

- **AWS Snow Family**: physical devices shipped to your site for offline transfer when network transfer would take too long. **AWS Snowball Edge** devices handle terabytes per device and provide some edge compute. Since November 7, 2025, Snowball Edge is available only to existing customers; Snowcone and the Snowmobile truck have been retired. New customers who need a physical transfer can use **AWS Data Transfer Terminal**, secure AWS facilities where you bring your own storage devices and upload at high speed.
- **AWS DataSync**: online transfer and synchronization of files from on-premises storage to Amazon S3, Amazon EFS, or Amazon FSx. AWS recommends it for most data migrations when there is enough bandwidth.
- **AWS Transfer Family**: managed SFTP, FTPS, and FTP endpoints for exchanging files with S3 or EFS.

## Exam tips

- "Lift and shift" means **rehost**. Moving a database to Amazon RDS without code changes is **replatform**, not refactor.
- Choose **AWS DMS** when a scenario wants to migrate a database while keeping the source running and minimizing downtime.
- Choose **AWS Application Migration Service** for rehosting servers; choose **AWS DataSync** to move file data online; offline transfer (Snowball Edge for existing customers, or AWS Data Transfer Terminal) is for when bandwidth is too limited to move the data in time.
- Know the six CAF perspectives and which are business (Business, People, Governance) versus technical (Platform, Security, Operations). Training and culture belong to the **People** perspective.
- The four CAF business outcomes are reduced business risk, improved ESG performance, increased revenue, and increased operational efficiency.
