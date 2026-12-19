Clicking through the portal is fine for one storage account, but it does not scale and it is hard to repeat exactly. Azure Resource Manager (ARM) lets you describe resources declaratively: you state what should exist and Resource Manager works out how to create or update it. You can write that description as an ARM template in JSON or as a Bicep file, a cleaner language that compiles to the same JSON. An administrator needs to read both, make small changes, deploy them, and get templates out of existing environments.

## Reading an ARM template

An ARM template is a JSON document with a fixed set of top-level sections:

| Section | Purpose |
|---|---|
| `$schema` | Location of the schema; it also tells you the deployment scope (resource group, subscription, and so on) |
| `contentVersion` | Your own version string, for example `1.0.0.0` |
| `parameters` | Values supplied at deployment time |
| `variables` | Values computed inside the template |
| `functions` | Optional user-defined functions |
| `resources` | The resources to deploy (required) |
| `outputs` | Values returned after deployment |

A small example that deploys a storage account:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "storagePrefix": { "type": "string", "maxLength": 11 },
    "skuName": {
      "type": "string",
      "defaultValue": "Standard_LRS",
      "allowedValues": [ "Standard_LRS", "Standard_ZRS", "Standard_GRS" ]
    }
  },
  "variables": {
    "storageName": "[concat(parameters('storagePrefix'), uniqueString(resourceGroup().id))]"
  },
  "resources": [
    {
      "type": "Microsoft.Storage/storageAccounts",
      "apiVersion": "2023-05-01",
      "name": "[variables('storageName')]",
      "location": "[resourceGroup().location]",
      "sku": { "name": "[parameters('skuName')]" },
      "kind": "StorageV2",
      "properties": { "minimumTlsVersion": "TLS1_2" }
    }
  ],
  "outputs": {
    "storageId": {
      "type": "string",
      "value": "[resourceId('Microsoft.Storage/storageAccounts', variables('storageName'))]"
    }
  }
}
```

How to interpret it:

- Anything in square brackets is a **template expression**. `parameters('x')` and `variables('x')` read values; `resourceGroup().location` puts the resource in the same region as its resource group; `uniqueString()` builds a deterministic hash so names are globally unique but repeatable.
- `allowedValues` restricts input. Deploying with `Premium_LRS` here fails validation before anything is created.
- `dependsOn` (not needed above) lists resources that must be created first, for example a NIC that depends on a virtual network.
- `type` plus `apiVersion` identify the resource provider and the schema of `properties`.

## Reading a Bicep file

The same deployment in Bicep:

```bicep
@maxLength(11)
param storagePrefix string

@allowed([ 'Standard_LRS', 'Standard_ZRS', 'Standard_GRS' ])
param skuName string = 'Standard_LRS'

param location string = resourceGroup().location

var storageName = '${storagePrefix}${uniqueString(resourceGroup().id)}'

resource stg 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageName
  location: location
  sku: { name: skuName }
  kind: 'StorageV2'
  properties: { minimumTlsVersion: 'TLS1_2' }
}

output storageId string = stg.id
```

Key Bicep concepts:

- `param`, `var`, `resource`, `module`, and `output` are the main keywords.
- Decorators such as `@allowed`, `@minLength`, `@maxLength`, `@description`, and `@secure()` add validation and metadata. `@secure()` keeps a value such as a password out of logs and deployment history.
- `stg` is a **symbolic name**. Referencing `stg.id` or `stg.properties.primaryEndpoints` creates an implicit dependency, so you rarely need `dependsOn`.
- `existing` references a resource that is already deployed without redeploying it: `resource vnet 'Microsoft.Network/virtualNetworks@2023-09-01' existing = { name: 'vnet-hub' }`.
- `module` calls another Bicep file, which is how larger deployments are broken into reusable pieces.
- String interpolation `'${a}${b}'` replaces `concat()`.

Bicep is not a separate deployment engine. `az bicep build` turns it into ARM JSON, and Resource Manager only ever sees JSON.

## Modifying an existing ARM template

Common changes an administrator makes:

1. **Turn a hard-coded value into a parameter.** Replace `"location": "eastus"` with `"location": "[parameters('location')]"` and add a `location` parameter with a default of `[resourceGroup().location]`.
2. **Add an allowed value** to a parameter so a new SKU can be chosen.
3. **Add a resource**, such as a blob container under the storage account. A child resource uses a combined type and name, for example `Microsoft.Storage/storageAccounts/blobServices/containers` with the name `[concat(variables('storageName'), '/default/logs')]`, plus a `dependsOn` entry for the account.
4. **Add an output**, such as the primary blob endpoint.

Keep JSON valid: every property needs a comma separator except the last, and expressions must be inside a string beginning with `[`. Visual Studio Code with the Azure Resource Manager Tools extension highlights these errors.

## Modifying an existing Bicep file

The same tasks are shorter in Bicep. Adding a container:

```bicep
resource blobSvc 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: stg
  name: 'default'
}

resource logs 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobSvc
  name: 'logs'
}
```

The `parent` property sets both the full name and the dependency. To deploy several similar resources, use a loop:

```bicep
param containerNames array = [ 'logs', 'invoices', 'images' ]

resource containers 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = [for name in containerNames: {
  parent: blobSvc
  name: name
}]
```

Conditional deployment uses `if`: `resource pip '...' = if (deployPublicIp) { ... }`. The Bicep extension for Visual Studio Code gives IntelliSense for resource types, properties, and API versions.

## Deploying templates and Bicep files

Every deployment targets a **scope**. Most resources go to a resource group:

```bash
# Azure CLI
az deployment group create \
  --resource-group rg-app \
  --template-file main.bicep \
  --parameters storagePrefix=contoso skuName=Standard_ZRS

# Preview changes first
az deployment group what-if --resource-group rg-app --template-file main.bicep \
  --parameters storagePrefix=contoso
```

```powershell
# Azure PowerShell
New-AzResourceGroupDeployment -ResourceGroupName rg-app `
  -TemplateFile ./azuredeploy.json `
  -TemplateParameterFile ./azuredeploy.parameters.json
```

Other scopes use `az deployment sub create --location eastus` (subscription, for example to create resource groups or assign policy), `az deployment mg create`, and `az deployment tenant create`.

Parameter values can come from the command line, a JSON parameter file, or a `.bicepparam` file that uses `using './main.bicep'` and typed `param` assignments.

**Deployment modes** at resource group scope:

| Mode | Behavior |
|---|---|
| Incremental (default) | Adds or updates resources in the template; leaves other resources in the group alone |
| Complete | Makes the group match the template exactly; resources not in the template are **deleted** |

Always run `what-if` before a Complete-mode deployment. In the portal, **Deploy a custom template** (search for "Deploy a custom template") lets you paste or upload JSON or Bicep and fill parameters in a form. Template specs store a template as an Azure resource so others can deploy a versioned, approved copy with RBAC control.

Each deployment is recorded in the resource group's **Deployments** blade with its inputs, outputs, and any errors. A resource group keeps a limited deployment history, and Azure removes old entries automatically as it approaches the limit.

## Exporting and converting

You can capture what already exists in two ways:

- **Export the resource group or a resource**: in the portal, open the resource group and choose **Automation > Export template**. CLI: `az group export --name rg-app > rg-app.json`. PowerShell: `Export-AzResourceGroup -ResourceGroupName rg-app`. The result reflects the current state, but it often contains hard-coded values, read-only properties, and resource types that cannot be exported. Treat it as a starting point and clean it up.
- **Export from deployment history**: open **Deployments**, select a deployment, and choose **Template**. This returns the exact template that was used, including its parameters, but only for resources created through that deployment.

To move from JSON to Bicep, **decompile**:

```bash
az bicep decompile --file rg-app.json
# produces rg-app.bicep; review warnings
```

Decompilation is best effort. Expect generated symbolic names, warnings about expressions it could not simplify, and occasional manual fixes. The reverse, `az bicep build --file main.bicep`, emits ARM JSON. Visual Studio Code also offers **Paste JSON as Bicep** for snippets.

## Exam tips

- Complete mode deletes resources in the resource group that are not in the template; Incremental mode does not. Questions about "unexpected deletions" usually point to Complete mode.
- In Bicep, referencing another resource's symbolic name creates an implicit dependency; `dependsOn` is rarely needed.
- `allowedValues` / `@allowed` cause a validation failure before deployment if a value is not in the list. Fixing it means editing the template, not the parameter file.
- Exporting from a resource group captures current state; exporting from deployment history gives the original template. Neither is guaranteed to redeploy cleanly without edits.
- Use `az bicep decompile` to convert JSON to Bicep and `az bicep build` to go from Bicep to JSON.
- Use `what-if` to preview changes without deploying.
