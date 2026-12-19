Most desktop support tickets that start with "I can't get to..." end up being a networking setting on the client itself. Knowing where Windows keeps its address settings, firewall rules, network profiles and shared-resource paths lets you fix those tickets quickly instead of escalating them.

## Workgroup vs. domain

A Windows PC either belongs to a **workgroup** or is **joined to a domain**.

| | Workgroup | Domain (Active Directory) |
|---|---|---|
| Accounts | Local accounts stored on each PC | Central accounts stored on domain controllers |
| Management | Each computer configured by hand | Group Policy pushes settings to many PCs |
| Typical size | Home or very small office | Business of almost any size |
| Edition needed | Any edition | Pro, Enterprise or Education (Home cannot join) |
| Sign-in | User needs an account on every PC they use | One account works on any domain-joined PC |

To join a domain you need the domain name, credentials allowed to add computers, and working DNS that can locate a domain controller. The join is done from **System > About > Domain or workgroup** (the classic System Properties dialog, `sysdm.cpl`) or from the Settings app's Access work or school page. A restart is required afterward.

## Shared resources: files, printers and mapped drives

Windows identifies shared folders and printers with **UNC paths** in the form `\\server\share`. You can type a UNC path into the File Explorer address bar, the Run box or a command prompt. Adding a `$` to the end of a share name (for example `\\fs01\payroll$`) hides it from casual browsing, though anyone who knows the name and has permission can still open it. Windows also creates administrative shares such as `C$` and `ADMIN$` automatically.

A **mapped drive** assigns a drive letter to a share so users and older applications can treat it like a local disk:

- In File Explorer, right-click **This PC** (or use the "..." menu) and choose **Map network drive**, pick a letter, enter the UNC path and tick **Reconnect at sign-in** to make it persistent.
- From a command prompt: `net use H: \\fs01\home /persistent:yes`. Running `net use` alone lists current mappings, and `net use H: /delete` removes one.

In File Explorer the **Network** node in the navigation pane shows computers discovered on the local network, but only if **network discovery** is on, which is normally the case on a private profile and off on a public one. Typing the UNC path works even when browsing does not.

Shared printers can be added by UNC path (`\\printsrv\HR-Color`), through **Settings > Bluetooth & devices > Printers & scanners**, or deployed automatically through Group Policy on a domain.

## Client IP configuration

Every client needs four pieces of information to talk beyond its own segment:

| Setting | Purpose | Example |
|---|---|---|
| IP address | Unique host address | 192.168.10.45 |
| Subnet mask | Which part of the address is the network | 255.255.255.0 |
| Default gateway | Router used to reach other networks | 192.168.10.1 |
| DNS server(s) | Resolve names to addresses | 192.168.10.5 |

**Dynamic** addressing (DHCP) is the default and is right for almost all desktops and laptops. **Static** addressing is used for servers, printers and network devices whose address must never change, or when testing. You set it in **Settings > Network & internet > (adapter) > IP assignment > Edit**, or in the classic **ncpa.cpl** adapter properties under Internet Protocol Version 4 (TCP/IPv4).

Useful clues:

- An address beginning `169.254.` is an **APIPA** self-assigned address. The client asked for DHCP and got no answer, so it can only talk to other APIPA hosts on the same link.
- A wrong gateway lets you reach local hosts but nothing remote.
- A wrong DNS server lets `ping 8.8.8.8` succeed while web addresses fail to load.
- `ipconfig /all` shows the current settings; `ipconfig /release` and `/renew` request a new DHCP lease; `ipconfig /flushdns` clears the resolver cache.

## Making network connections

- **Wired**: usually automatic once the cable is connected and DHCP answers. If the network uses 802.1X port authentication, the adapter's Authentication tab must be configured.
- **Wireless**: pick the SSID from the network flyout, enter the passphrase (or enterprise credentials), and choose whether to connect automatically. Hidden networks are added manually under **Manage known networks > Add network**.
- **WWAN / cellular**: a laptop with a cellular modem and SIM or eSIM appears as a Cellular connection in Settings. Data plans often cost money per gigabyte, so this is where metered settings matter.
- **VPN**: **Settings > Network & internet > VPN > Add VPN** creates a built-in connection where you choose the provider, server address, VPN type (for example IKEv2, SSTP, L2TP/IPsec) and sign-in method. Many companies instead install a third-party VPN client.

## Public vs. private network profiles

When Windows connects to a new network it assigns a **network profile**:

- **Public**: the safe default for untrusted places such as hotels and coffee shops. Network discovery and file and printer sharing are off, and the firewall is stricter.
- **Private**: for trusted home or small-office networks. Discovery and sharing can be enabled.
- **Domain**: applied automatically when a domain-joined PC can reach its domain controller.

Changing the profile is done in the connection's properties under **Network profile type**. A common ticket is "I can't see the other PCs" on a network that was set to Public.

## Windows Defender Firewall

The built-in host firewall keeps separate settings for each profile (Domain, Private, Public). Key places:

- **Windows Security > Firewall & network protection** turns the firewall on or off per profile.
- **Allow an app through firewall** creates an **exception** so a specific program can receive inbound connections on chosen profiles.
- **Windows Defender Firewall with Advanced Security** (`wf.msc`) builds detailed inbound and outbound rules by program, port, protocol, address and profile.

By default the firewall blocks unsolicited inbound traffic and allows outbound traffic. The right fix for a blocked application is a targeted exception, not turning the firewall off.

## Proxy settings

A **proxy server** sits between clients and the web, often for filtering, caching or logging. Windows proxy settings live in **Settings > Network & internet > Proxy** and can be:

- **Automatic**: detect settings automatically, or use a setup script (a PAC file URL).
- **Manual**: proxy address and port, plus an exceptions list of addresses that should bypass the proxy (typically internal sites).

A wrong or stale proxy setting causes browsers to fail while other network tools still work. Note that some applications ignore the system proxy and need their own setting.

## Metered connections

Marking a connection as **metered** (in the Wi-Fi or Ethernet connection's properties) tells Windows to conserve data: most Windows Update downloads are deferred, some apps and OneDrive may reduce background syncing, and other background transfers are limited. Cellular connections are often treated as metered automatically. If a laptop "never updates," check whether its everyday network has been marked metered.

## Exam tips

- Windows Home editions cannot join a domain; the fix is an upgrade to Pro or higher.
- `169.254.x.x` means DHCP failed, not that the network is fine.
- Public profile disables discovery and sharing; switch to Private only on a trusted network.
- A firewall exception for one app is the correct fix; disabling the firewall is not.
- `net use` maps drives from the command line; UNC paths use two backslashes: `\\server\share`.
- Metered connections explain missing updates and paused syncing.
