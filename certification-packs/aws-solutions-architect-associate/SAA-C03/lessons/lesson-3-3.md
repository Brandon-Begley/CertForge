Database questions combine several decisions: relational or non-relational, which engine, how much capacity, how to scale reads, where to cache, and how to handle bursts of connections. The scenario's access pattern (read-heavy or write-heavy, key lookups or complex joins, predictable or spiky) usually decides the answer.

## Database types and services

| Type | AWS services | Choose it when |
|---|---|---|
| **Relational (OLTP)** | Amazon RDS (MySQL, PostgreSQL, MariaDB, Oracle, SQL Server, Db2), Amazon Aurora (MySQL- and PostgreSQL-compatible) | Structured data, joins, transactions, existing SQL applications |
| **Serverless relational** | Aurora Serverless v2, Aurora DSQL | Variable or unpredictable load; capacity adjusts automatically |
| **Key-value / document** | Amazon DynamoDB, Amazon DocumentDB (MongoDB-compatible) | Massive scale with predictable single-digit millisecond latency, simple access by key, flexible schema |
| **In-memory** | Amazon ElastiCache (Valkey, Redis OSS, Memcached), Amazon MemoryDB | Microsecond-to-sub-millisecond reads, caching, session stores, leaderboards; MemoryDB when the in-memory store must be durable as a primary database |
| **Data warehouse (OLAP)** | Amazon Redshift | Analytical queries over large datasets, columnar storage |
| **Graph** | Amazon Neptune | Highly connected data: social networks, fraud rings, recommendations |
| **Time series** | Amazon Timestream (Timestream for InfluxDB; Timestream for LiveAnalytics is closed to new customers) | IoT and operational metrics over time |
| **Wide column** | Amazon Keyspaces (for Apache Cassandra) | Cassandra workloads without managing clusters |

## Choosing an engine and type

**Aurora vs RDS.** Aurora stores six copies of data across three Availability Zones in a shared, self-healing storage volume that grows automatically. It offers faster failover, up to 15 low-lag read replicas that share the same storage, Global Database for cross-Region reads and disaster recovery, and Serverless v2. RDS engines suit cases where you need a specific engine (Oracle, SQL Server, Db2, MariaDB), an exact community version, or lower cost for small steady workloads.

**MySQL vs PostgreSQL.** Both are open source and supported by RDS and Aurora. PostgreSQL is often chosen for complex queries, rich data types (JSONB, arrays), extensions such as PostGIS for geospatial data, and strict standards compliance. MySQL is common for web applications and simpler read-heavy workloads. On the exam, the engine is usually fixed by the existing application; your job is to keep it (homogeneous) or change it (heterogeneous) with the right tools.

**Aurora vs DynamoDB.** If the scenario mentions joins, complex queries, or an existing SQL schema, choose a relational database. If it stresses millions of requests per second, key-based access, unlimited scale, serverless operation, or single-digit millisecond latency at any scale, choose DynamoDB.

## Migrations: homogeneous vs heterogeneous

- **Homogeneous** (same engine, for example on-premises MySQL to Aurora MySQL): use native tools (dump and restore, native replication, Percona XtraBackup to Aurora MySQL) or **AWS Database Migration Service (DMS)** for minimal downtime with ongoing replication (change data capture).
- **Heterogeneous** (different engine, for example Oracle to Aurora PostgreSQL): first convert schema and code with **DMS Schema Conversion** (or the AWS Schema Conversion Tool), then move data with DMS.

## Capacity planning

**RDS and Aurora provisioned:** pick a DB instance class (memory-optimised `r` classes for most production databases, burstable `t` classes for small or dev workloads) and storage. RDS storage options mirror EBS: General Purpose SSD (gp3) or **Provisioned IOPS SSD (io1/io2)** for I/O-intensive, latency-sensitive OLTP. RDS storage autoscaling grows storage when free space runs low. Aurora storage scales automatically; Aurora I/O-Optimized is a configuration that removes per-I/O charges for I/O-heavy workloads.

**DynamoDB capacity:**

| Mode | How it works | Use when |
|---|---|---|
| **On-demand** | Pay per request; scales instantly to traffic | Unknown, spiky, or new workloads; least management |
| **Provisioned** | Specify read capacity units (RCUs) and write capacity units (WCUs), optionally with auto scaling | Predictable traffic; lower cost at steady utilisation; reserved capacity possible |

Capacity unit arithmetic:

- 1 **RCU** = one strongly consistent read per second of an item up to 4 KB, or two eventually consistent reads per second. Transactional reads cost twice a strongly consistent read.
- 1 **WCU** = one write per second of an item up to 1 KB. Transactional writes cost twice.

Example: 100 strongly consistent reads per second of 6 KB items need 100 x 2 = 200 RCUs (6 KB rounds up to two 4 KB units). Eventually consistent reads would need 100 RCUs.

A poor partition key (for example, a status field with three values) concentrates traffic on a few partitions ("hot partitions"). Choose high-cardinality keys such as customer ID or order ID.

## Scaling reads: replicas

**Read replicas** offload read traffic from the primary.

- **RDS read replicas** use asynchronous replication, so reads may be slightly stale. They can be in the same AZ, another AZ, or another Region (cross-Region replicas also help disaster recovery). A replica can be promoted to a standalone database. The application must send reads to the replica endpoint.
- **Aurora replicas** share the cluster storage, so lag is typically very low (often under 100 ms). The **reader endpoint** load-balances connections across replicas, and Aurora Auto Scaling adds or removes replicas based on CPU or connections. Replicas are also failover targets.
- **Aurora Global Database** replicates to secondary Regions with typically under one second of lag, serving local reads to distant users and enabling fast Regional failover.
- **DynamoDB global tables** provide multi-Region, multi-active replication.

Read replicas are a *performance* feature. **Multi-AZ** deployments (a synchronous standby, or Multi-AZ DB clusters with two readable standbys for MySQL and PostgreSQL) are primarily an *availability* feature; a classic Multi-AZ standby instance cannot serve reads.

## Read-intensive vs write-intensive patterns

| Pattern | Good responses |
|---|---|
| Read-heavy, same data requested repeatedly | Cache (ElastiCache or DAX); read replicas; CloudFront for cacheable API responses |
| Read-heavy reporting queries slowing OLTP | Send reports to a read replica, or export to Redshift / query with Athena |
| Write-heavy with bursts | DynamoDB on-demand; buffer writes through SQS so the database processes at a steady rate; scale up instance class or Provisioned IOPS for relational |
| Write-heavy across Regions | DynamoDB global tables (multi-active), Aurora DSQL for multi-Region active-active SQL |

Read replicas do nothing for write throughput. To scale writes in a relational database you scale up (bigger instance, faster storage), use Aurora Limitless Database (sharding managed by Aurora PostgreSQL), or shard at the application level.

## Caching strategies

**Amazon ElastiCache** sits in front of any database. Engines: **Valkey** and **Redis OSS** (data structures, replication, persistence options, pub/sub, sorted sets for leaderboards) or **Memcached** (simple, multi-threaded, no replication or persistence). ElastiCache Serverless removes node sizing.

Common strategies:

- **Lazy loading (cache-aside):** the app checks the cache, and on a miss reads the database and writes the result to the cache. Only requested data is cached, but the first read is slow and data can be stale; use a time to live (TTL).
- **Write-through:** the app writes to the cache whenever it writes to the database. Cache data is always current, but you cache data that may never be read; combine with TTL.
- **Session store:** keep web session state in ElastiCache or DynamoDB so the web tier is stateless and can scale freely.

**DynamoDB Accelerator (DAX)** is an in-memory cache specifically for DynamoDB, API-compatible, delivering microsecond reads for eventually consistent read-heavy workloads with minimal code change. It does not help write-heavy tables or strongly consistent reads.

## Connections and proxies

Serverless and highly scaled applications can open more database connections than a relational database can handle; each connection uses memory. **Amazon RDS Proxy** pools and shares connections, reduces failover time by holding connections open, and can enforce IAM authentication with credentials in AWS Secrets Manager. It is the standard answer for "Lambda functions exhaust database connections" or "too many connections errors during spikes".

Other connection tools: Aurora cluster endpoints (writer, reader, custom endpoints for subsets of replicas), and Amazon RDS Data API for Aurora, which lets applications run SQL over HTTPS without managing connections.

## Global infrastructure and placement

Place the database in the same Region as the application tier and use Multi-AZ for resilience. For global users, use Aurora Global Database (single writer, fast local reads) or DynamoDB global tables (multi-writer). Cross-AZ traffic adds small latency and data transfer cost, so keep application and cache in the same AZs as the readers where practical.

## Exam tips

- "Too many connections" from Lambda or bursty apps: RDS Proxy, not a bigger instance.
- Read replicas scale reads and are asynchronous; Multi-AZ standbys provide failover, not extra read capacity (except Multi-AZ DB clusters).
- DAX is only for DynamoDB; ElastiCache works with any data source.
- Heterogeneous migration needs schema conversion first, then DMS; homogeneous migrations can use native tools or DMS.
- Unknown or spiky DynamoDB traffic points to on-demand mode; steady predictable traffic points to provisioned with auto scaling.
- Watch for item-size rounding in RCU/WCU calculations: reads round up to 4 KB, writes to 1 KB.
