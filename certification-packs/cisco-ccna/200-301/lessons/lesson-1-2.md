A modern data centre rack rarely holds one server running one application. A single physical host may run dozens of virtual machines, and each of those may run many containers. Network engineers need to understand this because the "access port" a workload connects to is often a virtual switch inside a server, not a port on a physical switch. This lesson explains hypervisors, virtual machines and containers, how they differ, and how they connect to the network.

## Why virtualise at all

Before virtualisation, each application usually had its own physical server, sized for peak load and idle most of the time. Virtualisation lets several isolated workloads share one physical machine. The benefits are:

- **Better utilisation** of CPU, memory and storage.
- **Faster provisioning**: a new server is created from a template in minutes instead of ordered and racked.
- **Mobility**: a running VM can be moved between hosts (for example VMware vMotion or Hyper-V Live Migration) for maintenance.
- **Isolation**: a crash or compromise in one workload does not directly affect another.
- **Lower power, cooling and space** costs.

## Hypervisors

A hypervisor, also called a virtual machine monitor, is the software layer that creates and runs virtual machines. It divides the physical CPU, memory, storage and network interfaces between guests and stops one guest from touching another's resources.

| | Type 1 (bare metal) | Type 2 (hosted) |
|---|---|---|
| Runs on | Directly on the server hardware | On top of a normal operating system |
| Examples | VMware ESXi, Microsoft Hyper-V, KVM, Xen, Proxmox VE (KVM-based) | VMware Workstation, Oracle VirtualBox, Parallels Desktop |
| Typical use | Data centres, production servers, cloud providers | Desktops and laptops, labs, testing |
| Performance | High; no host OS in the path | Lower; requests pass through the host OS |

KVM is sometimes debated because it is part of the Linux kernel, but it behaves as a Type 1 hypervisor: the kernel itself becomes the hypervisor. For the exam, remember that bare-metal hypervisors are used in production and hosted hypervisors on workstations.

## Virtual machines

A virtual machine is a software emulation of a complete computer. Each VM has:

- Its own **guest operating system** with its own kernel (Windows Server, Linux, even Cisco virtual routers such as Catalyst 8000V).
- **Virtual hardware**: vCPUs, virtual RAM, virtual disks (files on the host's storage) and virtual NICs (vNICs), each with its own MAC address.

Because every VM carries a full OS, VMs are relatively heavy: gigabytes of disk, minutes to boot, and memory overhead for every copy of the OS. In return they offer strong isolation, and you can run different operating systems side by side on one host.

## Containers

A container packages an application and its libraries and dependencies, but **shares the host operating system's kernel**. Instead of virtualising hardware, containers use OS features (on Linux, namespaces and control groups) to isolate processes from each other.

- A **container image** is a read-only template, often built from a Dockerfile and stored in a registry.
- A **container runtime** or engine (for example containerd, CRI-O, Docker Engine or Podman) starts containers from images.
- A **container orchestrator** such as Kubernetes schedules containers across many hosts, restarts failed ones, scales them out and manages networking between them.

Containers start in seconds or less and are typically megabytes in size, so you can run many more of them than VMs on the same hardware. The trade-off is weaker isolation (a shared kernel) and the requirement that the container match the host kernel type: a Linux container needs a Linux kernel.

## Comparing the three layers

```
   Virtual machines                    Containers
+------+ +------+ +------+      +------+ +------+ +------+
| App  | | App  | | App  |      | App  | | App  | | App  |
| Libs | | Libs | | Libs |      | Libs | | Libs | | Libs |
|Guest | |Guest | |Guest |      +------+ +------+ +------+
|  OS  | |  OS  | |  OS  |      |   Container runtime    |
+------+ +------+ +------+      +------------------------+
|       Hypervisor       |      |  Host OS (shared kernel)|
+------------------------+      +------------------------+
|     Physical server    |      |     Physical server    |
+------------------------+      +------------------------+
```

| Feature | Virtual machine | Container |
|---|---|---|
| Virtualises | Hardware | Operating system |
| Own kernel | Yes | No, shares host kernel |
| Typical size | Gigabytes | Megabytes |
| Start time | Minutes | Seconds or less |
| Isolation | Strong | Process-level, weaker |
| Mixed OS on one host | Yes | No (same kernel family) |
| Managed by | Hypervisor (and tools like vCenter) | Runtime and orchestrator (Kubernetes) |

Containers often run *inside* VMs. Many Kubernetes clusters, including managed cloud services, run their worker nodes as VMs.

## Networking for virtual workloads

A VM's vNIC connects to a **virtual switch** (vSwitch) inside the hypervisor. Examples include the VMware vSphere Standard Switch and Distributed Switch, the Hyper-V Virtual Switch, Linux bridges and Open vSwitch.

- The vSwitch forwards frames between VMs on the same host without them ever leaving the server.
- The host's physical NICs act as **uplinks** from the vSwitch to the physical network.
- VMs in different VLANs can share one host. The vSwitch tags frames, so the physical switch port facing the host is normally configured as an **802.1Q trunk**, not an access port.

```
SW1(config)# interface TenGigabitEthernet1/0/10
SW1(config-if)# description ESXi-Host-03 vmnic0
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,30
```

A common fault: a new VM in VLAN 30 cannot reach its gateway because VLAN 30 is missing from the allowed list on the trunk to the host, or the host uplink is configured as an access port in a single VLAN.

Containers usually connect through a virtual bridge on the host (for example Docker's default `docker0` bridge) and use NAT to reach the outside, or use an overlay network managed by the orchestrator so containers on different hosts can talk to each other. Because each VM and container has its own MAC address, a single physical switch port facing a host may learn many MAC addresses, which matters if port security limits MAC counts on that port.

Network functions are virtualised too. **Network Functions Virtualisation (NFV)** runs routers, firewalls and load balancers as VMs or containers instead of dedicated appliances. Cisco Catalyst 8000V, Secure Firewall Threat Defense Virtual, and the ability to host containers directly on Catalyst 9000 switches (application hosting) are examples.

## Where these appear in cloud

Public cloud compute services are built on hypervisors. When you launch an instance in AWS EC2 or an Azure virtual machine, you get a VM on the provider's hypervisor. Managed container services (Amazon EKS, Azure Kubernetes Service) run containers for you on VMs the provider manages. Serverless platforms go one step further and hide even the container.

## Exam tips

- Type 1 runs on bare metal; Type 2 runs on a host OS. ESXi and Hyper-V are Type 1; VirtualBox and VMware Workstation are Type 2.
- The key difference between a VM and a container is the kernel: each VM has its own guest OS; containers share the host kernel.
- Containers are lighter and start faster; VMs offer stronger isolation and can run different operating systems on one host.
- A switch port connected to a virtualisation host carrying several VLANs should be a trunk.
- VMs on the same host and VLAN can communicate through the vSwitch without traffic ever reaching the physical switch.
- Kubernetes is an orchestrator, not a hypervisor or a container runtime.
