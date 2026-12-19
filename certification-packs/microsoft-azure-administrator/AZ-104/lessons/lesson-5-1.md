Azure Monitor is the umbrella service for collecting, analyzing and acting on telemetry from Azure resources, guest operating systems and applications. An administrator needs to read metric charts, decide which logs go where, write simple Kusto Query Language (KQL) queries, build alerts that reach the right people, use the curated Insights experiences, and diagnose networks with Network Watcher. This lesson walks through each.

## The two data types: metrics and logs

| | Metrics | Logs |
|---|---|---|
| Shape | Numeric time series (value + timestamp + dimensions) | Records with many columns, text and numbers |
| Latency | Near real time | Usually minutes |
| Storage | Azure Monitor metrics database; platform metrics kept 93 days | Log Analytics workspace (retention you configure) or other destinations |
| Query | Metrics explorer | KQL in Log Analytics |
| Cost model | Platform metrics collected automatically at no extra charge | Ingestion and retention billed |

**Platform metrics** (for example VM "Percentage CPU", storage "Transactions", load balancer "Health probe status") are collected automatically for every resource. **Guest metrics** (memory, disk free space inside the OS) need the Azure Monitor agent.

## Interpreting metrics

In **Metrics explorer** (resource > Monitoring > Metrics, or Monitor > Metrics) you choose a scope, a metric namespace, a metric and an **aggregation**:

| Aggregation | Meaning | Good for |
|---|---|---|
| Avg | Mean of values in each time grain | CPU, latency |
| Max / Min | Highest or lowest value in each grain | Spikes, worst-case latency |
| Sum | Total in each grain | Bytes transferred, request counts |
| Count | Number of samples in each grain | Rarely what you want for business counts; it counts measurements, not events |

The **time granularity** matters. A one-minute CPU spike to 100% may show as 30% on a chart with a one-hour grain and the Avg aggregation; switch to Max or a finer grain to see it.

**Dimensions** let you **filter** or **split** a metric. Splitting storage "Transactions" by the `ResponseType` dimension shows how many requests succeeded versus were throttled; splitting a load balancer's "Health probe status" by `Backend IP address` shows which VM is failing. You can pin charts to dashboards or workbooks and create an alert directly from a chart.

## Configuring log settings

Logs come from three levels, each with its own setting:

| Source | Contents | How to collect |
|---|---|---|
| **Activity log** | Subscription-level control-plane events: who created, changed or deleted resources, service health, Azure Policy | Kept 90 days automatically; send to a workspace with a **diagnostic setting on the subscription** for longer retention and querying (`AzureActivity` table) |
| **Resource logs** | Data-plane operations inside a resource (Key Vault access, storage reads/writes, NSG events, SQL audit) | **Not collected until you create a diagnostic setting** on each resource |
| **Guest OS logs and performance counters** | Windows event logs, Syslog, performance counters, text logs | **Azure Monitor agent** plus a **data collection rule (DCR)** |

A **diagnostic setting** picks categories (or category groups such as `allLogs` and `audit`) and one or more destinations:

- **Log Analytics workspace**: query with KQL, alert, use workbooks.
- **Storage account**: cheap long-term archive.
- **Event Hubs**: stream to a SIEM or third-party tool.
- **Partner solutions** integrated with Azure Monitor.

```bash
az monitor diagnostic-settings create --name to-law \
  --resource $keyVaultId --workspace $workspaceId \
  --logs '[{"categoryGroup":"allLogs","enabled":true}]' \
  --metrics '[{"category":"AllMetrics","enabled":true}]'
```

Use Azure Policy (built-in "deploy diagnostic settings" policies) to apply diagnostic settings at scale instead of configuring each resource by hand.

For VMs, the legacy Log Analytics agent was retired in 2024. The **Azure Monitor agent (AMA)** is installed as a VM extension (or through Azure Arc for non-Azure servers), and **data collection rules** define what to collect and where to send it. One DCR can be associated with many machines, and a machine can have several DCRs.

```bash
az vm extension set --resource-group rg-app --vm-name app01 \
  --name AzureMonitorWindowsAgent --publisher Microsoft.Azure.Monitor \
  --enable-auto-upgrade true
az monitor data-collection rule association create --name app01-dcr \
  --rule-id $dcrId --resource $vmId
```

Workspace-level settings you may configure: **retention** per workspace or per table, **table plans** (Analytics for full querying and alerting; Basic and Auxiliary for high-volume, rarely queried logs at lower cost with limited query features), and access control mode (workspace or resource-context permissions).

## Querying logs with KQL

In Log Analytics (Monitor > Logs, or a resource's Logs blade, which scopes queries to that resource) you write KQL. A query starts with a table and pipes rows through operators.

Common tables: `Heartbeat`, `Perf`, `Event`, `Syslog`, `AzureActivity`, `AzureDiagnostics`, `InsightsMetrics`, resource-specific tables like `StorageBlobLogs`, and `AzureMetrics`.

```kusto
// VMs that have not sent a heartbeat in 15 minutes
Heartbeat
| summarize LastSeen = max(TimeGenerated) by Computer
| where LastSeen < ago(15m)

// Average CPU per computer, 5-minute bins, last 4 hours
Perf
| where TimeGenerated > ago(4h)
| where ObjectName == "Processor" and CounterName == "% Processor Time"
| summarize AvgCPU = avg(CounterValue) by Computer, bin(TimeGenerated, 5m)
| render timechart

// Who deleted resources yesterday?
AzureActivity
| where TimeGenerated between (ago(2d) .. ago(1d))
| where OperationNameValue endswith "DELETE" and ActivityStatusValue == "Success"
| project TimeGenerated, Caller, ResourceGroup, _ResourceId
```

| Operator | Purpose |
|---|---|
| `where` | Filter rows |
| `project` | Choose or rename columns |
| `summarize ... by` | Aggregate (count, avg, max, dcount) |
| `bin()` | Bucket time for charts |
| `sort by` / `top` | Order or take the top N |
| `extend` | Add calculated columns |
| `join` | Combine tables |
| `render` | Chart the result |

Save useful queries, pin results to dashboards, or build **workbooks** that combine queries, metrics and text.

## Alerts, action groups and alert processing rules

An **alert rule** has three parts: a **scope** (which resources), a **condition** (signal and logic), and **actions** (through action groups). It also has a severity from **Sev 0 (critical) to Sev 4 (verbose)**.

| Alert type | Signal | Example |
|---|---|---|
| Metric alert | Platform or custom metric | CPU > 85% averaged over 10 minutes; can use **dynamic thresholds** that learn normal patterns |
| Log search alert | KQL query run on a schedule | More than 5 failed sign-ins per computer in 15 minutes |
| Activity log alert | Activity log event | Someone deletes a VM or a network security group rule |
| Service Health alert | Azure service issues, planned maintenance | Outage affecting your regions and services |
| Resource Health alert | Health of one resource | A VM becomes unavailable |

Metric alerts can monitor several resources of the same type in one region with one rule. Metric and log alerts are **stateful** by default: they fire once and resolve when the condition clears.

An **action group** is a reusable list of who to notify and what to run:

- Notifications: email, SMS, Azure mobile app push, voice call, email to an Azure Resource Manager role (for example all Owners of the subscription).
- Actions: Azure Function, Logic App, webhook (secure webhook with Entra ID auth), Automation runbook, ITSM connector, Event Hubs.

```bash
az monitor action-group create -g rg-mon -n ag-ops --short-name ops \
  --action email oncall oncall@contoso.com

az monitor metrics alert create -g rg-mon -n cpu-high \
  --scopes $vmId --condition "avg Percentage CPU > 85" \
  --window-size 10m --evaluation-frequency 5m --severity 2 \
  --action ag-ops
```

An **alert processing rule** acts on alerts after they fire, without editing each rule:

- **Suppress notifications** during a planned maintenance window (one-time or recurring schedule) so on-call staff are not paged. The alerts still fire and are recorded.
- **Add action groups** to every alert in a scope, for example send all Sev 0 alerts in a subscription to the incident tool.
- Filter by scope, resource type, severity, alert rule name, monitor condition and more.

## Azure Monitor Insights

Insights are curated workbooks and views for specific resource types.

- **VM insights**: enable on a VM or scale set to install the Azure Monitor agent and a DCR that collects a standard set of performance counters (CPU, memory, disk, network) into the `InsightsMetrics` table. The **Performance** view shows top-N charts across many VMs (for example the VMs with the lowest free disk space). The optional **Map** feature, which uses the Dependency agent, shows processes and network connections between machines, useful for finding which servers talk to a database before migrating it.
- **Storage insights**: from Monitor > Insights > Storage accounts, a workbook showing availability, transactions, latency (end-to-end versus server latency) and capacity across many accounts, with failure breakdowns. High end-to-end latency with low server latency points to the client or network, not storage.
- **Network insights**: a topology and health view of network resources (VNets, load balancers, gateways, Application Gateways, firewalls), resource health and metrics, and entry points to Network Watcher tools and connection monitor results.

## Network Watcher and Connection monitor

**Network Watcher** is enabled automatically per region when you create a VNet. Its diagnostic tools are covered in lesson 4.1: topology, IP flow verify, NSG diagnostics, next hop, effective security rules, connection troubleshoot, packet capture, VPN troubleshoot, and **virtual network flow logs** (the successor to NSG flow logs, which can no longer be newly created) with **traffic analytics** in a Log Analytics workspace.

**Connection monitor** provides continuous, end-to-end monitoring rather than one-time tests. You define:

1. **Sources**: Azure VMs or scale sets (with the Network Watcher agent extension), or on-premises machines (through the Azure Monitor agent with Azure Arc).
2. **Destinations**: Azure VMs, URLs, FQDNs or IP addresses (for example a SaaS API or an on-premises server).
3. **Test configurations**: protocol (TCP, HTTP/HTTPS, ICMP), port, frequency, and thresholds for **checks failed %** and **round-trip time**.
4. **Test groups** that combine sources, destinations and test configurations.

Results go to the Log Analytics workspace, appear in Network insights, and emit metrics such as `ChecksFailedPercent` and `RoundTripTimeMs` that you can alert on. When a check fails, connection monitor shows the hop-by-hop path and identifies issues like an NSG block or a high-latency hop.

```bash
az network watcher connection-monitor create -n cm-app-sql \
  --location eastus --endpoint-source-resource-id $appVmId \
  --endpoint-source-name app01 --endpoint-dest-address 10.30.1.5 \
  --endpoint-dest-name sql01 --test-config-name tcp1433 \
  --protocol Tcp --tcp-port 1433 --frequency 60
```

## Exam tips

- Resource logs are **not collected** until you create a **diagnostic setting**; the activity log is kept 90 days unless exported.
- Guest OS data needs the **Azure Monitor agent plus a data collection rule**. The old Log Analytics agent is retired.
- To silence notifications during maintenance without disabling rules, use an **alert processing rule**, not an action group change.
- Action groups are reusable: one group can serve many alert rules. Severity runs Sev 0 (most severe) to Sev 4.
- Use the Max aggregation or a finer time grain to see short spikes hidden by averages.
- Connection monitor is continuous monitoring with thresholds; IP flow verify and connection troubleshoot are point-in-time checks.
