AWS offers a database for almost every data shape: tables with fixed columns, key-value items, documents, graphs, time series and in-memory caches. The Cloud Practitioner exam expects you to recognize which family a service belongs to, when a managed database beats running your own on EC2, and which tools move an existing database into AWS.

## Self-managed on EC2 or AWS managed?

You can install any database engine on an EC2 instance, or you can use a managed service where AWS runs the engine for you.

| Task | Database on EC2 | Managed (for example Amazon RDS) |
|---|---|---|
| Hardware and data center | AWS | AWS |
| Operating system installation and patching | Customer | AWS |
| Database software installation and patching | Customer | AWS |
| Backups and point-in-time recovery | Customer sets up | Automated, customer sets retention |
| High availability (standby copy) | Customer builds | Option to enable (Multi-AZ) |
| Schema design, queries, data, user access | Customer | Customer |

Choose **EC2-hosted** when you need something a managed service does not allow: operating system access, a database engine or version that the managed service does not offer, or third-party software that must run on the same host. Choose **managed** when the goal is to reduce administrative work, which is the usual answer on the exam. Note that even with a managed database the customer still owns the data, the schema, and who has access to it.

## Relational databases: Amazon RDS and Amazon Aurora

**Relational** databases store data in tables of rows and columns, use SQL, and enforce relationships between tables. They suit transactions such as orders, payments and inventory, where consistency matters.

**Amazon Relational Database Service (Amazon RDS)** is a managed service for common engines: MySQL, PostgreSQL, MariaDB, Oracle, Microsoft SQL Server and IBM Db2, plus Aurora. Features to know:

- **Automated backups** and manual **snapshots**.
- **Multi-AZ deployment**: a standby in another Availability Zone takes over automatically if the primary fails. This is for availability.
- **Read replicas**: extra copies that serve read-only queries. This is for read performance.

**Amazon Aurora** is an AWS-built relational engine compatible with MySQL and PostgreSQL. It stores six copies of data across three Availability Zones and is designed for higher performance and availability than the standard engines. **Aurora Serverless** adjusts capacity automatically for variable or unpredictable workloads.

**Amazon Redshift** is also SQL-based but is a **data warehouse** built for analytics queries over very large data sets, not for everyday transactions. If a scenario says "business intelligence reports across petabytes of historical data," think Redshift rather than RDS.

## NoSQL databases: Amazon DynamoDB and friends

**NoSQL** databases do not require a fixed table schema and are built to scale horizontally. **Amazon DynamoDB** is the headline service:

- Serverless key-value and document database; no servers or engine versions to manage.
- Single-digit millisecond performance at almost any scale.
- Each item can have different attributes; only the key is required.
- **Global tables** replicate data across Regions for multi-Region applications.
- On-demand capacity mode charges per request, which suits unpredictable traffic.

Example item:

```json
{ "CustomerId": "C1042", "Name": "Ana", "LoyaltyTier": "Gold", "LastOrder": "2026-11-30" }
```

Another item in the same table could lack `LoyaltyTier` and add `PhoneNumber`. A relational table would need a schema change for that.

Other purpose-built databases worth recognizing:

| Service | Data model | Typical use |
|---|---|---|
| **Amazon DocumentDB (with MongoDB compatibility)** | Document (JSON) | Content management, catalogs, apps built on MongoDB APIs |
| **Amazon Neptune** | Graph | Social networks, recommendation engines, fraud detection through relationships |
| **Amazon Keyspaces (for Apache Cassandra)** | Wide-column | Cassandra workloads without managing clusters |
| **Amazon Timestream** | Time series | IoT sensor readings, application metrics over time |

## In-memory databases: Amazon ElastiCache and MemoryDB

Reading from memory is much faster than reading from disk. **Amazon ElastiCache** is a managed in-memory cache compatible with **Valkey**, **Redis OSS** and **Memcached**. It typically sits in front of a database:

1. The application asks the cache for a value.
2. If found (a cache hit), it returns in microseconds.
3. If not, the application reads the database and stores the result in the cache for next time.

This reduces load on the database and speeds up repeated reads, for example product pages or session data. ElastiCache is a cache, so the primary copy of the data usually lives somewhere else.

**Amazon MemoryDB** is also in-memory and Valkey/Redis OSS compatible, but it is a durable primary database, keeping data safe across failures. Choose it when you want in-memory speed without a separate backing database.

DynamoDB has its own optional cache, **DynamoDB Accelerator (DAX)**, for microsecond reads from DynamoDB tables.

## Database migration: AWS DMS and AWS SCT

Moving a database to AWS has two parts: the **schema** (table definitions, views, stored procedures) and the **data**.

- **AWS Database Migration Service (AWS DMS)** copies data from a source to a target. The source database stays operational during migration, and DMS can keep replicating ongoing changes (change data capture) so that the cutover causes minimal downtime. It supports **homogeneous** migrations (Oracle to Oracle on RDS) and **heterogeneous** migrations (Oracle to Aurora PostgreSQL).
- **AWS Schema Conversion Tool (AWS SCT)** is a downloadable application that converts a schema and code from one engine to another for heterogeneous migrations and reports what cannot be converted automatically. AWS also offers **DMS Schema Conversion**, a similar capability built into the DMS console.

| Migration | Schema conversion needed? | Tools |
|---|---|---|
| MySQL on-premises to Amazon RDS for MySQL | No (same engine) | AWS DMS (or native tools) |
| Microsoft SQL Server to Amazon Aurora MySQL | Yes | AWS SCT or DMS Schema Conversion, then AWS DMS |
| Oracle to Amazon Redshift | Yes | AWS SCT, then AWS DMS |

DMS can also move data continuously for purposes other than migration, such as feeding a data warehouse.

## Choosing quickly

- Structured data, transactions, SQL: **RDS** or **Aurora**.
- Massive scale, flexible schema, key lookups, serverless: **DynamoDB**.
- Analytics over huge historical data: **Redshift**.
- Speed up reads of a slow database: **ElastiCache**.
- Relationships between many entities: **Neptune**.
- Need operating system access or an unsupported engine: database on **EC2**.

## Exam tips

- Multi-AZ is for high availability and failover; read replicas are for scaling reads. Do not mix them up.
- DynamoDB is the default answer for "serverless NoSQL" or "single-digit millisecond latency at any scale."
- ElastiCache improves performance by caching; it is not a replacement for a durable primary database (MemoryDB is the durable in-memory option).
- SCT converts schemas between different engines; DMS moves the data. Same-engine migrations need only DMS.
- A managed database still leaves the customer responsible for data, access permissions and query design.
