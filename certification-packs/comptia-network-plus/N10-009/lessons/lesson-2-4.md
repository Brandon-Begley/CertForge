The best network design still fails if the equipment overheats, loses power, or sits in a closet anyone can walk into. Physical installation decisions about racks, cabling, power, and environment decide how reliable the network is long before any configuration is typed.

## Wiring closets: MDF and IDF

Most buildings use a hierarchy of telecommunications rooms.

| Room | Role | Typical contents |
|---|---|---|
| MDF (main distribution frame) | The central point where outside services enter and where the core lives | ISP demarcation, core switches, routers, firewalls, often servers |
| IDF (intermediate distribution frame) | A closet that serves a floor or wing and connects back to the MDF | Access switches, patch panels, a small UPS |

Horizontal cabling runs from wall jacks to the nearest IDF. Backbone (vertical) cabling, usually fiber, links each IDF back to the MDF. Placing IDFs so that copper runs stay within the **100 meter** limit for twisted-pair Ethernet is a key planning step.

## Racks

### Rack size

Equipment is measured in **rack units (U)**. One U is **1.75 inches** (44.45 mm) of vertical space. A server listed as 2U takes 3.5 inches. Standard network racks are **19 inches** wide between the mounting rails, and a common full-height rack offers **42U**.

Rack choices to consider:

- **Two-post racks:** open frames, good for patch panels and light switches.
- **Four-post racks and enclosed cabinets:** support deep, heavy servers and can be locked.
- **Wall-mount racks:** small closets or branch offices.

Plan for growth: leave free U space, and put heavy items such as UPS units near the bottom for stability.

### Port-side exhaust and port-side intake

Network gear moves air either front to back or back to front. Vendors describe this relative to the side with the network ports:

- **Port-side exhaust:** air enters on the non-port side and leaves on the port side.
- **Port-side intake:** air enters on the port side and leaves on the opposite side.

This matters because data centers arrange racks in **hot aisles and cold aisles**. Every device in a row must pull cool air from the cold aisle and push warm air into the hot aisle. A switch with the wrong airflow direction ends up breathing the hot exhaust of its neighbors. Many switches offer fan modules in either direction, so order the one that matches how the switch will be mounted.

### Lockable equipment

Racks, cabinets, and the rooms they sit in should lock. Physical access to a switch console port or the back of a server often defeats software security entirely. Use locked cabinet doors, keyed or badge-controlled room access, and keep a record of who can enter.

## Cabling termination

### Patch panels

A **patch panel** is where permanent horizontal cable runs are terminated (punched down) at the back. Short **patch cables** on the front connect panel ports to switch ports. Benefits:

- The permanent in-wall cabling is never moved, so it is not damaged.
- Moves and changes take seconds: re-patch instead of re-running cable.
- Ports can be labeled to match wall jacks, which speeds troubleshooting.

### Fiber distribution panels

A **fiber distribution panel** does the same job for fiber. It protects delicate fiber splices and terminations, manages bend radius, and presents connectors (such as LC or SC) on the front for fiber patch cords.

### Cable management

Use horizontal and vertical cable managers, label both ends of every cable, and avoid sharp bends. Neat cabling improves airflow and makes it much easier to trace a link during an outage.

## Power

### UPS

An **uninterruptible power supply (UPS)** uses batteries to keep equipment running through short outages, sags, and surges, and to give systems time to shut down cleanly or for a generator to start.

| UPS type | How it works | Notes |
|---|---|---|
| Standby (offline) | Load runs on utility power; switches to battery when power fails | Cheapest; brief transfer time |
| Line-interactive | Adds voltage regulation to correct sags and swells without using the battery | Common for network closets |
| Online (double conversion) | Load always runs from the inverter, so there is no transfer time | Best protection; used for critical systems |

A UPS is for bridging short gaps. Long outages need a **generator**, with the UPS covering the seconds until it takes the load.

### PDU

A **power distribution unit (PDU)** is the power strip of the rack world. Basic PDUs just distribute power. **Metered** PDUs show current draw, and **switched** or managed PDUs let you remotely power cycle individual outlets, which is very helpful for rebooting a frozen device at a remote site.

### Power load

Add up the power every device in the rack can draw and compare it with the rating of the circuit, PDU, and UPS. Keep a safety margin rather than loading a circuit to its limit. UPS capacity is listed in both **volt-amperes (VA)** and **watts (W)**, and the watt figure is usually lower, so size using watts. Dual power supplies should connect to two different PDUs, ideally fed from separate circuits, so a single failure does not drop the device.

### Voltage

Equipment must match the supply voltage. In North America, standard outlets provide about **120 V**, while data centers often use **208 V** circuits for efficiency. Much of the world uses about **230 V**. Most modern power supplies are auto-ranging, but always check ratings and plug types before installing.

## Environmental factors

### Temperature

Equipment generates heat continuously. A widely used industry guideline (ASHRAE) recommends equipment inlet air of roughly **18 to 27 degrees Celsius** (about 64 to 81 degrees Fahrenheit). Too hot and devices throttle, fail early, or shut down. Measure temperature at the equipment intakes, not at the room thermostat.

### Humidity

- **Too dry:** static electricity builds up, raising the risk of electrostatic discharge (ESD) damage.
- **Too humid:** moisture can condense on cool surfaces and cause corrosion or shorts.

Monitor humidity along with temperature, and alert on both.

### Fire suppression

Ordinary sprinklers protect the building but destroy electronics. Equipment rooms often use:

- **Clean agent or inert gas systems** that extinguish fire without leaving residue or damaging equipment.
- **Pre-action sprinklers**, where pipes stay dry until a detector first fills them, reducing the risk of accidental water damage.

Use the correct fire extinguisher class for electrical fires, and make sure everyone knows the procedures, because some gas systems require people to leave the room before they discharge.

## Exam tips

- MDF is the central room where services enter; IDFs serve floors or areas and connect back to the MDF.
- 1U equals 1.75 inches; racks are 19 inches wide; 42U is a common full height.
- Match airflow (port-side intake or exhaust) to hot aisle/cold aisle layout.
- Online (double-conversion) UPS gives the cleanest power with no transfer time; a generator handles long outages.
- Low humidity means ESD risk; high humidity means condensation.
- Switched PDUs allow remote power cycling of individual outlets.

## Check yourself

1. How much vertical rack space does a 4U device use?
**Answer:** 7 inches (4 x 1.75 inches).

2. Which closet type usually holds the ISP demarcation and core switches?
**Answer:** The MDF.

3. Which UPS type has no transfer time because the load always runs from the inverter?
**Answer:** Online (double conversion).

4. Why is very low humidity a concern in a server room?
**Answer:** It increases the risk of electrostatic discharge damaging equipment.
