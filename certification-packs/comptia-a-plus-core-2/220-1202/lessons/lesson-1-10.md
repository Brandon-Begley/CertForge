Installing software looks simple until the app will not start, runs painfully slowly, or breaks something else on the network. A good technician checks requirements and thinks through the impact before clicking Install, which saves rework and protects the business.

## Check the system requirements first

Vendors publish **minimum** requirements (the app will run) and **recommended** requirements (the app will run well). Compare both to the target machine before installing.

### 32-bit vs. 64-bit

| Combination | Works? |
|---|---|
| 32-bit app on 64-bit Windows | Yes. Windows runs it through the WOW64 compatibility layer, and it installs to `C:\Program Files (x86)` |
| 64-bit app on 64-bit Windows | Yes. Installs to `C:\Program Files` |
| 64-bit app on 32-bit Windows | No. A 32-bit OS cannot run 64-bit code |
| 32-bit drivers on 64-bit Windows | No. Drivers must match the OS architecture |

A 32-bit OS can address only about 4 GB of RAM, which is one reason 64-bit systems are standard. Windows 11 exists only in 64-bit versions. Check the architecture in **Settings > System > About** (System type).

### Processor (CPU)

Requirements may name a minimum speed, core count, generation or instruction-set support. Architecture matters too: an app built for x86-64 may not run natively on an ARM-based device unless the OS provides emulation or the vendor offers an ARM build.

### Memory (RAM)

If the system has less RAM than the app needs, the OS pages to disk and everything slows down. Compare the app's requirement with what is already being used by the OS and other open applications, not just with the total installed.

### Graphics: dedicated vs. integrated, and VRAM

| | Integrated graphics | Dedicated (discrete) graphics card |
|---|---|---|
| Location | Built into the CPU or chipset | Separate card or chip with its own processor |
| Video memory | Shares system RAM | Has its own **VRAM** |
| Good for | Office work, web, video playback | CAD, 3D modelling, video editing, gaming, some AI and engineering tools |

Graphics-heavy software often lists a minimum amount of VRAM or a specific GPU feature level. An integrated GPU may fail to meet it no matter how much system RAM is installed.

### Storage

Check free space for the installation itself plus room for data, cache files and future updates. Some apps also specify SSD storage for acceptable performance.

### External hardware tokens

Some specialized software (engineering, audio, licensed scientific packages) requires a **hardware token**, often called a dongle, plugged into a USB port to prove a license. Without it the software will not start or will run in a limited mode. Plan for the token, a free port, and what happens if it is lost.

### Application-to-OS compatibility

Confirm the app supports the exact OS and version, such as Windows 11 or a specific macOS release. Older software may need **compatibility mode** (on the executable's Properties > Compatibility tab) or a virtual machine running an older OS. Also check for prerequisites such as a runtime framework.

## Distribution methods

| Method | Description | When it fits |
|---|---|---|
| **Physical media** | Disc or USB drive from the vendor | Offline installs, legacy software, systems without internet |
| **Mountable ISO file** | A disc image file; Windows can mount it as a virtual drive by double-clicking or choosing **Mount** | Replaces physical discs; easy to store and copy |
| **Downloadable package** | Installer from the vendor website or store: `.exe` or `.msi` on Windows, `.dmg` or `.pkg` on macOS, packages from repositories on Linux | Most common for single installs; verify the source and, if published, the hash |
| **Image deployment** | Apps are included in a standard OS image, or pushed by management tools, to many machines at once | Large rollouts where every PC needs the same software |

For any download, obtain it from the vendor or an approved internal source. Installers from random sites are a classic malware route.

## Impact considerations

Before a new app goes on a production machine, think about who and what it affects:

- **Device**: Will it slow the PC, conflict with existing software or drivers, change system settings, or need administrator rights? Could it be blocked by security software?
- **Network**: Will it consume bandwidth (cloud sync, large updates, streaming), require new firewall ports, or add load to a server or license manager?
- **Operation**: Will users need training? Does installation need a reboot or downtime? Is there support available, and is there a rollback plan if it fails?
- **Business**: Is it properly licensed? Does it meet security and compliance policies? Is it approved through change management? What does it cost, and does it handle sensitive data appropriately?

In many organizations this review is part of a formal **change management** process, and only approved software may be installed.

## A practical workflow

1. Confirm the business need and that the software is approved and licensed.
2. Check OS version, architecture, CPU, RAM, GPU and VRAM, storage and any token requirement.
3. Pick the distribution method and obtain the installer from a trusted source.
4. Test on a pilot machine if the app is new to the organization.
5. Install with appropriate privileges, apply updates, and verify it works for the user.
6. Document the installation and any configuration changes.

## Exam tips

- A 64-bit app cannot run on a 32-bit OS; the reverse usually works.
- Integrated graphics share system RAM; a dedicated card has its own VRAM. VRAM requirements point to a dedicated GPU.
- A "missing license" error on specialized software may be a missing USB hardware token.
- An ISO can be mounted as a virtual drive instead of burned to disc.
- Image deployment is the efficient choice for installing the same software on many PCs.
- Impact questions ask you to think beyond the PC: network, operations and business effects.
