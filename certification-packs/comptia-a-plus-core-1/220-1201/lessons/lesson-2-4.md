Setting up a new site, onboarding a mail service, or separating guest traffic all come down to a handful of configuration building blocks. Knowing what each DNS record, DHCP setting, VLAN, and VPN actually does lets you make the change correctly the first time and explain why it worked.

## DNS records

A DNS zone is a collection of **records**. Each record type answers a different kind of question.

| Record | Maps | Example use |
|---|---|---|
| A | A hostname to an IPv4 address | `www` points to 203.0.113.10 |
| AAAA | A hostname to an IPv6 address | `www` points to 2001:db8::10 |
| CNAME (canonical name) | One name to another name (an alias) | `shop` is an alias for `stores.vendor.example` |
| MX (mail exchanger) | A domain to the server that accepts its email | Mail for `example.com` goes to `mail.example.com`, priority 10 |
| TXT (text) | A domain to free-form text | Proving domain ownership to a cloud service; publishing email security policies |

Some details worth knowing:

- An **AAAA** record is called "quad A" because an IPv6 address is four times the length of an IPv4 address (128 bits versus 32).
- A **CNAME** points to another name, never directly to an IP address. When the target's address changes, the alias follows automatically.
- **MX** records include a **priority** number. Lower numbers are tried first, so a backup mail server gets a higher number. An MX record points to a hostname, which in turn needs an A or AAAA record.
- **TXT** records are the workhorse for verification. Microsoft 365, Google Workspace, and many other services ask you to add a specific TXT value to prove you control the domain.

## Using DNS to fight spam and spoofing

Email was designed with no way to prove who sent a message, so attackers can forge the "From" domain. Three mechanisms, all published as TXT records in DNS, let receiving mail servers check whether a message really came from the domain it claims.

| Mechanism | What it does |
|---|---|
| SPF (Sender Policy Framework) | Lists which mail servers and services are allowed to send mail for the domain |
| DKIM (DomainKeys Identified Mail) | The sending server signs each message with a private key; the matching public key is published in DNS so receivers can verify the signature and detect tampering |
| DMARC (Domain-based Message Authentication, Reporting, and Conformance) | Tells receivers what to do when SPF or DKIM checks fail (do nothing, quarantine, or reject) and where to send reports |

They build on one another: SPF checks the sending server, DKIM checks the message itself, and DMARC sets the policy and provides reporting. A common real-world problem: a company starts using a new marketing or ticketing service that sends mail as its domain, forgets to add that service to the SPF record, and suddenly those messages land in recipients' spam folders.

## DHCP configuration

DHCP automatically gives clients their IP settings. A client finds a server and gets an address in four steps, often remembered as **DORA**: **Discover** (client broadcasts looking for a server), **Offer** (server proposes an address), **Request** (client asks for the offered address), and **Acknowledge** (server confirms).

| Concept | Meaning |
|---|---|
| Scope | The range of addresses the server can hand out on a subnet, plus options such as subnet mask, default gateway, and DNS servers |
| Exclusion | Addresses inside the scope that the server must never hand out, usually because devices like printers or servers are set statically |
| Reservation | A specific address always given to a specific device, identified by its MAC address |
| Lease | The length of time a client may use an address before it must renew |

### Leases

Addresses are borrowed, not owned. A client typically tries to renew when about half its lease time has passed. Short leases suit busy guest networks where devices come and go, so addresses are recycled quickly. Long leases suit stable office networks. If a scope runs out of addresses, new devices cannot get one and fall back to APIPA (169.254.x.x).

### Reservations versus exclusions versus static

These three are easy to mix up:

- A **static** address is typed into the device itself. The DHCP server knows nothing about it, so exclude that address from the scope to prevent a conflict.
- An **exclusion** just removes an address from what DHCP hands out.
- A **reservation** keeps the device on DHCP but guarantees it always gets the same address. This is handy for printers: the address never changes, yet it is still managed centrally.

## VLANs

A **virtual LAN (VLAN)** splits one physical switch, or a group of switches, into separate logical networks. Devices in different VLANs cannot talk to each other directly, even if they plug into the same switch; traffic between VLANs must go through a router or Layer 3 switch, where it can be filtered.

Why use VLANs:

- **Security:** keep guest Wi-Fi, IoT devices, or payment terminals away from business systems.
- **Performance:** each VLAN is its own broadcast domain, so broadcasts stay contained.
- **Organization:** group devices by department or function instead of by physical location.

A switch port assigned to one VLAN is an **access port**. A link that carries several VLANs between switches, or to a router, is a **trunk**, and it tags each frame with its VLAN ID using the IEEE 802.1Q standard. Each VLAN normally gets its own IP subnet and DHCP scope.

## VPNs

A **virtual private network (VPN)** creates an encrypted tunnel across an untrusted network such as the internet.

- **Remote access VPN:** a user's laptop runs VPN client software (or a built-in OS client) and connects to the company's VPN concentrator or firewall. The user then reaches internal resources as if they were in the office.
- **Site-to-site VPN:** two routers or firewalls connect whole offices together permanently, and users at each location do not need to run anything.

A remote-access VPN can be **full tunnel**, sending all of the user's traffic through the company, or **split tunnel**, sending only company-bound traffic through the tunnel while general internet browsing goes out directly. Split tunneling saves company bandwidth but gives the company less visibility into the user's internet traffic.

## Exam tips

- A is IPv4, AAAA is IPv6, CNAME is an alias to another name, MX is for mail, TXT holds text such as verification strings and SPF, DKIM, and DMARC data.
- For MX records, the lowest priority number is preferred.
- SPF lists allowed senders, DKIM signs messages, DMARC tells receivers what to do on failure and sends reports.
- Reservation means a device always gets the same address from DHCP; exclusion means DHCP never hands that address out.
- DHCP order is Discover, Offer, Request, Acknowledge.
- Devices on different VLANs need a router or Layer 3 switch to communicate.
