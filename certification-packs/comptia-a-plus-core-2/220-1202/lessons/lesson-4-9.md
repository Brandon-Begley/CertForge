Much of modern support happens without walking to the user's desk. Choosing the right remote access tool, and configuring it securely, matters because every remote access path is also a path an attacker would like to use.

## Remote access methods at a glance

| Method | What you get | Default port(s) | Typical use |
|---|---|---|---|
| RDP (Remote Desktop Protocol) | Full graphical Windows session | TCP 3389 (UDP 3389 also used) | Administering Windows servers and PCs |
| VPN (virtual private network) | Encrypted tunnel into a private network | Depends on type (IPsec, SSL/TLS-based) | Remote workers reaching internal resources |
| VNC (Virtual Network Computing) | Shared view of a graphical desktop | TCP 5900 for the first display | Cross-platform screen control |
| SSH (Secure Shell) | Encrypted command-line session | TCP 22 | Managing Linux, macOS, network devices |
| RMM (remote monitoring and management) | Agent-based monitoring, scripting, patching, remote control | Vendor-specific (usually outbound HTTPS) | Managed service providers and IT teams managing many endpoints |
| SPICE | Remote display for virtual machines | Configurable | Consoles for KVM/QEMU-based VMs |
| WinRM (Windows Remote Management) | Remote command and PowerShell execution | TCP 5985 (HTTP), 5986 (HTTPS) | Scripted administration of Windows systems |

## RDP

RDP is built into Windows. The machine being controlled must run an edition that can host Remote Desktop (Pro, Enterprise, Education, or Server; Home editions can connect out but not accept incoming sessions). The client is Remote Desktop Connection (`mstsc`).

When one user connects to a Windows desktop with RDP, the local session is locked; it is a takeover, not a shared view. Windows Server can host multiple simultaneous sessions with the appropriate licensing.

Security: never expose TCP 3389 directly to the internet. Require **Network Level Authentication (NLA)**, which authenticates the user before a full session is created, use strong passwords and MFA, and put RDP behind a VPN or gateway.

## VPN

A VPN does not control a computer by itself; it extends the private network to a remote device over an encrypted tunnel. Once connected, the user can reach file shares, internal sites, or RDP hosts as if on the office network. Common types are IPsec-based and SSL/TLS-based client VPNs. A **full tunnel** sends all traffic through the VPN; a **split tunnel** sends only corporate traffic through it.

## VNC

VNC uses the Remote Frame Buffer protocol to share a desktop. It works across Windows, macOS, and Linux and typically shows the same screen the local user sees, which makes it useful for assisting someone. Older or default configurations may use weak password-only authentication and little or no encryption, so tunnel it through SSH or a VPN, or use a version that supports encryption.

## SSH

SSH gives an encrypted terminal session and is the standard for Linux servers and network devices. It replaced Telnet, which sends everything, including passwords, in clear text. Hardening steps include using **key-based authentication**, disabling direct root login, and limiting which users and source addresses can connect.

## RMM

RMM platforms install an agent on each managed device. The agent reports health and inventory to a central console and lets technicians push patches, run scripts, and start remote control sessions at scale. Because one RMM console can touch every endpoint, a compromised RMM account is extremely dangerous: protect it with MFA, role-based access, and audit logging.

## SPICE

**Simple Protocol for Independent Computing Environments (SPICE)** is an open protocol for accessing the display, keyboard, mouse, and often audio and USB redirection of virtual machines, commonly with KVM/QEMU-based hypervisors. You might use it to open a VM console in a virtualization platform. Treat SPICE access like physical console access to the VM.

## WinRM

WinRM is Microsoft's implementation of the WS-Management standard. It is the transport underneath PowerShell remoting, so commands like `Enter-PSSession` or `Invoke-Command` against a remote Windows computer depend on it. It is command-line only, with no desktop view. Prefer the HTTPS listener (5986) or ensure traffic stays on trusted networks, and limit which accounts may connect.

## Third-party tools

| Category | What it does | Considerations |
|---|---|---|
| Screen-sharing software | A user grants a technician view or control of their screen, usually for one session (Windows Quick Assist is a built-in example) | Very common in tech-support scams; users should only accept sessions they initiated with known support staff |
| Videoconferencing software | Meetings with screen sharing and sometimes remote control | Meeting passwords, waiting rooms, and limiting who can share or take control |
| File transfer software | Moving files to and from remote systems (SFTP, FTPS, or managed transfer tools) | Use encrypted protocols; avoid plain FTP for anything sensitive |
| Desktop management software | Centrally deploying software, policies, and settings to many machines | Strong admin authentication; changes reach many devices at once |

## Security considerations across all methods

- **Encrypt** every session. Avoid clear-text protocols such as Telnet and unencrypted VNC.
- **Authenticate strongly**: MFA, keys or certificates, no shared accounts.
- **Limit exposure**: do not publish remote access ports directly to the internet; use a VPN, gateway, or allow lists.
- **Least privilege**: give technicians only the access their role needs.
- **Get consent and log sessions**, especially when viewing a user's screen.
- **Keep tools patched**, because remote access software is a favorite target.
- **Remove unused tools.** An old, forgotten remote access agent is an open door.

## Choosing the right tool

- Need a full Windows desktop on a server? RDP, ideally through a VPN or gateway.
- Need to fix a Linux web server? SSH.
- Need to run the same PowerShell command on 50 Windows servers? WinRM (PowerShell remoting) or an RMM platform.
- Need to show a user how to change a setting on their Mac? A screen-sharing tool or VNC.
- Need the console of a VM on a KVM host? SPICE.

## Exam tips

- RDP = TCP 3389, SSH = TCP 22, VNC = TCP 5900, WinRM = 5985/5986. Know them cold.
- Windows Home editions cannot accept incoming RDP connections.
- A VPN provides network access, not remote control; it is often combined with RDP.
- WinRM is the plumbing for PowerShell remoting and is command-line only.
- SPICE is associated with virtual machine consoles, not ordinary desktop support.
- Unsolicited "support" asking to install screen-sharing software is a classic scam pattern.
