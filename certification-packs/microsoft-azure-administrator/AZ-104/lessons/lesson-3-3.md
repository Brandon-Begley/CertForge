Containers package an application with its runtime and dependencies so it runs the same way everywhere. Azure gives you several ways to run them. For the administrator exam, the focus is on three services: Azure Container Registry (ACR) to store images, Azure Container Instances (ACI) to run a container quickly with no cluster, and Azure Container Apps for long-running or event-driven apps that need scaling, ingress, and revisions. Knowing which service fits a scenario, and how each one sizes and scales, is the core skill.

## Azure Container Registry

ACR is a private registry for container images and other OCI artifacts such as Helm charts. Each registry has a login server named `<registry>.azurecr.io`; the name must be globally unique, 5–50 alphanumeric characters.

| SKU | Typical use | Notable features |
|---|---|---|
| Basic | Learning, small teams | Same API as other tiers, lower included storage and throughput |
| Standard | Most production workloads | More storage and throughput |
| Premium | Enterprise | Geo-replication, private endpoints, higher throughput, connected registries |

You can change SKU later without downtime.

```bash
az acr create -g rg-containers -n crcontoso01 --sku Standard
az acr login -n crcontoso01
docker tag web:1.0 crcontoso01.azurecr.io/web:1.0
docker push crcontoso01.azurecr.io/web:1.0

# Or build in the cloud with ACR Tasks (no local Docker needed)
az acr build -r crcontoso01 -t web:1.1 .

az acr repository list -n crcontoso01 -o table
az acr repository show-tags -n crcontoso01 --repository web -o table
```

**Authentication options**, from most to least preferred:

- **Microsoft Entra identities with RBAC**: give a managed identity or user the `AcrPull` role to pull, `AcrPush` to push. This is how ACI, Container Apps, App Service, and AKS should pull images.
- **Service principals** for CI/CD systems that cannot use managed identity.
- **Repository-scoped tokens** for narrow, per-repository access.
- **Admin user**: a single shared username and password, disabled by default. Useful for quick tests only.

Management tasks include purging old tags (`az acr run --cmd "acr purge ..."`, often on a schedule), enabling a retention policy for untagged manifests (Premium), locking images to prevent deletion, and using geo-replication so regional deployments pull from a nearby replica.

## Azure Container Instances

ACI runs containers on demand without VMs or orchestrators. You are billed per second for the CPU and memory requested. It suits batch jobs, build agents, simple web endpoints, and quick tests.

The unit of deployment is a **container group**: one or more containers scheduled on the same host, sharing a lifecycle, local network (they reach each other on `localhost`), an optional public IP and DNS label, and mounted volumes. Multi-container groups are Linux only and are usually defined in YAML or an ARM/Bicep template.

```bash
az container create -g rg-containers -n aci-web \
  --image crcontoso01.azurecr.io/web:1.0 \
  --acr-identity <user-assigned-identity-resource-id> \
  --assign-identity <user-assigned-identity-resource-id> \
  --cpu 1 --memory 1.5 \
  --ports 80 --ip-address Public --dns-name-label contoso-web-demo \
  --os-type Linux --restart-policy Always
```

Key settings:

- **Restart policy**: `Always` (default; for services), `OnFailure` (for jobs that should retry on a non-zero exit), `Never` (run once).
- **Networking**: public IP with optional DNS label (`<label>.<region>.azurecontainer.io`), or deploy into a virtual network subnet for private access.
- **Volumes**: Azure Files shares for persistent data, `emptyDir` for scratch space shared by containers in the group, secret volumes, and git repo volumes (deprecated).
- **Environment variables**, including secure variables that are not shown in the portal or API output.

View output and troubleshoot:

```bash
az container logs -g rg-containers -n aci-web
az container attach -g rg-containers -n aci-web
az container exec -g rg-containers -n aci-web --exec-command "/bin/sh"
az container show -g rg-containers -n aci-web --query instanceView.state
```

## Azure Container Apps

Container Apps is a serverless platform for containerized applications built on Kubernetes, KEDA, Dapr, and Envoy, but you never manage the cluster. It adds features ACI does not have: HTTPS ingress with automatic certificates, revision management and traffic splitting, autoscaling (including to zero), service discovery between apps, and jobs for scheduled or event-driven tasks.

Building blocks:

- **Environment**: a secure boundary shared by a group of container apps. It has its own virtual network (managed or one you supply) and sends logs to a Log Analytics workspace. Apps in the same environment can call each other by name.
- **Container app**: the application, with one or more containers (a main container plus optional sidecars and init containers).
- **Revision**: an immutable snapshot of the app's configuration. Changing the image or template creates a new revision; changing only app-level settings such as secrets or ingress does not. In **single** revision mode the new revision replaces the old; in **multiple** mode you can split traffic, for example 90/10 for a canary.
- **Ingress**: external (internet) or internal (environment/VNet only), with a target port.

```bash
az containerapp env create -g rg-containers -n cae-prod --location eastus

az containerapp create -g rg-containers -n ca-api \
  --environment cae-prod \
  --image crcontoso01.azurecr.io/api:2.0 \
  --registry-server crcontoso01.azurecr.io --registry-identity system \
  --target-port 8080 --ingress external \
  --cpu 0.5 --memory 1.0Gi \
  --min-replicas 0 --max-replicas 5
```

The app gets a fully qualified domain name in the form `ca-api.<unique-id>.<region>.azurecontainerapps.io`, and you can add custom domains with free managed certificates.

## Sizing and scaling containers

### ACI

- CPU and memory are set **per container** when the group is created; the group total is the sum. Limits depend on region and OS, so check the current regional resource table.
- ACI has **no built-in autoscaling**. To handle more load you create more container groups (by script, Logic Apps, or another orchestrator) or move to Container Apps or AKS.
- You cannot change CPU, memory, GPU, or restart policy on a running container group. To resize, delete the group and redeploy with new values. (Redeploying the same definition with changes to properties like image or environment variables updates it in place.)

### Container Apps

- **Per-replica resources**: on the Consumption plan, you choose CPU and memory in fixed combinations where memory is twice the CPU (0.25 vCPU / 0.5 GiB up to 4 vCPU / 8 GiB in a workload profiles environment; a Consumption-only environment is limited to 2 vCPU / 4 GiB). **Dedicated workload profiles** give you specific VM-backed node sizes for larger or GPU workloads.
- **Replica range**: `--min-replicas` and `--max-replicas`. A minimum of 0 enables **scale to zero**, so you pay nothing for compute when idle but the first request incurs a cold start. Set a minimum of 1 or more for latency-sensitive apps.
- **Scale rules** decide when to add replicas:

| Rule type | Trigger example |
|---|---|
| HTTP | Concurrent requests per replica (default rule if none is defined) |
| TCP | Concurrent TCP connections |
| Custom (KEDA scaler) | Azure Service Bus queue length, Event Hubs, Kafka, cron, and others |
| CPU / memory | Utilization percentage (cannot scale to zero) |

```bash
az containerapp update -g rg-containers -n ca-api \
  --min-replicas 1 --max-replicas 20 \
  --scale-rule-name http-load --scale-rule-type http \
  --scale-rule-http-concurrency 50

# Change per-replica size (creates a new revision)
az containerapp update -g rg-containers -n ca-api --cpu 1.0 --memory 2.0Gi
```

A queue-driven worker would use a custom rule such as `azure-servicebus` with a message-count threshold and a secret or managed identity to read the queue. Event-driven rules allow scale to zero; CPU and memory rules do not, because there is no utilization to measure with no replicas running.

### Choosing a service

| Need | Choose |
|---|---|
| Run a container once or on demand, simple, per-second billing | ACI |
| Web API or microservice with HTTPS, autoscale, scale to zero, revisions | Container Apps |
| Full Kubernetes API control | AKS (outside this objective) |
| Store and distribute images | ACR |

## Exam tips

- The ACR admin user is disabled by default; production pulls should use a managed identity with the `AcrPull` role.
- Geo-replication and private endpoints for ACR require the Premium SKU.
- ACI cannot autoscale, and changing CPU or memory of a container group requires deleting and recreating it.
- Containers in one ACI container group share a host, IP address, and lifecycle and talk over `localhost`.
- Container Apps scale to zero only with minimum replicas set to 0 and an HTTP, TCP, or event-driven rule; CPU and memory rules cannot scale to zero.
- In Container Apps, changing the image or container resources creates a new revision; traffic splitting needs multiple revision mode.
