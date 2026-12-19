There is more than one way to manage a network. A small office might be run by one person logging in to each device over SSH. A campus with thousands of switches is usually managed from a controller, and a modern team may describe the whole network in files stored in Git. The CCNA expects you to describe five approaches, what they are good at, and how they differ.

## Device-based (traditional) management

In device-based management, each router, switch, or firewall is configured and monitored individually. The engineer connects to the console, or over SSH, and uses the CLI (or occasionally a device web GUI).

```
SW1# configure terminal
SW1(config)# interface range GigabitEthernet1/0/1 - 24
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 20
SW1(config-if-range)# end
SW1# copy running-config startup-config
```

Characteristics:

- Each device has its own **control plane** and **management plane**. There is no central source of truth; the truth is whatever is in each running-config.
- Simple, no extra software or licensing, and works when everything else is down (console access).
- Does not scale. Applying a change to 200 switches means 200 logins. Configuration drift and typos are common, and auditing is hard.

## Cloud-based management

In cloud-based management the management plane is hosted by the vendor as a service. Devices make an outbound, encrypted connection to the cloud dashboard and receive their configuration from it. Cisco Meraki is the classic example; Cisco also offers cloud management for some Catalyst platforms.

Characteristics:

- Zero-touch provisioning: ship a device to a branch, plug it in, and it downloads its configuration from the cloud.
- A single web dashboard and APIs for every site, with no on-premises management servers to maintain.
- The data plane stays local. If the internet link to the cloud fails, traffic still forwards, but you cannot make changes until connectivity returns.
- Subscription licensing and dependence on the vendor's service; some organizations have data-residency or compliance concerns.

## Controller-based management

A controller is software (an appliance or VM, on premises or in the cloud) that manages many devices centrally. Cisco Catalyst Center (formerly DNA Center) for campus networks, Catalyst SD-WAN Manager for WANs, and wireless LAN controllers are examples.

Key ideas the exam likes:

- The controller provides a **centralized management plane** and often parts of the **control plane**. The data plane stays on the devices.
- **Northbound interfaces (NBI)** face up toward applications and administrators, typically REST APIs using JSON over HTTPS.
- **Southbound interfaces (SBI)** face down toward the network devices. Examples include NETCONF, RESTCONF, SSH/CLI, SNMP, and OpenFlow.
- **Intent-based networking:** the administrator states a business intent ("guest users cannot reach the finance VLAN"), and the controller translates it into device configuration and checks that the network matches.

Compared with device-based management, a controller gives consistent policy, a network-wide view, assurance and analytics, and automation through its API. The trade-off is another system to license, secure, and keep highly available.

## Automation-based management

Automation-based management uses scripts and tools to push changes and gather state instead of a person typing commands. Examples include Python scripts with libraries such as Netmiko or NAPALM, and configuration management tools such as Ansible.

```yaml
- name: Ensure NTP server on all branch routers
  hosts: branch_routers
  gather_facts: false
  tasks:
    - name: Configure NTP
      cisco.ios.ios_ntp_global:
        config:
          servers:
            - server: 10.10.10.10
        state: merged
```

Benefits are speed, consistency, repeatability, and fewer human errors. A tested task runs the same way on one device or five hundred. Automation can target devices directly (over SSH, NETCONF, or RESTCONF) or call a controller's northbound API.

## Infrastructure as code (IaC)

Infrastructure as code takes automation one step further: the desired state of the network is written in files (YAML, JSON, Jinja2 templates, Terraform HCL) and managed like software.

- Files live in a **version control system** such as Git, so every change has an author, a timestamp, a review, and can be rolled back.
- Changes go through **pull requests** and peer review, and often a **CI/CD pipeline** that lints the files, tests them in a lab or simulation, and then deploys them.
- Tools are usually **declarative**: you describe the end state ("VLAN 30 exists and is named VOICE"), and the tool works out what to change. The operation should be **idempotent**, meaning running it again makes no further changes if the device already matches.
- The repository becomes the **source of truth**. Drift detection compares live devices with the repository.

## Comparing the approaches

| Approach | Where config is defined | Scale | Main strength | Main drawback |
|---|---|---|---|---|
| Device-based | On each device, via CLI/GUI | Low | Simple, no dependencies | Slow, inconsistent, error-prone at scale |
| Cloud-based | Vendor-hosted dashboard | High | Zero-touch, no on-prem servers | Subscription and cloud dependency for changes |
| Controller-based | Central controller (on-prem or cloud) | High | Central policy, assurance, APIs | Extra platform to run and secure |
| Automation-based | Scripts and playbooks | High | Fast, repeatable bulk changes | Requires scripting skills and testing |
| Infrastructure as code | Version-controlled files as source of truth | High | Audit trail, review, rollback, drift detection | Process and tooling maturity needed |

These approaches overlap. An Ansible playbook stored in Git and run by a pipeline is both automation and IaC; a controller can itself be driven by Terraform through its API. The exam usually asks you to pick the approach that best matches a description.

## Planes and management

Remember the three planes when comparing approaches:

- **Data plane:** forwards user traffic. Always stays on the device.
- **Control plane:** builds forwarding tables (OSPF, STP, ARP). Traditionally distributed on each device; some controller designs centralize part of it.
- **Management plane:** how administrators configure and monitor (SSH, SNMP, APIs). This is the plane that the five approaches change the most.

## Exam tips

- Northbound APIs connect applications to the controller (REST/JSON); southbound APIs connect the controller to devices (NETCONF, RESTCONF, OpenFlow, CLI, SNMP). Do not swap them.
- With cloud management (for example Meraki), loss of cloud connectivity stops management, not forwarding.
- IaC is defined by version control, review, and a declarative source of truth, not just by "using a script."
- Idempotent means running the same automation twice produces no additional change the second time.
- Device-based management has no central source of truth and suffers from configuration drift at scale.
