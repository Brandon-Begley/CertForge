The way devices are wired together decides how traffic flows, what happens when a link fails, and how easily the network can grow. When you can name a topology or architecture at a glance, you can predict its weak points before they cause an outage.

## Physical versus logical topology

A **physical topology** is how cables and devices are actually connected. A **logical topology** is how data moves between them. The two do not always match. For example, a group of computers might be physically cabled in a star to one switch, yet logically split into several separate networks by VLANs.

Keep both views in mind: an exam scenario may describe the cabling and ask about the data path, or the other way around.

## Common topologies

### Star (hub and spoke)

Every device connects to one central point, such as a switch.

- **Strengths:** easy to add or remove devices; one bad cable only affects one device; simple to troubleshoot.
- **Weakness:** the central device is a single point of failure. If the switch dies, everything on it goes down.

The same shape at WAN scale is called **hub and spoke**. Branch offices (spokes) connect to a central site (hub), and branch-to-branch traffic usually travels through the hub. This keeps the design simple and centralizes security, but it adds latency for branch-to-branch traffic and makes the hub critical.

### Mesh

Devices have multiple connections to each other.

- In a **full mesh**, every node links directly to every other node. The number of links needed is `n(n-1)/2`, so 5 sites need 10 links and 10 sites need 45 links. It gives maximum redundancy but becomes expensive quickly.
- In a **partial mesh**, only the most important nodes get extra links. This is the usual compromise for WAN cores and backbones.

Wireless mesh networks, where access points relay traffic for one another, apply the same idea without cables between every node.

### Point to point

A single, dedicated link joins exactly two endpoints. Examples include a leased line between two offices, a wireless bridge between two buildings, or a fiber run between two switches. It is simple and predictable, but it connects only those two sites.

### Hybrid

A **hybrid** topology combines two or more of the above. Real networks are almost always hybrids: stars at each floor, a partial mesh between core switches, and point-to-point links out to remote sites.

### Legacy shapes worth recognizing

You may still see **bus** (all devices tapping one shared cable) and **ring** (each device connected to two neighbors in a loop) in older material and some industrial or carrier systems. Modern Ethernet LANs rarely use them.

## Network architectures

### Three-tier hierarchical model

Large campus networks are commonly built in three layers, each with a distinct job.

| Layer | Main job | Typical devices and functions |
|---|---|---|
| **Core** | Move traffic between distribution blocks as fast as possible | High-speed, redundant switches; minimal policy or filtering |
| **Distribution** | Aggregate access switches and apply policy | Routing between VLANs, access control lists, redundancy toward the core |
| **Access** | Connect end devices | Switch ports for PCs, phones, printers, and access points; Power over Ethernet; port security |

The idea is that each layer can be scaled or upgraded without redesigning the others. The core stays fast and simple, the distribution layer handles decisions, and the access layer handles users.

### Collapsed core

Smaller organizations often do not need three separate layers. A **collapsed core** design merges the core and distribution layers into one set of switches, leaving a two-tier network: a combined core/distribution layer plus the access layer. This cuts cost and complexity while keeping most of the benefits of a hierarchy.

### Spine and leaf

Modern data centers often use a **spine and leaf** design instead of the three-tier model.

- **Leaf** switches connect to servers, storage, and other endpoints. They often sit at the top of each rack.
- **Spine** switches form the backbone. **Every leaf connects to every spine**, and leaves do not connect directly to each other, nor do spines.

Because every leaf is exactly one spine away from every other leaf, any server-to-server path crosses the same number of hops (leaf, spine, leaf). That gives predictable latency and lets all the uplinks carry traffic at once. To grow, you add leaves for more ports or spines for more bandwidth.

```text
   Spine-1        Spine-2
   /  |  \        /  |  \
 Leaf-1 Leaf-2 Leaf-3   (each leaf links to both spines)
   |     |      |
 servers servers servers
```

## Traffic flows

Data center designers describe traffic by direction:

- **North-south** traffic enters or leaves the data center, such as a user on the internet reaching a web server, or a server downloading updates. It typically crosses the edge firewall and routers.
- **East-west** traffic moves between systems inside the data center, such as a web server querying a database server, or virtual machines replicating storage.

Modern applications built from many cooperating services generate a lot of east-west traffic. That is one reason spine and leaf has become popular, since it handles server-to-server traffic efficiently. It also matters for security: if you only inspect north-south traffic at the edge, an attacker who gets inside can move east-west with little resistance.

## Network types by scope

You will also see networks named by the area they cover:

| Type | Scope | Example |
|---|---|---|
| PAN | A single person's space | Bluetooth headset and phone |
| LAN | A building or floor | Office switches and Wi-Fi |
| WLAN | A wireless LAN | Office Wi-Fi |
| CAN | Several buildings on one campus | University or corporate campus |
| MAN | A city or metro region | City government sites linked by fiber |
| WAN | Large geographic areas | Branch offices across a country |
| SAN | Dedicated storage network | Servers reaching disk arrays over Fibre Channel or iSCSI |

## Choosing the right design

When a scenario asks you to choose, look for the deciding requirement:

- **"Lowest cost, simple, small office"** points to a star, possibly with a collapsed core.
- **"No single point of failure between critical sites"** points to a full or partial mesh.
- **"Connect exactly two buildings"** points to point to point.
- **"Large campus with many floors and buildings"** points to the three-tier model.
- **"Data center with heavy server-to-server traffic"** points to spine and leaf.
- **"Branches all route through headquarters"** points to hub and spoke.

## Exam tips

- In spine and leaf, every leaf connects to every spine, and leaf-to-leaf traffic always passes through exactly one spine.
- Collapsed core means core and distribution are combined; the access layer remains separate.
- The access layer is where end devices plug in; the core layer should be fast and avoid heavy filtering.
- North-south crosses the data center boundary; east-west stays inside it.
- Full mesh link count is `n(n-1)/2`; use it to judge cost in scenarios.
- Star and hub and spoke share the same weakness: the center is a single point of failure.

## Check yourself

1. A company with four sites wants every site directly linked to every other site. How many links are needed?
**Answer:** Six, because 4 × 3 ÷ 2 = 6.

2. In a three-tier design, at which layer would you expect to find Power over Ethernet switch ports for desk phones?
**Answer:** The access layer.

3. A web server sends a query to a database server in the same data center. What kind of traffic flow is this?
**Answer:** East-west.

4. What is the main difference between a three-tier design and a collapsed core design?
**Answer:** A collapsed core merges the core and distribution layers into one layer, leaving two tiers instead of three.
