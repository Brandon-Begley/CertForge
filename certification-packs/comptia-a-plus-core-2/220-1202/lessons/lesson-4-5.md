Computers are full of materials that are harmful in a landfill, and they are sensitive to heat, moisture, dust, and dirty power. A technician needs to know how to dispose of equipment responsibly and how to set up an environment where hardware lasts.

## Safety data sheets (SDS / MSDS)

A **material safety data sheet (MSDS)** is a document from a product's manufacturer describing its hazards and how to handle it safely. Under the internationally harmonized format (GHS), adopted in the US by OSHA, the document is now called a **safety data sheet (SDS)** with a standard set of sections, but the older MSDS name is still widely used. Expect to find:

- Product identification and hazards (flammable, irritant, toxic)
- Safe handling and storage instructions
- Personal protective equipment to use
- First aid measures and what to do after exposure
- Spill and leak cleanup procedures
- Disposal considerations

Check the SDS before using cleaning solvents, handling toner, or dealing with leaking batteries, and before deciding how to dispose of a product. Workplaces that use hazardous chemicals are generally required to keep these sheets available to employees.

## Proper disposal

Disposal rules vary by country, state, and city, so always check local regulations. General principles:

### Batteries

- **Lithium-ion and lithium polymer** (laptops, phones, tablets): never put them in regular trash or recycling bins. Damaged lithium batteries can catch fire in garbage trucks and processing facilities. Take them to a battery recycling program. Tape the terminals or bag them individually to prevent short circuits.
- A **swollen battery** should be removed from service immediately. Do not puncture, crush, or charge it; store it away from flammable materials and recycle it through an appropriate program.
- **Nickel-based and lead-acid batteries** (older laptops, UPS units) contain heavy metals and must be recycled. Lead-acid UPS batteries are commonly accepted by battery retailers and recyclers.
- Rules for ordinary alkaline batteries differ by locality; some places allow household disposal and others require recycling.

### Toner

Toner is an extremely fine powder that can irritate lungs and make a mess.

- Return empty cartridges through the manufacturer's or a third-party recycling program, or follow the SDS and local rules.
- Clean spills with a vacuum designed for toner, which has a very fine filter. A regular vacuum can blow fine particles back into the air, and fine toner dust can even be a fire risk in some vacuums.
- Wash toner off skin and clothing with cold water; heat can help fuse it.

### Other devices and assets

- Monitors, computers, phones, and printers may contain lead, mercury (older backlit displays), cadmium, and other hazardous materials. Use certified e-waste recyclers.
- **Data first**: wipe or destroy storage media before devices leave your control, and get a certificate of destruction or recycling when using a vendor. Update the asset records to show the device was retired.
- Donating or reselling working equipment is often the greenest option, but only after secure data removal.

## Temperature, humidity, and ventilation

| Factor | Too low | Too high |
|---|---|---|
| Temperature | Rarely a problem indoors, though condensation can form when cold equipment is brought into a warm room | Overheating, throttling, random shutdowns, shorter component life |
| Humidity | Dry air increases static buildup and ESD risk | Condensation and corrosion on circuits and contacts |

Aim for a cool, stable temperature and moderate humidity. Data centers usually follow the equipment manufacturers' and industry guidelines for exact ranges. When moving equipment from a cold vehicle into a warm building, let it reach room temperature before powering it on so any condensation evaporates.

**Ventilation** removes heat. Keep vents and fans unobstructed, maintain clearance around equipment, and do not stack devices so that one exhausts hot air into another's intake.

### Location and equipment placement

- Keep computers off the floor where possible, away from dust, foot traffic, and spills.
- Avoid placing equipment in direct sunlight, near heaters or HVAC vents, or under water pipes.
- Put servers and network gear in a dedicated, cooled, secured room or rack.
- Industrial or dusty environments (workshops, warehouses) may need enclosures or filtered cases.

## Dust cleanup

Dust insulates components and clogs heat sinks and fans, raising temperatures.

- Power down and unplug before cleaning.
- **Compressed air**: use short bursts, keep the can upright so liquid propellant does not spray out, and hold fans still so they are not spun past their rated speed. Do it in a ventilated area or outside, and wear safety goggles and a mask.
- **Vacuums**: use an electronics-rated (ESD-safe) vacuum. Ordinary household vacuums can generate static and are not designed for fine particles. A vacuum is useful for collecting dust instead of just blowing it around the room.
- Clean filters on cases and equipment on a regular schedule, more often in dusty locations.

## Power problems and protection

| Event | What happens | Typical effect |
|---|---|---|
| Surge or spike | Voltage rises above normal; a spike is very brief, a surge lasts a little longer | Damaged power supplies and components |
| Brownout (sag) | Voltage drops below normal for a period while power stays on | Instability, reboots, stress on power supplies |
| Blackout | Total loss of power | Immediate shutdown, possible data loss and file corruption |

### Surge suppressor

A surge suppressor (surge protector) diverts excess voltage away from connected devices. Compare models by their **joule rating** (how much energy it can absorb over its life; higher is better) and **clamping voltage** (the level at which it starts diverting; lower is better). Surge suppressors do nothing for brownouts or blackouts, and the protective components wear out after absorbing surges. A plain power strip without surge components offers no protection.

### Uninterruptible power supply (UPS)

A UPS contains a battery that supplies power when utility power fails or drops too low, giving equipment time to keep running briefly or shut down cleanly. Most also include surge protection.

- **Standby (offline)**: switches to battery when it detects a problem; least expensive.
- **Line-interactive**: can correct moderate brownouts and overvoltage without switching to battery; common for small servers and network gear.
- **Online (double-conversion)**: equipment always runs from the inverter, so there is no transfer time; best protection, highest cost.

Size a UPS by the load (in watts and VA) and the runtime you need. Connect it to the computer with a USB or network cable and configure automatic shutdown software. Laser printers are usually not plugged into a UPS because their fusers draw large bursts of power.

## Exam tips

- MSDS/SDS documents tell you how to handle, clean up, and dispose of a material. Check it before disposing of chemicals or toner.
- Lithium-ion batteries go to recycling, never the trash. Swollen batteries come out of service immediately.
- Low humidity raises ESD risk; high humidity risks condensation and corrosion.
- A surge suppressor handles spikes and surges only. Brownouts and blackouts need a UPS.
- Use toner-rated vacuums for toner spills and ESD-safe vacuums for electronics; hold fans when using compressed air.
- Let cold equipment warm to room temperature before powering it on.
