Databases cost money in several ways at once. You pay for compute (instances or capacity units), storage, I/O, backups, replicas and data transfer. A cost-optimized design picks the right database type for the access pattern, then the right capacity model, then trims the extras: oversized replicas, backups kept forever, and connection storms that force a bigger instance than the workload needs. Exam questions usually describe a traffic pattern ("idle most of the day", "unpredictable spikes", "steady 24/7") and a data shape (relational, key-value, time series, analytics). Read both before picking a service.

## Relational or non-relational?

| Need | Good fit | Why |
|---|---|---|
| Joins, transactions across tables, existing SQL application | **Amazon RDS** or **Amazon Aurora** | Familiar engines, managed backups, Multi-AZ |
| Key-value or document access at any scale, single-digit millisecond latency, no joins | **Amazon DynamoDB** | Serverless, pay per request or provisioned capacity, no servers to size |
| Analytics over large data sets (aggregations, scans of a few columns) | **Amazon Redshift** (columnar warehouse) or **Amazon Athena** on columnar files in S3 | Columnar storage reads only the needed columns, so scans cost less |
| Time-stamped metrics, IoT telemetry | **Amazon Timestream** (for example Timestream for InfluxDB) | Built for time-series ingestion and queries |
| MongoDB-compatible documents | **Amazon DocumentDB** | Managed, compatible API |
| Graph relationships | **Amazon Neptune** | Graph queries without expensive joins |
| Wide-column, Cassandra-compatible | **Amazon Keyspaces** | Serverless Cassandra Query Language (CQL) |
| Microsecond reads of hot data | **Amazon ElastiCache** or **DynamoDB Accelerator (DAX)** | Offloads repeated reads from the database |

**Columnar formats save money.** Storing analytics data in S3 as compressed Apache Parquet or ORC, partitioned by date, lets Athena scan a fraction of the bytes it would scan in raw CSV or JSON. Athena charges per amount of data scanned, so this lowers the bill directly. Redshift uses columnar storage internally for the same reason. **Redshift Serverless** suits intermittent analytics, because it charges only while queries run. A provisioned cluster with reserved nodes suits steady, heavy query loads.

## Choosing the engine

For relational workloads the engine choice is often driven by the application. Cost still plays a part:

- **Open-source engines (MySQL, PostgreSQL, MariaDB)** carry no license fees. Commercial engines (Oracle, SQL Server) add license cost. With "License Included" it is in the hourly rate. With "Bring Your Own License" you need existing licenses.
- **PostgreSQL** offers richer SQL features: advanced data types, extensions such as PostGIS, and strong standards compliance. **MySQL** is simple, widely supported and common in web stacks. Both are available on RDS and Aurora.
- **Moving off a commercial engine** to Aurora PostgreSQL or Aurora MySQL is a common cost reduction. **Babelfish for Aurora PostgreSQL** lets applications written for SQL Server talk to Aurora PostgreSQL with fewer code changes.

### RDS versus Aurora

| Aspect | Amazon RDS | Amazon Aurora |
|---|---|---|
| Storage | Provisioned (gp3/io2), optional **storage autoscaling** | Shared cluster volume across three AZs, grows and shrinks automatically, billed for what you use |
| Replicas | Read replicas use asynchronous replication | Up to 15 low-lag Aurora Replicas share the same storage, which makes them cheaper and faster to add |
| Pricing model | Instance hours plus storage | Instance hours (or ACUs for Serverless v2) plus storage. I/O is billed per request in **Aurora Standard** or included in **Aurora I/O-Optimized**. |
| Best cost fit | Small or steady databases, lowest entry price | Higher-throughput or highly available workloads, I/O-heavy workloads on I/O-Optimized |

Choose **Aurora I/O-Optimized** when I/O charges are a large share of the Aurora bill. AWS's guidance at the time of writing is about a quarter or more. It costs more for instances and storage but removes per-request I/O charges.

### Serverless and on-demand capacity

- **Aurora Serverless v2** scales capacity in fine-grained **Aurora Capacity Units (ACUs)** as load changes. It can scale down to a very low minimum, including zero with auto-pause on supported versions, when idle. It fits variable or unpredictable workloads, dev/test databases and multi-tenant SaaS. For a database that runs at high load around the clock, a provisioned instance with a Reserved Instance is usually cheaper.
- **DynamoDB on-demand** charges per read and write request, needs no capacity planning, and suits new, spiky or unpredictable tables. **Provisioned capacity** with **auto scaling** costs less for steady, predictable traffic. **Reserved capacity** discounts provisioned throughput further for long-lived steady tables. You can switch modes, within limits on how often.
- **DynamoDB table classes:** **Standard** is the default. **Standard-Infrequent Access** lowers storage cost and raises request cost. Use it for tables where storage, not throughput, dominates the bill (for example, old orders or chat history that is rarely read).

### Capacity units

DynamoDB capacity planning uses:
- **1 RCU** = one strongly consistent read per second of an item up to 4 KB, or two eventually consistent reads per second.
- **1 WCU** = one write per second of an item up to 1 KB.
- Transactional reads and writes cost twice as much.

Example: 100 strongly consistent reads per second of 6 KB items needs 100 × 2 = 200 RCUs, because 6 KB rounds up to two 4 KB units. Switching to eventually consistent reads halves that to 100 RCUs. If the application tolerates slightly stale data, that is an easy saving.

## Caching strategies

A cache reduces database load. You can then run a smaller database or fewer replicas, and users get faster responses.

| Strategy | How it works | Trade-off |
|---|---|---|
| **Lazy loading (cache-aside)** | Application checks the cache; on a miss it reads the database and writes the result to the cache | Only requested data is cached (cheap). The first read is slow. Data can be stale until the TTL expires. |
| **Write-through** | Application writes to the database and the cache at the same time | Cache is always current. You cache data that may never be read, which costs more memory. |
| **TTL** | Expire entries after a set time | Bounds staleness and memory use. Combine with either strategy. |

Service options: **ElastiCache** (Valkey, Redis OSS or Memcached), with **ElastiCache Serverless** for variable demand without node sizing. **DAX** is a write-through, API-compatible cache in front of DynamoDB. **CloudFront** caches whole API or page responses at the edge. **RDS and Aurora read replicas** also offload reads, but a cache is usually cheaper per read for hot, repeated queries.

## Connections and proxies

Serverless applications can open thousands of short-lived connections. Each one uses memory on the database, and teams often scale the database up just to survive connection storms. **Amazon RDS Proxy** pools and reuses connections, protects the database from surges, and speeds up failover. It integrates with IAM authentication and Secrets Manager. Adding RDS Proxy in front of a database used by AWS Lambda is usually cheaper than buying a larger instance to absorb connection count.

## Replication

- **Read replicas** scale read traffic and can be promoted for disaster recovery. A replica in the **same Region** has no charge for replication data transfer. **Cross-Region** replicas incur inter-Region data transfer and a second copy of storage, so use them only when the latency or DR requirement justifies them.
- **Multi-AZ** (a standby instance, or a Multi-AZ DB cluster with readable standbys) is for availability, not read scaling. A Multi-AZ instance deployment roughly doubles the instance cost. Production usually needs it. Dev/test usually does not.
- **Aurora Global Database** and **DynamoDB global tables** provide multi-Region replication. They are powerful but cost extra replicated writes, storage and transfer. Choose them only when there is a multi-Region requirement.

## Backup and retention

| Mechanism | Retention | Notes |
|---|---|---|
| **RDS/Aurora automated backups** | 1–35 days | Enables point-in-time restore. Backup storage up to the size of the database in that Region is included at no extra charge. |
| **Manual snapshots** | Until you delete them | Good for pre-change checkpoints. Forgotten snapshots are a common cost leak. |
| **AWS Backup** | Any schedule and retention, with cold-storage transitions and cross-Region/cross-account copy for supported resources | Centralized policies across accounts. Vault Lock for immutability. |
| **Snapshot export to S3** | S3 lifecycle rules apply | RDS/Aurora snapshots exported as Parquet for long-term, queryable retention at S3 prices |
| **DynamoDB PITR and on-demand backups** | PITR covers a configurable recent window (up to 35 days). On-demand backups are kept until deleted. | Export to S3 for cheap long-term archives |

**Data retention policies** should come from business or legal requirements. Frequent snapshots kept for a short time meet a tight RPO. Monthly snapshots kept for years meet compliance. Avoid keeping hourly snapshots for years. For data that must leave the live database after a period, **DynamoDB TTL** deletes expired items automatically and does not consume write capacity. On relational engines, archive old rows to S3 on a schedule and keep the hot tables small.

Also remember that you can **stop** an RDS instance or Aurora cluster for up to seven days at a time to save compute cost in non-production. It restarts automatically after that.

## Migrating schemas and data

| Migration | Approach |
|---|---|
| **Homogeneous** (same engine, for example on-premises MySQL → RDS for MySQL) | Native tools (dump and restore, native replication) or **AWS DMS** homogeneous data migrations. No schema conversion needed. |
| **Heterogeneous** (different engine, for example Oracle → Aurora PostgreSQL) | Convert the schema and code objects first with **DMS Schema Conversion** (or the AWS Schema Conversion Tool), then move data with **AWS DMS**. Use **change data capture (CDC)** for minimal downtime. |
| **Into a data warehouse or lake** | DMS to S3 or Redshift, or zero-ETL integrations from Aurora/RDS to Redshift where supported |

DMS is billed for the replication instance (or DMS Serverless capacity) while it runs. Shut it down when the migration ends.

## Cost visibility

Tag database resources (`Application`, `Environment`) and activate the tags so Cost Explorer can show database cost per application. Use AWS Budgets to alert on RDS or DynamoDB spend. Remember that Compute and EC2 Instance Savings Plans do not cover RDS. Database commitment discounts come from **Reserved DB Instances**, or from **Database Savings Plans** (launched December 2025), which cover Aurora, RDS, DynamoDB, ElastiCache, DocumentDB, Neptune, Keyspaces, Timestream and DMS (OpenSearch Service was added in 2026), with eligibility limits such as newer instance generations. A Savings Plan and a reservation cannot discount the same usage. Under consolidated billing, reservations are shared across accounts in an organization. The Cost and Usage Report breaks out I/O, backup storage and data transfer line items that Cost Explorer summarizes.

## Exam tips

- Unpredictable or intermittent relational load: Aurora Serverless v2. Steady 24/7 load: provisioned instance plus Reserved Instance.
- DynamoDB on-demand for unknown or spiky traffic. Provisioned with auto scaling (plus reserved capacity) for steady traffic.
- Lambda overwhelming a relational database with connections: add RDS Proxy before scaling the instance up.
- Heterogeneous migrations need schema conversion first. Homogeneous ones do not.
- Read replicas are for read scaling. Multi-AZ is for availability. Do not pay for cross-Region replicas without a stated multi-Region need.
- Athena on partitioned Parquet or ORC is the cheap analytics answer. Redshift Serverless suits intermittent warehouse queries.
