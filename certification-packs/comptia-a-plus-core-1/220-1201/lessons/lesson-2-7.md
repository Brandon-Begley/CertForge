Customers ask technicians which internet service to buy, and businesses ask how their sites, storage, and devices should be connected. Choosing well means comparing speed, latency, availability, and cost, and knowing the vocabulary for networks of different sizes.

## Internet connection types

### Fiber

Fiber-optic service carries data as light through glass strands, and an **optical network terminal (ONT)** at the building converts it to Ethernet. Fiber offers the highest speeds generally available to homes and businesses, low latency, and is not affected by electrical interference. Many fiber plans are **symmetrical**, meaning upload speed equals download speed. Its main drawback is availability: the provider must have run fiber to your street.

### Cable

Cable internet uses the same **coaxial** network that carries cable TV, with a **cable modem** using the DOCSIS standard. Download speeds can be very high, but upload is usually much lower. Bandwidth is shared with other subscribers in the neighborhood, so speeds can dip during busy evening hours.

### DSL

**Digital subscriber line** runs over the existing copper telephone line. It is widely available where phone lines exist, but it is slower than cable or fiber. Speed drops as the distance from the provider's equipment grows, so two houses on the same street can get different speeds. Most home DSL is **asymmetrical** (ADSL): download is faster than upload. Voice and data share the line, with filters on phone jacks to keep them from interfering.

### Satellite

Satellite service reaches places no cable runs, such as farms, cabins, and ships. A dish must have a clear view of the sky.

- **Geostationary** satellites orbit very far out (about 35,800 km), which adds a long delay. Round-trip latency is commonly over half a second, which makes video calls and online gaming frustrating.
- **Low Earth orbit (LEO)** constellations orbit much closer, so latency is far lower and closer to wired service.

Heavy rain or snow can interrupt satellite signals, and some plans have data caps or slow down after a usage threshold.

### Cellular

Cellular internet uses the mobile carriers' 4G LTE and 5G networks. It can be used through a phone **hotspot** (tethering), a USB or built-in cellular modem, or a dedicated home or business cellular router. It is quick to deploy and portable, and many businesses keep a cellular link as a **failover** in case the wired line goes down. Speed depends on signal strength and tower load, and plans may limit data.

### Wireless internet service provider (WISP)

A **WISP** delivers fixed wireless service from towers to an antenna mounted on the customer's building. It usually needs line of sight, or something close to it, to the provider's tower. WISPs are common in rural areas without cable or fiber. Trees, terrain, and weather can affect the signal.

### Comparison

| Type | Medium | Typical strengths | Typical limits |
|---|---|---|---|
| Fiber | Light over glass | Fastest, low latency, often symmetrical | Limited availability, installation cost |
| Cable | Coaxial copper | High download speed, widely available in towns | Shared bandwidth, slower upload |
| DSL | Telephone copper pair | Uses existing phone lines | Slower; speed falls with distance |
| Satellite | Radio to orbiting satellites | Available almost anywhere | Weather sensitive; high latency for geostationary |
| Cellular | Mobile carrier radio | Portable, fast to set up, good backup | Signal-dependent, data limits |
| WISP | Fixed radio to a tower | Rural coverage without cables | Needs line of sight, weather and terrain |

When recommending a service, ask: what is available at this address, how much upload is needed (backups, video calls, hosting), how sensitive the work is to latency, and whether a backup link is needed.

## Network types by scope

Networks are also described by how much area they cover and what they connect.

| Type | Scope | Example |
|---|---|---|
| **PAN** (personal area network) | A few meters around one person | Phone paired to earbuds and a smartwatch over Bluetooth |
| **LAN** (local area network) | One building or floor | Office PCs, printers, and servers on Ethernet switches |
| **WLAN** (wireless LAN) | A LAN using Wi-Fi | Laptops and tablets connected to the office access points |
| **MAN** (metropolitan area network) | A city or campus-sized area | A city government linking its offices across town with fiber |
| **WAN** (wide area network) | Large distances, across regions or countries | A company connecting branch offices in several states; the internet itself |
| **SAN** (storage area network) | A dedicated network for block storage | Servers connected to shared disk arrays over a high-speed storage network |

A few clarifications:

- A **WLAN** is still a LAN; the difference is the medium. Most offices have both wired and wireless parts of the same LAN.
- A **MAN** is larger than a LAN but usually limited to one metropolitan area. A **WAN** spans greater distances and often uses links leased from carriers.
- A **SAN** is different from network-attached storage (NAS). A NAS is a file server on the regular LAN that shares folders. A SAN gives servers **block-level** access to storage, so to the server the storage looks like a locally attached disk. SANs commonly use Fibre Channel or iSCSI and are found in data centers.
- A **PAN** is centered on one person's devices and is usually wireless, with Bluetooth the most common example.

## Scenario practice

- A rural clinic has no cable or fiber, but a provider's tower is visible on a nearby hill. A **WISP** is a reasonable choice, with cellular as a backup.
- A video production company uploads large files to clients every day. Look for **fiber** with symmetrical speeds, because cable's upload may be the bottleneck.
- A remote research station in the mountains has no ground infrastructure. **Satellite** is likely the only option; prefer a low Earth orbit service if the users need real-time voice or video.
- A retail store's card terminals must stay online if the main line fails. Add a **cellular** failover connection.

## Exam tips

- Coax means cable, a phone line means DSL, glass means fiber with an ONT, a dish means satellite, a rooftop antenna aimed at a tower means WISP.
- DSL speed depends on distance from the provider; cable speed depends on how many neighbors are online.
- High latency is the classic problem with geostationary satellite, not low bandwidth.
- WLAN is a type of LAN; a PAN is about one person's devices; a MAN covers a city; a WAN covers much more.
- SAN provides block storage to servers on a dedicated network. NAS shares files over the normal LAN. Do not mix them up.
