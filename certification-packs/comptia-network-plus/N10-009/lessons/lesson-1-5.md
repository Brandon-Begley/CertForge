Every network is ultimately a physical thing: bits travel as voltage on copper, light in glass, or radio waves through the air. Picking the wrong medium or the wrong transceiver is one of the most common reasons a new link simply refuses to come up, so knowing the options saves real troubleshooting time.

## The big picture

Transmission media fall into two families:

- **Bounded (wired)** media guide the signal along a cable: twisted pair copper, coaxial cable, twinaxial cable, and fiber optic cable.
- **Unbounded (wireless)** media send the signal through open space: Wi-Fi, cellular, and satellite.

A **transceiver** (transmitter plus receiver) is the component that converts a device's internal electrical signal into whatever the medium needs, and back again. Sometimes it is built into the port, as with a normal RJ45 jack. Sometimes it is a separate, swappable module that plugs into a switch.

## Wireless media

### Wi-Fi (IEEE 802.11)

Wi-Fi standards are defined by the IEEE 802.11 family. The Wi-Fi Alliance later gave the newer ones simple generation numbers.

| Standard | Generation name | Frequency bands |
|---|---|---|
| 802.11a | — | 5 GHz |
| 802.11b | — | 2.4 GHz |
| 802.11g | — | 2.4 GHz |
| 802.11n | Wi-Fi 4 | 2.4 GHz and 5 GHz |
| 802.11ac | Wi-Fi 5 | 5 GHz |
| 802.11ax | Wi-Fi 6 / Wi-Fi 6E | 2.4 and 5 GHz (6E adds 6 GHz) |

A few practical rules of thumb:

- **2.4 GHz** travels farther and passes through walls better, but it has only three non-overlapping 20 MHz channels in most regions (1, 6, and 11) and is crowded by other devices.
- **5 GHz** and **6 GHz** offer many more channels and higher throughput, but the signal fades faster with distance and obstacles.
- The older standards top out at 11 Mbps (802.11b) and 54 Mbps (802.11a and g). Newer standards reach far higher theoretical speeds using wider channels and multiple antennas (MIMO), but real-world throughput is always well below the headline number.

### Cellular

Cellular networks (4G LTE and 5G) provide wide-area wireless connectivity from a carrier. In business networks they show up as backup WAN links, connectivity for remote kiosks or vehicles, and IoT devices in places with no wired service. Throughput and latency depend heavily on signal strength and how busy the local tower is.

### Satellite

Satellite links reach places nothing else can, such as ships, rural sites, and disaster zones. The key trade-off is **latency**:

- **Geostationary (GEO)** satellites orbit very high, so a round trip can take well over half a second. That delay hurts voice calls, video meetings, and interactive apps.
- **Low Earth orbit (LEO)** constellations orbit much closer, so latency is far lower and closer to that of terrestrial broadband.

Weather such as heavy rain can also degrade satellite signals.

## Wired media

### Twisted pair copper and Ethernet standards

Twisted pair cable contains four pairs of wires twisted together to cancel interference. **UTP** (unshielded) is the everyday choice. **STP** (shielded) adds foil or braid for electrically noisy areas such as factory floors.

Most Ethernet over copper has a maximum segment length of **100 meters**. Cable categories set what speeds the cable can reliably carry:

| Category | Common Ethernet use | Notes |
|---|---|---|
| Cat 5 | 100 Mbps (100BASE-TX) | Legacy |
| Cat 5e | 1 Gbps (1000BASE-T) | Still common in older buildings |
| Cat 6 | 1 Gbps at 100 m; 10 Gbps over shorter runs (about 55 m) | Tighter twists, less crosstalk |
| Cat 6a | 10 Gbps (10GBASE-T) at the full 100 m | Thicker cable |
| Cat 7 | 10 Gbps, fully shielded | Uncommon in practice |
| Cat 8 | 25 or 40 Gbps over short runs (up to 30 m) | Aimed at data center rack links |

Read Ethernet standard names in pieces: in `1000BASE-T`, `1000` is the speed in Mbps, `BASE` means baseband signaling, and `T` means twisted pair. Names ending in letters like `SR` or `LR` (for example `10GBASE-SR` and `10GBASE-LR`) are fiber standards for short reach and long reach.

### Coaxial cable

Coax has a single center conductor surrounded by insulation, a shield, and a jacket. Today you mainly meet it in cable TV and cable broadband, where **RG-6** is the usual type, terminated with an **F-type** connector. **RG-59** is an older, thinner type found in legacy video installs.

### Twinaxial and direct attach copper

**Twinaxial** cable uses two inner conductors in one shielded jacket. Its main network use is the **direct attach copper (DAC)** cable: a short cable with transceiver-shaped ends permanently attached. DACs are a cheap, low-power way to connect a server to a top-of-rack switch, or two switches in the same rack, typically over just a few meters.

### Fiber optic cable

Fiber carries light through a glass core. It is immune to electromagnetic interference, hard to tap without detection, and supports much longer distances than copper.

| Feature | Single-mode fiber (SMF) | Multimode fiber (MMF) |
|---|---|---|
| Core size | About 9 microns | 50 or 62.5 microns |
| Light source | Laser | LED or VCSEL laser |
| Typical distance | Kilometers (long-haul, campus to campus) | Up to a few hundred meters |
| Cost | Optics cost more | Cheaper optics |
| Common jacket color | Yellow | Orange or aqua |

The narrow core of single-mode fiber lets light travel in essentially one path, which limits signal spreading (modal dispersion) and allows long distances. Multimode's wider core allows many light paths, which is fine inside a building but limits reach.

### Plenum versus non-plenum

The **plenum** is the space above a drop ceiling or below a raised floor used for air circulation. Cable run through it must be **plenum-rated**, meaning its jacket resists fire and gives off less toxic smoke. Ordinary PVC-jacketed cable is **non-plenum** and belongs only in spaces that are not part of the air-handling system. Building and fire codes enforce this, so it is not optional.

## Transceivers

### Protocol

A transceiver is built for a specific protocol. Most are **Ethernet**, but storage networks often use **Fibre Channel** transceivers. Both ends of a link must agree on protocol, speed, and wavelength.

### Form factors

Modular transceivers let one switch serve many cable types. You buy the switch, then plug in the module that matches each link.

| Form factor | Typical speed |
|---|---|
| SFP (small form-factor pluggable) | 1 Gbps |
| SFP+ | 10 Gbps |
| QSFP (quad SFP) | Four lanes; about 4 Gbps total |
| QSFP+ | 40 Gbps (four 10 Gbps lanes) |

The "Q" means quad: four lanes in a single module. Higher-speed members of these families exist, but the four above are the ones to know first.

Most fiber links use two strands, one to send and one to receive. **Bidirectional (BiDi)** transceivers send and receive on different wavelengths over a single strand, which halves the fiber needed.

## Connector types

| Connector | Medium | How to recognize it |
|---|---|---|
| RJ45 | Twisted pair Ethernet | 8-pin modular plug with a latch |
| RJ11 | Telephone lines, DSL | Smaller modular plug, usually 2 or 4 wires used |
| F-type | Coax (cable TV, cable modem) | Threaded screw-on connector |
| BNC | Coax (legacy networks, video) | Bayonet twist-lock |
| LC | Fiber | Small square push-and-latch; common on SFP modules |
| SC | Fiber | Larger square push-pull connector |
| ST | Fiber | Round bayonet twist-lock |
| MPO | Fiber | Rectangular multi-fiber connector carrying many strands at once |

Quick memory aids: **LC** is the "little connector" that fits dense SFP ports, **ST** "sticks and twists," and **MPO** is "multi-fiber push-on," often used for high-speed QSFP optics that need several fiber pairs.

## Exam tips

- Match the medium to the scenario: long distance or electrical noise points to fiber; very long distance specifically points to single-mode.
- Remember the 100 m limit for twisted pair Ethernet and that Cat 6a is the category that runs 10 Gbps for the full 100 m.
- A link that will not come up with "good" cable often has mismatched transceivers, such as a single-mode optic on one end and multimode on the other, or different wavelengths.
- DAC cables are for very short, in-rack connections; they are not a substitute for fiber across a building.
- Any cable run through ceiling or floor air spaces must be plenum-rated.
- GEO satellite means high latency; if a scenario mentions laggy voice calls over satellite, latency is the culprit.

## Check yourself

1. A switch has a free SFP+ port. What speed is it designed for?
**Answer:** 10 Gbps.

2. You need to connect two buildings 8 km apart. Which fiber type fits best?
**Answer:** Single-mode fiber, because its narrow core and laser light source support long distances.

3. Which connector would you expect on the back of a cable modem for the incoming line?
**Answer:** An F-type connector on RG-6 coax.

4. Why might Wi-Fi on 2.4 GHz reach a back bedroom that 5 GHz cannot?
**Answer:** Lower frequencies lose less strength over distance and through walls, so 2.4 GHz has better range even though it offers less throughput.
