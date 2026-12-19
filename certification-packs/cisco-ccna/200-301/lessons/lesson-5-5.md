Configuration management tools let you run the same commands on many devices, in a repeatable way, from one place. Ansible, Puppet, Chef, and Salt are the best-known names, and Ansible is by far the most common in networking. For the CCNA you need to understand how these tools work, how Ansible is structured, and how to read and run a simple playbook that executes commands on Cisco IOS XE devices.

## Why configuration management

Typing the same change into dozens of devices is slow and error-prone. A configuration management tool gives you:

- **Consistency:** every device receives exactly the same change.
- **Repeatability:** the same playbook can run again next week, on new devices, or in a lab first.
- **Idempotency:** well-written tasks change a device only when it differs from the desired state, so a second run reports "ok" instead of "changed."
- **Documentation and version control:** the playbook itself records what was done and can be stored in Git.

## Comparing the main tools

| Tool | Agent on managed node? | Language for configuration | Model | Transport |
|---|---|---|---|---|
| Ansible | No (agentless) | YAML playbooks | Push from control node | SSH (CLI), NETCONF, HTTPS APIs |
| Puppet | Yes, typically | Puppet DSL (manifests) | Pull from Puppet server | HTTPS |
| Chef | Yes, typically | Ruby (recipes, cookbooks) | Pull from Chef server | HTTPS |
| Salt | Agent (minion) or agentless (salt-ssh) | YAML (state files) | Push via event bus | ZeroMQ or SSH |

Network devices generally cannot run third-party agents, which is the main reason agentless Ansible dominates network automation.

## Ansible building blocks

| Term | Meaning |
|---|---|
| Control node | The Linux/macOS machine where Ansible is installed and from which you run it |
| Managed node | A device Ansible configures (router, switch, server) |
| Inventory | A file (INI or YAML) listing managed nodes, grouped, with variables |
| Playbook | A YAML file containing one or more plays |
| Play | Maps a group of hosts to a list of tasks |
| Task | One action, which calls a module |
| Module | The code that does the work, such as `cisco.ios.ios_command` or `cisco.ios.ios_config` |
| Collection | A packaged set of modules and plugins, such as `cisco.ios` |
| Variables | Values (credentials, VLAN IDs) used in tasks; often stored in group_vars or host_vars |

Ansible connects to IOS XE devices using the `ansible.netcommon.network_cli` connection plugin, which runs CLI commands over SSH. The device needs SSH enabled and a user account, and nothing else installed.

## Inventory example

```yaml
# inventory.yml
all:
  children:
    branch_routers:
      hosts:
        br1-rtr:
          ansible_host: 10.20.1.1
        br2-rtr:
          ansible_host: 10.20.2.1
      vars:
        ansible_network_os: cisco.ios.ios
        ansible_connection: ansible.netcommon.network_cli
        ansible_user: netauto
        ansible_password: "{{ vault_netauto_password }}"
```

The password comes from a variable encrypted with **Ansible Vault**, so the credential is never stored in clear text in the repository.

## Playbook: run show commands and make a change

```yaml
# ntp-and-verify.yml
---
- name: Configure NTP and verify on branch routers
  hosts: branch_routers
  gather_facts: false

  tasks:
    - name: Collect version and interface status
      cisco.ios.ios_command:
        commands:
          - show version | include Version
          - show ip interface brief
      register: before

    - name: Display interface status
      ansible.builtin.debug:
        var: before.stdout_lines[1]

    - name: Ensure NTP server and logging host are configured
      cisco.ios.ios_config:
        lines:
          - ntp server 10.10.10.10
          - logging host 10.10.50.30
        save_when: modified

    - name: Check NTP associations
      cisco.ios.ios_command:
        commands: show ntp associations
      register: ntp_out

    - name: Show NTP output
      ansible.builtin.debug:
        var: ntp_out.stdout_lines
```

Reading it:

- `hosts: branch_routers` targets the group from the inventory.
- `gather_facts: false` skips Linux-style fact gathering, which is not useful on network devices.
- `ios_command` runs **EXEC-mode** commands (show commands) and returns their output. It does not change configuration.
- `register` saves a task's output into a variable for later tasks.
- `ios_config` sends **configuration-mode** lines. It compares them with the running-config and only pushes lines that are missing, which makes the task idempotent. `save_when: modified` copies running-config to startup-config only if something changed.
- The `cisco.ios` collection also has resource modules such as `ios_vlans`, `ios_interfaces`, and `ios_ntp_global`, which take structured data and a `state` (merged, replaced, overridden, deleted).

## Running it

```
$ ansible-playbook -i inventory.yml ntp-and-verify.yml --ask-vault-pass

PLAY [Configure NTP and verify on branch routers] ******************************

TASK [Collect version and interface status] ************************************
ok: [br1-rtr]
ok: [br2-rtr]

TASK [Display interface status] ************************************************
ok: [br1-rtr] => {
    "before.stdout_lines[1]": [
        "Interface              IP-Address      OK? Method Status                Protocol",
        "GigabitEthernet0/0/0   10.20.1.1       YES NVRAM  up                    up",
        "GigabitEthernet0/0/1   unassigned      YES NVRAM  administratively down down"
    ]
}

TASK [Ensure NTP server and logging host are configured] ***********************
changed: [br1-rtr]
ok: [br2-rtr]
...
PLAY RECAP *********************************************************************
br1-rtr  : ok=5  changed=1  unreachable=0  failed=0  skipped=0  rescued=0  ignored=0
br2-rtr  : ok=5  changed=0  unreachable=0  failed=0  skipped=0  rescued=0  ignored=0
```

br1-rtr was missing the lines and was changed; br2-rtr already matched, so it reported `ok`. That is idempotency in action.

Useful options:

- `--check` runs in **check mode** (a dry run) and reports what would change without changing it. Add `--diff` to see the lines.
- `--limit br1-rtr` runs against a subset of hosts.
- Ad hoc commands run a single module without a playbook:

```
$ ansible branch_routers -i inventory.yml -m cisco.ios.ios_command -a "commands='show clock'"
```

## Good practice

- Store playbooks and inventories in Git and review changes before running them.
- Test in a lab or with `--check` first.
- Protect credentials with Ansible Vault or an external secrets manager.
- Prefer resource modules and `ios_config` over raw command strings when you need idempotent configuration.

## Exam tips

- Ansible is agentless and push-based, uses YAML playbooks, and reaches IOS XE over SSH. Puppet and Chef are traditionally agent-based and pull-based.
- `ios_command` runs show (EXEC) commands; `ios_config` changes configuration.
- The inventory lists the devices; the playbook lists what to do; modules do the work.
- "changed" means the task modified the device; "ok" means it already matched the desired state.
- YAML is indentation-sensitive and uses spaces, not tabs.
