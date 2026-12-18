Firewall rules, packet captures, and troubleshooting tickets are all written in terms of ports and protocols. If you can look at `TCP 3389` and immediately think "Remote Desktop," you will work faster on the job and answer a large share of exam questions with confidence.

## Ports, protocols, and services

A **protocol** is a set of rules for communication, such as HTTP or DNS. A **service** is a program that provides something over the network, such as a web server. A **port** is a 16-bit number (0 to 65535) at the Transport layer that tells the receiving host which service should get the traffic.

Port ranges are managed by IANA:

| Range | Name | Use |
|---|---|---|
| 0–1023 | Well-known (system) ports | Common server services |
| 1024–49151 | Registered ports | Assigned to specific applications on request |
| 49152–65535 | Dynamic / private (ephemeral) ports | Temporary source ports chosen by clients |

When your browser connects to a website, it picks a random ephemeral **source port** and connects to **destination port** 443 on the server. The combination of IP address, port, and protocol on each end identifies the conversation.

## Common ports to memorize

| Port(s) | Transport | Protocol | What it does |
|---|---|---|---|
| 20, 21 | TCP | FTP | File transfer; 21 is the control channel, 20 is data in active mode. Unencrypted |
| 22 | TCP | SSH | Encrypted remote command-line access |
| 22 | TCP | SFTP | Secure file transfer that runs over SSH |
| 23 | TCP | Telnet | Unencrypted remote command-line access; avoid it |
| 25 | TCP | SMTP | Sending and relaying email between mail servers |
| 53 | UDP and TCP | DNS | Name resolution; UDP for most queries, TCP for zone transfers and large responses |
| 67, 68 | UDP | DHCP | Automatic IP configuration; server listens on 67, client uses 68 |
| 69 | UDP | TFTP | Simple file transfer with no authentication; used for device configs and network boot |
| 80 | TCP | HTTP | Unencrypted web traffic |
| 123 | UDP | NTP | Time synchronization |
| 161, 162 | UDP | SNMP | Network monitoring; 161 for manager queries to agents, 162 for traps sent to the manager |
| 389 | TCP (also UDP) | LDAP | Directory queries, such as looking up users and groups |
| 443 | TCP (and UDP for HTTP/3) | HTTPS | Web traffic secured with TLS |
| 445 | TCP | SMB | Windows file and printer sharing |
| 514 | UDP | Syslog | Sending log messages to a central collector |
| 587 | TCP | SMTP submission | Email clients submitting outgoing mail, normally secured with STARTTLS |
| 636 | TCP | LDAPS | LDAP secured with TLS |
| 1433 | TCP | Microsoft SQL Server | Database connections |
| 3389 | TCP (also UDP) | RDP | Graphical Remote Desktop |
| 5060, 5061 | TCP/UDP (5060), TCP (5061) | SIP | Setting up VoIP calls; 5061 is SIP over TLS |

### A few details worth knowing

- **Secure versus insecure pairs.** Telnet (23) vs SSH (22); HTTP (80) vs HTTPS (443); LDAP (389) vs LDAPS (636); FTP (20/21) vs SFTP (22). Exam scenarios often ask which protocol to replace an insecure one with.
- **SMTP ports.** Port 25 is used between mail servers. Port 587 is the standard submission port for clients and normally upgrades to encryption with STARTTLS. Port 465 is also used for SMTP with implicit TLS.
- **SFTP is not FTPS.** SFTP is a different protocol that runs over SSH on port 22. FTPS is regular FTP wrapped in TLS.
- **Email retrieval.** For completeness: POP3 uses 110 (995 secured) and IMAP uses 143 (993 secured).

## IP protocol types

Not everything rides on TCP or UDP. The IP header has a **protocol** field that says what is inside the packet. These are identified by **protocol numbers**, not port numbers.

| Protocol | IP protocol number | Purpose |
|---|---|---|
| ICMP | 1 | Error reporting and diagnostics (`ping`, `traceroute`, "destination unreachable") |
| TCP | 6 | Reliable, connection-oriented transport |
| UDP | 17 | Fast, connectionless transport |
| GRE | 47 | Generic Routing Encapsulation: wraps one packet inside another to build tunnels; no encryption on its own |
| ESP | 50 | IPsec Encapsulating Security Payload: encryption, integrity, and authentication |
| AH | 51 | IPsec Authentication Header: integrity and authentication, **no encryption** |

### ICMP

ICMP carries control messages. `ping` uses **echo request** and **echo reply** messages. `traceroute` relies on **time exceeded** messages returned when a packet's TTL hits zero. Blocking all ICMP can break useful functions such as path MTU discovery, so many networks filter it selectively.

### TCP and UDP

TCP establishes a connection with a **three-way handshake** (SYN, SYN-ACK, ACK), numbers its bytes so data arrives in order, retransmits lost data, and closes connections cleanly with FIN (or abruptly with RST). UDP just sends datagrams with no handshake, which makes it better for real-time voice, video, and quick request-response exchanges like DNS lookups.

### GRE

GRE tunnels can carry many kinds of traffic, including multicast and routing protocol updates, between two routers. Because GRE adds no confidentiality, it is often combined with IPsec when the tunnel crosses an untrusted network.

### IPsec

IPsec secures IP traffic and is the usual engine behind site-to-site VPNs. Its main parts:

- **IKE (Internet Key Exchange)** negotiates security parameters and keys. It runs over **UDP 500**, and **UDP 4500** is used when NAT traversal is needed.
- **AH** authenticates the packet and checks integrity but does not encrypt.
- **ESP** encrypts the payload and can also provide integrity and authentication. ESP is far more commonly used.

IPsec has two modes: **transport mode** protects the payload while keeping the original IP header, and **tunnel mode** encrypts the entire original packet and adds a new IP header, which is typical for gateway-to-gateway VPNs.

## Traffic types

| Type | Delivered to | Notes |
|---|---|---|
| **Unicast** | One specific host | Most everyday traffic, such as loading a web page |
| **Broadcast** | Every host on the local network segment | IPv4 only; example: a DHCP Discover sent to `255.255.255.255`. Routers do not forward it |
| **Multicast** | A group of hosts that joined the group | Uses `224.0.0.0/4` in IPv4 and `ff00::/8` in IPv6; used for streaming and some routing protocols |
| **Anycast** | The nearest of several hosts sharing one address | Routing decides which one is "nearest"; widely used for DNS and CDNs |

IPv6 has **no broadcast**. Functions that used broadcast in IPv4 use multicast in IPv6 instead, such as neighbor discovery replacing ARP.

## Exam tips

- Know each port and its transport. DHCP, TFTP, NTP, SNMP, and Syslog are classic UDP services.
- When asked to replace an insecure protocol, pair it with its secure version: Telnet to SSH, HTTP to HTTPS, LDAP to LDAPS, FTP to SFTP.
- GRE builds tunnels but does not encrypt; ESP encrypts; AH authenticates without encrypting.
- IP protocol numbers (ICMP 1, TCP 6, UDP 17, GRE 47, ESP 50, AH 51) are different from port numbers.
- SNMP traps go to port 162; regular polling uses 161.
- IPv6 replaces broadcast with multicast; anycast delivers to the closest member of a group.

## Check yourself

1. A firewall needs to allow encrypted remote command-line management. Which port should be opened?
**Answer:** TCP 22 (SSH).

2. Which IPsec component provides integrity and authentication but no encryption?
**Answer:** AH (Authentication Header).

3. A DHCP client sends a Discover message to every host on its subnet. What traffic type is that?
**Answer:** Broadcast.

4. Which port does an LDAP client use when the connection must be secured with TLS from the start?
**Answer:** TCP 636 (LDAPS).
