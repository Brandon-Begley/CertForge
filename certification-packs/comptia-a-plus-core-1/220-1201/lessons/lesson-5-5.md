"The internet is down" can mean anything from an unplugged cable to a provider outage. A technician who can turn vague complaints into specific symptoms, and match each symptom to its usual causes, fixes network problems faster and escalates the right ones.

## Narrow the scope first

Before touching anything, find out how wide the problem is:

- **One user or many?** One user points to that device, its cable, or its settings. Many users point to shared equipment such as a switch, access point, DHCP server, or the internet connection.
- **Wired, wireless, or both?** A problem only on Wi-Fi rules out the wired network.
- **All destinations or some?** If internal servers work but websites do not, look at the internet connection, the gateway, or DNS.
- **Constant or intermittent?** Intermittent problems often point to interference, failing hardware, or congestion at certain times.

## Useful tools

| Tool | What it tells you |
|---|---|
| `ipconfig` (Windows) / `ip addr` (Linux) | The device's IP address, subnet mask, default gateway, and DNS servers |
| `ping` | Whether a host replies and the round-trip time |
| `tracert` (Windows) / `traceroute` (Linux, macOS) | Each router hop along the path, which shows where delay or loss begins |
| `nslookup` | Whether name resolution is working |
| Cable tester | Whether a copper cable's wires are continuous and correctly wired |
| Wi-Fi analyzer | Signal strength, nearby networks, and which channels they use |
| Switch port lights and logs | Link status, speed, and errors on a switch interface |

A quick pattern: ping the default gateway, then a public IP address, then a public name. If the gateway works but the name fails while the IP succeeds, the problem is DNS.

## Limited connectivity

**Limited connectivity** means the device is connected to the network but cannot reach beyond it. The classic sign on Windows is an address that starts with **169.254**. That is an **APIPA** (Automatic Private IP Addressing) address, which the device gives itself when it cannot reach a DHCP server. Check whether the DHCP server or service is running, whether its address pool is exhausted, and whether the device's switch port or VLAN is correct. Then release and renew the address (`ipconfig /release` and `ipconfig /renew`).

Other limited-connectivity causes include a wrong default gateway on a statically configured device and incorrect DNS server settings.

## Speed, latency, jitter, and voice quality

These terms are easy to mix up:

- **Slow network speeds**: low throughput. Causes include a link that negotiated a lower speed (for example 100 Mbps instead of 1 Gbps because of a damaged cable or a pair that is not connected), a congested link, weak Wi-Fi signal, an older wireless standard, a duplex mismatch, or a saturated internet connection.
- **High latency**: a long delay for each packet to arrive. You see high round-trip times in `ping`. Causes include congestion, long or satellite paths, and overloaded devices.
- **Jitter**: variation in latency from packet to packet. Steady latency is tolerable for many apps; inconsistent latency is what ruins real-time traffic.
- **Poor VoIP quality**: choppy, robotic, or delayed voices, dropped calls, or one-way audio. Voice is very sensitive to latency, jitter, and packet loss. Common fixes include configuring **QoS** so voice traffic is prioritized, reducing congestion, using wired connections for desk phones, and checking that the phones and the switch agree on settings such as VLAN and PoE.

Run speed tests at different times of day to tell a capacity problem (slow only at busy times) from a fault (slow all the time).

## Wireless problems

**Intermittent wireless connectivity** usually comes down to signal and interference:

- Distance, walls, metal shelving, and floors weaken the signal.
- **External interference** from devices that share the 2.4 GHz band, such as microwave ovens, some cordless phones, and Bluetooth devices, can disrupt Wi-Fi, as can neighboring networks on the same or overlapping channels.
- In the 2.4 GHz band, channels 1, 6, and 11 are the common non-overlapping choices in North America. The 5 GHz and 6 GHz bands offer many more channels and less interference but shorter range.
- Roaming between access points that are poorly placed or set to the same channel can cause drops.

Use a Wi-Fi analyzer to view channel use and signal strength, then move the access point, change channels, add access points, or move clients to 5 GHz or 6 GHz.

**Authentication failures** prevent a device from joining the network at all. Check for a wrong or recently changed Wi-Fi passphrase, an expired domain password or certificate when the network uses enterprise (802.1X) authentication, a mismatched security type (for example a device that does not support the network's WPA3 setting), MAC filtering, and an incorrect date and time on the client, which can break certificate checks. Forgetting the saved network and reconnecting clears stale credentials.

## Wired problems and port flapping

**Port flapping** is when a switch port repeatedly goes up and down. Users experience brief, repeated disconnections. Switch logs show the interface changing state over and over. Common causes:

- A damaged, crushed, or poorly terminated cable
- A failing network adapter or a bad switch port
- A speed or duplex negotiation problem
- Power-saving features on the adapter turning it off and on

Replace the patch cable, test the in-wall run with a cable tester, try a different switch port, and update or reconfigure the adapter.

## Intermittent internet connectivity

When internal resources keep working but the internet drops in and out:

1. Check the modem, router, or ONT status lights and logs for signal or sync loss.
2. Ping the default gateway and an outside address continuously and note which one drops.
3. Check for overheating or failing edge equipment; restarting it may help briefly but does not fix a failing device.
4. Look for a provider outage, and contact the ISP with timestamps if the drops are on their side.

## Exam tips

- A 169.254.x.x address means the client did not get a DHCP lease. Troubleshoot DHCP, not DNS.
- Latency is delay; jitter is variation in delay. VoIP suffers most from jitter, latency, and packet loss, and QoS is the usual remedy.
- Port flapping is a link going up and down repeatedly, and is most often a physical cable, port, or adapter issue.
- If pinging an IP address works but pinging a name fails, the issue is name resolution.
- Microwave ovens and other 2.4 GHz devices are classic sources of external Wi-Fi interference.
- A problem affecting many users points to shared infrastructure; one user points to that user's device or connection.
