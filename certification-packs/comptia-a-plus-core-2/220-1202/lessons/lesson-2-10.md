Small offices and home offices usually depend on a single all-in-one router that acts as the firewall, switch, wireless access point, and DHCP server. Left at its factory settings it is an easy target, so configuring it well is one of the highest-value tasks a technician performs for a small client.

## Router settings

### Change default passwords

Routers ship with a default administrator account, and the defaults for many models are published in manuals and online lists. Change the admin password on first setup and, if the device allows it, the admin username too. Newer routers often ship with a unique password printed on a label, which is better but still visible to anyone with physical access.

### Secure management access

The router's management interface controls everything, so restrict who can reach it:

- Disable **remote (WAN-side) management** unless it is truly needed. If it is needed, restrict it to specific source IP addresses and use a nonstandard port.
- Use **HTTPS** or SSH for management rather than plain HTTP or Telnet.
- Where supported, allow management only from wired connections or a specific internal address.
- Prefer a vendor's management app or cloud portal only when it supports multifactor authentication.

### Firmware updates

Router firmware has vulnerabilities like any other software. Check for updates regularly or enable automatic updates. Replace routers whose manufacturer no longer releases security updates.

### IP filtering

IP filtering allows or blocks traffic based on source or destination IP addresses. You might block known malicious addresses or allow only certain internal devices to reach the internet. Many routers also offer **MAC address filtering** for wireless clients; it stops casual connections but MAC addresses are easy to spoof, so treat it as a minor layer.

### Content filtering

Content filtering blocks websites by category, keyword, or specific domain. SOHO routers may include it directly or through parental controls, and many offices use a filtering DNS service so every device on the network is covered. It reduces exposure to malicious sites as well as inappropriate content.

### Physical placement and secure locations

Anyone who can touch the router can press its reset button, restore factory defaults, and take control, or plug directly into an open port. Keep network equipment in a locked closet, cabinet, or office. For wireless coverage, place the access point centrally and away from exterior walls, which improves coverage for users and reduces how far the signal leaks outside the building.

### Universal Plug and Play (UPnP)

UPnP lets devices and applications inside the network automatically ask the router to open ports for them, which is convenient for gaming consoles and some voice apps. The risk is that malware on an internal device can use the same mechanism to open a path from the internet without anyone noticing. Disable UPnP unless a specific need exists, and create manual port forwards instead.

### Screened subnet

A **screened subnet** (formerly called a DMZ) is a separate network segment for services that must be reached from the internet, such as a web or mail server, isolated from the internal network so a compromise there does not expose internal PCs. Many SOHO routers offer a "DMZ host" setting that forwards all unsolicited inbound traffic to one internal device. That is not true isolation: the exposed device sits on the internal network with every port reachable, so use it sparingly, if at all, and prefer specific port forwards.

## Wireless-specific settings

| Setting | Recommendation | Why |
|---|---|---|
| SSID name | Change from the default; avoid names that reveal the business, address, or router model | Default SSIDs reveal the hardware brand, hinting at default credentials and known flaws |
| SSID broadcast | Disabling hides the name from casual lists | Weak protection only; hidden networks are still detected with wireless tools, and clients reveal the name when searching for it |
| Encryption | WPA3-Personal (SAE) where all devices support it; otherwise WPA2-Personal with AES (CCMP). Use WPA2/WPA3 transitional mode during migrations | WEP and WPA with TKIP are broken and should never be used |
| Passphrase | Long and unique; change it when staff leave | A weak passphrase can be guessed offline after capturing a WPA2 handshake |
| WPS | Disable | The PIN method of Wi-Fi Protected Setup has well-known weaknesses |
| Guest access | Separate guest SSID with client isolation and internet-only access | Visitors and their devices never reach internal computers, printers, or file shares |

Businesses with a directory server may use **WPA2/WPA3-Enterprise**, which authenticates each user through a RADIUS server instead of a shared passphrase. Most SOHO networks use the Personal (pre-shared key) modes.

## Firewall settings

### Disabling unused ports

On the wired side, disable switch ports that have nothing connected, especially in lobbies and conference rooms, so a visitor cannot plug in a laptop and join the network. On managed switches this is a per-port setting. On the firewall side, close any inbound ports that are no longer needed, and remove stale port forwards for services that were retired.

### Port forwarding and mapping

By default, the router's NAT and firewall block unsolicited connections from the internet. **Port forwarding** creates an exception: traffic arriving on a chosen external port is sent to a specific internal IP address and port. For example, forwarding external TCP 8443 to an internal camera recorder at 192.168.1.50 on port 443 lets an authorized user reach it from outside.

Port forwarding has two practical requirements and one risk:

- The internal device needs a **static IP address or DHCP reservation**, or the rule will break when its address changes.
- Forward only the specific ports needed, using the correct protocol (TCP, UDP, or both).
- Every forwarded port exposes that device to the internet, so keep it patched and use strong authentication. A VPN is usually a safer way to provide remote access.

**Port triggering** is a related feature that opens an inbound port temporarily only after an internal device sends outbound traffic on a specified port.

## A setup checklist

When installing a new SOHO router, a sensible order is: update firmware, change the admin password, disable remote management, configure WPA3 or WPA2-AES with a strong passphrase, rename the SSID, disable WPS and UPnP, create a guest network, reserve addresses for printers and servers, and add only the port forwards the business needs.

## Exam tips

- Disabling SSID broadcast and MAC filtering are weak controls; strong encryption and a strong passphrase matter far more.
- If a port forward stops working after a power outage, suspect the internal device received a different IP address; use a DHCP reservation.
- UPnP lets internal software open ports automatically; disable it for better security.
- A SOHO "DMZ host" exposes one internal device completely; a true screened subnet isolates public services from the internal LAN.
- Physical access to the router allows a factory reset, so place it in a secure location.
- Guest networks should be isolated from the internal LAN and from other guests.
