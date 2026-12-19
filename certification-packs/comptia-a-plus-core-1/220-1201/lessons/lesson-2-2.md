Most of the devices a technician supports never plug into a wall jack. Choosing the right band, channel, and standard, and knowing the short-range radios like Bluetooth and NFC, is the difference between a fast, stable network and a stream of "the Wi-Fi is slow" tickets.

## The three Wi-Fi frequency bands

Wi-Fi operates in unlicensed radio bands. Each one trades range against speed and congestion.

| Band | Strengths | Weaknesses |
|---|---|---|
| 2.4 GHz | Longest range; passes through walls and floors better; supported by almost every device | Few non-overlapping channels; crowded; shares the band with Bluetooth, microwave ovens, and many older devices |
| 5 GHz | Many more channels; less interference; supports wider channels and higher speeds | Shorter range; weaker through walls |
| 6 GHz | Large amount of clean spectrum; room for very wide channels; only newer devices use it, so little congestion | Shortest range of the three; requires Wi-Fi 6E or Wi-Fi 7 hardware; availability depends on the country |

A general rule: higher frequency means more bandwidth but less range and poorer penetration through obstacles. Many access points broadcast on two or three bands at once and let clients pick, or steer them toward the best one ("band steering").

## Channels

Each band is divided into numbered **channels**. Two nearby access points on overlapping channels interfere with each other, which lowers throughput for everyone.

- **2.4 GHz:** channels are only 5 MHz apart but each 20 MHz channel is much wider, so neighbours overlap. In North America the usual non-overlapping choices are **1, 6, and 11**. Plan neighbouring access points to alternate among those three.
- **5 GHz:** there are many more 20 MHz channels, so it is far easier to give neighbouring access points their own space.
- **6 GHz:** even more spectrum, which is what makes very wide channels practical.

### Channel width

Channels can be bonded together into wider channels: 20, 40, 80, and 160 MHz, with Wi-Fi 7 adding 320 MHz in the 6 GHz band. Wider channels carry more data, but they use up more of the band, so in a crowded building fewer access points can avoid overlapping. In the 2.4 GHz band, staying at 20 MHz is usually the right call. In a busy office on 5 GHz, 40 or 80 MHz is a common compromise.

### Channel selection

Most access points can choose a channel automatically, but a technician often sets it by hand after looking at a Wi-Fi analyzer. The goal is the least-used channel in the area, with adjacent access points on different channels and transmit power set so cells overlap slightly rather than shouting over each other.

## Regulations

Governments regulate radio spectrum. In the United States that is the FCC; other countries have their own regulators. The rules decide which channels may be used, the maximum transmit power, and which bands are allowed at all. That is why an access point asks for a **country or region** setting; choosing the wrong one can enable illegal channels or hide legal ones. Some 5 GHz channels are shared with weather and other radar systems, and access points using them must perform **Dynamic Frequency Selection (DFS)**: listen for radar and move to another channel if they detect it. A sudden channel change or brief outage on a DFS channel is normal behaviour, not a fault.

## 802.11 standards

The IEEE 802.11 family defines Wi-Fi. The Wi-Fi Alliance added simple generation names for the newer ones.

| Standard | Generation name | Band(s) | Notes |
|---|---|---|---|
| 802.11a | (none) | 5 GHz | Up to 54 Mbps; early 5 GHz standard |
| 802.11b | (none) | 2.4 GHz | Up to 11 Mbps |
| 802.11g | (none) | 2.4 GHz | Up to 54 Mbps; backward compatible with b |
| 802.11n | Wi-Fi 4 | 2.4 and 5 GHz | Introduced MIMO (multiple antennas) and 40 MHz channels; up to 600 Mbps theoretical |
| 802.11ac | Wi-Fi 5 | 5 GHz | Wider channels and more streams; multi-gigabit theoretical rates |
| 802.11ax | Wi-Fi 6 / Wi-Fi 6E | 2.4 and 5 GHz; 6E adds 6 GHz | Designed for efficiency in crowded spaces (OFDMA) |
| 802.11be | Wi-Fi 7 | 2.4, 5, and 6 GHz | 320 MHz channels and the ability to use several bands at once |

Speeds listed are theoretical maximums; real throughput is much lower and is shared by every client on the access point. Newer access points are backward compatible with older clients on the same band, but a very old client can slow the network down.

## Bluetooth

Bluetooth is a short-range wireless technology for building a **personal area network (PAN)**: headsets, keyboards, mice, speakers, and phones paired to cars. It uses the 2.4 GHz band and hops quickly between many narrow channels to dodge interference. Typical range for phones and accessories is around 10 meters, though it varies with the device's power class and surroundings.

Devices must be **paired** before use: put the accessory into discoverable mode, select it on the host, and confirm a PIN or passkey if prompted. Bluetooth Low Energy (BLE) is a lower-power variant used by fitness trackers, beacons, and many smart-home sensors.

## NFC

**Near-field communication (NFC)** works over a few centimeters. That tiny range is a feature: you have to deliberately hold the devices together. It is used for tap-to-pay with phones and contactless cards, tapping a badge on a door reader, and quickly pairing or exchanging information between devices. NFC operates at 13.56 MHz.

## RFID

**Radio-frequency identification (RFID)** uses a reader to energize and read small tags. **Passive** tags have no battery and are powered by the reader's signal, which keeps them cheap and tiny but limits range. **Active** tags have their own battery and can be read from much farther away. Common uses include inventory and asset tracking, retail anti-theft tags, toll transponders, and building access badges. NFC is actually a specialized, very short-range form of RFID technology.

## Exam tips

- 2.4 GHz equals longer range and more interference; 5 and 6 GHz equal more speed and channels but shorter range.
- The non-overlapping 2.4 GHz channels in North America are 1, 6, and 11.
- 6 GHz requires Wi-Fi 6E or Wi-Fi 7 hardware on both the access point and the client.
- 802.11ac (Wi-Fi 5) is 5 GHz only; 802.11n and 802.11ax work in both 2.4 and 5 GHz.
- Wider channels mean more speed per client but fewer non-overlapping channels to share.
- NFC is centimeters and needs a deliberate tap; Bluetooth is meters and needs pairing; RFID reads tags, often passive ones with no battery.
