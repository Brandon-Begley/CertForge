Almost every network problem eventually touches IP addressing, whether it is a host that cannot reach its gateway or a subnet that runs out of addresses. Being able to work out a network, broadcast address, and host range quickly is one of the most practical skills you can bring to the exam and to the job.

## IPv4 address basics

An IPv4 address is 32 bits, written as four decimal **octets** separated by dots, such as `192.168.10.77`. Each octet ranges from 0 to 255.

Every address has two parts:

- The **network portion** identifies which subnet the host belongs to.
- The **host portion** identifies the individual device on that subnet.

The **subnet mask** marks where the split happens. Mask bits set to 1 cover the network portion; bits set to 0 cover the host portion. **CIDR notation** writes the same thing as a slash and the count of network bits, so `255.255.255.0` is `/24`.

## Public, private, and special addresses

### Public versus private

**Public** addresses are globally routable on the internet and are assigned through registries and ISPs. **Private** addresses, defined in **RFC 1918**, can be reused inside any organization but are not routed on the internet. Hosts with private addresses reach the internet through **NAT** (network address translation), usually on the edge router or firewall.

| RFC 1918 range | CIDR block | Addresses available |
|---|---|---|
| `10.0.0.0` – `10.255.255.255` | `10.0.0.0/8` | About 16.7 million |
| `172.16.0.0` – `172.31.255.255` | `172.16.0.0/12` | About 1 million |
| `192.168.0.0` – `192.168.255.255` | `192.168.0.0/16` | 65,536 |

Watch the middle range carefully: `172.16.x.x` through `172.31.x.x` is private, but `172.32.0.1` is a public address.

### APIPA

If a Windows (or other) client is set to use DHCP but gets no answer, it assigns itself an **APIPA** (Automatic Private IP Addressing) address from `169.254.0.0/16`. This is also called a **link-local** address. The host can talk to other link-local hosts on the same segment but has no gateway, so it cannot reach other networks. Seeing a `169.254.x.x` address is a strong clue that DHCP failed.

### Loopback

The `127.0.0.0/8` block is reserved for **loopback**. Traffic sent to `127.0.0.1` (often called `localhost`) never leaves the machine. Running `ping 127.0.0.1` tests whether the local TCP/IP stack is working, independent of the network card or cable.

## Address classes

Classful addressing is obsolete for routing, but class ranges still appear in questions and in default mask behavior.

| Class | First octet | Default mask | Purpose |
|---|---|---|---|
| A | 1 – 126 | `255.0.0.0` (`/8`) | Very large networks |
| B | 128 – 191 | `255.255.0.0` (`/16`) | Medium networks |
| C | 192 – 223 | `255.255.255.0` (`/24`) | Small networks |
| D | 224 – 239 | — | Multicast |
| E | 240 – 255 | — | Experimental / reserved |

The first octet `127` is missing from Class A because it is reserved for loopback.

## CIDR and VLSM

**CIDR** (Classless Inter-Domain Routing) lets a prefix length be any value from `/0` to `/32`, instead of being locked to `/8`, `/16`, or `/24`. **VLSM** (variable length subnet masking) applies the same freedom inside one organization: you carve a block into subnets of different sizes so each one fits its actual need.

## The subnetting toolkit

Two formulas do most of the work. If `h` is the number of host bits (32 minus the prefix length):

- Total addresses in the subnet = `2^h`
- Usable host addresses = `2^h - 2` (the first address is the **network ID**, the last is the **broadcast**)

The **block size** (also called the magic number) is `256` minus the mask value in the "interesting" octet, the octet where the mask is neither 255 nor 0. Subnets start at multiples of the block size.

| Prefix | Mask | Block size | Usable hosts |
|---|---|---|---|
| `/24` | `255.255.255.0` | 256 | 254 |
| `/25` | `255.255.255.128` | 128 | 126 |
| `/26` | `255.255.255.192` | 64 | 62 |
| `/27` | `255.255.255.224` | 32 | 30 |
| `/28` | `255.255.255.240` | 16 | 14 |
| `/29` | `255.255.255.248` | 8 | 6 |
| `/30` | `255.255.255.252` | 4 | 2 |

## Worked examples

### Example 1: a /26 in the last octet

Host `192.168.10.77/26`.

1. A `/26` mask is `255.255.255.192`. The interesting octet is the fourth.
2. Block size = 256 − 192 = **64**. Subnets start at 0, 64, 128, 192.
3. 77 falls between 64 and 127, so the subnet starts at 64.

| Item | Value |
|---|---|
| Network ID | `192.168.10.64` |
| First usable | `192.168.10.65` |
| Last usable | `192.168.10.126` |
| Broadcast | `192.168.10.127` |
| Usable hosts | 2^6 − 2 = 62 |

### Example 2: a /20 in the third octet

Host `172.16.45.200/20`.

1. A `/20` mask is `255.255.240.0`. The interesting octet is the third.
2. Block size = 256 − 240 = **16**. Third-octet subnets start at 0, 16, 32, 48, and so on.
3. 45 falls between 32 and 47, so the subnet starts at `172.16.32.0`.

| Item | Value |
|---|---|
| Network ID | `172.16.32.0` |
| First usable | `172.16.32.1` |
| Last usable | `172.16.47.254` |
| Broadcast | `172.16.47.255` |
| Usable hosts | 2^12 − 2 = 4,094 |

Notice the broadcast is the last address before the next subnet (`172.16.48.0`), so the fourth octet is 255.

### Example 3: VLSM design

You have `192.168.50.0/24` and need subnets for: 100 sales hosts, 50 engineering hosts, 20 management hosts, and one point-to-point router link.

Always allocate the **largest** requirement first so blocks line up cleanly.

| Need | Smallest fit | Subnet | Usable range | Broadcast |
|---|---|---|---|---|
| 100 hosts | `/25` (126) | `192.168.50.0/25` | `.1` – `.126` | `.127` |
| 50 hosts | `/26` (62) | `192.168.50.128/26` | `.129` – `.190` | `.191` |
| 20 hosts | `/27` (30) | `192.168.50.192/27` | `.193` – `.222` | `.223` |
| 2 hosts | `/30` (2) | `192.168.50.224/30` | `.225` – `.226` | `.227` |

The space from `192.168.50.228` to `.255` is left free for future growth.

### Example 4: picking a mask from a host count

"A subnet must support 500 hosts. What is the longest prefix that works?" Find the smallest `h` where `2^h - 2 >= 500`. `2^8 - 2 = 254` is too small; `2^9 - 2 = 510` fits. So `h = 9`, and the prefix is 32 − 9 = **`/23`** (mask `255.255.254.0`).

## Troubleshooting with addressing

Use addressing clues to find the fault:

- **`169.254.x.x` on a client:** DHCP is unreachable or out of addresses.
- **Host can reach local devices but not other networks:** check the default gateway; it must be a usable address in the host's own subnet.
- **Two hosts with mismatched masks:** they may disagree about who is "local," causing one-way or intermittent failures.
- **Gateway set to a network ID or broadcast address:** invalid; neither can be assigned to a device.

## Exam tips

- Memorize the three RFC 1918 blocks, especially that `172.16.0.0/12` ends at `172.31.255.255`.
- `169.254.0.0/16` means APIPA and points to a DHCP problem; `127.0.0.0/8` is loopback.
- Subtract 2 for usable hosts in normal subnets; the network ID and broadcast cannot be assigned.
- Find the block size with 256 minus the interesting mask octet, then find which multiple the address falls into.
- In VLSM, assign the biggest subnets first.
- A `/30` gives exactly 2 usable hosts, which is why it is a classic choice for point-to-point router links.

## Check yourself

1. What is the broadcast address of the subnet containing `192.168.1.100/27`?
**Answer:** `192.168.1.127` (block size 32, so the subnet is `192.168.1.96` to `192.168.1.127`).

2. Is `172.30.8.15` a public or private address?
**Answer:** Private; it is inside `172.16.0.0/12`.

3. How many usable hosts does a `/29` provide?
**Answer:** Six (2^3 − 2).

4. A laptop shows `169.254.33.7`. What is the most likely cause?
**Answer:** It could not obtain an address from a DHCP server, so it self-assigned an APIPA address.
