A desktop technician spends a surprising amount of time answering one question: "Is the traffic getting where it needs to go?" Knowing which port a service listens on, and whether it rides on TCP or UDP, lets you read a firewall rule, explain why email will not send, or spot a risky open service in seconds.

## Ports, protocols, and why both matter

A **protocol** is the agreed set of rules two programs use to talk, such as HTTP for web pages or SMTP for email. A **port** is a number from 0 to 65535 carried in the transport header that tells the receiving computer which program should get the data. A server "listens" on a well-known port, and the client connects to it from a temporary, randomly chosen port of its own.

Think of an IP address as a building's street address and the port as the apartment number. The address gets the delivery to the right building; the port gets it to the right door.

## TCP versus UDP

Every port number exists twice: once for TCP and once for UDP. Which one a service uses depends on what it needs.

| | TCP (Transmission Control Protocol) | UDP (User Datagram Protocol) |
|---|---|---|
| Connection | Connection-oriented; sets up a session with a three-way handshake (SYN, SYN-ACK, ACK) before data moves | Connectionless; just sends datagrams |
| Reliability | Acknowledges data, retransmits anything lost, and puts segments back in order | No acknowledgments, no retransmission, no ordering |
| Flow control | Yes; the receiver can tell the sender to slow down | No |
| Overhead | Larger header and extra round trips | Small header, very little overhead |
| Good for | File transfers, web pages, email, remote sessions | Quick lookups, streaming, voice and video, online gaming |

A useful mental model: TCP is a phone call where both sides confirm they heard each other, and UDP is shouting a message across a room and hoping it lands. UDP is not "bad"; for a voice call, a late packet is worse than a missing one, so retransmitting would only add delay. When a UDP-based application does need reliability, the application itself handles it.

## The ports to know

| Port(s) | Transport | Protocol | Purpose |
|---|---|---|---|
| 20, 21 | TCP | FTP (File Transfer Protocol) | Transfers files. Port 21 carries commands; port 20 carries data in active mode. Sends credentials in clear text |
| 22 | TCP | SSH (Secure Shell) | Encrypted command-line access to a remote system; also carries SFTP and SCP file transfers |
| 23 | TCP | Telnet | Unencrypted remote command line. Considered insecure; use SSH instead |
| 25 | TCP | SMTP (Simple Mail Transfer Protocol) | Sends email and relays it between mail servers |
| 53 | UDP and TCP | DNS (Domain Name System) | Translates names to IP addresses. Most queries use UDP; zone transfers and large responses use TCP |
| 67, 68 | UDP | DHCP (Dynamic Host Configuration Protocol) | Hands out IP settings automatically. Server listens on 67, client on 68 |
| 80 | TCP | HTTP (Hypertext Transfer Protocol) | Unencrypted web traffic |
| 110 | TCP | POP3 (Post Office Protocol version 3) | Downloads email from a server to one device; messages are typically removed from the server |
| 137-139 | UDP and TCP | NetBIOS / NetBIOS over TCP/IP (NetBT) | Legacy Windows naming (137), datagram (138), and session (139) services |
| 143 | TCP | IMAP (Internet Message Access Protocol) | Reads email while leaving it on the server, so folders stay in sync across devices |
| 389 | TCP and UDP | LDAP (Lightweight Directory Access Protocol) | Queries and updates directories of users, groups, and computers, such as Active Directory |
| 443 | TCP (UDP for HTTP/3) | HTTPS (HTTP Secure) | Web traffic encrypted with TLS |
| 445 | TCP | SMB (Server Message Block) / CIFS | Windows file and printer sharing; modern SMB runs directly over TCP 445 |
| 3389 | TCP (UDP also used by newer clients) | RDP (Remote Desktop Protocol) | Graphical remote control of a Windows computer |

### Secure variants worth recognizing

Several of these protocols have encrypted versions on different ports. You will see them in mail client settings: IMAP over TLS uses 993, POP3 over TLS uses 995, and mail clients usually submit outgoing mail on 587 with STARTTLS rather than on 25. LDAP over TLS (LDAPS) uses 636. If a client is set to the plain port when the server only accepts the secure one, connections fail.

## Grouping ports so they stick

Memorizing a list is easier when you group by job:

- **Remote access:** SSH 22 (secure), Telnet 23 (insecure), RDP 3389 (graphical).
- **File sharing:** FTP 20/21, SMB 445, NetBIOS 137-139 for older Windows networking.
- **Email:** SMTP 25 sends, POP3 110 and IMAP 143 retrieve.
- **Web:** HTTP 80, HTTPS 443.
- **Infrastructure:** DNS 53, DHCP 67/68, LDAP 389.

Notice the pairs where a secure option replaces a clear-text one: Telnet versus SSH, HTTP versus HTTPS, and FTP versus SFTP (a separate protocol that runs over SSH on port 22) or FTPS (FTP protected with TLS). Replacing the clear-text protocol with its secure partner is a common recommendation.

## Applying it on the job

- A user can browse the web but cannot send email from a desktop mail app. Outbound SMTP or submission ports (25 or 587) may be blocked by the firewall or ISP.
- A new help desk tool needs to take over a Windows workstation's screen. The workstation's firewall must allow inbound TCP 3389 for RDP, ideally only from the help desk subnet.
- A computer gets a 169.254.x.x address. Something stopped the DHCP exchange on UDP 67/68 from completing, so the PC assigned itself an APIPA address.
- A security scan finds TCP 23 open on a switch. Telnet would expose the admin password in clear text, so it should be disabled and SSH used instead.

## How a connection uses ports

When you browse to a secure site, your computer picks a temporary source port (for example 51544) and connects to destination port 443 on the server. The server replies from 443 back to 51544. That pairing of address and port on both ends is what lets a single PC hold dozens of conversations at once without mixing them up. Firewalls typically filter on the destination port, which is why "allow TCP 443 inbound" opens HTTPS to a web server.

## Exam tips

- DNS uses both UDP and TCP on port 53; DHCP uses UDP only on 67 and 68. Do not reverse them.
- POP3 (110) downloads and usually deletes from the server; IMAP (143) keeps mail on the server and syncs it across devices. SMTP (25) is for sending, not reading.
- SMB/CIFS is 445; NetBIOS is the 137-139 range. Both relate to Windows file sharing, but they are different ports.
- RDP is 3389 and graphical; SSH is 22 and command line; Telnet is 23 and unencrypted.
- If a question stresses speed and tolerance for loss (voice, video, DNS lookups), think UDP. If it stresses guaranteed, in-order delivery, think TCP.
- FTP uses two ports: 21 for control and 20 for data in active mode.
