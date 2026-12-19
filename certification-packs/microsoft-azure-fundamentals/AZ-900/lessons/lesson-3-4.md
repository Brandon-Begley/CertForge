Once workloads are running in Azure, you need to know three things: whether Azure itself is healthy, whether your own resources and applications are healthy, and whether you are following good practice. Azure provides a separate tool for each concern. Azure Service Health reports on the Azure platform, Azure Monitor collects and analyzes telemetry from your resources and applications, and Azure Advisor recommends improvements. Knowing which tool answers which question is the core of this objective.

## Azure Advisor

**Azure Advisor** is a free service that analyzes your resource configuration and usage, then makes personalized recommendations. Recommendations appear in the portal (and through APIs), each with the affected resources, the expected impact, and steps to fix it. Many can be applied with one click.

Advisor groups recommendations into five categories, which match the pillars of the Azure Well-Architected Framework:

| Category | Example recommendation |
|---|---|
| **Reliability** | Use availability zones or enable backup for this VM |
| **Security** | Enable MFA for accounts with elevated access (surfaced from Microsoft Defender for Cloud) |
| **Performance** | Upgrade a storage account or improve database query performance |
| **Cost** | Resize or shut down underused VMs; buy reservations for steady workloads |
| **Operational excellence** | Create Azure Service Health alerts; follow deployment best practices |

Advisor also shows an **Advisor score** that summarizes how well your resources follow its recommendations, which helps track improvement over time. You can configure Advisor to look at specific subscriptions and resource groups, and set up alerts or weekly digests when new recommendations appear.

Advisor does not collect logs or alert on outages. It looks at configuration and usage patterns and tells you what to improve.

## Azure Service Health

**Azure Service Health** tells you how Azure's own services and regions are affecting you. It combines three views, from broadest to narrowest:

| View | Scope | Answers |
|---|---|---|
| **Azure status** | All of Azure, worldwide, public page | Is there a widespread outage across Azure? |
| **Service Health** | The services and regions you actually use | Is an incident, planned maintenance, or advisory affecting my subscriptions? |
| **Resource Health** | Individual resources (for example, one VM) | Is this specific resource available, and was a platform event the cause of its downtime? |

Service Health tracks four types of events:

- **Service issues**: problems in Azure, such as an outage, that affect you right now.
- **Planned maintenance**: upcoming maintenance that may affect availability.
- **Health advisories**: changes that need your attention, such as a feature being retired or a quota being exceeded.
- **Security advisories**: security-related notifications that may affect your services.

You can create **Service Health alerts** so that the right people are notified by email, SMS, push notification, or webhook when an event affects their region or service. Service Health keeps a history of past incidents, and Microsoft publishes post-incident review summaries that you can download and share with stakeholders.

Scenario: a website hosted on Azure App Service becomes unreachable. Resource Health shows the app as unavailable due to a platform event, and Service Health lists an active incident for App Service in that region. That tells you the problem is on Azure's side, not in your code.

## Azure Monitor

**Azure Monitor** is the platform for collecting, analyzing, and acting on telemetry from Azure resources, on-premises and multicloud machines (often through Azure Arc), and applications. It works with two fundamental data types:

- **Metrics**: numeric values collected at regular intervals, such as CPU percentage or request count. They are lightweight and near real time, which makes them good for charts and fast alerts.
- **Logs**: records of events with varying structure, such as application traces, security events, and activity logs. They are stored in a Log Analytics workspace and analyzed with queries.

Azure Monitor collects data from many layers: the application, the guest operating system, the Azure resource, the subscription (the **activity log** records who did what at the control plane), and the tenant.

### Log Analytics

**Log Analytics** is the tool in the Azure portal for writing and running queries against log data in a **Log Analytics workspace**. Queries use **Kusto Query Language (KQL)**. You can filter, summarize, join, and chart data, then pin results to dashboards or use them as the basis for alerts.

```kusto
Heartbeat
| where TimeGenerated > ago(1h)
| summarize LastSeen = max(TimeGenerated) by Computer
| order by LastSeen asc
```

This query lists each monitored computer and the last time it reported in, making machines that have gone quiet easy to spot.

### Azure Monitor alerts

**Alerts** proactively notify you when a condition is met in your monitoring data. Alert rules can be based on:

- **Metrics**: for example, average CPU above 85% for 10 minutes.
- **Log search queries**: for example, more than five failed sign-ins in 15 minutes.
- **Activity log events**: for example, someone deleted a VM or a Service Health event occurred.

When an alert fires, it uses an **action group** to decide what happens: send email or SMS, call a webhook, run an Azure Function or Logic App, or create a ticket in an IT service management tool. Alerts can also trigger automation, such as scaling or restarting a service. Each alert has a severity from 0 (critical) to 4 (verbose).

### Application Insights

**Application Insights** is the application performance monitoring (APM) feature of Azure Monitor. It watches live web applications, whether they run in Azure, on-premises, or in another cloud. You enable it by adding an SDK or OpenTelemetry instrumentation to the code, or by turning on autoinstrumentation for supported hosting such as App Service.

It tracks:

- Request rates, response times, and failure rates.
- Dependency calls to databases and external services, and how long they take.
- Exceptions with stack traces.
- Page views and user behavior.
- Server performance counters.

Application Insights can also run **availability tests** that send requests to your application from points around the world at regular intervals, alerting you if it stops responding even when no real users are visiting.

## Which tool answers which question

| Question | Tool |
|---|---|
| How can I reduce cost or improve reliability of my existing deployment? | Azure Advisor |
| Is an Azure outage affecting my region right now? | Azure Service Health |
| Was my VM's downtime last night caused by the platform? | Resource Health (part of Service Health) |
| Why is my web app slow, and which database call is the bottleneck? | Application Insights |
| Query logs from hundreds of VMs | Log Analytics |
| Notify the on-call team when CPU stays high | Azure Monitor alerts |

## Exam tips

- Advisor recommends; it does not monitor live performance or send outage alerts. Remember its five categories: reliability, security, performance, cost, operational excellence.
- Azure status covers all of Azure; Service Health is personalized to your services and regions; Resource Health covers individual resources.
- Log Analytics uses KQL to query logs stored in a Log Analytics workspace.
- Application Insights is for application performance and usage, and it works for apps hosted outside Azure too.
- Alerts use action groups to notify people or trigger automation.
- Azure Monitor can monitor on-premises and other-cloud machines, not only Azure resources.
