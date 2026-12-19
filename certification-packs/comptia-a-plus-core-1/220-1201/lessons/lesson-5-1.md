When a computer will not start, shuts itself off, or crashes at random, the cause is usually one of four core parts: the motherboard, the memory, the processor, or the power supply. Learning to read the symptoms lets you narrow the problem down quickly instead of swapping parts at random.

## Start with a method

Hardware troubleshooting works best from the outside in and from the simplest cause to the most complex:

1. Ask what changed. A new RAM stick, a BIOS update, a move to a new desk, or a storm the night before are all strong clues.
2. Check the easy things first: the wall outlet, the power strip switch, the power cable, and the PSU's own rear switch.
3. Watch and listen during startup. Fans, lights, beeps, and on-screen messages all carry information.
4. Strip the system down to the minimum (motherboard, CPU with cooler, one RAM module, PSU, and video) and add parts back one at a time.
5. Swap in known-good parts to confirm a suspected failure before ordering a replacement.

Always power off and unplug the system, and use ESD protection, before opening the case.

## No power, or power with nothing on screen

| What you see | Likely direction |
|---|---|
| No lights, no fans, nothing at all | Outlet, cable, PSU switch, failed PSU, or a front-panel power button not connected to the motherboard header |
| Fans spin briefly then stop | Short circuit (for example a loose screw touching the board), a missing CPU power cable, or a failing PSU |
| Fans and lights run but the screen stays blank | Monitor input or cable, missing or unseated RAM, unseated video card, or a monitor plugged into the motherboard's video port when a separate graphics card is installed |
| Screen stays blank after a firmware update or setting change | Corrupted or misconfigured firmware; clearing the CMOS settings may help |

A **PSU tester** or a **multimeter** confirms whether the supply is producing its expected voltages (the main rails are +3.3 V, +5 V and +12 V). Never open a power supply itself; its capacitors can hold a dangerous charge even when unplugged. A failed PSU is replaced, not repaired.

Remember that the 24-pin main connector is not the only power the board needs. Modern boards also need a separate 4- or 8-pin CPU power connector, and many graphics cards need their own PCIe power cables. A missing CPU cable is a classic cause of "fans spin but nothing happens."

## POST beeps and startup codes

The **power-on self-test (POST)** checks basic hardware before the system tries to boot. If it finds a problem early, before video is available, it may report the problem with a pattern of beeps, a blinking LED, or a two-character code on a small display on the motherboard.

Beep and code meanings are **not universal**. They differ between firmware vendors and motherboard makers, so the right move is to look up the pattern in that board's manual or the manufacturer's support site. A common rule of thumb is that one short beep on many systems means POST passed, and repeating beeps often point to memory, but confirm with the documentation for the actual board.

Some boards include **debug LEDs** labeled CPU, DRAM, VGA, and BOOT that stay lit at the stage where startup stopped. These make it easy to see which component to check first.

## Memory problems

Faulty or poorly seated RAM causes some of the most confusing symptoms because the failures can be intermittent.

- No boot or memory beep codes: reseat the modules, try one module at a time, and try a different slot.
- Random application crashes or stop errors that change every time: run a memory test such as the built-in Windows Memory Diagnostic or a bootable tester.
- Less memory reported than installed: a module is not seated, a slot has failed, or the module is incompatible with the board.
- Problems after adding RAM: mismatched speed or type, or a module that the board does not support. Check the board's compatibility list.

Desktop DDR generations are keyed differently and are not interchangeable, so a module of the wrong generation will not fit in the slot at all.

## CPU and cooling problems

The processor rarely fails on its own, but heat causes many problems that look like failures.

- **Overheating** makes a CPU slow itself down to protect itself (thermal throttling) and, if it gets hot enough, triggers an emergency shutdown.
- Causes include a heat sink that is not seated properly, old or missing thermal paste, a stopped cooler fan, a failed liquid-cooling pump, dust-clogged vents and fins, and poor case airflow.
- Firmware setup screens and monitoring utilities show CPU temperature and fan speeds, which is the fastest way to confirm heat as the cause.

After reinstalling a cooler, clean off old thermal paste and apply fresh paste. Never run a CPU without its cooler.

## Reading the common symptoms

| Symptom | Common causes | First checks |
|---|---|---|
| Sluggish performance | Thermal throttling, not enough RAM, failing drive, malware | Temperatures, Task Manager resource use, drive health |
| Overheating | Dust, failed fan or pump, dried thermal paste, blocked airflow | Clean, confirm fans spin, check temperatures in firmware |
| Random shutdown | Overheating, failing or underpowered PSU, loose power connector | Temperatures, PSU wattage versus load, reseat power cables |
| Application crashes | Bad RAM, overheating, driver or software faults | Memory test, temperatures, event logs |
| Proprietary crash screens | Drivers, bad RAM, failing hardware | Read the stop code, check recent driver or hardware changes |
| Burning smell | Failing PSU, shorted component, overheated part | Power off and unplug immediately, then inspect |
| Unusual noise | Failing fan bearing, loose cable in a fan, coil whine, failing hard drive | Locate the source with the side panel off and the system running briefly |
| Capacitor swelling | Aging or defective capacitors, excessive heat | Look for domed or leaking tops; replace the board or PSU |
| Wrong date and time | Weak CMOS battery | Replace the coin-cell battery (commonly a CR2032) and reset the clock |

**Proprietary crash screens** is the umbrella term for a vendor's own fatal-error display: the Windows stop error screen (often called the blue screen of death, or BSOD) and the macOS kernel panic message that tells the user the computer restarted because of a problem. Record the stop code or message, because it often names the failing driver or points to memory.

A **burning smell** is a stop-work signal. Shut the system down and unplug it before investigating, because continuing to run it can cause a fire or damage more parts.

**Swollen or leaking capacitors** have bulging tops or brown residue at their base. They are a sign the board or PSU is failing. Replacing individual capacitors is a specialist repair; in normal support work you replace the motherboard or the PSU.

## The CMOS battery

The small coin-cell battery on the motherboard keeps the real-time clock running and, on many systems, keeps firmware settings while the PC is unplugged. When it weakens, the clock resets to an old date after every power loss, which can cause certificate errors in browsers and time-sync problems on a domain. Firmware settings may also return to defaults. Replacing the battery and setting the correct time fixes it.

## Exam tips

- Beep codes and POST codes are vendor-specific. The correct action is to check the motherboard or firmware documentation, not to assume a universal meaning.
- A system that loses its date and time when unplugged points to the CMOS battery, not to the operating system.
- A burning smell or visible smoke means power off and unplug first; diagnosis comes after.
- Random shutdowns under load usually mean heat or power. Check temperatures and the PSU before blaming software.
- Do not open a power supply. Test it with a PSU tester or multimeter and replace it if it fails.
- Crashes with a different error each time suggest hardware such as RAM; the same error every time often points to a specific driver.
