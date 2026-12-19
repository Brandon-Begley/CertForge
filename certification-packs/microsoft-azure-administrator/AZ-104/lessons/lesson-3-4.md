Azure App Service hosts web apps, REST APIs, and mobile back ends without you managing the underlying servers. You bring code (.NET, Java, Node.js, Python, PHP) or a container, and the platform handles patching, load balancing, and much of the plumbing. Most of the administrator's work is choosing the right App Service plan, scaling it, securing it with TLS and custom domains, connecting it to private networks, protecting it with backups, and releasing changes safely with deployment slots.

## Provisioning an App Service plan

An **App Service plan** is the set of compute resources (VM instances) your apps run on. Several apps can share one plan, and they all share its instances. The plan's **pricing tier** decides features and scale.

| Tier | Compute | Feature highlights |
|---|---|---|
| Free (F1), Shared (D1) | Shared with other customers | Dev/test only; no SLA; Shared adds custom domains |
| Basic (B1–B3) | Dedicated | Custom domains with TLS, manual scale, VNet integration, private endpoints |
| Standard (S1–S3) | Dedicated | Adds autoscale and deployment slots |
| Premium v3 / v4 | Dedicated, faster hardware | More instances and slots, automatic scaling, better price-performance |
| Isolated v2 | Dedicated, in an App Service Environment v3 | Single-tenant, network-isolated, highest scale |

The plan also fixes the **region** and **operating system** (Windows or Linux). Apps can only move to another plan in the same resource group and region (more precisely, the same deployment unit), and Linux and Windows apps need plans of their own OS.

```bash
az appservice plan create -g rg-web -n asp-web-prod \
  --sku P1v3 --is-linux --location eastus
```

## Configuring scaling

There are two directions:

- **Scale up**: change the pricing tier (for example S1 to P1v3) for more CPU, memory, and features. This changes the plan for every app in it.
- **Scale out**: change the number of instances. All apps in the plan run on every instance.

| Method | Available from | How it works |
|---|---|---|
| Manual | Basic | You set a fixed instance count |
| Autoscale (rules) | Standard | Azure Monitor rules on metrics such as CPU or HTTP queue length, plus schedules |
| Automatic scaling | Premium v2 and higher | Platform scales on HTTP traffic; you set maximum burst and always-ready instances |

Maximum instance counts differ by tier (roughly a handful in Basic, more in Standard, many more in Premium and Isolated); check current limits rather than memorizing them.

```bash
# Scale up and out manually
az appservice plan update -g rg-web -n asp-web-prod --sku P2v3 --number-of-workers 3

# Rule-based autoscale
az monitor autoscale create -g rg-web --resource asp-web-prod \
  --resource-type Microsoft.Web/serverfarms --name as-web \
  --min-count 2 --max-count 8 --count 2
az monitor autoscale rule create -g rg-web --autoscale-name as-web \
  --condition "CpuPercentage > 70 avg 10m" --scale out 1
az monitor autoscale rule create -g rg-web --autoscale-name as-web \
  --condition "CpuPercentage < 30 avg 15m" --scale in 1
```

## Creating an App Service

The app (the `Microsoft.Web/sites` resource) runs inside a plan. You choose a globally unique name, which becomes `<name>.azurewebsites.net` (newer apps may get a name with a unique regional suffix), a publishing model (code or container), and a runtime stack.

```bash
az webapp list-runtimes --os linux -o table
az webapp create -g rg-web -p asp-web-prod -n contoso-portal \
  --runtime "NODE:20-lts"

az webapp config appsettings set -g rg-web -n contoso-portal \
  --settings API_URL=https://api.contoso.com
```

Other settings worth knowing: **Always On** (keeps the app loaded; Basic and higher), **ARR affinity** (sticky sessions, usually turned off for stateless apps), **health check** path (unhealthy instances are removed from rotation), application settings and connection strings (exposed as environment variables), and a system-assigned **managed identity** for reaching Key Vault or databases without secrets.

## Certificates and TLS

Every app gets HTTPS on `*.azurewebsites.net` automatically. For a custom domain you need a certificate and a **TLS binding**, which require Basic tier or higher.

Certificate sources:

| Source | Notes |
|---|---|
| Free App Service managed certificate | Auto-renewed; no wildcard; not exportable |
| App Service Certificate | Purchased through Azure, stored in Key Vault, can be wildcard |
| Import from Key Vault | Your own certificate stored in Key Vault; the app's identity needs access |
| Upload PFX | Private certificate with private key, password-protected |

Binding types: **SNI SSL** (the usual choice, many certificates on one IP) and **IP-based SSL** (dedicated IP, for old clients without SNI support).

Hardening settings:

```bash
az webapp update -g rg-web -n contoso-portal --https-only true
az webapp config set -g rg-web -n contoso-portal --min-tls-version 1.2 --ftps-state Disabled
az webapp config ssl bind -g rg-web -n contoso-portal \
  --certificate-thumbprint <thumbprint> --ssl-type SNI
```

**HTTPS Only** redirects HTTP requests to HTTPS. The minimum inbound TLS version defaults to 1.2; TLS 1.3 is supported. You can also require client certificates for mutual TLS.

## Mapping a custom DNS name

App Service verifies you own a domain before accepting it. The **Custom domains** blade shows the app's external IP and a **custom domain verification ID**.

| Domain type | Records to create at your DNS provider |
|---|---|
| Subdomain (`www.contoso.com`) | CNAME `www` → `contoso-portal.azurewebsites.net`, plus TXT `asuid.www` = verification ID |
| Apex/root (`contoso.com`) | A record `@` → app's IP address, plus TXT `asuid` = verification ID |
| Wildcard (`*.contoso.com`) | CNAME `*` → default host name, plus TXT `asuid` = verification ID |

Then add the hostname:

```bash
az webapp config hostname add -g rg-web --webapp-name contoso-portal \
  --hostname www.contoso.com
```

Custom domains need Shared tier or higher; adding TLS needs Basic or higher. If you use Azure DNS, the portal can create the records for you. When migrating a live site with no downtime, create only the TXT verification record first, bind the domain and certificate, and switch the CNAME or A record last.

## Configuring backup

App Service backups copy the app's content and configuration. Backup and restore needs Basic tier or higher (Basic can back up only the production slot).

- **Automatic backups**: on by default for Basic tier and higher; taken hourly and kept by the platform for 30 days (not configurable). No storage account is needed. They cannot be downloaded.
- **Custom backups**: you configure a storage account container, a schedule, and retention, and they can be downloaded. Including linked databases is being retired: the option is no longer offered for new backup configurations, and existing ones stop backing up databases after March 31, 2028. Use each database service's own backup instead. Apps behind a firewall or with storage in a VNet need extra network configuration.

Backups have a size limit per backup (including databases), and some files can be excluded with a `_backup.filter` file. Restore can overwrite the same app, go to a new app, or go to a deployment slot, which is a safe way to test a restore.

```bash
az webapp config backup create -g rg-web --webapp-name contoso-portal \
  --container-url "<container-SAS-URL>" --backup-name manual-before-upgrade
```

## Networking settings

App Service networking splits into inbound (traffic to the app) and outbound (traffic from the app).

| Direction | Feature | Use |
|---|---|---|
| Inbound | Access restrictions | Allow or deny by IP range, service tag (for example `AzureFrontDoor.Backend`), or VNet subnet with service endpoints; evaluated by priority |
| Inbound | Private endpoint | Private IP in your VNet; can disable public access entirely |
| Outbound | VNet integration | App reaches resources in or through a VNet (databases, on-premises over VPN); uses a delegated subnet |
| Outbound | Hybrid Connections | Reach a specific host:port on-premises through a relay agent, without a VPN |

```bash
az webapp vnet-integration add -g rg-web -n contoso-portal \
  --vnet vnet-app --subnet snet-appsvc-integration

az webapp config access-restriction add -g rg-web -n contoso-portal \
  --rule-name allow-office --action Allow --ip-address 203.0.113.0/24 --priority 100
```

Remember that **VNet integration is outbound only**. It does not make the app private; a private endpoint or access restrictions do that. The SCM (Kudu/deployment) site has its own access restriction list, which can mirror the main site's rules.

## Deployment slots

Slots are live apps with their own host names (`contoso-portal-staging.azurewebsites.net`) running in the same plan. They need Standard tier or higher; Premium allows more slots.

Workflow:

1. Create a slot, optionally cloning settings from production.
2. Deploy and test the new version in the slot.
3. **Swap** it with production. Azure warms up the slot instances first, then switches routing, so there is no cold start and no downtime. If something breaks, swap back.

```bash
az webapp deployment slot create -g rg-web -n contoso-portal --slot staging \
  --configuration-source contoso-portal
az webapp deployment slot swap -g rg-web -n contoso-portal \
  --slot staging --target-slot production
```

Settings either **move with the content** during a swap (general app settings, handler mappings, most configuration) or **stay with the slot**. Mark an app setting or connection string as a **deployment slot setting** ("sticky") so a staging database string never ends up in production. Custom domains, TLS bindings, scale settings, managed identities, and VNet integration are not swapped.

Extras: **swap with preview** applies production's settings to the staging slot first so you can validate before completing the swap; **auto swap** swaps automatically after each deployment to a slot; **traffic routing** sends a percentage of production traffic to a slot for testing in production.

## Exam tips

- Autoscale and deployment slots start at Standard; custom domain TLS bindings and VNet integration start at Basic; Free and Shared tiers cannot bind certificates.
- A subdomain uses a CNAME; an apex domain uses an A record. Both need the `asuid` TXT record for verification.
- VNet integration is outbound only. To restrict inbound traffic use access restrictions or a private endpoint.
- Mark connection strings as deployment slot settings to keep them from swapping into production.
- Scaling up changes the tier; scaling out changes instance count, and it applies to every app in the plan.
- The free managed certificate does not support wildcard domains and cannot be exported.
