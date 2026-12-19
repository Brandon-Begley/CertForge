Virtualization lets one physical computer run several separate operating systems at once. Help desks use it to test software safely, keep old applications running, and deliver desktops to users from a data center, so A+ technicians are expected to understand the moving parts.

## Key terms

| Term | Meaning |
|---|---|
| Host | The physical machine (or the OS on it) that provides the hardware |
| Guest | An operating system running inside a virtual machine |
| Virtual machine (VM) | A software-defined computer with its own virtual CPU, memory, disk, and network adapter |
| Hypervisor | The software layer that creates VMs and shares the host's hardware among them |
| Snapshot | A saved point-in-time state of a VM you can roll back to |

## Why use virtual machines

### Sandbox

A **sandbox** is an isolated environment where you can run something risky without affecting the real system. Opening a suspicious attachment, testing an unknown program, or analyzing malware inside a VM keeps the damage contained. Take a snapshot first, then roll back when finished.

### Test and development

Developers and technicians spin up VMs to test patches, new software versions, or configuration changes before rolling them out. Snapshots make it easy to return to a clean state and try again, and several OS versions can be tested side by side on one machine.

### Application virtualization

Sometimes the goal is just to run one application, not a whole new desktop.

- **Legacy software or OS.** An old line-of-business application may only run on an operating system that is no longer supported. Running that OS in a VM keeps the application available while the rest of the environment stays current. Keep such VMs isolated from the network as much as possible because the old OS no longer gets security patches.
- **Cross-platform virtualization.** A VM lets a user on one platform run software built for another, such as a macOS or Linux user running a Windows-only application.
- **Streamed or packaged applications.** An application can be packaged to run in its own isolated layer or delivered from a server, so it does not need a full local install.

## Requirements

Virtualization is not free. The host must have enough resources for itself plus every running guest.

### Hardware support

Modern hypervisors need CPU virtualization extensions, **Intel VT-x** or **AMD-V**, enabled in the system firmware (BIOS/UEFI). If a hypervisor reports that virtualization is not available, this setting is the first thing to check. Plan RAM carefully: each running VM needs its own allocation on top of the host's needs.

### Security

- Each guest OS needs its own patches, antivirus, and hardening, just like a physical computer.
- The hypervisor itself must be kept updated, because a flaw that lets code break out of a VM into the host (**VM escape**) affects every guest.
- Isolate test and sandbox VMs from production networks.
- **VM sprawl**, where forgotten VMs pile up unpatched, is a real risk; keep an inventory.

### Network

Hypervisors provide **virtual switches** that connect VMs. Common modes:

| Mode | Behavior |
|---|---|
| Bridged (external) | The VM appears directly on the physical network and gets its own address there |
| NAT | The VM shares the host's IP address to reach outside networks; outside devices cannot easily reach in |
| Internal / host-only | VMs can talk to each other and possibly the host, but not the outside network |

Choose host-only or internal networking for a sandbox, and bridged when the VM must act like a normal server on the LAN.

### Storage

A VM's disk is usually a file on the host, such as VHDX for Hyper-V, VMDK for VMware, or VDI for VirtualBox. A **dynamically expanding (thin)** disk starts small and grows as data is written; a **fixed (thick)** disk reserves the full size up front for steadier performance. Snapshots also consume space, so watch free space on the host.

## Hypervisors

| | Type 1 (bare metal) | Type 2 (hosted) |
|---|---|---|
| Runs on | Directly on the hardware | On top of a normal desktop OS |
| Typical use | Servers and data centers | Desktops and laptops for testing and learning |
| Performance | Better; no host OS in the way | Lower; host OS adds overhead |
| Examples | VMware ESXi, Microsoft Hyper-V, Proxmox VE (KVM), Xen | Oracle VirtualBox, VMware Workstation, Parallels Desktop |

Hyper-V is considered Type 1 even when you enable it on Windows client editions, because Windows itself then runs on top of the hypervisor.

## Desktop virtualization and VDI

With **desktop virtualization**, the user's desktop environment runs somewhere other than the device in front of them. In **Virtual Desktop Infrastructure (VDI)**, desktops run as VMs in a data center or cloud, and users connect from a thin client, laptop, tablet, or browser.

Benefits:

- Central management, patching, and backup
- Data stays in the data center, not on a lost laptop
- Users can reach the same desktop from many devices
- Cheap endpoints can be used

Drawbacks: VDI depends on a reliable network connection, and if the central servers fail, many users are affected at once. Cloud-hosted versions are often called desktop as a service.

## Containers

A **container** packages an application with its libraries and settings and runs it isolated from other containers, but **shares the host's operating system kernel** instead of carrying a full OS. Docker is the best-known container platform.

| | Virtual machine | Container |
|---|---|---|
| Includes | Full guest OS | App and its dependencies only |
| Size | Gigabytes | Often megabytes |
| Start time | Minutes or tens of seconds | Usually seconds or less |
| Isolation | Strong; separate kernel | Lighter; shared kernel |
| Can run a different OS family | Yes, such as Linux on a Windows host | No, it needs a compatible kernel |

Containers are ideal for running many copies of an application consistently across development, testing, and production.

## Exam tips

- Type 1 runs on bare metal; Type 2 runs on top of a host OS.
- If VMs will not start, check that VT-x or AMD-V is enabled in the firmware.
- Containers share the host kernel; VMs each have a full OS.
- Use a sandbox VM with snapshots for risky software, and host-only networking to isolate it.
- VDI centralizes desktops but depends on the network and the data center.
- Every guest OS still needs patching and security software.
