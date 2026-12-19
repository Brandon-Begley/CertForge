Most network outages that land on a junior engineer's desk are not exotic routing problems. They are a bad patch cable, a port stuck at the wrong duplex, a fiber run that is too long, or an optic that is not receiving enough light. Cisco expects a CCNA to read interface status and counters, recognise the symptom pattern, and pick the right physical fix. This lesson covers cable types, pinouts, distance limits, speed and duplex, and the interface counters that point to each problem.

## Start with interface status

The first command on a Cisco IOS XE switch is usually `show interfaces status`, which gives one line per port:

```
SW1# show interfaces status

Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/1      PC-Finance-01      connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/2      Printer-2F         connected    20         a-half   a-10 10/100/1000BaseTX
Gi1/0/3      AP-Lobby           notconnect   30           auto   auto 10/100/1000BaseTX
Gi1/0/4      Spare              disabled     1            auto   auto 10/100/1000BaseTX
Gi1/0/5      Uplink-IDF2        err-disabled 1            full   1000 10/100/1000BaseTX
Te1/1/1      Core-Uplink        connected    trunk        full    10G SFP-10GBase-LR
```

The `a-` prefix means the value was autonegotiated. Read each status like this:

| Status | Meaning | Typical cause |
|---|---|---|
| connected | Layer 1 and Layer 2 are up | Normal |
| notconnect | No link detected | Unplugged or broken cable, far end off, wrong cable type, bad optic |
| disabled | Administratively down | Someone configured `shutdown` |
| err-disabled | Switch shut the port because of an error | Port security violation, BPDU guard, UDLD, link flapping |

In `show interfaces` or `show ip interface brief` the same ideas appear as two fields. "up/up" is healthy. "administratively down/down" means `shutdown` is configured. "down/down" is a physical problem. "up/down" usually means Layer 1 is fine but Layer 2 is not, for example an encapsulation mismatch on a serial link or a keepalive problem.

## Reading interface counters

`show interfaces` gives detailed error counters. Here is a port with a problem:

```
SW1# show interfaces GigabitEthernet1/0/2
GigabitEthernet1/0/2 is up, line protocol is up (connected)
  Hardware is Gigabit Ethernet, address is 7c21.0e3a.4f02 (bia 7c21.0e3a.4f02)
  Description: Printer-2F
  MTU 1500 bytes, BW 10000 Kbit/sec, DLY 1000 usec,
  Half-duplex, 10Mb/s, media type is 10/100/1000BaseTX
  ...
     48211 packets input, 6120344 bytes, 0 no buffer
     Received 1203 broadcasts (980 multicasts)
     0 runts, 0 giants, 0 throttles
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     52107 packets output, 7022145 bytes, 0 underruns
     0 output errors, 2140 collisions, 1 interface resets
     0 unknown protocol drops
     0 babbles, 1877 late collision, 0 deferred
```

What each counter tells you:

| Counter | What it means | Likely cause |
|---|---|---|
| Runts | Frames smaller than 64 bytes | Collisions, duplex mismatch, faulty NIC |
| Giants | Frames larger than the maximum size | MTU mismatch, faulty NIC (jumbo frames on one side only) |
| CRC | Frame check sequence failed | Bad cable, electrical interference, duplex mismatch, dirty fiber |
| Input errors | Total of runts, giants, CRC, frame, overrun and ignored | Look at the sub-counters |
| Collisions | Transmission collided with another | Normal in small numbers on half duplex only |
| Late collisions | Collision after the first 64 bytes were sent | Duplex mismatch, or a cable longer than the standard allows |
| Output drops | Egress queue was full | Congestion, not a cable fault |

A useful rule: **collisions on a full-duplex port should always be zero**. Full duplex turns off CSMA/CD, so a switch port in full duplex never counts collisions.

## Speed and duplex mismatches

Ethernet autonegotiation lets both ends agree on the best common speed and duplex. Trouble starts when one side is hard-coded and the other side is left on auto. The auto side can still detect **speed** from the electrical signal, but it cannot learn the other side's **duplex**, because a hard-coded port does not send negotiation information. The IEEE fallback rule is: at 10 or 100 Mbps, assume half duplex; at 1000 Mbps and above, assume full duplex.

So the classic mismatch looks like this:

- Switch port: `speed 100` and `duplex full` (hard-coded)
- PC NIC: auto, detects 100 Mbps, falls back to **half** duplex

The link comes up and pings work, but throughput is poor. The **half-duplex** side sees collisions and late collisions because the full-duplex side transmits whenever it wants. The **full-duplex** side sees runts and CRC errors from the frames its partner abandoned mid-transmission.

If speeds mismatch (for example 100 hard-coded on one end and 1000 hard-coded on the other), the link does not come up at all and the port shows notconnect.

The fix is to make both ends match: set both to auto (preferred), or hard-code both ends to the same speed and duplex.

```
SW1(config)# interface GigabitEthernet1/0/2
SW1(config-if)# speed auto
SW1(config-if)# duplex auto
```

## Copper cabling, pinouts, and cable types

Twisted-pair Ethernet uses RJ-45 connectors wired to TIA/EIA T568A or T568B. For 10BASE-T and 100BASE-TX, two pairs are used: pins 1 and 2 transmit, pins 3 and 6 receive on a PC. 1000BASE-T and faster use all four pairs in both directions.

| Cable type | Wiring | Traditional use |
|---|---|---|
| Straight-through | Same standard both ends | Unlike devices: PC to switch, router to switch |
| Crossover | T568A on one end, T568B on the other | Like devices: switch to switch, PC to PC, router to router |
| Rollover (console) | Pins reversed 1-8 to 8-1 | PC serial/USB adapter to device console port |

Modern Cisco switches support **Auto-MDIX**, which detects the wrong cable type and swaps transmit and receive pairs internally, so either cable usually works. Auto-MDIX requires the port's speed and duplex to be on auto on many platforms; if you hard-code speed, Auto-MDIX may stop working and a straight-through cable between two switches will leave the port notconnect.

A miswired cable (for example one pair split across two twisted pairs, or a crossed wire) may pass a basic continuity test but produce heavy CRC errors at higher speeds, or negotiate down to 100 Mbps because one pair is bad. 1000BASE-T needs all four pairs; if pairs 4-5 or 7-8 are broken, the link often falls back to 100 Mbps.

Copper categories and reach:

| Category | Common max speed | Max channel length |
|---|---|---|
| Cat 5e | 1 Gbps | 100 m |
| Cat 6 | 10 Gbps (up to about 55 m) | 100 m at 1 Gbps |
| Cat 6a | 10 Gbps | 100 m |

The 100 m limit for twisted-pair Ethernet (90 m permanent link plus patch cords) is the number to remember. Longer runs produce CRC errors, late collisions on half duplex, or no link.

## Fiber: types, distance, and signal levels

Fiber does not suffer electrical interference, but it has its own faults: wrong fiber type, too much distance, dirty or damaged connectors, and transmit/receive strands swapped.

| Fiber | Core | Light source | Typical reach |
|---|---|---|---|
| Multimode (MMF) | 50 or 62.5 micron | LED or VCSEL, 850 nm | Hundreds of metres (for example 1000BASE-SX about 550 m, 10GBASE-SR about 300-400 m on OM3/OM4) |
| Single-mode (SMF) | About 9 micron | Laser, 1310 or 1550 nm | Kilometres (for example 1000BASE-LX and 10GBASE-LR 10 km) |

The optic type must match the fiber type: an SR optic on single-mode fiber, or an LR optic on multimode fiber beyond short lengths, gives no link or a lot of errors. Both ends of the link must also use compatible optics (same standard and wavelength).

Signal levels are checked with digital optical monitoring (DOM):

```
SW1# show interfaces TenGigabitEthernet1/1/1 transceiver
                                         Optical   Optical
           Temperature  Voltage  Current   Tx Power  Rx Power
Port       (Celsius)    (Volts)  (mA)      (dBm)     (dBm)
---------  -----------  -------  --------  --------  --------
Te1/1/1      31.2       3.29      38.1      -2.1     -19.8
```

Power is measured in dBm, and more negative means weaker. An LR optic might accept received power down to roughly -14 dBm; -19.8 dBm here is well below that, so the receiver is starved of light. Causes include dirty connectors, a tight bend, too many patch panels or splices, or a fiber run that is too long. An Rx value far *above* the receiver's maximum (for example a long-range optic on a very short run) can overload the receiver, which is why attenuators exist.

If Tx and Rx strands are swapped, neither side receives light and the port stays notconnect. Swapping the connector pair at one end fixes it.

## A troubleshooting order

1. Check status: connected, notconnect, disabled or err-disabled.
2. Check speed and duplex on both ends.
3. Check counters, then clear them with `clear counters` and watch whether errors keep climbing.
4. For copper, check cable category, length and pinout; swap the cable.
5. For fiber, check optic type versus fiber type, DOM power levels, cleanliness and strand polarity.

## Exam tips

- A full-duplex port never counts collisions, so any collisions or late collisions mean the port is running half duplex; in a duplex mismatch, on the half-duplex side of a mismatch you see late collisions, on the full-duplex side you see runts and CRC errors.
- A speed mismatch stops the link entirely; a duplex mismatch lets the link up but performs badly.
- Old counters can mislead. Clear them and check whether errors are still increasing.
- Giants usually mean MTU or jumbo frame mismatch, not a bad cable.
- Rx power that is very low (very negative dBm) indicates dirty, damaged or overly long fiber, not a configuration fault.
- Output drops indicate congestion, not a physical-layer error.
