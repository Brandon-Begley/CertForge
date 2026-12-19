Wireless LANs replace a cable with radio energy, and radio behaves very differently from copper. To design, support, or troubleshoot Wi-Fi you need four things: which bands and channels to use, how RF signals behave as they travel, which security protocols protect the link, and what causes interference. CCNA expects you to explain these ideas, not to perform a site survey, but the details matter when you read a controller dashboard or a client log.

## Bands and channels

IEEE 802.11 networks use three unlicensed bands. Each band is divided into channels, and the channel width decides how much data a single channel can carry.

| Band | Typical channels (US) | Strengths | Weaknesses |
|---|---|---|---|
| 2.4 GHz | 1 to 11; only **1, 6, 11** do not overlap at 20 MHz | Longest range, best wall penetration, every client supports it | Only three usable channels, crowded with non-Wi-Fi devices |
| 5 GHz | 36 to 165, about 25 x 20 MHz channels | Many non-overlapping channels, less noise | Shorter range; some channels need DFS |
| 6 GHz | 1 to 233 (Wi-Fi 6E and Wi-Fi 7) | Huge clean spectrum, room for 80, 160 and 320 MHz channels | Shortest range, only newer clients; WPA3 is mandatory |

Generation names you should recognise:

| Standard | Name | Bands |
|---|---|---|
| 802.11n | Wi-Fi 4 | 2.4 and 5 GHz |
| 802.11ac | Wi-Fi 5 | 5 GHz |
| 802.11ax | Wi-Fi 6 / 6E | 2.4, 5 (and 6 GHz for 6E) |
| 802.11be | Wi-Fi 7 | 2.4, 5 and 6 GHz |

### Choosing channels

- **Neighbouring APs use different channels.** In 2.4 GHz, rotate 1, 6 and 11 across the floor so no two adjacent cells share a channel.
- **Use 20 MHz in 2.4 GHz.** A 40 MHz channel in 2.4 GHz consumes most of the band and guarantees overlap.
- **Channel bonding trade-off.** Bonding 20 MHz channels into 40, 80 or 160 MHz raises the peak rate but leaves fewer channels to reuse. In a dense office, 20 or 40 MHz in 5 GHz is usually better than 80 MHz.
- **DFS channels.** Many 5 GHz channels (in the US, roughly 52 to 144) are shared with radar. An AP on a DFS channel must listen before using it and must move off if it detects radar, which briefly disconnects clients.
- **Automate it.** Cisco controllers use Radio Resource Management (RRM) features such as Dynamic Channel Assignment (DCA) and Transmit Power Control (TPC) to pick channels and power levels for you.

## RF characteristics

A radio wave is described by a few properties:

- **Frequency**: how many cycles per second, in hertz. Higher frequency means a shorter **wavelength**.
- **Wavelength**: the physical length of one cycle. A 2.4 GHz wave is about 12.5 cm; a 5 GHz wave is about 6 cm. Shorter waves lose more energy through walls, which is one reason 5 and 6 GHz cells are smaller.
- **Amplitude**: the strength of the signal. Transmit power and received signal are measured in **dBm** (decibels relative to 1 milliwatt).

### Decibel rules of thumb

| Change | Effect on power |
|---|---|
| +3 dB | Roughly doubles |
| -3 dB | Roughly halves |
| +10 dB | Ten times |
| -10 dB | One tenth |

So 20 dBm is 100 mW, 17 dBm is about 50 mW, and 0 dBm is 1 mW. **EIRP** (effective isotropic radiated power) is transmit power minus cable loss plus antenna gain, and is what regulators limit.

### Signal quality

- **RSSI** is the received signal strength, a negative dBm value. -55 dBm is strong, -67 dBm is a common target for voice and video, -80 dBm is weak.
- **Noise floor** is the background RF energy, often around -90 to -95 dBm.
- **SNR** (signal-to-noise ratio) is the gap between the two, in dB. A -65 dBm signal over a -92 dBm noise floor gives an SNR of 27 dB. Higher SNR allows faster modulation and data rates; 25 dB or more is a good target for data and voice.

### How the environment changes a signal

| Effect | What happens | Typical cause |
|---|---|---|
| Free space path loss | Signal spreads out and weakens with distance | Any distance from the AP |
| Absorption | Material converts RF to heat | Water, people, concrete |
| Reflection | Signal bounces off a smooth surface | Metal, glass, filing cabinets |
| Refraction | Signal bends passing between materials of different density | Glass, temperature layers |
| Scattering | Signal breaks into many weaker reflections | Rough surfaces, dust, foliage |
| Diffraction | Signal bends around the edge of an obstacle | Corners, pillars |

Reflections create **multipath**: copies of the signal arrive at slightly different times. Older radios suffered from it; 802.11n and later use MIMO to turn multipath into extra spatial streams.

## Wireless security protocols

| Protocol | Encryption | Authentication | Status |
|---|---|---|---|
| WEP | RC4 | Shared static key | Broken, never use |
| WPA | TKIP (RC4-based) | PSK or 802.1X | Deprecated |
| WPA2 | AES-CCMP | PSK (Personal) or 802.1X (Enterprise) | Still common, minimum acceptable |
| WPA3 | AES-CCMP or AES-GCMP-256 | SAE (Personal) or 802.1X (Enterprise, optional 192-bit mode) | Current standard |

Key points:

- **Personal mode** uses one passphrase for everyone. WPA2-Personal derives keys directly from the passphrase, so a captured four-way handshake can be attacked offline with a dictionary. **WPA3-Personal** replaces this with **SAE** (Simultaneous Authentication of Equals), which resists offline guessing and provides forward secrecy.
- **Enterprise mode** uses **802.1X** with EAP. The client (supplicant) talks to the AP or WLC (authenticator), which relays credentials to a RADIUS server such as Cisco ISE (authentication server). Each user gets unique keys. Common EAP methods are PEAP (username and password inside a TLS tunnel) and EAP-TLS (certificates on both sides).
- **Protected Management Frames (PMF, 802.11w)** are mandatory with WPA3 and stop spoofed deauthentication attacks.
- **Enhanced Open (OWE)** encrypts open guest networks without a password, so clients on a cafe SSID cannot sniff each other.
- **Transition mode** lets one SSID accept both WPA2 and WPA3 clients during migration. The 6 GHz band does not allow WPA2 at all.

## Causes of interference

| Type | Description | Fix |
|---|---|---|
| Co-channel interference (CCI) | Two APs on the same channel hear each other and must take turns, sharing airtime | Better channel plan, lower power, fewer SSIDs |
| Adjacent channel interference (ACI) | APs on partly overlapping channels (for example 1 and 3) corrupt each other's frames | Use only non-overlapping channels |
| Non-Wi-Fi interference | Microwave ovens, Bluetooth, cordless phones, wireless cameras, baby monitors in 2.4 GHz; radar in 5 GHz DFS channels | Move clients to 5 or 6 GHz, remove the source, use spectrum analysis such as Cisco CleanAir |
| Too many SSIDs | Each SSID sends beacons at low data rates, consuming airtime | Keep to about three or four SSIDs per radio |
| Low data rates and hidden nodes | Distant clients transmit slowly and hog airtime; clients that cannot hear each other collide | Disable the lowest data rates, design for good coverage |

Co-channel interference is different from adjacent channel interference: CCI wastes airtime but the radios still cooperate through CSMA/CA; ACI looks like noise and causes corrupted frames and retries.

## Exam tips

- The only non-overlapping 2.4 GHz channels in North America are 1, 6 and 11. Any answer that pairs channels closer than five apart in 2.4 GHz creates adjacent channel interference.
- Higher frequency means shorter wavelength, less range and more absorption. Do not mix this up.
- SNR is signal minus noise in dB: -60 dBm signal with a -90 dBm noise floor is 30 dB, not -150.
- WPA3-Personal uses SAE; WPA2-Personal uses a PSK with a four-way handshake. Enterprise mode in both uses 802.1X and RADIUS.
- DFS is about radar in 5 GHz. A sudden channel change on a 5 GHz AP with no other cause is often a radar detection event.
- More channel width is not always better. In dense deployments, narrower channels reduce co-channel interference.
