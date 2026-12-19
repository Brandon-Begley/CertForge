Most campus outages trace back to the links between devices: a trunk that silently drops a VLAN, an EtherChannel with one member suspended, or an SVI that stays down. This lesson covers how to configure and verify the four building blocks of switch-to-switch and switch-to-router connectivity on Cisco IOS XE: physical interfaces in Layer 2 or Layer 3 mode, 802.1Q trunks, LACP EtherChannels, and switch virtual interfaces.

## Layer 2 and Layer 3 physical interfaces

On a Catalyst switch, every port starts as a **switchport** (Layer 2). On a router, every port is a **routed** (Layer 3) interface. A multilayer switch can convert a port to routed mode with `no switchport`.

```
! Layer 2 access port
SW1(config)# interface GigabitEthernet1/0/5
SW1(config-if)#  description PC-Finance-12
SW1(config-if)#  switchport mode access
SW1(config-if)#  switchport access vlan 10

! Layer 3 routed port toward a router
SW1(config)# interface GigabitEthernet1/0/48
SW1(config-if)#  description Uplink-to-R1
SW1(config-if)#  no switchport
SW1(config-if)#  ip address 10.0.0.2 255.255.255.252
SW1(config-if)#  no shutdown
```

A routed port has no VLAN, runs no spanning tree, and behaves like a router interface. Use it for point-to-point links between Layer 3 devices.

Physical settings must match on both ends:

- **Speed and duplex**: leave both sides on auto, or hard-code both. One side fixed at full duplex with the other on auto produces a **duplex mismatch**: the auto side falls back to half duplex, and you see late collisions on the half side and CRC or runt errors on the full side.
- **Description**: always label inter-switch links; it saves time later.

```
SW1# show interfaces status
Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/5      PC-Finance-12      connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/24     Trunk-to-SW2       connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi1/0/48     Uplink-to-R1       connected    routed     a-full a-1000 10/100/1000BaseTX
```

The `a-` prefix means the value was autonegotiated. `err-disabled` in the Status column means a feature such as port security or BPDU guard shut the port.

## 802.1Q trunks

A trunk carries many VLANs over one link by inserting a 4-byte **802.1Q tag** that holds the VLAN ID. Frames in the **native VLAN** are sent untagged.

```
SW1(config)# interface GigabitEthernet1/0/24
SW1(config-if)#  description Trunk-to-SW2
SW1(config-if)#  switchport mode trunk
SW1(config-if)#  switchport trunk native vlan 99
SW1(config-if)#  switchport trunk allowed vlan 10,20,30,99
SW1(config-if)#  switchport nonegotiate
```

Notes:

- Current Catalyst 9000 switches support only 802.1Q, so `switchport trunk encapsulation dot1q` is not needed. Older platforms that also supported ISL require it before `switchport mode trunk`.
- **DTP** (Dynamic Trunking Protocol) can negotiate trunks. `dynamic auto` on both ends never forms a trunk; `dynamic desirable` with `auto`, `desirable` or `trunk` does. Best practice is to hard-code `switchport mode trunk` and disable DTP with `switchport nonegotiate`.
- `switchport trunk allowed vlan 10,20` **replaces** the list. To add a VLAN use `switchport trunk allowed vlan add 30`. Forgetting `add` is a classic way to cut off every other VLAN.
- The **native VLAN must match** on both ends. A mismatch merges two VLANs and CDP logs a warning such as:

```
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet1/0/24 (99), with SW2 GigabitEthernet1/0/24 (1).
```

### Verifying a trunk

```
SW1# show interfaces trunk
Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/24    on               802.1q         trunking      99

Port        Vlans allowed on trunk
Gi1/0/24    10,20,30,99

Port        Vlans allowed and active in management domain
Gi1/0/24    10,20,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/24    10,20,99
```

Read the sections in order. VLAN 30 is allowed but not "active in management domain", which means VLAN 30 does not exist in this switch's VLAN database. Create it with `vlan 30`.

### Trunk to a router: router on a stick

A router uses one subinterface per VLAN:

```
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)#  no shutdown
R1(config)# interface GigabitEthernet0/0/1.10
R1(config-subif)#  encapsulation dot1Q 10
R1(config-subif)#  ip address 10.10.10.1 255.255.255.0
R1(config)# interface GigabitEthernet0/0/1.99
R1(config-subif)#  encapsulation dot1Q 99 native
R1(config-subif)#  ip address 10.99.99.1 255.255.255.0
```

The switch port facing the router is a normal trunk. The subinterface number is only a label; the `encapsulation dot1Q` VLAN ID is what matters. The physical interface must be up.

## EtherChannel with LACP

EtherChannel bundles two to eight physical links into one logical **port-channel**. Spanning tree sees a single link, so all members forward, and traffic is load balanced per flow.

| Protocol | Modes | Forms a channel when |
|---|---|---|
| LACP (IEEE 802.3ad / 802.1AX) | `active`, `passive` | At least one side is `active` |
| PAgP (Cisco) | `desirable`, `auto` | At least one side is `desirable` |
| Static | `on` | Both sides `on`; no negotiation |

`passive` with `passive` never forms. `on` with `active` does not form either, because `on` sends no LACP frames.

### Layer 2 EtherChannel

```
SW1(config)# interface range GigabitEthernet1/0/1 - 2
SW1(config-if-range)#  switchport mode trunk
SW1(config-if-range)#  channel-group 1 mode active
SW1(config)# interface Port-channel1
SW1(config-if)#  switchport trunk allowed vlan 10,20,99
```

### Layer 3 EtherChannel

```
SW1(config)# interface range GigabitEthernet1/0/3 - 4
SW1(config-if-range)#  no switchport
SW1(config-if-range)#  channel-group 2 mode active
SW1(config)# interface Port-channel2
SW1(config-if)#  ip address 10.0.1.1 255.255.255.252
```

Apply `no switchport` to the members **before** `channel-group`, so the port-channel is created as a Layer 3 interface. The IP address goes on the port-channel, not on the members.

Members must agree on speed, duplex, switchport mode, access VLAN or allowed VLANs, and native VLAN. A member that differs is **suspended**.

```
SW1# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator
...
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP        Gi1/0/1(P)      Gi1/0/2(s)
2      Po2(RU)         LACP        Gi1/0/3(P)      Gi1/0/4(P)
```

Po1 is a Layer 2 channel in use, but Gi1/0/2 is suspended; compare its configuration with Gi1/0/1. Po2 is a Layer 3 channel with both members bundled. A member flagged `(I)` is stand-alone, usually because the far end is not running LACP. `show lacp neighbor` confirms what the partner is sending.

## Switch virtual interfaces

An SVI is a logical Layer 3 interface for a VLAN. It serves as the default gateway for hosts in that VLAN, or as a management address on a Layer 2 switch.

```
SW1(config)# ip routing
SW1(config)# vlan 10
SW1(config-vlan)#  name USERS
SW1(config)# interface Vlan10
SW1(config-if)#  ip address 10.10.10.1 255.255.255.0
SW1(config-if)#  no shutdown
```

`ip routing` is required for the switch to route between SVIs. An SVI is **up/up** only when:

1. The VLAN exists in the VLAN database and is active.
2. The SVI is not administratively shut down.
3. At least one Layer 2 port in that VLAN is up and forwarding (access port or trunk carrying the VLAN). This behaviour is called **autostate**.

```
SW1# show ip interface brief | include Vlan
Vlan1                  unassigned      YES unset  administratively down down
Vlan10                 10.10.10.1      YES manual up                    up
Vlan20                 10.20.20.1      YES manual up                    down
```

Vlan20 is enabled but down: check `show vlan brief` for VLAN 20 and make sure some port in VLAN 20 is connected.

## Exam tips

- `switchport trunk allowed vlan X` overwrites the list; use `add` to append.
- Two `dynamic auto` ports, two LACP `passive` ports, or `on` facing `active` all fail to form a trunk or channel.
- For a Layer 3 EtherChannel, configure `no switchport` on the members first and put the IP address on the port-channel.
- "Allowed" but not "active in management domain" in `show interfaces trunk` means the VLAN is not created.
- An SVI shows up/down when no active port carries its VLAN, even if the IP configuration is perfect.
- Native VLAN mismatches are logged by CDP and cause traffic to leak between VLANs.
