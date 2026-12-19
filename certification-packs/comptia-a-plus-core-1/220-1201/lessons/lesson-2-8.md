A technician's bag usually holds a small set of network tools, and each one answers a specific question: Is this cable wired right? Which jack goes to which port? Is the Wi-Fi channel crowded? Picking the right tool for the symptom saves hours of guesswork.

## Tools for building cables

### Cable stripper

A **cable stripper** removes the outer jacket from twisted-pair or coaxial cable without nicking the wires inside. Many have an adjustable blade or a fixed depth for a specific cable type. Nicked conductors cause intermittent faults that are hard to find later, so use a stripper instead of a utility knife.

### Crimper

A **crimper** attaches a connector to the end of a cable by pressing it down so its metal contacts pierce the wire insulation and grip the conductors. For Ethernet, you crimp **RJ45** connectors onto twisted-pair cable. Crimpers often have dies for RJ11 (telephone) and RJ45, and separate crimpers are used for coaxial F-type connectors.

Basic steps for making a patch cable:

1. Strip about an inch of the outer jacket with the cable stripper.
2. Untwist the pairs and arrange the eight wires in the correct order (T568A or T568B; use the same standard on both ends for a straight-through cable).
3. Trim the wires evenly so they reach the end of the connector.
4. Insert the wires into the RJ45 connector, making sure each one reaches the front and the jacket sits inside the connector.
5. Crimp firmly.
6. Test the finished cable with a cable tester.

### Punchdown tool

A **punchdown tool** pushes individual wires into the slots of a **punchdown block**, the back of a patch panel, or the back of a wall jack (keystone). The blade seats the wire into an insulation-displacement contact and trims the excess in one motion. Blades exist for different block types, such as **110** blocks (common for data) and **66** blocks (older telephone wiring). Using the wrong blade, or not seating the wire fully, leaves a bad connection.

## Tools for testing and finding cables

### Cable tester

A **cable tester** checks that a cable is wired correctly. A basic tester has two units, one at each end, and lights up each wire in sequence to show:

- **Continuity**: each wire connects end to end (no opens).
- **Wire map**: each pin goes to the correct pin on the other end.
- **Shorts**: no two wires touch each other.
- **Crossed or split pairs**: wires are not swapped between pairs.

More advanced (and more expensive) certifiers can also measure cable length and verify the cable meets a performance category, but a basic tester only confirms the wiring.

### Toner probe

A **toner probe** (tone generator and probe) finds a specific cable among many. You connect the **tone generator** to one end, for example at a user's wall jack, and it puts an audible signal on the wire. At the other end, in the wiring closet, you move the **probe** over the cables or patch panel ports. It beeps loudest at the matching cable. This is how you trace an unlabeled jack back to its patch panel port.

### Loopback plug

A **loopback plug** connects a port's transmit pins to its receive pins, so whatever the port sends comes straight back. Plug one into a NIC or switch port to test whether the port itself works, without involving a cable or another device. Loopback plugs exist for Ethernet (RJ45) and for fiber, and older ones exist for serial ports. If the port fails with a loopback plug installed, the problem is the port or NIC, not the cable.

## Tools for wireless and traffic analysis

### Wi-Fi analyzer

A **Wi-Fi analyzer** is software (on a laptop or phone) or a dedicated device that shows nearby wireless networks, their signal strength, the channels they use, and the security they advertise. Use it to:

- Find a less crowded channel when neighboring networks overlap on 2.4 GHz.
- Map coverage and find dead spots when deciding where to place access points.
- Spot interference or unexpected networks, such as a rogue access point.

Signal strength is usually shown in dBm, a negative number where values closer to zero are stronger, so -50 dBm is a stronger signal than -80 dBm.

### Network tap

A **network tap** is a hardware device placed inline on a link that copies all the traffic passing through it to a monitoring port. A packet analyzer or security tool connects to that port to see the traffic. Unlike a switch's port mirroring feature, a tap is a dedicated physical device and does not depend on the switch's configuration. Taps are used for troubleshooting and security monitoring, and installing one usually means briefly disconnecting the link.

## Choosing the right tool

| Symptom or task | Tool |
|---|---|
| Making a new Ethernet patch cable | Cable stripper, crimper, RJ45 connectors, then cable tester |
| Terminating a new wall jack or patch panel | Punchdown tool |
| Cable works intermittently or a new cable has no link | Cable tester |
| Unlabeled wall jack, need to find its patch panel port | Toner probe |
| Is the NIC or switch port itself bad? | Loopback plug |
| Slow Wi-Fi, suspected channel overlap or weak coverage | Wi-Fi analyzer |
| Need to capture all traffic on a link for analysis | Network tap |

## Scenario walkthrough

A user in a newly remodeled office has no network connection at the wall jack, and none of the jacks are labeled.

1. Plug a **loopback plug** into the user's PC NIC, or test the NIC another way, to confirm the PC side works.
2. Connect a **toner** to the wall jack and use the **probe** in the wiring closet to find the matching patch panel port.
3. Use a **cable tester** between the wall jack and that patch panel port. Suppose it shows wires 3 and 6 swapped at the jack.
4. Re-terminate the jack with the **punchdown tool**, using the correct color order.
5. Retest with the cable tester, patch the port to the switch, and label both ends.

## Exam tips

- Crimper = connector on the end of a cable (RJ45). Punchdown tool = wires into a block, panel, or keystone jack. Do not mix them up.
- Toner probe finds which cable is which; a cable tester checks whether a cable is wired correctly.
- A loopback plug tests a port by itself, with no cable run involved.
- Wi-Fi analyzer is for channels, signal strength, and coverage, not for testing copper cabling.
- A network tap copies traffic from a link to a monitoring tool; it does not block or change traffic.
