Most hardware calls start with a cable: the wrong one, a damaged one, or one plugged into the wrong port. Being able to name a connector on sight and know what it can carry is one of the most practical skills a technician has.

## Copper network cable

### Twisted pair and categories

Ethernet cabling uses four **twisted pairs** of copper wire. Twisting the pairs cancels out interference between them (crosstalk) and from outside sources. The **category** rating tells you the supported speed at a given length:

| Category | Common speed | Maximum length for that speed |
|---|---|---|
| Cat 5e | 1 Gbps | 100 m |
| Cat 6 | 1 Gbps; 10 Gbps on shorter runs | 100 m at 1 Gbps; about 55 m at 10 Gbps |
| Cat 6a | 10 Gbps | 100 m |
| Cat 8 | 25 or 40 Gbps | 30 m (data center links) |

Twisted-pair Ethernet ends in an **RJ45** (8P8C) connector. Don't confuse it with **RJ11**, the smaller telephone and DSL connector that usually carries only two or four wires.

### UTP, STP, and direct burial

- **Unshielded twisted pair (UTP)** relies only on the twists to reject noise. It is cheap, flexible, and used for almost all office cabling.
- **Shielded twisted pair (STP)** adds foil or braided shielding around the pairs or the whole cable. Use it near heavy electromagnetic interference such as motors, fluorescent ballasts, or manufacturing equipment. The shield must be grounded to be effective.
- **Direct burial** cable has a tough, waterproof jacket (often gel-filled) so it can be buried in the ground without conduit, for example between two buildings.

### T568A and T568B

T568A and T568B are the two standard pin-outs for terminating twisted pair in an RJ45 plug or jack. They differ only by swapping the orange and green pairs.

| Pin | T568A | T568B |
|---|---|---|
| 1 | White/green | White/orange |
| 2 | Green | Orange |
| 3 | White/orange | White/green |
| 4 | Blue | Blue |
| 5 | White/blue | White/blue |
| 6 | Orange | Green |
| 7 | White/brown | White/brown |
| 8 | Brown | Brown |

A **straight-through** (patch) cable uses the same standard on both ends, normally T568B. A **crossover** cable uses T568A on one end and T568B on the other. Most modern network ports detect and adjust automatically (auto-MDIX), so crossover cables are rarely needed today. What matters most is consistency: pick one standard for a building and use it everywhere.

In the wiring closet, horizontal runs are terminated on a **punchdown block** using a punchdown tool. **110 blocks** are used for data cabling and patch panels; older **66 blocks** are mostly found in telephone systems.

### Coaxial

**Coaxial** cable has a single center conductor, an insulating layer, a braided shield, and an outer jacket. It is used for cable TV, cable internet (from the wall to the cable modem), and satellite feeds. Today's standard is **RG-6**, terminated with a screw-on **F-type** connector.

### Plenum-rated cable

The **plenum** is the air-handling space above a drop ceiling or below a raised floor. If ordinary PVC-jacketed cable burns there, it releases toxic smoke into the building's air supply. **Plenum-rated** cable has a fire-resistant, low-smoke jacket, and building codes typically require it in those spaces. It costs more and is a little stiffer.

## Optical fiber

Fiber sends pulses of light through a glass core. It is immune to electromagnetic interference, hard to tap, and supports long distances.

| Type | Core | Light source | Distance |
|---|---|---|---|
| **Single-mode (SMF)** | Very thin (about 9 microns) | Laser | Kilometers; used between buildings and by carriers |
| **Multimode (MMF)** | Wider (50 or 62.5 microns) | LED or low-cost laser | Hundreds of meters; used inside buildings and data centers |

Common fiber connectors:

- **ST (straight tip)**: round, with a twist-and-lock bayonet mount. An older design.
- **SC (subscriber connector)**: square, push-pull snap-in.
- **LC (Lucent connector)**: small form factor, often in duplex pairs; very common in modern switches and SFP transceivers.

## Peripheral cables

| Cable | Key facts |
|---|---|
| **USB 2.0** | 480 Mbps (Hi-Speed). Practical cable limit about 5 m |
| **USB 3.0** | 5 Gbps (SuperSpeed, later renamed USB 3.2 Gen 1). Type-A ports are often blue inside |
| **Serial** | Legacy RS-232, usually on a **DB9** connector. Still used for console cables on switches, routers, and industrial gear, often through a USB-to-serial adapter |
| **Thunderbolt** | Carries data, video, and power. Versions 1 and 2 used the Mini DisplayPort connector; versions 3 and 4 use USB-C at 40 Gbps; version 5 raises that to 80 Gbps. Supports daisy-chaining |

Other connectors to recognize:

- **USB-C**: small, reversible, and used for data, charging, and video. The connector shape tells you nothing about speed; a USB-C cable may be USB 2.0, USB 3.x, USB4, or Thunderbolt.
- **MiniUSB** and **MicroUSB**: older small connectors. MiniUSB appears on older cameras and GPS units; MicroUSB was the standard on Android phones before USB-C. Neither is reversible.
- **Lightning**: Apple's 8-pin reversible connector for older iPhones and iPads. Newer Apple devices have moved to USB-C.
- **Molex**: the 4-pin internal power connector for older drives and fans, providing 12 V and 5 V.

## Video cables

| Cable | Signal | Notes |
|---|---|---|
| **VGA** | Analog | 15-pin DE15 (often called HD15) connector, three rows, usually blue; video only |
| **DVI** | Digital and/or analog | DVI-D is digital only, DVI-A analog only, DVI-I both; single-link and dual-link versions; video only |
| **HDMI** | Digital | Video and audio in one cable; full-size, mini, and micro connectors; standard on TVs |
| **DisplayPort** | Digital | Video and audio; full-size connector has a latch; Mini DisplayPort on some laptops; supports daisy-chaining monitors with MST |
| **USB-C** | Digital | Carries DisplayPort video through DisplayPort Alternate Mode, if the port supports it |

## Hard drive cables

- **SATA** uses a thin 7-pin data cable and a separate 15-pin SATA power connector from the power supply. SATA revision 3 runs at 6 Gbps.
- **eSATA** is the external version, with a shielded, more robust connector. It does not supply power on its own, and it has largely been replaced by USB 3.x and Thunderbolt.

## Adapters

Adapters bridge mismatched ports, but they cannot always convert the signal:

- **DVI-D to HDMI** works with a simple passive adapter because both carry the same kind of digital video (audio may not pass).
- **HDMI or DisplayPort to VGA** needs an **active** converter, because it must change digital into analog.
- **USB to Ethernet**, **USB to serial**, and **USB-C multiport** adapters (docks and dongles) add ports that thin laptops lack.

## Exam tips

- **RJ45** is 8 pins for Ethernet; **RJ11** is the smaller phone connector.
- Same standard on both ends is straight-through; **A on one end and B on the other** is crossover.
- **Plenum** is about fire safety in air-handling spaces, not about interference. **STP** is about interference.
- **Single-mode** fiber uses a laser over long distances; **multimode** is for shorter runs inside buildings.
- **VGA** is analog; HDMI and DisplayPort are digital and carry audio; DVI carries no audio.
- A USB-C connector says nothing about speed or video support; check the port's actual capabilities.
