Data questions follow the data's journey: how it gets into AWS (transfer or ingestion), how it is transformed, where it is stored and governed (the data lake), how it is processed and queried, and how people see it. At each stage the scenario's constraints (how much data, how fast, how often, how secure) point to one service over another.

## Ingestion patterns: frequency and size

| Pattern | Characteristics | Typical services |
|---|---|---|
| **Real-time streaming** | Continuous small records, seconds or less of latency | Amazon Kinesis Data Streams, Amazon MSK (managed Apache Kafka) |
| **Near real-time delivery** | Continuous records, buffered and delivered within seconds to minutes | Amazon Data Firehose |
| **Micro-batch / scheduled batch** | Files arriving hourly or daily | AWS Glue jobs, S3 event notifications, Step Functions, AWS DataSync schedules |
| **SaaS application data** | Salesforce, ServiceNow, and similar | Amazon AppFlow |
| **Database change data** | Ongoing replication from operational databases | AWS DMS (CDC), zero-ETL integrations into Amazon Redshift |
| **File protocols from partners** | SFTP, FTPS, AS2 uploads | AWS Transfer Family into S3 or EFS |
| **Bulk one-time transfer** | Terabytes to petabytes | DataSync online, or offline devices when the network is too slow |

## Data transfer services

| Service | Use when |
|---|---|
| **AWS DataSync** | Moving or regularly syncing files and objects between on-premises storage (NFS, SMB, HDFS, object storage), other clouds, and S3, EFS, or FSx. Handles encryption in transit, integrity checks, scheduling, and bandwidth throttling |
| **AWS Storage Gateway** | On-premises applications need ongoing access to cloud-backed storage through file, volume, or tape interfaces |
| **AWS Transfer Family** | External partners send files with SFTP, FTPS, FTP, or AS2 without you running servers |
| **AWS Snowball Edge** | Offline transfer when bandwidth is insufficient or unavailable. Closed to new customers since 7 November 2025; existing customers can keep ordering. New customers use AWS Data Transfer Terminal, DataSync, or partner solutions (and AWS Outposts for edge compute) |
| **AWS Data Transfer Terminal** | Bringing your own storage devices to a physical AWS location for high-speed upload |
| **S3 Transfer Acceleration / multipart upload** | Faster uploads of large objects from distant clients |
| **AWS Direct Connect** | Sustained high-volume transfer with consistent performance |

### Sizes and speeds

Do the arithmetic before choosing. A 1 Gbps link moves at most about 125 MB/s, which is roughly 10.8 TB per day at full utilisation. Moving 500 TB over a dedicated 1 Gbps line would take well over 40 days even with no other traffic. If the deadline is two weeks, the network alone cannot do it; an offline device or a higher-bandwidth connection is needed. Conversely, 5 TB over the same link is under a day, so DataSync online is simpler and faster than shipping a device.

## Streaming services

| Service | Role | Key points |
|---|---|---|
| **Kinesis Data Streams** | Durable, ordered stream with multiple consumers | Records ordered within a shard by partition key; retention from 24 hours (default) up to 365 days, so consumers can replay. Provisioned mode: each shard accepts 1 MB/s or 1,000 records/s in and serves 2 MB/s out. On-demand mode scales shards automatically. Enhanced fan-out gives each consumer its own read throughput |
| **Amazon Data Firehose** (formerly Kinesis Data Firehose) | Fully managed delivery to destinations | No shards to manage; buffers by size or time; delivers to S3, Redshift, OpenSearch Service, Splunk, Apache Iceberg tables, HTTP endpoints; can transform with Lambda, convert JSON to Parquet or ORC, compress, and partition dynamically. Not for replay or custom consumers |
| **Amazon Managed Service for Apache Flink** (formerly Kinesis Data Analytics) | Real-time stream processing | Windowed aggregations, anomaly detection, joins on streaming data, written in Java, Python, Scala, or SQL |
| **Amazon MSK** | Managed Apache Kafka (provisioned or MSK Serverless) | Existing Kafka applications, Kafka Connect, very large message ecosystems |

A typical streaming architecture: producers (apps, IoT, clickstream) → Kinesis Data Streams → (a) Managed Service for Apache Flink for real-time dashboards or alerts, and (b) Data Firehose converting to Parquet into an S3 data lake for later analysis. If the requirement is only "load streaming data into S3 or Redshift with the least operational overhead", Firehose alone (with Direct PUT) is enough.

## Transformation

- **AWS Glue**: serverless Apache Spark (and Python shell) ETL jobs; **Glue crawlers** infer schemas and populate the **AWS Glue Data Catalog**, the central metadata store used by Athena, Redshift Spectrum, EMR, and Lake Formation. Glue job bookmarks process only new data. Glue Studio offers visual job authoring.
- **AWS Glue DataBrew**: no-code visual data preparation and cleaning for analysts.
- **Amazon EMR**: full control of big data frameworks (Spark, Hive, Presto/Trino, HBase, Flink) for large or custom processing. Choose EMR Serverless to avoid cluster management, EMR on EC2 for fine-grained tuning and Spot task nodes, EMR on EKS to share Kubernetes clusters.
- **AWS Lambda**: lightweight per-file or per-record transforms triggered by S3 events or Firehose.
- **Amazon Redshift**: SQL-based transformation inside the warehouse (ELT).

### Converting formats

Analytics on raw CSV or JSON scans every byte. Converting to a columnar format such as **Apache Parquet** or **ORC**, compressing (Snappy, ZSTD), and partitioning by commonly filtered columns (for example, `year=2026/month=12/`) dramatically cuts the data scanned by Athena or Redshift Spectrum, which improves speed and lowers per-query cost. Ways to convert:

- Firehose record format conversion (JSON in, Parquet or ORC out, using a Glue Data Catalog schema).
- A Glue ETL job reading CSV and writing Parquet.
- Athena `CREATE TABLE AS SELECT` (CTAS) or `INSERT INTO` to write query results as Parquet.
- EMR Spark jobs for very large or complex conversions.

Open table formats (Apache Iceberg, supported by Athena, Glue, EMR, Redshift, Firehose, and Amazon S3 Tables) add ACID transactions, schema evolution, and time travel to data lakes.

## Building and securing a data lake

A data lake stores raw and curated data in **Amazon S3**, typically in zones (raw, cleaned, curated), catalogued in the Glue Data Catalog.

**AWS Lake Formation** builds governance on top:

- Central permissions on databases, tables, columns, rows, and cells, granted to IAM principals or IAM Identity Center users and groups, instead of managing many S3 bucket policies.
- Tag-based access control (LF-Tags) to scale permissions across many tables.
- Cross-account sharing of catalog resources.
- Enforcement across integrated engines such as Athena, Redshift Spectrum, EMR, and Glue.

Other security layers: S3 Block Public Access, default encryption with SSE-S3 or SSE-KMS, bucket policies requiring TLS (`aws:SecureTransport`), VPC endpoints so ingestion and processing stay on the AWS network, and Amazon Macie to discover sensitive data.

### Securing ingestion access points

- Use **VPC endpoints** (interface endpoints for Kinesis, Firehose, Glue; gateway endpoints for S3) so producers inside a VPC do not traverse the internet; restrict with endpoint policies and `aws:SourceVpce` conditions in bucket policies.
- Grant producers least-privilege IAM permissions (for example, only `kinesis:PutRecords` on one stream). For mobile or browser clients, use Amazon Cognito identity pools for temporary credentials, or S3 presigned URLs for direct uploads.
- Encrypt streams with KMS (Kinesis server-side encryption) and use TLS endpoints.
- Use S3 Access Points to give each application or team its own access policy on a shared bucket.
- For API-based ingestion, front with Amazon API Gateway (throttling, authorisation, AWS WAF).

## Analytics and visualisation

| Service | Use when |
|---|---|
| **Amazon Athena** | Serverless, ad hoc SQL directly on S3 data; pay per data scanned (or provisioned capacity). Federated queries reach other sources |
| **Amazon Redshift** (provisioned or Serverless) | Complex, frequent analytical queries and BI dashboards on large structured data; Redshift Spectrum queries S3 data in place; zero-ETL from Aurora, RDS, and DynamoDB |
| **Amazon OpenSearch Service** | Log analytics, full-text search, operational dashboards |
| **Amazon EMR** | Large-scale custom processing with open-source frameworks |
| **AWS Quick Sight** (the BI feature of AWS Quick; formerly Amazon QuickSight) | Serverless BI dashboards and reports, embedded analytics, natural-language questions over data |

Visualisation strategy: point Quick Sight at Athena or Redshift rather than raw files, use its in-memory SPICE engine for fast dashboards on imported data, refresh on a schedule that matches the ingestion frequency, and apply row-level security so each user sees only their data. For operational metrics and logs, CloudWatch dashboards or OpenSearch Dashboards are often a better fit.

## Choosing compute for data processing

| Requirement | Choice |
|---|---|
| Occasional SQL over S3, no infrastructure | Athena |
| Scheduled serverless ETL with a catalog | Glue |
| Large Spark/Hadoop workloads with custom libraries, tuning, or Spot savings | EMR on EC2 |
| Spark without managing clusters | EMR Serverless or Glue |
| Real-time per-event processing | Lambda or Managed Service for Apache Flink |
| Heavy BI concurrency on structured data | Redshift |

## Exam tips

- Firehose is the low-overhead answer for "deliver streaming data to S3/Redshift/OpenSearch", including Parquet conversion; Kinesis Data Streams is for real-time custom consumers and replay.
- Convert CSV/JSON to partitioned, compressed Parquet to make Athena faster and cheaper.
- Lake Formation provides column-, row-, and cell-level permissions on a data lake; plain S3 bucket policies cannot filter columns.
- Calculate transfer time: if bandwidth cannot meet the deadline, choose an offline or higher-bandwidth option; otherwise DataSync.
- Partners uploading via SFTP: Transfer Family. SaaS sources like Salesforce: AppFlow.
- Glue crawlers populate the Data Catalog that Athena, EMR, and Redshift Spectrum share.
