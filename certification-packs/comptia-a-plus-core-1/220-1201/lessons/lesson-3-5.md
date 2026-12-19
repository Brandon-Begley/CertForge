Building or upgrading a PC comes down to making parts fit and work together: the board has to fit the case, the CPU has to fit the socket, and the firmware has to be set up so the system boots securely. Most "it won't fit" and "it won't boot" tickets trace back to one of the ideas in this lesson.

## Motherboard form factors

The form factor sets the board's size, mounting-hole positions, and the layout of the rear I/O area. A case lists which form factors it accepts, and a larger case usually also accepts smaller boards.

| Form factor | Approximate size | Typical use |
|---|---|---|
| ATX | 12 x 9.6 in (305 x 244 mm) | Full-size desktops and workstations; up to seven expansion slots |
| microATX (mATX) | 9.6 x 9.6 in (244 x 244 mm) | Budget and office desktops; up to four slots; fits most ATX cases |
| Mini-ITX | 6.7 x 6.7 in (170 x 170 mm) | Small form factor PCs, home theater boxes, kiosks; usually one slot |

Smaller boards trade away expansion slots, memory slots, and sometimes cooling room. If a user needs several add-on cards, a Mini-ITX build is the wrong choice.

## Connectors on the board

- **PCI** is the older parallel expansion bus. You will mostly see it on legacy equipment, and a PCI card will not fit a PCIe slot.
- **PCIe** (PCI Express) uses serial point-to-point lanes. Slots are labeled by lane count: x1, x4, x8, and x16. A smaller card works in a larger slot, and the link runs at the lower of the two capabilities. Graphics cards normally go in the x16 slot nearest the CPU.
- **Power connectors**: the main 24-pin ATX connector, plus a 4-pin or 8-pin 12 V connector near the CPU socket for processor power. Forgetting the CPU power connector is a classic "no POST" mistake.
- **SATA** ports connect internal hard drives, SSDs, and optical drives with a 7-pin data cable.
- **eSATA** is an external version of SATA with a shielded connector; it has largely been replaced by USB and Thunderbolt.
- **Headers** are pin rows for case connections: front-panel power and reset switches and LEDs, front USB ports, front audio, and fans.
- **M.2** slots hold small add-in cards, most often SSDs. An M.2 SSD may use the SATA protocol or the much faster NVMe protocol over PCIe lanes, so check that the slot supports the drive type. M.2 cards are notched with keys (M key is typical for NVMe SSDs) and come in lengths such as 2242, 2260, and 2280.

## Motherboard and CPU compatibility

The CPU must match the board's **socket** and be supported by its **chipset** and firmware version.

- **Intel** desktop CPUs have used LGA (land grid array) sockets for many generations: the pins are in the socket and the CPU has flat contact pads.
- **AMD** used PGA (pin grid array) sockets such as AM4, where the pins are on the CPU. Its newer AM5 desktop socket switched to LGA.
- Sockets are not interchangeable between vendors or across most generations, even when the physical size looks similar.
- **Multisocket** boards hold two or more CPUs and are found in servers and high-end workstations. They normally need matching processors and server-class memory.

A board may physically accept a newer CPU in the same socket but need a firmware update first to recognize it. Read the board maker's CPU support list before buying.

## CPU architecture and cores

| Architecture | Where you see it | Notes |
|---|---|---|
| x86 / x64 | Most Windows desktops, laptops, servers | x64 is the 64-bit extension; 32-bit x86 systems can address only about 4 GB of RAM |
| ARM | Phones, tablets, many newer laptops, some servers | RISC design focused on power efficiency; software must be built for ARM or run through emulation |

A **core** is an independent processing unit inside one CPU package. More cores help with multitasking and parallel workloads. Many CPUs also run two threads per core (Intel calls this Hyper-Threading; AMD calls it SMT), which improves use of each core but is not the same as doubling the core count. Some recent designs mix performance cores and efficiency cores on the same chip.

## BIOS/UEFI settings

Modern systems use **UEFI** firmware, which replaced the legacy BIOS. UEFI supports GPT disks larger than 2 TB, a graphical setup screen, and Secure Boot. Settings a technician commonly changes:

- **Boot options**: the boot order, plus whether to boot in UEFI or legacy (CSM) mode. Put the internal drive first after installing an OS so a forgotten USB stick does not hijack startup.
- **USB permissions**: enable or disable USB ports or USB booting, useful for kiosks and data-loss prevention.
- **TPM**: turn the Trusted Platform Module on or off and clear it. The firmware TPM may be labeled with a vendor name such as Intel PTT or AMD fTPM.
- **Secure Boot**: allows only boot loaders signed with trusted keys, which blocks many bootkits. Windows 11 requires a Secure Boot capable UEFI system with TPM 2.0.
- **Passwords**: a *boot* (power-on, user) password must be entered before the system starts; a *BIOS* (supervisor, setup) password protects the firmware settings themselves.
- **Fan considerations and temperature monitoring**: set fan curves, view CPU and system temperatures, and configure alerts or shutdown thresholds.

## Virtualization and encryption support

Running a hypervisor such as Hyper-V needs CPU virtualization extensions: **Intel VT-x** or **AMD-V** (AMD sometimes labels it SVM). These are frequently disabled by default and must be enabled in the firmware. If a hypervisor reports that virtualization is not available, check this setting first.

For encryption:

- A **TPM** is a chip (or firmware function) on the motherboard that securely stores keys and measures the boot process. BitLocker uses it so a drive unlocks only on the original, untampered system.
- A **hardware security module (HSM)** is a dedicated, tamper-resistant device, often a PCIe card or network appliance, that generates and stores keys for many systems, such as a certificate authority or payment servers. Think "TPM for one PC, HSM for the enterprise."

## Expansion cards

| Card | Why add it |
|---|---|
| Video card | Dedicated GPU for gaming, CAD, or more and higher-resolution monitors; often needs PCIe power cables from the PSU |
| Sound card | Better audio quality or more inputs and outputs than the onboard chip |
| Capture card | Records or streams video from an external source such as a game console or camera |
| Network interface card | Adds faster speeds (such as 10 GbE), extra ports, fiber, or Wi-Fi |

Install cards with the power off and an ESD strap on, secure them with the bracket screw, and install the correct driver. If the card replaces an onboard device, disable the onboard one in firmware if conflicts appear.

## Cooling

- **Fans** move air through the case; a clear front-to-back, bottom-to-top airflow path matters as much as fan count.
- **Heat sinks** are metal fins that pull heat away from the CPU, chipset, or M.2 drive.
- **Thermal paste or pads** fill the microscopic gaps between the CPU and the cooler. Clean off the old paste with isopropyl alcohol and apply a small fresh amount whenever a cooler is removed.
- **Liquid cooling** pumps coolant from a block on the CPU to a radiator with fans. It handles high heat loads quietly but adds pump and leak risks.

Overheating symptoms include sudden shutdowns, throttled performance, and loud fans.

## Exam tips

- Match the form factor to the case and to the number of slots needed; Mini-ITX is the smallest of the three.
- An M.2 slot does not guarantee NVMe support; check whether the slot supports SATA, NVMe, or both.
- A hypervisor that refuses to run usually means VT-x or AMD-V is disabled in UEFI.
- A boot password stops the computer from starting; a BIOS/setup password only protects firmware settings.
- TPM lives on one computer's motherboard; an HSM is a dedicated device that protects keys for many systems.
- After replacing a cooler, always use fresh thermal paste.
