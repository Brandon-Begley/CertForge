Simple Network Management Protocol (SNMP) has been the standard way to monitor network devices for more than thirty years. Your monitoring system uses it to graph interface utilization, alert when a link goes down, and read CPU and memory levels on routers and switches. Newer methods such as model-driven telemetry are growing, but SNMP is still everywhere, and the CCNA expects you to explain how it works and how to configure it safely.

## SNMP components

| Component | Role |
|---|---|
| SNMP manager | The network management system (NMS), such as a monitoring server. It polls agents and receives notifications. |
| SNMP agent | Software running on the managed device (router, switch, AP, server) that answers the manager and sends notifications. |
| Managed device | The device being monitored. |
| MIB (Management Information Base) | A structured database of variables the agent exposes, such as interface counters or CPU load. |
| OID (Object Identifier) | A dotted numeric name for a single variable in the MIB tree, for example `1.3.6.1.2.1.1.5.0` for sysName. |

The MIB is organized as a tree. Standard MIBs (such as IF-MIB for interfaces) sit under `1.3.6.1.2.1` (mib-2), and vendor-specific MIBs sit under `1.3.6.1.4.1` (enterprises), with Cisco at `1.3.6.1.4.1.9`. A manager loads MIB files so it can translate numeric OIDs into readable names.

## How SNMP communicates

SNMP runs over UDP:

- **UDP 161** on the agent: the manager sends requests here.
- **UDP 162** on the manager: agents send traps and informs here.

Main message types:

| Message | Direction | Purpose |
|---|---|---|
| Get | Manager to agent | Read the value of one or more specific OIDs |
| GetNext | Manager to agent | Read the next OID in the tree (used to walk a table) |
| GetBulk (v2c and v3) | Manager to agent | Retrieve large amounts of data in one request |
| Set | Manager to agent | Change a value on the device (for example, shut an interface) |
| Response | Agent to manager | Reply to a Get, GetNext, GetBulk, or Set |
| Trap | Agent to manager | Unsolicited notification of an event; not acknowledged |
| Inform (v2c and v3) | Agent to manager | Notification that the manager acknowledges; resent if no acknowledgement arrives |

Two monitoring models come from this:

- **Polling:** the manager regularly asks agents for values (for example, every 5 minutes it reads `ifHCInOctets` to graph bandwidth).
- **Notifications:** the agent immediately reports an event, such as a link going down, with a trap or inform. Informs are more reliable because they are acknowledged, at the cost of a little more overhead.

## SNMP versions

| Version | Security | Notes |
|---|---|---|
| SNMPv1 | Community string in clear text | Original version, 32-bit counters only |
| SNMPv2c | Community string in clear text | Adds GetBulk, Inform, and 64-bit counters |
| SNMPv3 | Users with authentication and optional encryption | Recommended. Adds message integrity, authentication, and privacy |

A **community string** in v1 and v2c is effectively a shared password sent in plaintext. A read-only (RO) community allows Gets; a read-write (RW) community also allows Sets. Anyone who captures the traffic can read the string, which is why SNMPv3 is preferred.

SNMPv3 security levels:

| Level | Authentication | Encryption |
|---|---|---|
| noAuthNoPriv | Username match only | No |
| authNoPriv | Yes (HMAC with SHA, for example) | No |
| authPriv | Yes | Yes (AES, for example) |

`authPriv` is the level to use in production.

## Configuration on Cisco IOS XE

SNMPv2c (shown for recognition; restrict it with an ACL if you must use it):

```
R1(config)# ip access-list standard SNMP-MGRS
R1(config-std-nacl)# permit host 10.10.50.20
R1(config-std-nacl)# exit
R1(config)# snmp-server community N0tPubl1c RO SNMP-MGRS
R1(config)# snmp-server location HQ-Row3-Rack12
R1(config)# snmp-server contact noc@example.com
R1(config)# snmp-server host 10.10.50.20 version 2c N0tPubl1c
R1(config)# snmp-server enable traps
```

SNMPv3 with authentication and encryption:

```
R1(config)# snmp-server view NMS-VIEW iso included
R1(config)# snmp-server group NMS-GROUP v3 priv read NMS-VIEW access SNMP-MGRS
R1(config)# snmp-server user nmsuser NMS-GROUP v3 auth sha Auth-Pass-123 priv aes 128 Priv-Pass-456
R1(config)# snmp-server host 10.10.50.20 version 3 priv nmsuser
R1(config)# snmp-server enable traps snmp linkdown linkup
```

The group defines the security level (`priv` = authPriv) and which view the users can read; the user carries the authentication and encryption keys; the host command says where to send notifications. SNMPv3 users are not shown in the running-config, so verify them with show commands:

```
R1# show snmp user

User name: nmsuser
Engine ID: 800000090300A0B1C2D3E4F5
storage-type: nonvolatile        active
Authentication Protocol: SHA
Privacy Protocol: AES128
Group-name: NMS-GROUP

R1# show snmp group
groupname: NMS-GROUP                        security model:v3 priv
contextname: <no context specified>         storage-type: nonvolatile
readview : NMS-VIEW                         writeview: <no writeview specified>
notifyview: <no notifyview specified>
row status: active      access-list: SNMP-MGRS
```

`show snmp` displays packet counters and notification status, and `show snmp host` lists configured notification receivers.

## What SNMP is used for in operations

- **Performance monitoring:** interface utilization and errors, CPU, memory, temperature, and power supply status.
- **Fault management:** traps for link up/down, device reboot (coldStart/warmStart), authentication failures, and environmental alarms.
- **Inventory:** reading sysDescr, serial numbers, and module information.
- **Configuration (rarely):** Set operations can change values, but most organizations avoid write access via SNMP and use the CLI, APIs, or automation tools instead.

SNMP is a pull-based, fairly chatty protocol. **Model-driven telemetry** (streaming data with gRPC or NETCONF using YANG models) is the modern push-based alternative for high-frequency data, but SNMP remains the baseline that nearly every NMS supports.

## Exam tips

- Agents listen on UDP 161; managers receive traps and informs on UDP 162.
- Traps are not acknowledged; informs are. Informs and GetBulk do not exist in SNMPv1.
- Only SNMPv3 provides encryption, and only at the authPriv security level.
- The MIB is the database of variables; an OID identifies one variable in it.
- RO community = read only (Get); RW community allows Set. Never use default strings such as "public" or "private."
