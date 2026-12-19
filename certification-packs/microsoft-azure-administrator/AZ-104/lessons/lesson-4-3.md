Clients find services by name and expect those services to stay up when one server fails. In Azure that means two building blocks: **Azure DNS**, for public and private name resolution, and **Azure Load Balancer**, for spreading layer 4 traffic across healthy back-end instances. This lesson covers configuring both and diagnosing the usual problems.

## Name resolution options in a VNet

Every VNet uses **Azure-provided DNS** by default. VMs get the virtual IP **168.63.129.16** as their DNS server, which resolves public names and gives basic resolution of VM host names within the same VNet. For anything more, you have three options that often combine:

| Option | Use it for |
|---|---|
| Azure DNS public zones | Hosting your internet-facing domain (contoso.com) on Azure name servers. |
| Azure Private DNS zones | Private names (corp.contoso.com, privatelink zones) resolvable from linked VNets. |
| Custom DNS servers on the VNet | Domain controllers or third-party DNS. Set under VNet > DNS servers; VMs pick it up after a restart or DHCP renewal. |

**Azure DNS Private Resolver** adds inbound endpoints (so on-premises DNS can forward queries into Azure private zones) and outbound endpoints with forwarding rulesets (so Azure VMs can resolve on-premises names) without running DNS VMs.

## Azure DNS public zones

A public DNS zone holds the records for a domain. Azure DNS does not sell domains: you buy the domain at a registrar and then **delegate** it by changing the registrar's NS records to the four Azure name servers shown on the zone.

```bash
az network dns zone create -g rg-dns -n contoso.com
az network dns zone show -g rg-dns -n contoso.com --query nameServers
# Example output (values differ per zone)
# [ "ns1-03.azure-dns.com.", "ns2-03.azure-dns.net.",
#   "ns3-03.azure-dns.org.", "ns4-03.azure-dns.info." ]

az network dns record-set a add-record -g rg-dns -z contoso.com \
  -n www -a 203.0.113.25
az network dns record-set cname set-record -g rg-dns -z contoso.com \
  -n shop -c contoso-shop.azurewebsites.net
```

Verify delegation from a client:

```text
> nslookup -type=NS contoso.com
contoso.com  nameserver = ns1-03.azure-dns.com
...
```

Key concepts:

- **Record sets**: records of the same name and type are grouped, sharing one TTL. A record set can hold several A records for basic round-robin.
- Supported types include A, AAAA, CNAME, MX, NS, PTR, SOA, SRV, TXT and CAA.
- **Child zones**: to delegate `dev.contoso.com` to another team, create it as its own zone and add an NS record set named `dev` in the parent zone that points to the child zone's name servers.
- **Alias records**: an A, AAAA or CNAME record set that points to an Azure resource (public IP, Traffic Manager profile, Azure Front Door, or another record set) instead of a fixed value. If the resource's IP changes, the record follows it, and if the resource is deleted the record goes empty instead of dangling. Alias records also let you point the **zone apex** (contoso.com itself) at a Traffic Manager or Front Door endpoint, which a CNAME cannot do.
- Protect important zones with a **CanNotDelete resource lock**.

## Azure Private DNS zones

A private DNS zone is visible only to VNets you **link** to it.

- **Virtual network link**: grants resolution of the zone to that VNet. A zone can be linked to many VNets, including VNets in other regions and subscriptions.
- **Autoregistration**: when enabled on a link, VMs in that VNet automatically get A records in the zone, created when the VM is created and removed when it is deleted. A VNet can have autoregistration enabled with **only one** private zone, though it can link to many zones for resolution.
- Peering does **not** share private DNS zone links; each VNet needs its own link.

```bash
az network private-dns zone create -g rg-dns -n corp.contoso.com
az network private-dns link vnet create -g rg-dns -z corp.contoso.com \
  -n link-hub --virtual-network vnet-hub --registration-enabled true
az network private-dns link vnet create -g rg-dns -z corp.contoso.com \
  -n link-spoke1 --virtual-network vnet-spoke1 --registration-enabled false
```

```powershell
New-AzPrivateDnsRecordSet -ZoneName corp.contoso.com -ResourceGroupName rg-dns `
  -Name sql01 -RecordType A -Ttl 3600 `
  -PrivateDnsRecords (New-AzPrivateDnsRecordConfig -IPv4Address 10.20.2.10)
```

## Azure Load Balancer

Azure Load Balancer is a **layer 4** (TCP/UDP) load balancer. It does not inspect HTTP, terminate TLS or route by URL; for that use Application Gateway or Azure Front Door.

### Public versus internal

| Type | Frontend | Typical use |
|---|---|---|
| Public load balancer | Public IP | Spread internet traffic across web VMs; provide outbound SNAT for back ends. |
| Internal (private) load balancer | Private IP in a subnet | Spread traffic from inside the VNet, peered VNets or on-premises to app or database tiers. |

### SKUs

The **Standard** SKU is the one to deploy. Basic Load Balancer was retired in September 2025. There is also a **Gateway** SKU for chaining third-party network virtual appliances transparently. Standard Load Balancer:

- Supports large back-end pools (thousands of instances at the time of writing) made of any VMs or scale sets in a single VNet.
- Is **secure by default**: back-end VMs need an NSG that explicitly allows the inbound traffic, or nothing gets through.
- Supports availability zones (zone-redundant or zonal frontends).
- Supports **HA ports** on internal load balancers: one rule load-balances all ports and protocols, which is common for NVA pairs.
- Has an SLA, metrics and Insights.

### Components

| Component | Purpose |
|---|---|
| Frontend IP configuration | The public or private IP clients connect to. A load balancer can have several. |
| Backend pool | The VM NICs or IP addresses that receive traffic. NIC-based or IP-based pools. |
| Health probe | TCP, HTTP or HTTPS check against each back end. Unhealthy instances stop receiving new flows. |
| Load-balancing rule | Maps frontend IP + port + protocol to backend pool + port, with a probe. |
| Inbound NAT rule | Forwards a frontend port (or port range) to a specific VM, for example 50001 to VM1:3389. |
| Outbound rule | Configures SNAT for back-end outbound internet access (public LB only). |

**Distribution mode** (session persistence):

- **None** (default): hash on the 5-tuple (source IP, source port, destination IP, destination port, protocol). A new connection from the same client may land on a different VM.
- **Client IP** (2-tuple): same source and destination IP go to the same VM.
- **Client IP and protocol** (3-tuple).

**Floating IP** (direct server return) is needed for some SQL Server Always On listener configurations; the back end must be configured to accept traffic for the frontend IP.

### Building a public load balancer

```bash
az network public-ip create -g rg-web -n pip-lb --sku Standard
az network lb create -g rg-web -n lb-web --sku Standard \
  --public-ip-address pip-lb --frontend-ip-name fe-web --backend-pool-name be-web
az network lb probe create -g rg-web --lb-name lb-web -n probe-http \
  --protocol Http --port 80 --path /health
az network lb rule create -g rg-web --lb-name lb-web -n rule-http \
  --protocol Tcp --frontend-port 80 --backend-port 80 \
  --frontend-ip-name fe-web --backend-pool-name be-web --probe-name probe-http \
  --disable-outbound-snat true
az network nic ip-config address-pool add -g rg-web --nic-name web01-nic \
  --ip-config-name ipconfig1 --lb-name lb-web --address-pool be-web
```

An internal load balancer is the same except you give `--vnet-name` and `--subnet` (and optionally `--private-ip-address`) instead of a public IP.

A short Bicep fragment for a probe and rule shows the same relationships:

```bicep
probes: [ { name: 'probe-http', properties: { protocol: 'Http', port: 80, requestPath: '/health', intervalInSeconds: 5 } } ]
loadBalancingRules: [ {
  name: 'rule-http'
  properties: {
    protocol: 'Tcp'
    frontendPort: 80
    backendPort: 80
    frontendIPConfiguration: { id: resourceId('Microsoft.Network/loadBalancers/frontendIPConfigurations', 'lb-web', 'fe-web') }
    backendAddressPool: { id: resourceId('Microsoft.Network/loadBalancers/backendAddressPools', 'lb-web', 'be-web') }
    probe: { id: resourceId('Microsoft.Network/loadBalancers/probes', 'lb-web', 'probe-http') }
  }
} ]
```

## Troubleshooting load balancing

Start with the **Insights** blade on the load balancer (functional dependency view plus metrics) and these metrics:

| Metric | What it tells you |
|---|---|
| **Health probe status** | Percentage of successful probes per back-end instance. 0 means the instance is marked down. |
| **Data path availability** | Whether the frontend is reachable through the platform. If this is healthy but probes fail, the problem is on the back end. |
| **SNAT connection count / Used SNAT ports** | Outbound port use; high values or failed SNAT connections point to SNAT exhaustion. |
| Byte and packet count | Whether traffic is arriving at all. |

Common problems and fixes:

1. **All back ends unhealthy.** The probe port or path is wrong, the app is not listening, the guest firewall blocks the probe, or an NSG blocks it. Probes come from **168.63.129.16**; the NSG must not deny the `AzureLoadBalancer` service tag (the default rule allows it, but a custom deny-all at a lower number than 65001 will break probes).
2. **Clients cannot connect, probes healthy.** With a Standard load balancer, the back-end NSG must allow the client traffic itself (for example Internet on TCP 80). Secure by default means no implicit allow.
3. **A back-end VM calls the internal load balancer frontend and times out.** This happens when the flow is sent back to the same VM that originated it. Azure Load Balancer does not support this hairpin path; call the service directly or use a separate tier or proxy.
4. **Intermittent outbound failures.** SNAT port exhaustion. Use a NAT gateway for outbound traffic, add frontend IPs to the outbound rule, or reuse connections.
5. **Traffic is not spread evenly.** Distribution mode Client IP sends one busy client to one VM; also, existing long-lived connections stay where they are.
6. **VM not receiving traffic at all.** Check that its NIC is actually in the backend pool and that the VM is in the same VNet as the pool.

For DNS issues, test from a VM in the VNet with `nslookup` or `Resolve-DnsName`; confirm the private zone is linked to that VNet, that the VNet's DNS server setting is what you expect, and that the record exists.

## Exam tips

- Azure DNS hosts zones but is not a registrar; delegation means updating NS records at the registrar (or in the parent zone for a child zone).
- Use an **alias record** to point the zone apex at Azure resources and to avoid dangling records.
- Private DNS autoregistration: **one** registration zone per VNet, many resolution links. Peering does not share zone links.
- Load Balancer is layer 4; URL routing or TLS offload means Application Gateway or Front Door.
- Standard Load Balancer is **secure by default**: an NSG must allow inbound client traffic to the back ends.
- Unhealthy probes plus healthy data path availability means look at the back-end VMs, their NSGs and their listening ports.
