Almost every troubleshooting conversation in networking eventually turns into "which layer is the problem on?" The OSI reference model gives you a shared vocabulary for that conversation, and the exam expects you to place devices, protocols, and data units on the right layer quickly.

## What the OSI model is (and is not)

The Open Systems Interconnection (OSI) reference model was published by the International Organization for Standardization (ISO) as a way to describe network communication in seven separate layers. Each layer has a defined job, provides services to the layer above it, and relies on the layer below it.

It is important to understand what the model is *not*. Real networks do not run "the OSI protocol stack." The internet runs on the TCP/IP suite, which has its own, simpler model. OSI survives because it is an excellent **teaching and troubleshooting framework**: when you say "this is a Layer 2 problem," every network engineer knows you mean something about MAC addresses, switching, or VLANs rather than IP routing.

A few reasons the layered approach is useful:

- **Modularity.** You can swap out one layer (for example, move from copper Ethernet to Wi-Fi) without rewriting the applications above it.
- **Interoperability.** Vendors build products that agree on the interface between layers, so equipment from different companies works together.
- **Troubleshooting structure.** You can work methodically from the bottom up or the top down instead of guessing.

## The seven layers at a glance

Layers are numbered from the bottom (1) to the top (7). Many people memorize them with a phrase. Bottom-up, "**P**lease **D**o **N**ot **T**hrow **S**ausage **P**izza **A**way" gives Physical, Data Link, Network, Transport, Session, Presentation, Application.

| Layer | Name | Main job | Data unit (PDU) | Typical examples |
|---|---|---|---|---|
| 7 | Application | Network services that applications use | Data | HTTP, DNS, SMTP, FTP, SNMP |
| 6 | Presentation | Formatting, translation, encryption, compression | Data | Character encoding, TLS-style encryption concepts, image/video formats |
| 5 | Session | Opening, managing, and closing sessions between hosts | Data | Session setup and teardown, checkpointing, RPC-style dialog control |
| 4 | Transport | End-to-end delivery, ports, reliability, flow control | Segment (TCP) / Datagram (UDP) | TCP, UDP |
| 3 | Network | Logical addressing and routing between networks | Packet | IPv4, IPv6, ICMP, routers |
| 2 | Data Link | Node-to-node delivery on the local segment, MAC addressing | Frame | Ethernet, Wi-Fi MAC, switches, bridges |
| 1 | Physical | Moving raw bits over a medium | Bits | Cables, connectors, signaling, hubs, repeaters, transceivers |

## Layer by layer

### Layer 1: Physical

The Physical layer is about signals: voltage on copper, pulses of light in fiber, or radio waves in the air. It defines cable types, connector pinouts, signaling rates, and how a 1 is told apart from a 0. Devices that only repeat or regenerate signals without understanding addresses live here, such as **hubs**, **repeaters**, and **media converters**. A cut cable, a bad patch cord, or a transceiver mismatch are all Layer 1 problems.

### Layer 2: Data Link

Layer 2 moves **frames** between devices on the same local network. It uses **MAC addresses** (48-bit hardware addresses, usually written as 12 hexadecimal digits like `00:1A:2B:3C:4D:5E`). It also adds error *detection* through a frame check sequence (FCS) at the end of each frame; a frame that fails the check is dropped.

The IEEE splits this layer into two sublayers:

- **Logical Link Control (LLC)**, which interfaces with the Network layer above.
- **Media Access Control (MAC)**, which handles hardware addressing and how devices take turns on the medium.

**Switches** and **bridges** are the classic Layer 2 devices. They learn which MAC addresses live on which port and forward frames accordingly. VLAN tagging with IEEE 802.1Q also operates at this layer.

### Layer 3: Network

Layer 3 handles **logical addressing** (IP addresses) and **routing**, which means choosing a path from one network to another. The data unit here is the **packet**. **Routers** are the defining Layer 3 device, and a "Layer 3 switch" is a switch that can also route between VLANs. ICMP, which `ping` and `traceroute` rely on, is also associated with this layer. Fragmentation of packets that are too large for a link happens here as well.

### Layer 4: Transport

The Transport layer provides end-to-end communication between applications on two hosts. It uses **port numbers** to tell different conversations apart on the same IP address.

| | TCP | UDP |
|---|---|---|
| Connection | Connection-oriented (three-way handshake: SYN, SYN-ACK, ACK) | Connectionless |
| Reliability | Acknowledgments, retransmission, sequencing | Best effort, no retransmission |
| Flow control | Yes (windowing) | No |
| Overhead | Higher | Lower |
| Good for | Web, email, file transfer | Voice, video, DNS queries, streaming |

### Layer 5: Session

The Session layer sets up, maintains, and tears down the dialog between two applications. It can decide whether communication is half-duplex or full-duplex and can add checkpoints so a long transfer can resume rather than restart. In modern stacks, this work is usually handled inside the application or the transport protocol, so you rarely see a "pure" Session layer protocol.

### Layer 6: Presentation

The Presentation layer makes sure data from one system can be understood by another. Its three classic jobs are **translation** (for example, character encoding), **encryption/decryption**, and **compression**. File formats such as JPEG or MPEG are often given as examples. Many references place TLS encryption conceptually at this layer, although TLS does not map cleanly to a single OSI layer.

### Layer 7: Application

Layer 7 is the layer closest to the user, but it is not the application itself. It is the set of network services applications use: HTTP for web, SMTP for sending email, DNS for name resolution, and so on. A web browser *uses* HTTP; the browser is not "in" Layer 7.

## Encapsulation and decapsulation

When a host sends data, each layer wraps what it received from above with its own header (and, at Layer 2, a trailer). This is **encapsulation**:

1. The application produces data.
2. Transport adds a TCP or UDP header with source and destination ports, creating a segment or datagram.
3. Network adds an IP header with source and destination IP addresses, creating a packet.
4. Data Link adds a frame header with MAC addresses and a trailer with the FCS, creating a frame.
5. Physical converts the frame into bits on the wire.

The receiving host reverses the process, stripping one header at each layer and handing the payload up. That is **decapsulation**.

A key detail: as a packet crosses routers, the **Layer 2 header is rebuilt at every hop** (new source and destination MAC addresses), while the **Layer 3 source and destination IP addresses stay the same** end to end (unless NAT changes them).

## OSI compared with the TCP/IP model

The TCP/IP model is commonly drawn with four layers:

| TCP/IP layer | Matching OSI layers |
|---|---|
| Application | 5, 6, 7 |
| Transport | 4 |
| Internet | 3 |
| Network access (link) | 1, 2 |

Expect the exam to use OSI numbers, but knowing this mapping helps when documentation uses TCP/IP terms.

## Using the model to troubleshoot

A common approach is **bottom-up**: check link lights and cabling (Layer 1), then MAC learning and VLAN membership (Layer 2), then IP addressing and routing (Layer 3), then ports and firewall rules (Layer 4), and finally the application. A **top-down** approach starts with the application and works downward, which is useful when lower layers clearly work (for example, `ping` succeeds but a website will not load). A **divide-and-conquer** approach starts in the middle, often at Layer 3, and moves up or down based on the result.

## Exam tips

- Memorize the PDU names: bits (1), frames (2), packets (3), segments or datagrams (4), data (5 to 7).
- Hubs and repeaters are Layer 1, switches and bridges are Layer 2, routers are Layer 3. A Layer 3 switch routes.
- MAC addresses belong to Layer 2, IP addresses to Layer 3, and port numbers to Layer 4.
- Encryption, compression, and format translation point to Layer 6. Session setup and teardown point to Layer 5.
- When a question says "the application works on one host but not another, and ping works," think about the upper layers first.
- MAC addresses change at every router hop; IP addresses do not (unless NAT is in use).

## Check yourself

1. At which OSI layer does a switch forward traffic based on MAC addresses?
**Answer:** Layer 2, the Data Link layer.

2. What is the PDU called at the Network layer?
**Answer:** A packet.

3. Which layer is responsible for port numbers and choosing between reliable and best-effort delivery?
**Answer:** Layer 4, the Transport layer (TCP or UDP).

4. As a packet passes through three routers, which addresses get rewritten at each hop?
**Answer:** The Layer 2 (MAC) source and destination addresses in the frame header.
