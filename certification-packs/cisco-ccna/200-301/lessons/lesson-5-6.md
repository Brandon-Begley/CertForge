Every Cisco device constantly reports what it is doing: interfaces going up and down, neighbors forming and dropping, configuration changes, and hardware warnings. These reports are syslog messages. Reading them correctly, and sending them somewhere useful, is a core operational skill. This objective covers the structure of a Cisco syslog message, the eight severity levels, facilities, and how to configure logging destinations on IOS XE.

## What syslog is

Syslog is a standard for sending event messages, originally from Unix systems and now defined in RFC 5424 (the older BSD format is described in RFC 3164). A device generates a message and sends it to one or more destinations. Remote collection traditionally uses **UDP port 514**; many collectors also accept TCP and TLS-protected syslog. A **syslog server** (a SIEM or log collector) stores messages from many devices so you can search and correlate them.

## Anatomy of a Cisco syslog message

```
*Dec 19 14:02:37.512: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0/1, changed state to down
```

| Part | Example | Meaning |
|---|---|---|
| Sequence number (optional) | `000123:` | Appears when `service sequence-numbers` is configured |
| Timestamp | `*Dec 19 14:02:37.512` | When the event occurred. A leading `*` means the clock is not synchronized (no authoritative NTP source) |
| Facility | `LINEPROTO` | The process or feature that generated the message |
| Severity | `5` | 0 to 7, lower is more serious |
| Mnemonic | `UPDOWN` | A short code identifying the specific message type |
| Description | `Line protocol on Interface...` | Human-readable detail |

The general format is `%FACILITY-SEVERITY-MNEMONIC: description`. A few more real-world examples:

```
Dec 19 14:05:10.004: %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.2 on GigabitEthernet0/0/0 from FULL to DOWN, Neighbor Down: Dead timer expired
Dec 19 14:06:41.220: %SYS-5-CONFIG_I: Configured from console by admin on vty0 (10.10.50.15)
Dec 19 14:07:02.881: %LINK-3-UPDOWN: Interface GigabitEthernet0/0/1, changed state to down
Dec 19 14:09:15.330: %SEC_LOGIN-4-LOGIN_FAILED: Login failed [user: root] [Source: 203.0.113.44] [localport: 22] [Reason: Login Authentication Failed]
Dec 19 14:11:58.002: %SYS-2-MALLOCFAIL: Memory allocation of 65536 bytes failed from 0x7F3A2C10, alignment 0
```

Note that LINK messages (physical layer) use severity 3, while LINEPROTO messages (data link layer) use severity 5.

## Severity levels

| Level | Keyword | Description | Example |
|---|---|---|---|
| 0 | emergencies | System is unusable | Device about to crash |
| 1 | alerts | Immediate action needed | Temperature critical |
| 2 | critical | Critical condition | Memory allocation failure (%SYS-2-MALLOCFAIL) |
| 3 | errors | Error condition | Interface changed state to down (LINK) |
| 4 | warnings | Warning condition | Failed login, duplicate address |
| 5 | notifications | Normal but significant | Line protocol up/down, config change, OSPF adjacency change |
| 6 | informational | Informational | ACL log hits, routine events |
| 7 | debugging | Debug output | Output of `debug` commands |

A common memory aid is "**E**very **A**wesome **C**isco **E**ngineer **W**ill **N**eed **I**ce cream **D**aily."

**Key rule:** setting a logging level includes that level **and every level with a lower number** (more severe). `logging trap warnings` (level 4) sends levels 0 through 4. `logging buffered debugging` stores everything, 0 through 7.

## Facilities

On Cisco devices, the facility in the message text (`LINEPROTO`, `OSPF`, `SYS`, `SEC_LOGIN`) identifies the software component that produced the event. Separately, the syslog protocol has a **facility field** that a server uses to sort incoming messages. Standard values include `kern`, `user`, `auth`, `daemon`, and `local0` through `local7`. Cisco devices use `local7` by default when sending to a syslog server; you can change it so the server can file messages from different device types separately:

```
R1(config)# logging facility local5
```

## Logging destinations

| Destination | Command example | Notes |
|---|---|---|
| Console | `logging console warnings` | Enabled by default; can slow a device during heavy logging |
| VTY lines (SSH sessions) | `logging monitor informational` plus `terminal monitor` in the session | Messages appear only after `terminal monitor` is entered |
| Buffer (RAM) | `logging buffered 64000 informational` | Viewed with `show logging`; lost on reload |
| Syslog server | `logging host 10.10.50.30` and `logging trap notifications` | Default trap level is informational |
| SNMP | `snmp-server enable traps syslog` | Sends syslog events as SNMP notifications |

A typical IOS XE logging configuration:

```
R1(config)# service timestamps log datetime msec localtime show-timezone
R1(config)# service sequence-numbers
R1(config)# logging buffered 64000 informational
R1(config)# logging console warnings
R1(config)# logging host 10.10.50.30
R1(config)# logging trap notifications
R1(config)# logging source-interface Loopback0
R1(config)# ntp server 10.10.10.10
```

`logging source-interface` makes every message come from a stable address, which helps the server identify the device. NTP matters because accurate, consistent timestamps are what let you correlate events across devices.

Verification:

```
R1# show logging
Syslog logging: enabled (0 messages dropped, 3 messages rate-limited, 0 flushes, 0 overruns, xml disabled, filtering disabled)
    Console logging: level warnings, 41 messages logged, xml disabled,
                     filtering disabled
    Monitor logging: level debugging, 0 messages logged, xml disabled,
                     filtering disabled
    Buffer logging:  level informational, 312 messages logged, xml disabled,
                     filtering disabled
    Trap logging: level notifications, 298 message lines logged
        Logging to 10.10.50.30  (udp port 514, audit disabled,
              link up),
              298 message lines logged,
              0 message lines rate-limited,
              0 message lines dropped-by-MD,
              xml disabled, sequence number disabled
              filtering disabled
        Logging Source-Interface:       VRF Name:
        Loopback0

Log Buffer (64000 bytes):
000120: Dec 19 14:02:37.512 EST: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/0/1, changed state to down
```

## Interpreting messages in practice

When reading a message, ask three questions: what component (facility), how serious (severity), and what happened (mnemonic and description). For example, `%OSPF-5-ADJCHG ... from FULL to DOWN, Neighbor Down: Dead timer expired` tells you OSPF lost a neighbor because no hellos arrived for the dead interval, so you check the link and the neighbor next. A burst of `%SEC_LOGIN-4-LOGIN_FAILED` from one external address suggests a brute-force attempt.

## Exam tips

- Remember the order 0 to 7: emergencies, alerts, critical, errors, warnings, notifications, informational, debugging. Lower number means more severe.
- A configured level includes all more-severe levels: `logging trap 4` sends 0 to 4, not just 4.
- Messages to SSH sessions need both `logging monitor` and `terminal monitor`.
- A leading asterisk on the timestamp means the clock is not authoritative; configure NTP.
- Syslog to a remote server uses UDP 514 by default, and Cisco uses facility local7 by default.
