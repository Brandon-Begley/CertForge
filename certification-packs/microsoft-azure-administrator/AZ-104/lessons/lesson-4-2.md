Putting a workload in a virtual network is only the start. You also decide which traffic may reach it, how administrators sign in to it, and how it talks to PaaS services such as Azure Storage and Azure SQL Database without crossing the public internet. This lesson covers network security groups (NSGs), application security groups (ASGs), how to read effective rules, Azure Bastion, service endpoints and private endpoints.

## Network security groups

An NSG is a list of stateful allow and deny rules filtered on the 5-tuple: source, source port, destination, destination port and protocol. "Stateful" means that if a rule allows an inbound connection, the return traffic is allowed automatically; you do not write a matching outbound rule.

Each rule has:

| Field | Notes |
|---|---|
| Priority | 100 to 4096. **Lower number wins.** Processing stops at the first match. |
| Source / destination | IP address or CIDR, a **service tag** (for example `Internet`, `VirtualNetwork`, `AzureLoadBalancer`, `Storage.WestEurope`, `Sql`), or an **application security group**. |
| Ports and protocol | Single port, range, list, or `*`; TCP, UDP, ICMP or Any. |
| Action | Allow or Deny. |
| Direction | Inbound or Outbound. |

Every NSG contains default rules you cannot delete, only override with a lower-numbered rule:

| Direction | Priority | Name | Effect |
|---|---|---|---|
| Inbound | 65000 | AllowVnetInBound | Allow from `VirtualNetwork` (includes peered VNets and connected on-premises ranges) |
| Inbound | 65001 | AllowAzureLoadBalancerInBound | Allow from `AzureLoadBalancer` (health probes) |
| Inbound | 65500 | DenyAllInBound | Deny everything else |
| Outbound | 65000 | AllowVnetOutBound | Allow to `VirtualNetwork` |
| Outbound | 65001 | AllowInternetOutBound | Allow to `Internet` |
| Outbound | 65500 | DenyAllOutBound | Deny everything else |

### Where NSGs apply

You can associate an NSG with a **subnet**, a **network interface**, or both. An NSG must be in the same region as the resource it is associated with. When both levels exist, traffic must be allowed by both:

- **Inbound:** the subnet NSG is evaluated first, then the NIC NSG.
- **Outbound:** the NIC NSG is evaluated first, then the subnet NSG.

If either one denies, the traffic is dropped. A good default is to associate NSGs at the subnet level and use NIC-level NSGs only for exceptions, which keeps rules in one place.

```bash
az network nsg create -g rg-net -n nsg-web
az network nsg rule create -g rg-net --nsg-name nsg-web -n allow-https \
  --priority 200 --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes Internet --destination-port-ranges 443
az network vnet subnet update -g rg-net --vnet-name vnet-spoke1 \
  -n snet-web --network-security-group nsg-web
```

```powershell
$nsg = Get-AzNetworkSecurityGroup -Name nsg-web -ResourceGroupName rg-net
$nsg | Add-AzNetworkSecurityRuleConfig -Name deny-rdp -Priority 150 `
  -Direction Inbound -Access Deny -Protocol Tcp -SourceAddressPrefix '*' `
  -SourcePortRange '*' -DestinationAddressPrefix '*' -DestinationPortRange 3389 |
  Set-AzNetworkSecurityGroup
```

### Application security groups

IP-based rules get messy when VMs scale in and out. An **application security group** is a label you attach to NICs, such as `asg-web` or `asg-db`. NSG rules can then use ASGs as source or destination:

> Allow TCP 1433 from `asg-web` to `asg-db`, priority 300.

When you add a new web VM, you attach its NIC to `asg-web` and it gets the right access without editing any rule. Constraints to remember:

- All NICs in an ASG must be in the **same virtual network**, and when a rule uses an ASG for both source and destination, both ASGs must be in the same VNet.
- ASGs are a grouping construct only; they have no rules of their own. Rules live in NSGs.

```bash
az network asg create -g rg-net -n asg-web
az network nic ip-config update -g rg-net --nic-name web01-nic -n ipconfig1 \
  --application-security-groups asg-web
az network nsg rule create -g rg-net --nsg-name nsg-db -n web-to-sql \
  --priority 300 --access Allow --protocol Tcp --direction Inbound \
  --source-asgs asg-web --destination-asgs asg-db --destination-port-ranges 1433
```

## Evaluating effective security rules

When a VM's NIC and subnet both have NSGs, it is hard to predict the result by reading each NSG. Azure combines them for you:

- **Effective security rules** (VM > Networking, or NIC > Effective security rules, or `az network nic list-effective-nsg`) shows every rule that applies to the NIC from both NSGs, with service tags expanded to their prefixes. The VM must be running.
- **IP flow verify** (Network Watcher) tests one specific flow, for example "inbound TCP from 203.0.113.10 to 10.20.1.4:22", and returns Allow or Deny plus the name of the rule that decided it.
- **NSG diagnostics** (Network Watcher) evaluates a flow against all NSGs in the path and shows which ones allow or deny it; it can also suggest a rule.

Worked example. Subnet NSG has rule 300 "Allow TCP 3389 from 10.0.0.0/8". NIC NSG has only default rules. An admin at 10.1.5.20 cannot RDP to the VM over a peered VNet. Inbound evaluation: the subnet NSG allows 3389 at priority 300; the NIC NSG has no custom rule, but its default **AllowVnetInBound** (65000) covers peered address space, so it allows. Result: allowed, so look elsewhere (guest firewall, routing). If instead the admin came from the internet, the subnet NSG rule would not match, and **DenyAllInBound** would drop it at the subnet level before the NIC NSG is even considered.

## Azure Bastion

Azure Bastion gives browser-based (and optionally native client) RDP and SSH to VMs over TLS 443, so VMs do not need public IPs and you do not open 3389 or 22 to the internet.

| SKU | Highlights |
|---|---|
| Developer | Free, shared infrastructure, connects to one VM at a time in the same VNet, no dedicated subnet. Limited regions; for dev/test. |
| Basic | Dedicated deployment, fixed two instances, portal-based RDP/SSH, works with VMs in peered VNets. |
| Standard | Adds host scaling (more instances), **native client** support (`az network bastion rdp/ssh`), file transfer, IP-based connection, custom ports, shareable links. |
| Premium | Adds session recording and private-only deployment (no public IP). |

Requirements for Basic and above:

- A subnet named exactly **AzureBastionSubnet**, at least **/26**.
- A Standard SKU public IP (except private-only Premium deployments).
- If you put an NSG on AzureBastionSubnet, it must allow inbound 443 from the Internet and from `GatewayManager`, and the outbound rules Bastion needs (to target VMs on 3389/22, to `AzureCloud` on 443, and others in Microsoft's documented list).
- Target VM NSGs must allow RDP/SSH from the Bastion subnet range (or from `VirtualNetwork`, which the default rule already does).

```bash
az network vnet subnet create -g rg-net --vnet-name vnet-hub \
  -n AzureBastionSubnet --address-prefixes 10.10.250.0/26
az network public-ip create -g rg-net -n pip-bastion --sku Standard
az network bastion create -g rg-net -n bas-hub --vnet-name vnet-hub \
  --public-ip-address pip-bastion --sku Standard --enable-tunneling true

# Native client SSH through Bastion (Standard or Premium)
az network bastion ssh -n bas-hub -g rg-net --target-resource-id $vmId \
  --auth-type AAD
```

Users need at least Reader on the VM, its NIC and the Bastion resource to connect. Signing in to the VM itself is separate (local account, or Microsoft Entra ID login for VMs with the right extension and role).

## Service endpoints

A **service endpoint** extends the subnet's identity to an Azure PaaS service. You enable it on a subnet per service (for example `Microsoft.Storage`, `Microsoft.Sql`, `Microsoft.KeyVault`). Traffic from that subnet to the service then travels the Azure backbone and arrives with the subnet's private source identity, so the service's firewall can say "allow only this subnet."

Two steps, both required:

1. Enable the endpoint on the subnet.
2. Add a virtual network rule on the PaaS resource's firewall.

```bash
az network vnet subnet update -g rg-net --vnet-name vnet-spoke1 -n snet-app \
  --service-endpoints Microsoft.Storage
az storage account network-rule add -g rg-data --account-name stcontosodata \
  --vnet-name vnet-spoke1 --subnet snet-app
az storage account update -g rg-data -n stcontosodata --default-action Deny
```

Characteristics:

- The service still uses its **public endpoint and public IP**. DNS does not change.
- Free; no extra resource.
- Works only for traffic originating in the enabled subnet. It does **not** extend to on-premises clients or to peered VNets that have not enabled it.
- **Service endpoint policies** (for Storage) can restrict the subnet to specific storage accounts, reducing data exfiltration risk.

## Private endpoints

A **private endpoint** is a network interface in your subnet with a private IP that maps to one specific PaaS resource (one storage account sub-resource such as `blob`, one SQL server, one key vault) through **Azure Private Link**.

- Clients reach the service on a private IP from the VNet, from **peered VNets**, and from **on-premises** over VPN or ExpressRoute.
- You can then **disable public network access** on the resource entirely.
- It is resource-specific, which limits data exfiltration: the endpoint cannot be used to reach someone else's storage account.
- It is billed per endpoint and data processed.

DNS is the part people get wrong. The client must resolve the normal name (`stcontosodata.blob.core.windows.net`) to the private IP. Azure handles this with a CNAME to `stcontosodata.privatelink.blob.core.windows.net` and a **private DNS zone** `privatelink.blob.core.windows.net` that holds the A record. Link that zone to every VNet whose clients need it. On-premises clients need a conditional forwarder to an Azure DNS Private Resolver inbound endpoint (or a DNS forwarder VM) in Azure.

```bash
az network private-endpoint create -g rg-net -n pe-st-blob \
  --vnet-name vnet-spoke1 --subnet snet-pe \
  --private-connection-resource-id $storageId --group-id blob \
  --connection-name st-blob-conn
az network private-dns zone create -g rg-net -n privatelink.blob.core.windows.net
az network private-dns link vnet create -g rg-net \
  --zone-name privatelink.blob.core.windows.net -n link-spoke1 \
  --virtual-network vnet-spoke1 --registration-enabled false
az network private-endpoint dns-zone-group create -g rg-net \
  --endpoint-name pe-st-blob -n default \
  --private-dns-zone privatelink.blob.core.windows.net --zone-name blob
```

By default, NSGs and UDRs are not applied to private endpoint traffic. You can turn on **private endpoint network policies** on the subnet if you need NSG filtering or UDR routing for it.

### Service endpoint or private endpoint?

| Need | Choose |
|---|---|
| Quick, free lock-down of a PaaS resource to one VNet subnet | Service endpoint |
| Access from on-premises or peered VNets over private IP | Private endpoint |
| Disable the public endpoint completely | Private endpoint |
| Prevent exfiltration to other tenants' resources | Private endpoint (or service endpoint policy for Storage) |
| No DNS changes | Service endpoint |

## Exam tips

- NSG priority: **lowest number wins**, and evaluation stops at the first match. Default rules sit at 65000 and above.
- Inbound: subnet NSG then NIC NSG. Outbound: NIC NSG then subnet NSG. Both must allow.
- ASG members must be NICs in the **same VNet**. Use ASGs when the question says VMs are added or removed often.
- Bastion needs **AzureBastionSubnet** of at least **/26**; native client and shareable links require **Standard** or higher.
- Service endpoints keep the public endpoint and do not help on-premises clients; private endpoints give a private IP reachable from on-premises but need **private DNS** to work.
- If a private endpoint "does not work", check whether the name still resolves to a public IP.
