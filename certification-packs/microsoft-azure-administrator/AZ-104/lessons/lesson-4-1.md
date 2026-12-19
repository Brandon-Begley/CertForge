A virtual network (VNet) is the private network boundary for most Azure IaaS workloads. Virtual machines, internal load balancers, private endpoints and many PaaS integrations all sit in a VNet subnet. As an administrator you need to plan address space, carve subnets, connect VNets to each other with peering, give the right resources public IP addresses, steer traffic with route tables, and work out why two things cannot talk. This lesson covers each of those tasks with portal, Azure CLI and PowerShell examples.

## Virtual networks and subnets

A VNet belongs to one subscription and one region. It has one or more **address spaces** written in CIDR notation, and every subnet must fall inside one of those address spaces. Use private ranges (RFC 1918: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) and plan so that the ranges never overlap with on-premises networks or with other VNets you may want to peer later. Overlap is the most common reason a peering or VPN design fails.

Key facts about subnets:

| Fact | Detail |
|---|---|
| Reserved addresses | Azure reserves **5 addresses** in every subnet: the network address, the first three host addresses (default gateway and two for Azure DNS mapping) and the broadcast address. A /24 gives 251 usable IPs. |
| Smallest subnet | /29 for IPv4 (3 usable addresses). |
| Special subnet names | `GatewaySubnet` (VPN or ExpressRoute gateway), `AzureBastionSubnet`, `AzureFirewallSubnet`, `RouteServerSubnet`. Names must be exact. |
| Resizing | You can add address spaces to a VNet and resize a subnet only if no resources use addresses outside the new range. |
| Delegation | A subnet can be delegated to a service (for example Azure Container Apps environments or Azure NetApp Files) so the service can deploy into it. |

Creating a VNet with a subnet in the CLI:

```bash
az network vnet create \
  --resource-group rg-net \
  --name vnet-hub \
  --location eastus \
  --address-prefixes 10.10.0.0/16 \
  --subnet-name snet-shared \
  --subnet-prefixes 10.10.1.0/24

az network vnet subnet create \
  --resource-group rg-net --vnet-name vnet-hub \
  --name snet-app --address-prefixes 10.10.2.0/24
```

The same in PowerShell:

```powershell
$sub = New-AzVirtualNetworkSubnetConfig -Name snet-shared -AddressPrefix 10.10.1.0/24
New-AzVirtualNetwork -Name vnet-hub -ResourceGroupName rg-net -Location eastus `
  -AddressPrefix 10.10.0.0/16 -Subnet $sub
```

And in Bicep, which is how many teams keep network definitions under version control:

```bicep
resource vnet 'Microsoft.Network/virtualNetworks@2024-05-01' = {
  name: 'vnet-spoke1'
  location: resourceGroup().location
  properties: {
    addressSpace: { addressPrefixes: [ '10.20.0.0/16' ] }
    subnets: [
      { name: 'snet-web', properties: { addressPrefix: '10.20.1.0/24' } }
    ]
  }
}
```

### Outbound access from subnets

Historically, a VM with no public IP could still reach the internet through "default outbound access" using an IP address Microsoft chose. Microsoft has been retiring this behavior: the portal already creates **private subnets** (`defaultOutboundAccess` = false), and with the Microsoft.Network API versions released after March 31, 2026, new VNets created by any tool default to private subnets. Existing VNets, and deployments that pin older API versions, keep the old behavior. For predictable outbound internet access, attach a **NAT gateway** to the subnet, use a load balancer outbound rule, give the VM a public IP, or route through a firewall. Expect exam scenarios where "the VM cannot reach the internet" is solved by a NAT gateway.

## Virtual network peering

Peering connects two VNets so their resources communicate over the Microsoft backbone using private IPs, with low latency and no gateway in the path.

- **Regional peering** connects VNets in the same region; **global peering** connects VNets in different regions. Both work across subscriptions and even across Microsoft Entra tenants (with the right permissions in each).
- A peering has two halves: a link from A to B and a link from B to A. The portal creates both in one step; CLI and PowerShell create one side at a time. Status shows **Initiated** until the second side exists, then **Connected**.
- Address spaces must not overlap.
- **Peering is not transitive.** If spoke1 peers with hub and spoke2 peers with hub, spoke1 cannot reach spoke2 through the hub unless you add a direct peering, or route traffic through a network virtual appliance (NVA) or Azure Firewall in the hub using user-defined routes (and allow forwarded traffic).

Important peering settings:

| Setting | Purpose |
|---|---|
| Allow access to remote virtual network | Default on. Turn off to block traffic while keeping the peering. |
| Allow forwarded traffic | Accept traffic that did not originate in the peered VNet (for example traffic forwarded by an NVA). |
| Allow gateway transit | Set on the hub side so spokes can use the hub's VPN/ExpressRoute gateway. |
| Use remote gateways | Set on the spoke side to use the hub's gateway. The spoke must not have its own gateway. |

```bash
az network vnet peering create -g rg-net --name hub-to-spoke1 \
  --vnet-name vnet-hub --remote-vnet vnet-spoke1 \
  --allow-vnet-access --allow-forwarded-traffic --allow-gateway-transit

az network vnet peering create -g rg-net --name spoke1-to-hub \
  --vnet-name vnet-spoke1 --remote-vnet vnet-hub \
  --allow-vnet-access --allow-forwarded-traffic --use-remote-gateways
```

If you add an address range to a peered VNet, the peering shows that the remote side needs a **sync**; run sync on the peering (portal or `az network vnet peering sync`) so the other VNet learns the new prefix.

## Public IP addresses

A public IP address is its own resource that you associate with a NIC, a load balancer frontend, a NAT gateway, a VPN gateway, Azure Bastion or Azure Firewall.

| Property | Options and notes |
|---|---|
| SKU | **Standard** is the current SKU. The Basic SKU was retired in September 2025; migrate any remaining Basic IPs. |
| Allocation | Standard public IPs are always **static**: the address is fixed until you delete the resource. |
| Security | Standard IPs are **secure by default**: inbound traffic is blocked unless an NSG allows it. |
| Zones | Zone-redundant (default in regions with zones), zonal (pinned to one zone), or no zone. Zone settings cannot be changed after creation. |
| IP version | IPv4 or IPv6. |
| Tier | Regional, or Global (used with a cross-region load balancer). |
| Routing preference | Microsoft network (default, traffic enters the Microsoft backbone close to the user) or Internet (uses ISP networks, cheaper egress). |
| DNS name label | Optional, gives a name like `myapp.eastus.cloudapp.azure.com`. |

A **public IP prefix** reserves a contiguous block of static public addresses, useful when partners need to allow-list a known range.

```bash
az network public-ip create -g rg-net -n pip-web01 \
  --sku Standard --allocation-method Static --zone 1 2 3 \
  --dns-name contoso-web01
az network nic ip-config update -g rg-net --nic-name web01-nic \
  -n ipconfig1 --public-ip-address pip-web01
```

To stop a VM from being reachable from the internet, dissociate (or delete) the public IP and use Azure Bastion for management instead.

## User-defined routes

Azure creates **system routes** for every subnet: routes to the VNet's own address space, to peered VNets, to on-premises prefixes learned through a gateway, and `0.0.0.0/0` to the internet. To override them, create a **route table** with **user-defined routes (UDRs)** and associate it with one or more subnets (a subnet can have only one route table; one route table can serve many subnets in the same region and subscription).

Next hop types for UDRs:

| Next hop type | Use |
|---|---|
| Virtual appliance | Send traffic to an NVA or Azure Firewall private IP. You specify the IP. |
| Virtual network gateway | Send traffic to the VPN gateway (for example forced tunneling to on-premises). |
| Virtual network | Keep traffic inside the VNet (override a broader route). |
| Internet | Send directly to the internet. |
| None | Drop the traffic. |

Route selection uses **longest prefix match** first. If a UDR, a BGP route and a system route have the same prefix, the order of preference is UDR, then BGP, then system.

A classic hub-and-spoke scenario: force all spoke outbound traffic through Azure Firewall in the hub.

```bash
az network route-table create -g rg-net -n rt-spoke1 \
  --disable-bgp-route-propagation true
az network route-table route create -g rg-net --route-table-name rt-spoke1 \
  -n default-to-fw --address-prefix 0.0.0.0/0 \
  --next-hop-type VirtualAppliance --next-hop-ip-address 10.10.3.4
az network vnet subnet update -g rg-net --vnet-name vnet-spoke1 \
  -n snet-web --route-table rt-spoke1
```

When the next hop is a VM acting as an NVA, enable **IP forwarding** on that VM's NIC (and inside the guest OS). Without it, Azure drops packets that are not addressed to the NIC. Turning off **gateway route propagation** on the route table prevents on-premises routes learned through BGP from bypassing the firewall.

## Troubleshooting network connectivity

Work from the bottom up: is there a route, is it allowed, is anything listening? Azure gives you tools for each question, most of them in **Azure Network Watcher** (enabled automatically per region in a resource group named `NetworkWatcherRG`).

| Question | Tool |
|---|---|
| Which route will a packet from this NIC actually use? | **Effective routes** on the NIC, or Network Watcher **Next hop** |
| Is the traffic allowed or denied, and by which rule? | **IP flow verify**, **NSG diagnostics**, **Effective security rules** |
| Can a VM reach a destination end to end on a port? | **Connection troubleshoot** |
| What does the traffic look like on the wire? | **Packet capture** |
| What flowed over time? | **Virtual network flow logs** plus traffic analytics |
| What is connected to what? | **Topology** view |

Examples:

```bash
# Which next hop does traffic from web01 to 8.8.8.8 use?
az network watcher show-next-hop -g rg-net --vm web01 \
  --source-ip 10.20.1.4 --dest-ip 8.8.8.8

# Is inbound TCP 443 from the internet allowed to web01?
az network watcher test-ip-flow -g rg-net --vm web01 --direction Inbound \
  --protocol TCP --local 10.20.1.4:443 --remote 203.0.113.10:50000

# Show effective routes on a NIC
az network nic show-effective-route-table -g rg-net -n web01-nic -o table
```

```powershell
Test-AzNetworkWatcherConnectivity -NetworkWatcher $nw `
  -SourceId $vm.Id -DestinationAddress 10.30.1.5 -DestinationPort 1433
```

Common causes of "it cannot connect", in rough order of frequency:

1. An NSG on the subnet or the NIC denies the traffic (see lesson 4.2).
2. A UDR sends the traffic to an NVA that is down, misconfigured or missing IP forwarding.
3. The VNets are not peered, the peering is in **Initiated** state, or the scenario assumes transitive peering.
4. Overlapping address spaces.
5. The guest OS firewall blocks the port, or the service is not listening.
6. DNS resolves the name to the wrong address (for example a public IP instead of a private endpoint).

Note that effective routes and effective security rules are visible only when the VM is running, because they come from the NIC's applied configuration.

## Exam tips

- Peering is **not transitive**. Spoke-to-spoke traffic needs a direct peering or a UDR through a hub NVA/firewall with forwarded traffic allowed.
- Gateway transit: **Allow gateway transit** on the hub, **Use remote gateways** on the spoke, and the spoke cannot have its own gateway.
- Azure reserves **5 IPs per subnet**; a /29 is the smallest IPv4 subnet. Watch questions that ask how many VMs fit.
- Standard public IPs are static, secure by default and zone-configurable at creation only. Basic SKU public IPs are retired.
- For a UDR pointing to a VM-based NVA, remember **IP forwarding** on the NIC. Use **Next hop** or **effective routes** to prove which route wins.
- Pick the right Network Watcher tool: IP flow verify for allow/deny on one 5-tuple, Next hop for routing, Connection troubleshoot for end-to-end reachability.
