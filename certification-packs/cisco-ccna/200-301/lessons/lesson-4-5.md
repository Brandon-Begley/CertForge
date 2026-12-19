A virtual private network (VPN) lets traffic cross an untrusted network, usually the internet, while staying private and tamper-proof. IPsec is the standards-based framework that most enterprise VPNs are built on. For the CCNA you need to explain the two main VPN designs (site-to-site and remote access), the protocols that make up IPsec, and the difference between tunnel mode and transport mode.

## Why VPNs exist

Leased lines and private WAN services keep traffic off the public internet, but they are expensive and slow to provision. Internet connections are cheap and everywhere, but anything sent across them can be read or altered. A VPN closes that gap by adding three protections to each packet:

| Protection | What it means | Typical mechanism |
|---|---|---|
| **Confidentiality** | Nobody in the path can read the payload | Encryption (AES, for example AES-256-GCM) |
| **Integrity** | Any change in transit is detected | Hashing with a shared key (HMAC-SHA-256) or an AEAD cipher such as GCM |
| **Authentication** | Each end proves who it is | Pre-shared keys or digital certificates |

A fourth property, **anti-replay**, uses sequence numbers so that a captured packet cannot be re-sent later and accepted.

## Site-to-site VPNs

A site-to-site VPN connects two networks, for example a branch office and headquarters. The VPN endpoints are network devices: routers, firewalls, or cloud VPN gateways.

- Hosts at each site send normal, unencrypted traffic. They do not know a VPN exists.
- The local gateway matches "interesting" traffic (traffic between the two site subnets), encrypts it, wraps it in a new IP header addressed to the remote gateway, and sends it across the internet.
- The remote gateway decrypts it and forwards the original packet onto its LAN.

The tunnel is usually always on, or it comes up automatically when interesting traffic first appears. Large designs with many branches often use a hub-and-spoke model, and Cisco's DMVPN adds dynamic spoke-to-spoke tunnels. Plain IPsec carries only unicast IP, so when a design needs routing protocol traffic (multicast) across the tunnel, a common approach is **GRE over IPsec**: GRE provides the flexible tunnel and IPsec protects it. A related option is a virtual tunnel interface (VTI), which gives the IPsec tunnel its own routable interface.

## Remote-access VPNs

A remote-access VPN connects a single user device, such as a laptop or phone, to the corporate network.

- The user runs VPN client software (Cisco Secure Client, formerly AnyConnect, is one example; operating systems also include built-in IKEv2 clients).
- The headend is usually a firewall or VPN concentrator that authenticates the user, often against RADIUS or an identity provider with multifactor authentication.
- The client is typically given an internal IP address from a pool, so its traffic appears to come from inside the network.
- The tunnel exists only while the user is connected.

Remote-access VPNs use either **IPsec (IKEv2)** or **TLS** (often called SSL VPN). TLS-based VPNs are popular because they use TCP or UDP port 443, which is almost never blocked by hotel or public Wi-Fi firewalls. A clientless variant gives browser-only access to specific web applications.

| Feature | Site-to-site | Remote access |
|---|---|---|
| Endpoints | Gateway to gateway | User device to headend |
| Who knows about the VPN | Only the gateways | The user and the client software |
| Typical lifetime | Permanent or on demand | Per user session |
| Common protocols | IPsec (IKEv2), GRE over IPsec | IPsec (IKEv2) or TLS/DTLS |

## The protocols inside IPsec

IPsec is a framework, not a single protocol. It combines a key-management protocol with one or two protection protocols.

### IKE: building the security associations

**Internet Key Exchange (IKE)** runs on **UDP port 500**. It authenticates the peers, uses Diffie-Hellman (DH) to agree on keys without sending them across the wire, and negotiates the algorithms both sides will use.

- **IKEv1** uses two phases. Phase 1 (main mode or aggressive mode) builds a secure management channel called the IKE SA (or ISAKMP SA). Phase 2 (quick mode) uses that channel to negotiate the IPsec SAs that protect user data.
- **IKEv2** is the current recommended version. It needs fewer messages (an initial exchange of four messages sets up the IKE SA and the first child SA), has built-in NAT traversal and dead peer detection, and supports EAP for remote-access user authentication.

A **security association (SA)** is a one-way agreement on keys and algorithms. Two-way traffic needs a pair of IPsec SAs, one in each direction. Each SA is identified by a **Security Parameter Index (SPI)** carried in the packet. **Perfect forward secrecy (PFS)** means a fresh DH exchange is done when keys are refreshed, so compromising one key does not expose earlier sessions.

### ESP and AH

| Protocol | IP protocol number | Encryption | Integrity and authentication | Works through NAT |
|---|---|---|---|---|
| **ESP** (Encapsulating Security Payload) | 50 | Yes | Yes | Yes, with NAT-T |
| **AH** (Authentication Header) | 51 | No | Yes, including the outer IP header | No |

ESP is used in almost every real deployment because it provides confidentiality. AH authenticates the whole packet including the IP header, which is exactly why NAT breaks it: NAT changes the address, and the integrity check then fails.

### NAT traversal

ESP has no port numbers, so a PAT device cannot track it. **NAT-T** detects NAT during IKE negotiation and then wraps ESP inside **UDP port 4500**. If you are writing firewall rules for an IPsec VPN, allow UDP 500, UDP 4500, and IP protocol 50.

## Tunnel mode and transport mode

The mode decides what gets protected and which IP header is visible on the wire.

```text
Original packet:     [IP hdr A->B][TCP][Data]

Transport mode ESP:  [IP hdr A->B][ESP hdr][TCP][Data][ESP trailer][ESP auth]
                                            |-------- encrypted -------|

Tunnel mode ESP:     [New IP GW1->GW2][ESP hdr][IP hdr A->B][TCP][Data][ESP trailer][ESP auth]
                                               |------------- encrypted -------------|
```

- **Tunnel mode** encrypts the entire original packet, including its IP header, and adds a new outer IP header between the two gateways. An observer sees only gateway addresses. This is the default and is used for site-to-site and remote-access VPNs.
- **Transport mode** keeps the original IP header and protects only the payload. It is used when the two communicating hosts are themselves the IPsec endpoints, or when another tunnel already provides the outer header, as with GRE over IPsec where transport mode avoids adding a second redundant IP header.

## A quick look at verification

On a Cisco IOS XE router, `show crypto ikev2 sa` (or `show crypto isakmp sa` for IKEv1) shows whether the management tunnel is up, and `show crypto ipsec sa` shows the data SAs and packet counters.

```text
R1# show crypto ipsec sa | include local ident|remote ident|pkts encaps|pkts decaps
     local  ident (addr/mask/prot/port): (10.1.1.0/255.255.255.0/0/0)
     remote ident (addr/mask/prot/port): (10.2.2.0/255.255.255.0/0/0)
    #pkts encaps: 1482, #pkts encrypt: 1482, #pkts digest: 1482
    #pkts decaps: 0, #pkts decrypt: 0, #pkts verify: 0
```

Encapsulated packets increasing while decapsulated stay at zero is a classic sign that the remote side is not sending traffic back: often a mismatched interesting-traffic definition, a missing route, or a NAT rule on the far end translating traffic that should have been exempted.

## Exam tips

- ESP is IP protocol 50 and encrypts; AH is protocol 51 and does not encrypt. If a question asks for confidentiality, AH is wrong.
- IKE uses UDP 500; NAT-T moves IPsec to UDP 4500. AH cannot cross NAT.
- Tunnel mode adds a new IP header and hides the original addresses; transport mode keeps the original header. Site-to-site VPNs use tunnel mode.
- In a site-to-site VPN, end hosts need no client software. In remote access, the user device runs a client (or a browser for clientless TLS).
- IPsec SAs are unidirectional, so a working tunnel has at least two of them.
- Plain IPsec does not carry multicast; GRE over IPsec (or a VTI) is the usual answer when routing protocols must run across the VPN.
