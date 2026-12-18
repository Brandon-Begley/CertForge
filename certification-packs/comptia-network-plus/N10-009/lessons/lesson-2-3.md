Wireless is how most users connect today, and it is also where most "the network is slow" complaints start. Choosing the right band, channel, security mode, and access point design turns Wi-Fi from a constant headache into something people stop noticing.

## The 802.11 family

Wi-Fi is defined by the IEEE **802.11** standards. The Wi-Fi Alliance later added friendly generation names.

| Standard | Generation name | Frequency bands | Maximum theoretical data rate |
|---|---|---|---|
| 802.11b | (none) | 2.4 GHz | 11 Mbps |
| 802.11a | (none) | 5 GHz | 54 Mbps |
| 802.11g | (none) | 2.4 GHz | 54 Mbps |
| 802.11n | Wi-Fi 4 | 2.4 GHz and 5 GHz | 600 Mbps |
| 802.11ac | Wi-Fi 5 | 5 GHz | About 6.9 Gbps |
| 802.11ax | Wi-Fi 6 | 2.4 GHz and 5 GHz | About 9.6 Gbps |
| 802.11ax | Wi-Fi 6E | Adds 6 GHz | About 9.6 Gbps |

Real throughput is always far lower than these maximums, because the medium is shared and half duplex, and because distance and interference reduce the data rate a client can use.

## Frequency bands

### 2.4 GHz

- Longer range and better wall penetration.
- Only three non-overlapping 20 MHz channels in North America: **1, 6, and 11**.
- Crowded: neighbors' networks, Bluetooth, and microwave ovens all live here.

### 5 GHz

- Many more non-overlapping channels, so less co-channel interference.
- Shorter range than 2.4 GHz at the same power.
- Some channels require **dynamic frequency selection (DFS)** because they are shared with radar.

### 6 GHz

- Opened to Wi-Fi with Wi-Fi 6E.
- Wide, clean spectrum with room for many wide channels, but the shortest range of the three and only newer clients can use it.

### Band steering

**Band steering** is an AP feature that nudges dual-band clients toward the less crowded higher band (5 GHz or 6 GHz), leaving 2.4 GHz for older or distant devices.

## Channels and channel width

Each band is divided into channels. Wider channels carry more data but there are fewer of them, so neighboring APs are more likely to overlap.

| Width | Trade-off |
|---|---|
| 20 MHz | Most channels available, best for dense deployments and 2.4 GHz |
| 40 MHz | Roughly double the throughput of 20 MHz, half the channel choices |
| 80 MHz | Common for 5 GHz in light-density areas |
| 160 MHz | Highest throughput, very few channels; most practical in 6 GHz |

Plan so that adjacent APs use **different, non-overlapping channels**. In 2.4 GHz, that means cycling 1, 6, and 11 across the floor plan. Partially overlapping channels, such as 1 and 3, are usually a poor choice: the APs cannot coordinate with each other the way two APs on the same channel can, so their signals simply corrupt each other.

### Regulatory impacts

Which channels you may use and how much transmit power is allowed depend on the country. APs are set to a **regulatory domain** (country code) that enforces those limits. The **802.11h** amendment added two mechanisms required in many regions for 5 GHz:

- **DFS (dynamic frequency selection):** the AP listens for radar and moves off a channel if radar is detected.
- **TPC (transmit power control):** the AP and clients reduce power to the minimum needed.

## Naming: SSID, BSSID, and ESSID

| Term | Meaning |
|---|---|
| SSID | The network name users see, such as `Corp-WiFi` |
| BSSID | The MAC address of a specific AP radio serving that SSID |
| ESSID | The same SSID offered across multiple APs so clients can roam between them |

When a client roams, the SSID stays the same but the BSSID it is associated with changes.

## Network types

- **Infrastructure:** clients connect through an access point. This is the normal enterprise and home design.
- **Ad hoc:** devices connect directly to each other with no AP. Useful for quick, temporary sharing.
- **Mesh:** APs connect to one another wirelessly, and only some need a wired uplink. Great where cabling is difficult, at the cost of some throughput per hop.
- **Point to point:** two directional antennas link two sites, such as buildings across a parking lot, as a wireless bridge.

## Access point models

| Model | How it is managed | Best fit |
|---|---|---|
| Autonomous (fat/thick) | Each AP configured individually | A few APs, small offices |
| Lightweight (thin) | A wireless LAN controller, on site or in the cloud, pushes configuration and coordinates roaming, channels, and power | Campus or multi-site deployments with many APs |

Lightweight APs commonly talk to their controller with **CAPWAP**.

## Antennas

- **Omnidirectional:** radiates in all horizontal directions, like a donut. Typical for ceiling-mounted indoor APs.
- **Directional:** focuses energy in one direction for longer range. Types include **Yagi**, **patch** (panel), and **parabolic** dish. Use them for point-to-point links, long hallways, or covering a warehouse aisle.

Higher **gain** (measured in dBi) means a more focused pattern, not extra power from nowhere.

## Securing Wi-Fi

### Encryption

| Protocol | Encryption | Status |
|---|---|---|
| WEP | RC4 | Broken; never use |
| WPA | TKIP | Deprecated |
| WPA2 | AES with CCMP | Still widely used and acceptable when configured well |
| WPA3 | AES (GCMP-256 in its 192-bit enterprise mode) | Current best choice |

WPA3-Personal replaces the pre-shared key handshake with **SAE** (Simultaneous Authentication of Equals), which resists offline password-guessing attacks against captured handshakes.

### Authentication: personal versus enterprise

- **Pre-shared key (PSK), or Personal mode:** everyone uses the same passphrase. Simple, but when someone leaves, you must change the key on every device.
- **Enterprise mode:** uses **802.1X** with an **EAP** method and a **RADIUS** server. Each user or device authenticates with its own credentials or certificate, so access can be revoked individually and activity is attributable.

### Guest networks and captive portals

A **guest network** is a separate SSID, usually on its own VLAN, that only reaches the internet. Enable **client isolation** so guests cannot reach each other. A **captive portal** intercepts the first web request and shows a page where guests accept terms, enter a code, or sign in before being allowed out.

## Exam tips

- Non-overlapping 2.4 GHz channels are 1, 6, and 11.
- 802.11ac is 5 GHz only; 802.11n and 802.11ax cover both 2.4 and 5 GHz; Wi-Fi 6E adds 6 GHz.
- 802.11h means DFS and TPC; think radar avoidance and power control.
- Choose Enterprise (802.1X with RADIUS) when a scenario needs per-user accountability or easy revocation; choose PSK for a small office or simple IoT.
- Many APs with central management point to lightweight APs and a wireless LAN controller.
- Directional antennas for point-to-point links; omnidirectional for general coverage.

## Check yourself

1. A coffee shop wants visitors to accept terms of use before getting internet access. What feature provides this?
**Answer:** A captive portal on a guest network.

2. Which 802.11 standard operates only in the 5 GHz band?
**Answer:** 802.11ac (Wi-Fi 5).

3. What identifies the specific AP radio a client is associated with?
**Answer:** The BSSID.

4. Which WPA3 feature replaces the traditional PSK handshake?
**Answer:** SAE (Simultaneous Authentication of Equals).
