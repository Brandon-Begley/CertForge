The power supply unit (PSU) feeds every other component, so a wrong choice shows up as random reboots, a system that will not start under load, or a dead machine after a move overseas. Choosing a PSU means matching its input to the building's power, its outputs and connectors to the components, and its capacity and efficiency to the workload.

## What a PSU does

A desktop PSU converts **AC** (alternating current) from the wall outlet into the low-voltage **DC** (direct current) that computer components use. It also provides a small standby voltage so the system can respond to the power button, wake-on-LAN, and USB charging while "off."

Never open a PSU. Its capacitors can hold a dangerous charge even after it is unplugged. A failed PSU is replaced, not repaired, by a desktop technician.

## Input voltage: 110-120 VAC vs. 220-240 VAC

Wall power differs by region:

| Input | Where | Typical frequency |
|---|---|---|
| 110-120 VAC | North America, parts of Central and South America, Japan (100 V) | 60 Hz in North America |
| 220-240 VAC | Most of Europe, Asia, Africa, Australia | 50 Hz in most of these regions |

Most modern PSUs are **auto-switching** (auto-ranging) and accept roughly 100-240 VAC without any setting. Some older or budget units have a **manual voltage selector switch** on the back. If a unit set to 230 V is plugged into a 115 V outlet, it simply gets too little voltage and may not start; if a unit set to 115 V is plugged into a 230 V outlet, it can be destroyed. Always check the switch, or the label, before plugging in equipment that has traveled.

## Output voltages: 3.3 V, 5 V, and 12 V

The PSU produces several DC voltages, often called rails:

| Rail | Typical loads |
|---|---|
| +12 V | CPU (through the 4/8-pin connector), graphics cards, fans, drive motors; the rail that carries most of the power in a modern PC |
| +5 V | USB ports, some drive electronics, older logic |
| +3.3 V | Chipset, memory, some expansion cards and M.2 devices |

The PSU also supplies a +5 V standby line, and a -12 V line kept mostly for legacy compatibility. When troubleshooting with a multimeter or power supply tester, readings should be within a small tolerance of these values (ATX allows roughly plus or minus 5 percent on the main rails).

## Connectors

| Connector | Purpose |
|---|---|
| 20+4 pin ATX main | Main motherboard power; the 4-pin section detaches so it fits older 20-pin boards |
| 4-pin or 8-pin 12 V (EPS/ATX12V) | Dedicated CPU power near the socket; some 8-pin connectors split as 4+4 |
| 6-pin and 8-pin PCIe | Graphics card power; 8-pin is often sold as 6+2 |
| 16-pin 12VHPWR / 12V-2x6 | Single high-power cable used by some recent high-end graphics cards |
| SATA power (15-pin) | SATA hard drives, SSDs, and optical drives; supplies 3.3, 5, and 12 V |
| Molex (4-pin peripheral) | Older drives, fans, and accessories; 5 V and 12 V |

The **20+4 pin** design exists for backward compatibility. Older motherboards used a 20-pin main connector, and the ATX 2.x standard added four more pins to supply more current. A 20+4 cable plugs into either: use all 24 pins on a 24-pin board, or set the 4-pin section aside on a 20-pin board.

The 8-pin CPU connector and the 8-pin PCIe connector look similar but are keyed differently and wired differently. Do not force one into the other.

## Wattage rating

The wattage rating is the maximum continuous power the PSU can deliver to the components. To size one:

1. Add up the expected draw of the major parts, especially the CPU and graphics card (the GPU is often the biggest consumer).
2. Add the smaller loads: drives, fans, memory, USB devices.
3. Leave headroom, often 20 to 30 percent or more, for load spikes, future upgrades, and component aging.

Example: a CPU rated around 125 W and a graphics card around 220 W, plus roughly 75 W for everything else, total about 420 W. A 550 to 650 W supply leaves comfortable headroom. An undersized PSU often shows up as a PC that runs fine at the desktop but shuts off or reboots when a game or render starts. The graphics card maker usually lists a recommended minimum PSU size, which is a good sanity check.

## Energy efficiency

Efficiency is how much of the AC power drawn from the wall reaches the components as DC; the rest becomes heat. A 500 W load on a 90 percent efficient PSU pulls about 556 W from the wall. Higher efficiency means lower electricity bills, less heat, and often quieter fans.

The **80 PLUS** certification program labels PSUs by efficiency at several load levels. The basic level requires at least 80 percent efficiency, and higher tiers (Bronze, Silver, Gold, Platinum, Titanium) require progressively more. Efficiency is usually best at mid-range loads, another reason not to run a PSU near its maximum constantly.

## Modular power supplies

| Type | Cables |
|---|---|
| Non-modular | All cables permanently attached; unused ones must be tied out of the way |
| Semi-modular | Essential cables (24-pin, CPU) fixed; the rest detachable |
| Fully modular | Every cable detachable |

Modular designs reduce clutter and improve airflow, especially in small cases. One caution: modular cables are not standardized between manufacturers or even between product lines. Plugging another PSU's modular cable into a new unit can send the wrong voltage to a pin and destroy drives or the motherboard. Use only the cables that came with that PSU.

## Redundant power supplies

Servers and network equipment often have two or more **redundant**, hot-swappable PSUs. Each can carry the full load alone, so if one fails the system keeps running, and the failed module can be replaced without shutting down. For best protection, connect each PSU to a different power circuit or UPS. Redundant power is a high-availability feature; it does not replace a UPS for outages.

## Exam tips

- A manual input switch set to 115 V on a 230 V circuit can destroy the PSU; auto-switching units avoid this.
- +12 V powers the CPU, GPU, and motors; 3.3 V and 5 V serve logic, memory, USB, and drive electronics.
- 20+4 pin connectors fit both old 20-pin and current 24-pin motherboards.
- Random shutdowns only under heavy load point to an undersized or failing PSU.
- Never mix modular cables from different PSUs.
- Redundant PSUs keep a server running through a PSU failure, not through a building power outage.
