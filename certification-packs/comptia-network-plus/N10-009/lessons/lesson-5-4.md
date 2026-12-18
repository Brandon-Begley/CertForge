Not every problem is an outage. Often the network "works" but calls sound robotic, file copies crawl, or Wi-Fi keeps dropping in one conference room. Performance problems are harder to pin down than hard failures, so you need clear vocabulary and a few measurement habits.

## Key terms first

| Term | Plain meaning | Typical unit |
|------|---------------|--------------|
| **Bandwidth** | The maximum capacity of a link | Mbps or Gbps |
| **Throughput** | The data rate you actually achieve | Mbps or Gbps |
| **Latency** | How long a packet takes to get from source to destination (often measured as round-trip time) | milliseconds (ms) |
| **Jitter** | Variation in latency from one packet to the next | ms |
| **Packet loss** | The percentage of packets that never arrive | % |

A useful mental picture: bandwidth is the number of lanes on a highway, throughput is how many cars actually get through per minute, latency is how long one trip takes, and jitter is how unpredictable that trip time is.

## Wired performance issues

### Congestion and contention

**Congestion** happens when more traffic is offered to a link or device than it can carry. Queues fill, packets wait (raising latency), and once buffers overflow, packets are dropped. **Contention** describes many devices competing for the same shared resource, such as many users sharing one uplink or many wireless clients sharing one channel.

Signs of congestion:

- Interface utilisation near 100 percent during busy periods.
- Increasing output drops or discards on an interface.
- Latency that climbs at the same times every day.

Fixes include adding capacity (faster or aggregated links), moving bulk traffic such as backups to quieter times, and applying **Quality of Service (QoS)** so voice and video are prioritised over less time-sensitive traffic.

### Bottlenecking

A bottleneck is the slowest point along a path; it limits end-to-end performance no matter how fast everything else is. Examples:

- Many 1 Gbps access ports feeding a single 1 Gbps uplink.
- A firewall or router whose CPU cannot keep up with the traffic it is inspecting.
- A server with a slow disk, so the network is blamed for an application or storage limit.

Measure each segment to find where throughput drops. A tool such as `iperf3` between two points shows achievable throughput across that part of the path:

```
iperf3 -s                   (on the receiving host)
iperf3 -c 10.0.5.20 -t 30   (on the sending host)
```

### Bandwidth versus throughput

Users often say "we pay for 1 Gbps but only get 300 Mbps". Throughput is always lower than raw bandwidth because of protocol overhead, retransmissions, latency (which limits how fast a single TCP session can ramp up), half-duplex operation, and shared links. A big gap, though, can point to a duplex mismatch, errors on the link, a congested hop, or a device that cannot process traffic at line rate.

### Latency

Latency adds up from distance, the number of hops, queuing delays, and processing time. Interactive applications and real-time traffic suffer first. Measure it with:

```
ping -n 50 10.0.5.20        (Windows: 50 echo requests)
ping -c 50 10.0.5.20        (Linux/macOS)
```

Look at the minimum, average, and maximum round-trip times. A stable minimum with spiky maximums usually indicates queuing (congestion), not distance.

### Packet loss

Loss causes TCP retransmissions, which slow transfers, and it causes gaps in real-time audio and video, which cannot simply be resent. Causes include congestion drops, physical-layer errors (check CRC counters), faulty hardware, and wireless interference. Run a longer ping test or a path test to see whether loss appears at a specific hop. Be aware that some routers deprioritise replies to diagnostic traffic, so loss shown only at an intermediate hop, but not at the final destination, is often not real loss.

### Jitter

Voice and video need packets to arrive at a steady pace. High jitter makes calls choppy or robotic even when average latency looks acceptable. Jitter buffers on phones can absorb some variation, at the cost of a little extra delay. Common causes are congestion and lack of QoS. Fixes include QoS marking and queuing for real-time traffic and reducing congestion on the path.

## Wireless performance issues

Wi-Fi is a shared, half-duplex medium, so it is especially sensitive to contention and interference.

### Interference and channel overlap

- **Co-channel interference** – nearby access points on the same channel must take turns, reducing capacity for all of them.
- **Adjacent-channel interference** – access points on overlapping channels corrupt each other's signals. In the 2.4 GHz band, the usual non-overlapping set is channels 1, 6, and 11 (the standard plan in North America).
- **Non-Wi-Fi sources** – microwave ovens, some cordless phones, and Bluetooth devices also use 2.4 GHz.

Fixes include planning channels so neighbouring APs do not overlap, preferring 5 GHz or 6 GHz where clients support it (many more non-overlapping channels), using narrower channel widths in dense areas, and lowering transmit power so cells do not overlap excessively.

### Signal degradation or loss

Walls, floors, metal shelving, glass with metallic coatings, water (including people), and distance all weaken a Wi-Fi signal. Higher frequencies lose strength more quickly through obstacles, so 5 GHz and 6 GHz cover less area than 2.4 GHz from the same AP. Weak signal forces clients to lower data rates and retransmit more often. Signal strength is usually expressed in dBm, where values closer to zero are stronger (for example, -55 dBm is stronger than -80 dBm).

### Insufficient wireless coverage

Dead spots appear when APs are too few, poorly placed, or mounted where the building blocks the signal. A **site survey** with a Wi-Fi analyzer maps signal strength and identifies gaps. Fixes include adding or relocating APs and choosing appropriate antennas.

### Client disassociation issues

Clients that repeatedly drop off and reconnect may be suffering from:

- Weak signal at the edge of coverage.
- Interference causing too many failed frames.
- An AP that has reached its client limit.
- Authentication problems, such as an unreachable RADIUS server in an enterprise setup.
- Deauthentication frames from a malicious device (a deauthentication attack), which a wireless intrusion detection or prevention system can detect.

Controller and AP logs usually show the reason code for each disconnection, which narrows the search.

### Roaming misconfiguration

Roaming is a client moving from one AP to another without losing its session. It breaks when:

- APs that should form one network use different SSIDs, security settings, or passphrases.
- APs place roaming clients into different VLANs or subnets, so the client must get a new IP address mid-session.
- Cells overlap too little (clients drop before finding the next AP) or too much at high power (clients cling to a distant AP, sometimes called a "sticky client").
- Fast-roaming features are enabled on the APs but not supported by some clients.

A wireless controller or cloud management platform helps keep settings consistent across all APs.

## Symptom to cause quick reference

| Symptom | Likely cause | First step |
|---------|--------------|------------|
| Slow every afternoon, fine at night | Congestion | Check uplink utilisation and drops at busy times |
| Choppy voice, acceptable average ping | Jitter | Verify QoS and look for congestion on the path |
| Transfers slow, many retransmissions | Packet loss | Check interface error counters and run a longer loss test |
| Wi-Fi slow only near the break room | Interference (for example, microwave on 2.4 GHz) | Wi-Fi analyzer; move clients to 5 GHz |
| Calls drop when walking between rooms | Roaming misconfiguration or coverage gap | Compare AP settings, survey coverage overlap |

## Exam tips

- **Bandwidth** is capacity; **throughput** is what you actually get.
- **Jitter** is variation in delay and is the classic cause of poor voice quality; **QoS** is the classic fix.
- In 2.4 GHz, plan around channels **1, 6, and 11** to avoid overlap.
- A single slow link or overloaded device along a path is a **bottleneck**.
- Mismatched SSIDs, security settings, or VLANs between APs point to **roaming misconfiguration**.
- Increasing **drops** on an interface usually point to **congestion**; increasing **CRC errors** point to a physical problem.

## Check yourself

1. A VoIP call has 40 ms average latency, but delay swings between 5 ms and 150 ms. What metric is the real problem?
**Answer:** Jitter.

2. Three APs in an open office are set to 2.4 GHz channels 3, 5, and 8. What is wrong, and how would you fix it?
**Answer:** The channels overlap; use non-overlapping channels such as 1, 6, and 11 (or move clients to 5 GHz).

3. A branch has a 1 Gbps internet circuit, but a speed test shows 940 Mbps. Is this a fault?
**Answer:** No; throughput is normally somewhat lower than bandwidth because of protocol overhead.

4. Wireless users lose their sessions when moving between two APs, and each AP hands out addresses from a different subnet. What is the issue?
**Answer:** Roaming misconfiguration; the APs should place clients in the same VLAN or subnet.
