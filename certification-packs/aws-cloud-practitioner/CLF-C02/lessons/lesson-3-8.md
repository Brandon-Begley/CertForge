Beyond compute, storage, databases, and networking, the Cloud Practitioner exam expects you to recognize a set of "everything else" services. You do not need to configure them. You do need to read a short business scenario and pick the service whose job matches it. This lesson groups those services by the problem they solve: moving messages between applications, running business functions such as call centers and email, getting help from AWS, building and troubleshooting software, delivering desktops and apps to users, building web and mobile front ends, and connecting IoT devices.

## Application integration: EventBridge, SNS, and SQS

Modern applications are split into smaller parts that talk to each other. Instead of one component calling another directly and waiting, the parts exchange messages or events. This is called **decoupling**: if one part slows down or fails, the others keep working.

| Service | Model | Think of it as | Typical use |
|---|---|---|---|
| **Amazon SQS** (Simple Queue Service) | Queue, pull-based | A waiting line of work items | A web tier drops orders into a queue; a pool of workers pulls and processes them at its own pace |
| **Amazon SNS** (Simple Notification Service) | Publish/subscribe, push-based | A broadcast or alert channel | One message is pushed to many subscribers: email, SMS text, mobile push, HTTPS endpoints, Lambda functions, or SQS queues |
| **Amazon EventBridge** | Event bus with routing rules | A switchboard for events | React to events from AWS services, your own apps, or SaaS partners; route them by rules to targets; run scheduled jobs |

Key distinctions:

- **SQS holds messages until a consumer asks for them.** It smooths out traffic spikes and lets producers and consumers scale separately. Standard queues offer very high throughput with at-least-once delivery; FIFO queues preserve order and process each message exactly once.
- **SNS pushes immediately to every subscriber of a topic.** It is the go-to answer when the question says "send an alert," "notify the operations team by email or text," or "fan out one message to several systems." A common pattern is SNS fanning out to several SQS queues.
- **EventBridge is about events and rules.** "When an EC2 instance changes state, start a workflow" or "run this Lambda function every night at 2 a.m." points to EventBridge (including EventBridge Scheduler). It can also take events from third-party SaaS applications.

Alerts from **Amazon CloudWatch** alarms are usually delivered through an SNS topic, so "notify administrators when CPU is high" often involves both services.

## Business applications: Amazon Connect and Amazon SES

- **Amazon Connect** is a cloud contact center. A company can set up phone and chat customer service, with call routing, queues, agent desktops, recording, and analytics, without buying telephony hardware. Pay per use. If the scenario mentions a call center or customer service agents, the answer is Connect.
- **Amazon SES** (Simple Email Service) sends and receives email at scale: transactional messages (password resets, receipts) and marketing or bulk email, with tools to protect sender reputation. SES is for application email. SNS can also send email, but only simple notifications to subscribed addresses, not formatted marketing campaigns.

## Customer enablement: AWS Support

AWS Support is the "business support assistance" in the exam guide. Every account gets Basic Support (account and billing help, documentation, re:Post). Paid plans add technical support from AWS engineers, faster response times, and more AWS Trusted Advisor checks. Support plans are covered in detail in objective 4.3; for this objective, remember that when a scenario asks how a business gets help from AWS experts with technical issues, the answer is an AWS Support plan.

## Developer tools

| Service | Purpose |
|---|---|
| **AWS CodeBuild** | Fully managed build service: compiles source code, runs tests, produces deployable packages. No build servers to manage. |
| **AWS CodePipeline** | Continuous integration and continuous delivery (CI/CD) orchestration: models the release process as stages (source, build, test, deploy) and runs them automatically on each change. |
| **AWS CodeDeploy** | Automates deployment of code to EC2, on-premises servers, Lambda, or ECS. |
| **AWS X-Ray** | Distributed tracing: follows a request as it travels through services so developers can find bottlenecks and errors. |
| **AWS CloudShell** / **AWS CLI** / SDKs | Ways to interact with AWS from a terminal or from code. |

A quick way to remember: CodeBuild *builds*, CodeDeploy *deploys*, CodePipeline *connects the steps*, and X-Ray *troubleshoots* by tracing. If a question says "identify which microservice is causing slow responses," choose X-Ray. AI coding help is provided by **Amazon Q Developer**, which can answer questions about AWS and suggest code in the IDE.

## End-user computing

These services deliver a desktop, an application, or a browser running in AWS to a user's own device. Only the screen output (pixels) is streamed; data stays in AWS, which helps security.

| Service | Delivers | Example |
|---|---|---|
| **Amazon WorkSpaces** | A full persistent virtual desktop (Windows or Linux) | Give remote employees or contractors a managed desktop they can reach from any device |
| **Amazon AppStream 2.0** (now Amazon WorkSpaces Applications) | Individual desktop applications streamed to a browser | Let students run engineering software from a Chromebook without installing it |
| **Amazon WorkSpaces Secure Browser** | A secure, isolated web browser session | Let contractors use internal web apps and SaaS tools without data landing on their unmanaged laptops |

In late 2025 AWS renamed AppStream 2.0 to **Amazon WorkSpaces Applications**, so newer material uses that name while the exam guide still says AppStream 2.0. For the exam, match the scenario: whole desktop means WorkSpaces, one or a few applications means AppStream 2.0, browser-only access to web content means WorkSpaces Secure Browser (formerly known as WorkSpaces Web).

## Frontend web and mobile: AWS Amplify

**AWS Amplify** helps front-end and mobile developers build, connect, and host full-stack web and mobile apps. It provides libraries and a backend (authentication, data, storage, functions) built on AWS services, plus Amplify Hosting for static and server-rendered web apps with CI/CD from a Git repository. If a question asks for the quickest way for a web or mobile developer to build and deploy an app front end with a backend, Amplify is the answer. (AWS Device Farm, a related service, tests apps on real phones and browsers.)

## Internet of Things: AWS IoT Core

**AWS IoT Core** lets billions of connected devices (sensors, appliances, vehicles) connect securely to AWS, send messages (commonly over MQTT), and receive commands. Its rules engine routes device data to other services such as S3, Lambda, or databases. Other IoT services include **AWS IoT Greengrass** (runs local compute on edge devices) and **AWS IoT Device Management** (organizes, monitors, and updates fleets of devices). When the scenario is about managing or connecting IoT devices, start with IoT Core.

## Putting it together: a scenario walk-through

An online retailer wants to: queue orders so the warehouse system can process them even during sales peaks (SQS); text the on-call engineer when the order queue grows too large (CloudWatch alarm to SNS); send customers order-confirmation emails (SES); run a support phone line (Connect); automatically build and release new website versions (CodePipeline with CodeBuild); find which service makes checkout slow (X-Ray); and host the storefront front end (Amplify). One service per need.

## Exam tips

- "Decouple," "buffer," or "process later" points to **SQS**; "notify," "alert," or "fan out" points to **SNS**; "react to events" or "schedule" points to **EventBridge**.
- SNS can send a simple email notification, but bulk or marketing email is **SES**.
- A contact center or call center is **Amazon Connect**, not SNS or SES.
- Full desktop is **WorkSpaces**; streamed single applications are **AppStream 2.0**; isolated browser access is **WorkSpaces Secure Browser**.
- **X-Ray** traces and troubleshoots; it does not build or deploy. **CodePipeline** orchestrates; **CodeBuild** compiles and tests.
- Connecting and managing IoT devices is **AWS IoT Core**; building web or mobile front ends is **AWS Amplify**.
