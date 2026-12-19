Laptops, tablets, and phones pack a lot of parts into a small, tightly built case, so repairing them is less forgiving than working on a desktop. A good technician first watches the device for signs of failure, then picks the right replacement method for that specific model rather than reaching for a screwdriver right away.

## Monitor first, then repair

Most mobile hardware problems give warning signs before they fail completely. Built-in tools can show you a lot:

| What to watch | Where to look | Warning signs |
|---|---|---|
| Battery health | Windows `powercfg /batteryreport`, the phone's battery health screen, vendor utilities | Full-charge capacity far below design capacity, high cycle count, sudden shutdowns at 20–30% |
| Storage | S.M.A.R.T. data from the drive, vendor diagnostics | Growing count of reallocated sectors, slow reads, file corruption |
| Temperature | Vendor diagnostics, hardware monitors | Fans always running loud, throttling, hot spots near the battery |
| Wireless | Signal strength in the OS, connection logs | Weak signal right next to the access point, frequent drops after a screen repair |

Before replacing anything, check the warranty and the manufacturer's service manual. Many vendors publish step-by-step guides with screw locations and part numbers. Opening a device yourself can void a warranty, and some parts are serialized or paired to the device in software.

## General replacement practices

- **Power down fully and disconnect the battery first.** On laptops with an internal battery, unplug the battery connector from the motherboard before touching anything else.
- **Use ESD protection.** A wrist strap and an anti-static mat protect small, sensitive boards.
- **Track your screws.** Mobile devices use many screws of different lengths. A magnetic mat or labeled tray prevents a long screw from punching through a board later.
- **Use the right tools.** Plastic spudgers and pry tools avoid scratching cases or cutting ribbon cables; some devices use Torx or pentalobe screws.
- **Handle ribbon cables gently.** Many connectors have a small locking flap that must be lifted before the cable slides out.

## Battery

Mobile devices use lithium-ion or lithium-polymer batteries. Capacity drops gradually with charge cycles and heat.

- **Swelling** is a safety issue. A battery that bulges the case, lifts the trackpad, or pushes the screen out must be removed from service. Do not puncture or bend it, and recycle it through a proper battery recycling program rather than household trash.
- **Removable vs internal.** Older laptops had batteries that slid out. Most modern laptops have internal batteries held by screws, and phones and tablets often glue the battery in place, which may require heat or adhesive-release tabs.
- Always replace a battery with the exact model specified for the device.

## Keyboard and keys

A single broken keycap can sometimes be replaced by clipping a new cap onto its hinge. If many keys fail or liquid was spilled, replace the whole keyboard. On some laptops the keyboard is a separate part attached by a ribbon cable; on others it is riveted or glued to the top case (palm rest), so the entire top case assembly is replaced. An external USB or Bluetooth keyboard is a good temporary workaround and a quick way to confirm whether the problem is the keyboard or the system.

## Memory (RAM)

Laptops that support upgrades use **SO-DIMM** modules, which are smaller than desktop DIMMs. They usually sit under an access panel or the bottom cover, held at an angle by side clips. Many thin laptops, tablets, and all phones use memory **soldered** to the motherboard, which cannot be upgraded or replaced separately. Check the specifications before promising a customer an upgrade.

## Storage (HDD and SSD)

| Form factor | Notes |
|---|---|
| 2.5-inch drive | HDD or SATA SSD; common in older laptops; often in a caddy or bracket |
| M.2 SATA | Small card-style SSD using the SATA interface |
| M.2 NVMe | Card-style SSD using PCIe lanes; much faster than SATA |
| Soldered flash | Built into the board; not replaceable separately |

An M.2 slot is keyed, and not every slot supports both SATA and NVMe, so confirm which the laptop supports. Replacing an HDD with an SSD is one of the most noticeable upgrades for an older laptop. After swapping drives, you can clone the old drive or reinstall the operating system.

## Wireless cards and antennas

Laptop Wi-Fi and Bluetooth usually live on a small **M.2** card (older systems used Mini PCIe). Thin wires called antenna leads snap onto tiny connectors on the card. When replacing a card, note which lead goes to which connector, usually marked as main and auxiliary.

The **antennas themselves are usually in the display lid**, often around the screen bezel, because that is the highest point of an open laptop and has the least metal around it. This matters in two common situations:

- After a screen replacement, Wi-Fi is weak because an antenna lead was pinched, disconnected, or routed badly through the hinge.
- A laptop shows good signal with the lid open but drops when docked and closed.

Some laptops also have a cellular modem card for mobile data, which needs its own antenna leads and a SIM or eSIM.

## Camera, webcam, and microphone

The built-in webcam and microphones are typically in the top bezel of the screen and connect to the motherboard through a cable that runs through the hinge. If the camera does not work, check the simple things before replacing hardware:

1. Is there a physical privacy shutter closed over the lens?
2. Is there a keyboard function key or switch that disables the camera or mic?
3. Is the device enabled in Device Manager and allowed in the operating system's privacy settings?
4. Does the camera work in a different application?

If all of those check out, the cable through the hinge or the camera module itself is the likely suspect.

## Physical privacy and security components

| Component | Purpose |
|---|---|
| Webcam shutter | Physically covers the lens |
| Hardware kill switch or mute key | Cuts power or signal to the camera, mic, or radios |
| Privacy screen filter | Narrows viewing angle so people beside the user cannot read the screen |
| Fingerprint reader | Biometric sign-in, often built into the power button or palm rest |
| Infrared face-recognition camera | Biometric sign-in using an IR camera, such as Windows Hello face sign-in |
| NFC reader | Lets a user tap a badge, smart card, or phone to authenticate or pair |
| Cable lock slot | Physically anchors the laptop to a desk |

Biometric readers and NFC readers are separate hardware modules. If a fingerprint reader stops responding after a repair, check its cable and driver before blaming the sensor. Biometric data is normally stored on the device in a protected area, so replacing a reader or motherboard usually means users must re-enroll.

## Exam tips

- A swollen battery is a safety problem first: stop using it, remove it carefully, and recycle it properly.
- Weak Wi-Fi after a screen or lid repair points to the antenna leads in the display, not the wireless card.
- Laptop memory is SO-DIMM; if the specifications say memory is soldered, it cannot be upgraded.
- Know the difference between M.2 SATA and M.2 NVMe and check which the slot supports.
- For a camera that "does not work," check the privacy shutter, function key, and OS privacy settings before replacing parts.
- Disconnect the internal battery before replacing any component.
