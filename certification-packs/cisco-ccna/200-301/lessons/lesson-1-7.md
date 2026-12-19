DHCP is the service users notice only when it breaks. A client that cannot get a lease falls back to a link-local address and can reach nothing. Cisco IOS XE routers and Layer 3 switches can act as a DHCPv4 server, as a relay agent that forwards requests to a central server, and as a DHCP client on an interface. This lesson shows how each role works, what the configuration looks like, and how to find the usual faults from command output.

## How a DHCPv4 lease is obtained

The exchange is often remembered as **DORA**:

| Step | Message | Source to destination | Transport |
|---|---|---|---|
| 1 | Discover | Client 0.0.0.0 to 255.255.255.255 | UDP 68 to 67 |
| 2 | Offer | Server to client (broadcast or unicast) | UDP 67 to 68 |
| 3 | Request | Client broadcast, naming the chosen server | UDP 68 to 67 |
| 4 | Acknowledge | Server to client | UDP 67 to 68 |

The client renews at 50 percent of the lease (T1) by unicasting to the server, and rebinds by broadcast at 87.5 percent (T2) if the server did not answer. A **DHCPNAK** tells the client its requested address is not valid, and a **DHCPDECLINE** tells the server the offered address is already in use.

Because Discover and Request are broadcasts, they never cross a router on their own. That is why the relay agent exists.

## IOS XE as a DHCP server

```
R1(config)# ip dhcp excluded-address 10.10.10.1 10.10.10.20
R1(config)# ip dhcp pool USERS-V10
R1(dhcp-config)#  network 10.10.10.0 255.255.255.0
R1(dhcp-config)#  default-router 10.10.10.1
R1(dhcp-config)#  dns-server 10.1.1.53 10.1.1.54
R1(dhcp-config)#  domain-name corp.example.com
R1(dhcp-config)#  lease 1 12
```

- `ip dhcp excluded-address` is global and keeps static addresses (gateway, printers, servers) out of the pool. Configure it before clients start requesting.
- `network` defines the subnet the pool hands out. The server chooses the pool by matching the incoming interface address, or for relayed requests, the **giaddr** field.
- `default-router` and `dns-server` become options 3 and 6. Forgetting `default-router` gives clients an address but no gateway.
- `lease` is days, hours, minutes; the default is one day.
- The DHCP service is on by default. If someone entered `no service dhcp`, the router will neither serve nor relay.

### Verifying the server

```
R1# show ip dhcp pool USERS-V10
Pool USERS-V10 :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 234
 Excluded addresses             : 20
 Pending event                  : none
 1 subnet is currently in the pool :
 Current index        IP address range                    Leased/Excluded/Total
 0.0.0.0              10.10.10.1       - 10.10.10.254      234   / 20    / 254
```

A current index of `0.0.0.0` with leased plus excluded equal to the total means the pool is **exhausted**.

```
R1# show ip dhcp binding
Bindings from all pools not associated with VRF:
IP address      Client-ID/              Lease expiration        Type       State      Interface
                Hardware address/
                User name
10.10.10.21     0100.5056.a1b2.c3       Dec 20 2026 09:14 AM    Automatic  Active     Vlan10
10.10.10.22     0100.5056.a1b2.d4       Dec 20 2026 09:20 AM    Automatic  Active     Vlan10

R1# show ip dhcp conflict
IP address        Detection method   Detection time          VRF
10.10.10.25       Ping               Dec 19 2026 08:02 AM
```

Before offering an address, IOS pings it. If something answers, the address is moved to the conflict table and not offered. Many conflicts usually mean static devices are inside the pool and an exclusion is missing. Clear them with `clear ip dhcp conflict *` after fixing the cause.

`show ip dhcp server statistics` shows counts of each message type. Many Discovers and no Requests suggest that the Offers are not reaching the client.

## IOS XE as a relay agent

When the server is on another subnet, configure the relay on the **interface that receives the client broadcasts**, which is the client's default gateway:

```
SW1(config)# interface Vlan10
SW1(config-if)#  ip address 10.10.10.1 255.255.255.0
SW1(config-if)#  ip helper-address 10.1.1.10
```

The relay:

1. Receives the client's broadcast on VLAN 10.
2. Sets **giaddr** to its own interface address, 10.10.10.1.
3. Unicasts the request to 10.1.1.10.
4. Receives the server's reply and forwards it to the client on VLAN 10.

The server uses giaddr to select a pool for 10.10.10.0/24, so the server needs a pool for that subnet and a route back to 10.10.10.1. `ip helper-address` also forwards several other UDP broadcasts by default (TFTP, DNS, NetBIOS, TACACS and others), which is worth knowing but rarely matters for DHCP faults.

## IOS XE as a DHCP client

```
R2(config)# interface GigabitEthernet0/0/0
R2(config-if)#  ip address dhcp
R2(config-if)#  no shutdown

R2# show dhcp lease
Temp IP addr: 203.0.113.45  for peer on Interface: GigabitEthernet0/0/0
Temp  sub net mask: 255.255.255.0
   DHCP Lease server: 203.0.113.1, state: 5 Bound
   DHCP transaction id: 1A2F
   Lease: 86400 secs,  Renewal: 43200 secs,  Rebind: 75600 secs
Temp default-gateway addr: 203.0.113.1
```

This is typical on an internet-facing interface. The router installs a default route toward the learned gateway with an administrative distance of 254, so any static default route you configure takes precedence.

## Troubleshooting checklist

| Symptom | Check | Typical fix |
|---|---|---|
| Clients on a remote VLAN get 169.254.x.x | Is `ip helper-address` on the client-facing SVI or subinterface? | Add the helper on the right interface, not on the uplink toward the server |
| Clients get an address from the wrong subnet | Pool `network` statement and giaddr | Correct the pool network or the gateway interface address |
| Some clients get addresses, new ones do not | `show ip dhcp pool` | Pool exhausted; widen the subnet, shorten the lease, remove stale bindings |
| Duplicate IP complaints | `show ip dhcp conflict` | Exclude static addresses |
| Clients get an address but cannot leave the subnet | Pool options | Add `default-router` |
| Relay forwards but no reply | Route from server back to giaddr; ACL or firewall on UDP 67/68 | Add the return route; permit DHCP |
| Fails only after DHCP snooping was enabled | Uplink toward the server is untrusted; option 82 inserted by an access switch rejected by an IOS server | `ip dhcp snooping trust` on the uplink; `no ip dhcp snooping information option` on the access switch, or `ip dhcp relay information trusted` on the relay |
| Router neither serves nor relays | `show running-config \| include service dhcp` | `service dhcp` |

For live investigation, `debug ip dhcp server events` and `debug ip dhcp server packet` show each message the server processes. Use them briefly and with `terminal monitor` on a remote session.

## Exam tips

- `ip helper-address` goes on the interface where client broadcasts arrive, which is the clients' default gateway, not on the interface facing the server.
- The server picks a pool by matching giaddr (relayed) or the receiving interface (local). A missing or mismatched pool means no offer.
- `ip dhcp excluded-address` is a global command, not a pool command.
- A pool with no `default-router` still leases addresses; clients just have no gateway.
- Conflicts appear when a static device answers the server's ping; the address is removed from use until cleared.
- A DHCP-learned default route has AD 254, so a static default route overrides it.
