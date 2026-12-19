AWS groups its artificial intelligence and machine learning (AI/ML) services into layers, and offers a separate set of services for collecting, preparing, querying and visualizing data. On the Cloud Practitioner exam you are not expected to build a model or write a query. You are expected to read a business need, such as "convert call recordings to text" or "run SQL directly on files in S3," and name the service that does it.

## Three layers of AI/ML on AWS

| Layer | Who it is for | Main services |
|---|---|---|
| **AI services (pre-trained)** | Developers who want to add intelligence through an API, with no ML expertise | Amazon Lex, Polly, Transcribe, Translate, Comprehend, Rekognition, Textract, Kendra, Personalize |
| **Generative AI** | Teams building or using applications based on foundation models | Amazon Bedrock, Amazon Q |
| **ML platform** | Data scientists and ML engineers who build, train and deploy their own models | Amazon SageMaker AI |

The higher the layer, the less ML knowledge you need. A question that says "the company has no machine learning experts" usually points to a pre-trained AI service.

## Amazon SageMaker AI

**Amazon SageMaker AI** (the service previously called just Amazon SageMaker) is a fully managed service for the whole machine learning life cycle:

- Prepare and label data (for example **SageMaker Ground Truth** for human labeling).
- Build models in notebooks or with **SageMaker Canvas**, a no-code visual interface for business analysts.
- Train models on managed compute that shuts down when training ends.
- Deploy models to endpoints for real-time or batch predictions (inference) and monitor them for drift.
- **SageMaker JumpStart** offers pre-built models and solutions to start from.

The name "SageMaker" is now also used for a broader data and AI platform, with SageMaker Unified Studio bringing analytics and ML tools together. For this exam, remember SageMaker AI as the answer when a company wants to build, train and deploy its **own custom** models.

## Pre-trained AI services and what they do

| Service | Task | Example |
|---|---|---|
| **Amazon Lex** | Build conversational interfaces (chatbots and voice bots) with speech recognition and language understanding | A bank's chatbot that lets customers check balances |
| **Amazon Polly** | Text to speech | Reading news articles aloud in a lifelike voice |
| **Amazon Transcribe** | Speech to text | Creating transcripts and captions from call recordings |
| **Amazon Translate** | Language translation | Translating product reviews into English |
| **Amazon Comprehend** | Natural language processing: sentiment, key phrases, entities, language detection | Measuring whether support emails are positive or negative |
| **Amazon Rekognition** | Image and video analysis: objects, faces, text in images, unsafe content | Flagging inappropriate user-uploaded photos |
| **Amazon Textract** | Extract printed and handwritten text, forms and tables from documents | Pulling fields from scanned invoices |
| **Amazon Kendra** | Intelligent enterprise search across documents | Employees asking natural-language questions of internal manuals |
| **Amazon Personalize** | Real-time personalized recommendations | "Customers who viewed this also viewed" |
| **Amazon Augmented AI (A2I)** | Human review of low-confidence ML predictions | Sending unclear Textract results to a person |

A useful pattern to remember: Transcribe turns speech into text, Comprehend understands the text, Translate changes its language, and Polly turns text back into speech. Lex combines speech and language understanding into a conversation.

Example pipeline: a contact center records calls; **Transcribe** produces text; **Comprehend** detects customer sentiment; results feed a dashboard. No custom model is trained.

## Generative AI: Amazon Bedrock and Amazon Q

- **Amazon Bedrock** is a fully managed service that gives API access to a choice of **foundation models** from Amazon and other AI companies. Teams can customize models with their own data, build retrieval-augmented generation with Knowledge Bases, add safety controls with Guardrails, and create agents, without managing infrastructure.
- **Amazon Q** is a generative AI assistant. **Amazon Q Business** answers questions and completes tasks using a company's own data and systems while respecting existing permissions. **Amazon Q Developer** helps with writing code, explaining code, and working with AWS resources.

Choose Bedrock to **build** a generative AI application; choose Amazon Q for a ready-made **assistant**.

## Analytics services

Analytics services help move data from where it is produced to where people can learn from it. Think of four stages.

| Stage | Service | What it does |
|---|---|---|
| Ingest streaming data | **Amazon Kinesis Data Streams** | Captures and stores real-time data streams (clickstreams, IoT telemetry, logs) for custom processing |
| | **Amazon Data Firehose** | Loads streaming data into destinations such as S3, Redshift or OpenSearch with no code to manage (formerly Kinesis Data Firehose) |
| | **Amazon Managed Service for Apache Flink** | Processes and analyzes streams in real time (formerly Kinesis Data Analytics) |
| | **Amazon MSK** | Managed Apache Kafka for streaming |
| Catalog and transform | **AWS Glue** | Serverless data integration: crawlers discover data and record its schema in the **Glue Data Catalog**; ETL jobs extract, transform and load data; DataBrew offers visual data preparation |
| | **AWS Lake Formation** | Builds and secures a data lake with fine-grained permissions |
| Query and process | **Amazon Athena** | Serverless, interactive SQL queries directly on data in S3; pay per query by data scanned |
| | **Amazon Redshift** | Data warehouse for complex analytics over large structured data |
| | **Amazon EMR** | Managed big data frameworks such as Apache Spark and Hadoop |
| | **Amazon OpenSearch Service** | Search, log analytics and dashboards |
| Visualize and act | **AWS Quick** (called Amazon Quick in the exam guide) | AI-powered business intelligence and agentic workspace; its Quick Sight capability (formerly Amazon QuickSight) builds interactive dashboards and answers natural-language questions about data |

Example flow: website clickstream events go into **Kinesis Data Streams**, **Data Firehose** delivers them to S3, a **Glue** crawler catalogs the new files, analysts query them with **Athena**, and managers view trends on dashboards in **AWS Quick**.

## Distinguishing similar services

- **Athena vs. Redshift**: Athena queries files in place in S3 with no infrastructure, good for ad hoc questions. Redshift loads data into a warehouse for heavy, repeated analytics and reporting at scale.
- **Kinesis Data Streams vs. Data Firehose**: Data Streams is for custom real-time processing by your own consumers; Firehose is the simplest way to deliver a stream into storage or analytics destinations.
- **Glue vs. Athena**: Glue prepares and catalogs data; Athena queries it. Athena often uses the Glue Data Catalog to know a table's structure.
- **Comprehend vs. Kendra**: Comprehend analyzes the meaning of text; Kendra searches across documents to find answers.
- **Rekognition vs. Textract**: Rekognition analyzes what is in images and videos; Textract extracts text and structure from documents.

## Exam tips

- "No ML expertise" or "pre-trained" points to an AI service like Rekognition, Comprehend or Transcribe; "build and train a custom model" points to SageMaker AI.
- Speech to text is Transcribe; text to speech is Polly. Chatbot is Lex.
- Athena is serverless SQL on data in S3; you do not load the data anywhere first.
- Business intelligence dashboards point to AWS Quick (Quick Sight; the exam guide still says Amazon Quick, and older material says Amazon QuickSight); real-time streaming ingestion points to Kinesis.
- AWS Glue is the ETL and data catalog service. If a question mentions discovering schemas or a crawler, think Glue.
- Bedrock gives access to foundation models for building generative AI apps; Amazon Q is the ready-to-use assistant.
