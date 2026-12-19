When a user says "the network is down", the fastest fix often starts on the client itself. Before you log in to a switch or controller, check what address the host has, whether it can reach its gateway, and, for wireless, whether it actually associated and authenticated to the SSID. CCNA expects you to read the output of the common client tools on Windows, macOS and Linux and decide which layer is failing.

## A repeatable method

Work from the bottom up and stop when you find the first failure:

1. **Link**: Is the cable connected or the Wi-Fi associated? Is the adapter enabled?
2. **IP configuration**: Does the host have a valid address, mask, default gateway and DNS server?
3. **Local reachability**: Can it ping its own default gateway?
4. **Remote reachability**: Can it ping a remote IP address? Where does a traceroute stop?
5. **Name resolution**: Does a hostname resolve, and to the right address?

If you can reach 8.8.8.8 but not `www.example.com`, the problem is DNS, not routing. If you cannot reach the gateway, nothing beyond it will work either.

## Reading the IP configuration

| Task | Windows | macOS | Linux |
|---|---|---|---|
| Show addresses | `ipconfig /all` | `ifconfig en0` or `ipconfig getifaddr en0` | `ip address show` (`ip a`) |
| Show default route | `route print` or `ipconfig` | `netstat -rn` or `route -n get default` | `ip route show` |
| Show DNS servers | `ipconfig /all` | `scutil --dns` | `resolvectl status` or `/etc/resolv.conf` |
| Renew DHCP | `ipconfig /release` then `ipconfig /renew` | `sudo ipconfig set en0 DHCP` | `sudo dhclient -r` then `sudo dhclient`, or `nmcli connection up <name>` |
| Clear DNS cache | `ipconfig /flushdns` | `sudo dscacheutil -flushcache` | `resolvectl flush-caches` |

A healthy Windows client looks like this:

```
Wireless LAN adapter Wi-Fi:
   Connection-specific DNS Suffix  . : corp.example.com
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 10.20.30.57(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.20.30.1
   DHCP Server . . . . . . . . . . . : 10.1.1.10
   DNS Servers . . . . . . . . . . . : 10.1.1.53
```

### Common IP configuration faults

| Symptom | Likely cause |
|---|---|
| Address in **169.254.0.0/16** (APIPA / link-local) | DHCP failed: no server reachable, relay missing, pool exhausted, or wrong VLAN |
| Address is valid but gateway is in a different subnet | Static misconfiguration or wrong mask |
| Wrong subnet mask, for example /16 instead of /24 | Host thinks remote hosts are local and ARPs for them instead of sending to the gateway |
| No default gateway | Can reach local hosts only |
| Correct IP, wrong or unreachable DNS server | Pings by IP work, names fail |
| Duplicate address warning | Static address overlaps the DHCP pool, or a rogue device |

On Linux, `ip a` shows the same facts in a different layout:

```
3: wlp2s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc noqueue state UP
    link/ether 3c:58:c2:4a:91:0e brd ff:ff:ff:ff:ff:ff
    inet 10.20.30.61/24 brd 10.20.30.255 scope global dynamic noprefixroute wlp2s0
       valid_lft 85912sec preferred_lft 85912sec
```

`state UP` and `LOWER_UP` mean the link is up; `dynamic` means the address came from DHCP; `valid_lft` is the remaining lease time.

## Testing reachability

- `ping` sends ICMP echo requests. Windows sends four by default; macOS and Linux run until you press Ctrl+C unless you add `-c 4`.
- `tracert` (Windows) uses ICMP; `traceroute` (macOS and Linux) uses UDP by default. Both rely on TTL expiry to list each router hop. A trace that stops at the first hop usually means the gateway has no route onward, or a firewall drops the probes.
- `nslookup` works on all three systems. `dig` is common on macOS and Linux. `Resolve-DnsName` is the PowerShell equivalent on Windows.
- `arp -a` shows the ARP cache. If the gateway entry is missing or shows an unexpected MAC, suspect a VLAN or Layer 2 problem.

Interpret ping results carefully:

| Result | Meaning |
|---|---|
| `Request timed out` | No reply came back; could be a down host, a firewall, or a missing return route |
| `Destination host unreachable` from your own IP | Local host could not ARP for the next hop |
| `Destination host unreachable` from a router IP | That router has no route to the destination |
| `TTL expired in transit` | Routing loop |

Remember that many hosts, including Windows by default, block inbound ICMP echo. A failed ping to a workstation does not prove it is offline.

## Wireless-specific checks

A wireless client must associate to an SSID and complete security negotiation before it can even ask for an address. If that fails, the client has no IP at all, or keeps an old one while it retries.

| Task | Windows | macOS | Linux |
|---|---|---|---|
| Current connection, signal, band, security | `netsh wlan show interfaces` | Option-click the Wi-Fi icon, or `sudo wdutil info` | `nmcli device wifi list`, `iw dev wlan0 link` |
| Saved profiles and security settings | `netsh wlan show profiles name="Corp"` | System Settings > Wi-Fi > Details | `nmcli connection show "Corp"` |
| Full Wi-Fi report | `netsh wlan show wlanreport` | Wireless Diagnostics app | `journalctl -u NetworkManager` |

The older macOS `airport` command-line tool has been removed in current macOS releases; use `wdutil` or System Information instead.

Example Windows output:

```
    Name                   : Wi-Fi
    State                  : connected
    SSID                   : Corp
    Radio type             : 802.11ax
    Authentication         : WPA3-Enterprise
    Cipher                 : CCMP
    Band                   : 5 GHz
    Channel                : 44
    Signal                 : 62%
```

### Wireless security mismatches

| Symptom | Likely cause |
|---|---|
| Client repeatedly prompts for the password | Wrong PSK, or passphrase changed on the WLAN |
| Old laptop cannot see or join an SSID that newer devices use | SSID is WPA3-only (or 6 GHz) and the adapter or driver supports only WPA2 |
| Enterprise client fails with a certificate or "can't connect" error | Client does not trust the RADIUS server certificate, wrong EAP method, or expired user certificate |
| Saved profile says WPA2-Personal but SSID now uses WPA2-Enterprise | Stale profile; forget the network and reconnect |
| Connected but weak and slow | Low RSSI or SNR, client stuck to a distant AP, interference |

On a Cisco WLC (Catalyst 9800), the matching view is the client detail page or `show wireless client mac-address <mac> detail`, which shows the client's policy state. A client stuck before `RUN` has not finished authentication or IP learning.

## Putting it together: a worked example

A Linux laptop on Wi-Fi cannot load any websites.

```
$ ip -4 a show wlan0
    inet 169.254.18.40/16 brd 169.254.255.255 scope link wlan0
$ iw dev wlan0 link
Connected to 70:69:5a:11:22:33 (on wlan0)
        SSID: Corp
        signal: -58 dBm
```

The laptop is associated with a good signal, so wireless security and RF are fine. It has a link-local address, so DHCP failed. The next step is on the network side: confirm the WLAN is mapped to the right VLAN, that the SVI for that VLAN has an `ip helper-address`, and that the DHCP pool has free addresses.

## Exam tips

- A 169.254.x.x address means the client gave up on DHCP. It does not tell you why; check the VLAN, relay and server.
- If ping by IP works but ping by name fails, the fault is DNS, not routing or Wi-Fi.
- `ipconfig` is a Windows command for IP details, but on macOS `ipconfig` exists too with different syntax; Linux uses `ip`. Watch for answers that mix platforms.
- A wireless client that cannot authenticate never gets an IP address, so fix security settings before blaming DHCP.
- WPA3-only SSIDs and 6 GHz radios exclude older WPA2-only clients; transition mode is the usual compromise.
- A wrong subnet mask can make some destinations work and others fail, which makes it easy to misdiagnose.
