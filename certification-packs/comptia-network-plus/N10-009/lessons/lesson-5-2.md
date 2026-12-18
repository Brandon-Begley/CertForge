A surprising share of network problems live at Layer 1: the wrong cable, a sloppy termination, a dirty fiber, or a switch port that has quietly shut itself off. If the physical layer is unhealthy, nothing above it can be trusted, so learning to read physical symptoms quickly pays off every day.

## Cable issues

### Using the incorrect cable

Cables are built for specific jobs. Using the wrong one may give no link at all, a link at a lower speed, or a link that works until traffic gets heavy.

| Mismatch | What you might see | Fix |
|----------|--------------------|-----|
| Single-mode fiber patched into multimode optics (or the reverse) | No link, or very high loss and errors | Match the fiber type to the transceivers at both ends |
| Older category copper (for example Cat 5e) on a 10 Gbps run | Link negotiates at 1 Gbps or shows errors | Use Cat 6a for 10GBASE-T at 100 m (Cat 6 supports 10 Gbps only on shorter runs) |
| UTP where STP is required | Errors near motors, lights, or heavy electrical equipment | Use shielded cable with proper grounding, or reroute away from the noise source |
| Copper run longer than 100 m | Intermittent link, CRC errors | Shorten the run, add a switch, or move to fiber |

Quick fiber reminders:

- **Single-mode** has a very small core, uses laser light, and covers long distances. Patch cords are commonly yellow.
- **Multimode** has a larger core (50 or 62.5 microns), is cheaper, and is meant for shorter runs inside buildings. Newer multimode cords are often aqua.

Colour is a convention, not a guarantee, so check the cable's printed markings too.

### Signal degradation

Signals weaken and get distorted as they travel. Three causes come up often:

- **Attenuation** – the signal loses strength over distance. Copper runs beyond the rated length, too many patch panels or splices, and dirty fiber connectors all add loss.
- **Interference (EMI/RFI)** – electrical noise from power cables, fluorescent ballasts, motors, or radio sources corrupts bits on copper. Running data cable parallel and close to power lines is a classic mistake. Fiber is immune to EMI.
- **Crosstalk** – a signal on one wire pair bleeds into a neighbouring pair. It is usually caused by untwisting pairs too far at the termination point or by poor-quality cable. Cable certifiers report near-end crosstalk (NEXT) and far-end crosstalk (FEXT).

### Improper termination

A bad crimp, pairs in the wrong order, or wires untwisted too far can cause no link, a slow link, or rising error counters. Common mistakes:

- Mixing T568A on one end and T568B on the other when a straight-through cable was intended.
- **Split pairs** – the pins are connected correctly end to end, but the wires are not paired as twisted pairs. A simple continuity tester may pass it, yet crosstalk ruins performance. A cable certifier catches this.
- Conductors not fully seated in the connector.

The fix is to re-terminate with the correct standard and verify with a cable tester or certifier.

### TX/RX transposed

Every link needs one side's transmit to reach the other side's receive. On duplex fiber, if the two strands are swapped at one end, each transmitter talks to the other transmitter and the link stays down. The fix is to swap the strands at one end (many duplex connectors allow this with a clip). On copper, most modern ports support **Auto MDI-X**, which sorts out crossover automatically, but if it is disabled or unsupported you may need the correct cable type.

## Interface issues

### Increasing interface counters

Switches and routers count problems per interface. A counter that is **increasing** matters more than a high total that stopped growing weeks ago. Clear the counters, wait, then look again.

```
show interfaces gigabitEthernet1/0/12
clear counters gigabitEthernet1/0/12
```

| Counter | Meaning | Likely causes |
|---------|---------|---------------|
| **CRC errors** | Frames arrived with a failed checksum | Damaged or poor-quality cable, EMI, bad termination, failing transceiver, duplex mismatch |
| **Runts** | Frames smaller than the 64-byte Ethernet minimum | Collisions (often from a duplex mismatch), faulty NIC |
| **Giants** | Frames larger than the maximum allowed size | MTU mismatch, such as jumbo frames enabled on one side only |
| **Drops / discards** | Frames thrown away, often because buffers were full | Congestion, oversubscribed uplinks, speed mismatches between ingress and egress |

A **duplex mismatch** (one side full duplex, the other half duplex) is a frequent cause of CRC errors, runts, and late collisions, along with painfully slow transfers. The usual fix is to set both sides to auto-negotiate, or hard-code both sides to the same speed and duplex.

### Port status

The interface status itself often tells you what happened.

| Status | What it means | What to do |
|--------|---------------|------------|
| **Administratively down** | Someone configured the port as shut down | Confirm it should be active, then enable it (`no shutdown` on many platforms) |
| **Error disabled** | The switch shut the port because a protection feature triggered, such as port security, BPDU guard, or excessive errors | Find and fix the cause first, then bounce the port or let automatic recovery bring it back |
| **Suspended** | Commonly seen on a link aggregation member whose settings do not match the rest of the bundle or the far end | Make speed, duplex, VLAN, and aggregation settings match on all members |
| **Down/down (not connected)** | No physical link | Check cable, far-end device, transceiver, and power |

Re-enabling an error-disabled port without fixing the cause usually means it shuts down again moments later.

## Hardware issues

### Power over Ethernet (PoE)

PoE lets a switch power phones, access points, and cameras over the data cable. Two problems show up most:

- **Power budget exceeded** – the switch has a total PoE budget. Once it is used up, new devices may not power on, or lower-priority ports lose power. Check with a command such as `show power inline` and either move devices, raise port priorities, add a power supply, or use a midspan injector.
- **Incorrect standard** – a device that needs more power than the port offers may not boot, or may boot with features disabled (for example, an access point turning off radios).

| Standard | Common name | Approximate maximum power at the switch port |
|----------|-------------|-----------------------------------------------|
| IEEE 802.3af | PoE | 15.4 W |
| IEEE 802.3at | PoE+ | 30 W |
| IEEE 802.3bt | PoE++ (Type 3 / Type 4) | 60 W / 90 W |

The powered device receives somewhat less than these figures because some power is lost in the cable.

### Transceivers

Pluggable optics (SFP, SFP+, QSFP and similar) are a frequent failure point.

- **Transceiver mismatch** – both ends must agree on standard, wavelength, and fiber type. For example, a short-reach multimode module at one end will not link with a long-reach single-mode module at the other. Some switches also refuse unsupported third-party modules.
- **Signal strength** – many optics report receive and transmit light levels through digital optical monitoring. Receive power that is too low points to dirty connectors, damaged fiber, too many connections, or excessive distance. On very short runs with long-range optics, receive power can be too *high* and overload the receiver, which is why attenuators exist.

Cleaning fiber end faces is one of the cheapest and most effective fixes in networking. Inspect, clean, then reinsert.

## A quick physical-layer checklist

1. Are link lights on at both ends?
2. Is the right cable type and category in use, within its distance limit?
3. Is the interface up, or administratively down or error disabled?
4. Are CRC, runt, giant, or drop counters increasing?
5. Do speed and duplex match on both sides?
6. For fiber: matching optics, correct TX/RX orientation, clean connectors, acceptable light levels?
7. For PoE devices: correct standard and enough budget left?

## Exam tips

- Rising **CRC errors** point toward cabling, interference, or a duplex mismatch.
- **Giants** suggest an MTU or jumbo-frame mismatch; **runts** suggest collisions or a faulty NIC.
- A fiber link that never comes up after a new patch is often **TX/RX transposed** or a **single-mode/multimode** mix.
- **Administratively down** means configuration; **error disabled** means a protection feature fired.
- A PoE device that works on one port but not another may be hitting the **power budget** or an **older PoE standard**.
- **Split pairs** can pass a basic continuity test but fail a certifier because of crosstalk.

## Check yourself

1. A new 10 Gbps fiber link stays down. Both optics are correct and clean. What simple physical mistake should you check next?
**Answer:** Whether the transmit and receive strands are transposed at one end.

2. An interface shows a steadily increasing count of giants after a storage team enabled jumbo frames on their servers. What is the likely cause?
**Answer:** An MTU mismatch, with jumbo frames enabled on the servers but not on the switch port.

3. What is the difference between "administratively down" and "error disabled"?
**Answer:** Administratively down was set by configuration; error disabled was triggered automatically by a protection feature such as port security or BPDU guard.

4. New PoE+ cameras will not power on, but older phones on the same switch work. What two causes should you consider?
**Answer:** The switch's PoE budget is exhausted, or the ports only supply an older, lower-power PoE standard.
