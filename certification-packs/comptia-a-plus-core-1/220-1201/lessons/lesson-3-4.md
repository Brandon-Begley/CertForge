Storage choices decide how fast a system boots, how much data it can hold, and whether a single failed drive means lost data. A technician needs to match drive type, interface, and form factor to the slot available, and to explain what each RAID level protects against.

## Hard disk drives (HDDs)

A **hard disk drive** stores data magnetically on spinning platters, read by heads on an actuator arm. Because it has moving parts, an HDD is slower than solid-state storage and more vulnerable to drops and shocks, but it offers the lowest cost per terabyte. That makes HDDs the usual choice for bulk storage, backups, and NAS arrays.

### Spindle speed

Platter speed is measured in **revolutions per minute (RPM)**. Faster spinning means lower latency and higher throughput, but also more heat, noise, and power use.

| RPM | Typical use |
|---|---|
| 5,400 | Laptops, low-power and archival drives |
| 7,200 | Standard desktop and NAS drives |
| 10,000 | Older enterprise and performance drives |
| 15,000 | Enterprise servers needing the fastest HDD access |

Even a 15,000 RPM drive is far slower at random reads than an SSD.

### Form factors

- **3.5-inch**: desktops, NAS units, and servers. Larger platters hold more data.
- **2.5-inch**: laptops and many servers. 2.5-inch is also the common size for SATA SSDs, so one drive bay can hold either.

## Solid-state drives (SSDs)

An **SSD** stores data in NAND flash memory with no moving parts. Benefits include much faster access times, silent operation, lower power use, and better shock resistance. SSDs cost more per terabyte than HDDs and their flash cells wear out after a very large number of writes, which manufacturers express as an endurance rating.

### Communication interfaces

The interface determines the drive's top speed far more than the form factor does.

| Interface | How it connects | Approximate ceiling | Notes |
|---|---|---|---|
| **SATA** | SATA controller, 6 Gbps link | About 550 to 600 MB/s | Same interface used by HDDs; very compatible |
| **NVMe over PCIe** | Directly on PCI Express lanes (typically x4) | Several GB/s, rising with each PCIe generation | Protocol designed for flash; much lower latency |
| **SAS** (Serial Attached SCSI) | SAS controller or host bus adapter | 12 Gbps per link for SAS-3 | Enterprise servers and storage arrays; dual-port options for redundancy |

**PCIe** is the bus, and **NVMe** is the protocol that runs over it to talk to flash storage. NVMe drives can come as M.2 cards, as add-in PCIe cards, or in 2.5-inch U.2 enclosures for servers.

A SAS controller can usually also run SATA drives, but a SATA controller cannot run SAS drives.

### Form factors

- **2.5-inch**: looks like a laptop hard drive and uses SATA data and power cables. A drop-in upgrade for older systems.
- **M.2**: a small card that plugs straight into a motherboard slot, with no cables. The size code gives width and length in millimeters: **2280** is 22 mm wide and 80 mm long, the most common size; 2242 and 2230 are shorter variants for small devices.
- **mSATA**: an older, smaller card format for SATA SSDs, used in some laptops before M.2 replaced it.

**The M.2 trap:** M.2 is a *form factor*, not a speed. An M.2 drive may be either **SATA** or **NVMe**, and an M.2 slot may support one or both. Notches in the edge connector (called keys) help: **M-key** drives are typically NVMe using PCIe x4, while **B+M-key** drives are typically SATA. Always check the motherboard manual to see what each M.2 slot supports. An M.2 SATA drive in an NVMe-only slot will not be detected.

## Drive configurations: RAID

**RAID (Redundant Array of Independent Disks)** combines multiple drives so they appear as one volume, for speed, fault tolerance, or both. RAID can be provided by a dedicated controller, by motherboard firmware, or by software in the OS.

| Level | Method | Minimum drives | Drive failures tolerated | Usable capacity |
|---|---|---|---|---|
| **RAID 0** | Striping | 2 | None; one failure loses the whole array | 100% of total |
| **RAID 1** | Mirroring | 2 | One (in a two-drive mirror) | 50% |
| **RAID 5** | Striping with distributed parity | 3 | One | Total minus one drive |
| **RAID 6** | Striping with double distributed parity | 4 | Two | Total minus two drives |
| **RAID 10** | A stripe across mirrored pairs (1+0) | 4 | At least one; more if failures land in different mirrors | 50% |

Worked example: five 4 TB drives in RAID 5 give (5 − 1) x 4 = **16 TB** usable. The same five drives in RAID 6 give (5 − 2) x 4 = **12 TB**.

Key points:

- **RAID 0** is about speed only. It has the word "redundant" in its name but provides no redundancy.
- **RAID 1** is simple and is common for OS drives in servers.
- **RAID 5 and 6** use **parity**, calculated data that allows a missing drive's contents to be rebuilt. Writes are slower because parity must be calculated. During a rebuild, a RAID 5 array has no remaining protection, which is one reason RAID 6 is preferred for large drives.
- **RAID 10** gives strong performance and fault tolerance at the cost of half the raw capacity.

**RAID is not a backup.** It protects against a drive failing, not against deletion, ransomware, corruption, or theft, all of which are copied across the array immediately.

## Removable storage

- **Flash drives** (USB thumb drives) are portable and cheap. Their speed depends on both the drive and the USB version of the port.
- **Memory cards** are used in cameras, phones, drones, and handheld devices. **SD** cards are the most common, with **microSD** for phones and small devices. Capacity classes include SDHC (up to 32 GB) and SDXC (up to 2 TB). Older or professional cameras may use CompactFlash or newer high-speed formats. A card reader may support only some formats, so a card that works in a camera but not a laptop can be a reader compatibility issue.

## Optical drives

Optical drives read discs with a laser. They are mostly legacy now, but still appear for software archives, media, and some regulated record keeping.

| Disc | Typical capacity |
|---|---|
| CD | About 700 MB |
| DVD | 4.7 GB single layer, 8.5 GB dual layer |
| Blu-ray | 25 GB single layer, 50 GB dual layer |

Drive labels indicate capability: **-ROM** reads only, **-R** writes once, **-RW** (or -RE for Blu-ray) can be rewritten. A Blu-ray drive can generally read DVDs and CDs, but a DVD drive cannot read Blu-ray discs.

## Exam tips

- **M.2 is a form factor, not a protocol**; an M.2 drive may be SATA or NVMe. Check the slot.
- **NVMe** runs over **PCIe** lanes and is much faster than SATA, which tops out around 600 MB/s.
- **SAS** is the enterprise interface; it appears in servers and storage arrays, not typical desktops.
- RAID 0 has **no** fault tolerance; RAID 5 needs **3** drives and survives one failure; RAID 6 needs **4** and survives two; RAID 10 needs **4**.
- Capacity math: RAID 5 loses one drive's worth, RAID 6 loses two, RAID 1 and RAID 10 lose half.
- **RAID is not a backup.**
