Azure gives you several ways to create and manage resources, from clicking through a web interface to describing an entire environment in a file that can be deployed again and again. Under all of them sits one service, Azure Resource Manager, that receives every request. This lesson covers the Azure portal, Azure Cloud Shell, Azure CLI, Azure PowerShell, Azure Arc for resources outside Azure, infrastructure as code, and Azure Resource Manager with ARM templates.

## The Azure portal

The **Azure portal** is a web-based, unified console at portal.azure.com. It is the easiest place to start because it needs only a browser. You can:

- Create, configure, and delete resources through guided wizards.
- Build custom **dashboards** that show the tiles and charts you care about.
- View cost, monitoring, security recommendations, and service health in one place.
- Use **Microsoft Copilot in Azure**, an AI assistant built into the portal that can answer questions about your resources, explain errors, and help generate CLI commands or queries.

The portal is designed for resilience and is available in every Azure region. Its weakness is repeatability: clicking through the same steps for 50 VMs is slow and error-prone. That is where command-line tools and code come in.

## Azure Cloud Shell, Azure CLI, and Azure PowerShell

**Azure CLI** and **Azure PowerShell** are two command-line tools that do the same job with different syntax. Both run on Windows, macOS, and Linux, both can be scripted, and both send their requests to Azure Resource Manager. Choose based on what you or your team already know.

| | Azure CLI | Azure PowerShell |
|---|---|---|
| Command style | `az <group> <subgroup> <action>` | `Verb-AzNoun` cmdlets from the Az module |
| Example: create a resource group | `az group create --name rg-demo --location eastus` | `New-AzResourceGroup -Name rg-demo -Location eastus` |
| Output | JSON by default, also table or TSV | PowerShell objects |
| Familiar to | Bash and Linux users | Windows and PowerShell users |

**Azure Cloud Shell** is a browser-based shell you open from the portal toolbar (or at shell.azure.com). It:

- Lets you choose **Bash** or **PowerShell**.
- Is already authenticated as the signed-in user, so you do not run a separate login.
- Comes with Azure CLI, Azure PowerShell, Git, text editors, kubectl, Terraform, and other tools preinstalled.
- Can mount an Azure Files share to keep your files between sessions, or run as an ephemeral session with nothing to set up.

Cloud Shell is useful when you are on a machine where you cannot install tools, or when you want a quick command without setting up a local environment.

```bash
# In Cloud Shell (Bash), list VMs in a table
az vm list --output table
```

```powershell
# In Cloud Shell (PowerShell), list VMs
Get-AzVM | Select-Object Name, ResourceGroupName, Location
```

## Azure Arc

Many organizations have servers in their own datacenters, Kubernetes clusters at the edge, and workloads in AWS or Google Cloud. **Azure Arc** extends Azure management to these resources by projecting them into Azure Resource Manager. Once connected, they appear in the portal next to native Azure resources.

What you can manage with Azure Arc:

- **Servers**: physical or virtual Windows and Linux machines outside Azure.
- **Kubernetes clusters**: any CNCF-conformant cluster, wherever it runs.
- **SQL Server** instances running outside Azure.
- **Azure data services**, such as Azure Arc-enabled SQL Managed Instance, running on your own infrastructure.
- **Virtual machines** on VMware vSphere, System Center Virtual Machine Manager, and Azure Local.

After a resource is Arc-enabled, you can apply the same tools you use in Azure: organize it with resource groups and tags, control access with Azure RBAC, enforce rules with Azure Policy, monitor it with Azure Monitor, and protect it with Microsoft Defender for Cloud. Arc does not move the workload into Azure; the server stays where it is. It gives you one consistent control plane for a hybrid and multicloud estate.

## Infrastructure as code (IaC)

**Infrastructure as code** means describing infrastructure in text files that can be stored in source control, reviewed, tested, and deployed automatically, rather than building it by hand.

Benefits:

- **Consistency**: dev, test, and production are built from the same definition, so they do not drift apart.
- **Repeatability**: the same file can deploy the environment to a new region in minutes.
- **Version control**: changes are tracked, reviewed in pull requests, and can be rolled back.
- **Automation**: deployments can run from CI/CD pipelines such as GitHub Actions or Azure Pipelines.

IaC comes in two styles:

| Style | You describe | Example |
|---|---|---|
| **Declarative** | The end state you want; the tool works out the steps | ARM templates, Bicep, Terraform |
| **Imperative** | The exact steps to run in order | A script of Azure CLI or PowerShell commands |

Declarative tools are usually **idempotent**: deploying the same template twice gives the same result, without creating duplicates.

**Bicep** is Microsoft's domain-specific language for Azure that compiles to ARM template JSON but is shorter and easier to read. **Terraform** (by HashiCorp) is a popular third-party declarative tool that works across many clouds.

## Azure Resource Manager and ARM templates

**Azure Resource Manager (ARM)** is the deployment and management service for Azure. Every request, whether from the portal, CLI, PowerShell, REST API, or an SDK, goes through ARM. ARM authenticates and authorizes the request, then passes it to the right resource provider.

Because everything passes through one layer, you get consistent results and features no matter which tool you use:

- Manage, deploy, and delete related resources together as a group (for example, a resource group).
- Apply **Azure RBAC** to control who can act on resources.
- Apply **tags**, **Azure Policy**, and **resource locks** uniformly.
- Redeploy a solution consistently throughout its lifecycle.
- Define dependencies so resources are deployed in the correct order.

**ARM templates** are JSON files that declaratively define the resources to deploy. A template has sections such as `parameters` (values supplied at deploy time), `variables`, `resources`, and `outputs`. A shortened example:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": { "storageName": { "type": "string" } },
  "resources": [
    {
      "type": "Microsoft.Storage/storageAccounts",
      "apiVersion": "2023-01-01",
      "name": "[parameters('storageName')]",
      "location": "[resourceGroup().location]",
      "sku": { "name": "Standard_LRS" },
      "kind": "StorageV2"
    }
  ]
}
```

Benefits of ARM templates:

- **Declarative syntax**: state what you want, not how to build it.
- **Repeatable results**: idempotent deployments across environments.
- **Orchestration**: ARM works out dependencies and deploys independent resources in parallel.
- **Modular files**: break large templates into smaller linked or nested templates.
- **Extensibility**: deployment scripts can run PowerShell or Bash as part of a deployment.
- **Validation and tracking**: templates are validated before deployment, and each deployment is recorded in the portal history.

## Exam tips

- Every management tool talks to Azure Resource Manager; ARM is what makes RBAC, tags, policy, and locks consistent across the portal, CLI, and PowerShell.
- Cloud Shell offers both Bash and PowerShell, is browser-based, and is already authenticated.
- Azure CLI and Azure PowerShell can do the same tasks; the difference is syntax, not capability.
- Azure Arc manages resources that stay outside Azure (on-premises, edge, other clouds). It does not migrate them.
- ARM templates and Bicep are declarative IaC; a script of CLI commands is imperative.
- ARM templates are written in JSON; Bicep is a simpler language that compiles to ARM JSON.
