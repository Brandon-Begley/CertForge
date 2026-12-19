Wireless traffic travels through the air where anyone nearby can capture it, so the security mode you pick on an access point decides whether that capture is useless or readable. You also need to know how enterprise networks check who is connecting, because the same authentication servers protect VPNs, switches and logins.

## The evolution of Wi-Fi security

| Standard | Encryption | Status |
|---|---|---|
| WEP | RC4 with short keys | Broken; can be cracked quickly. Never use |
| WPA | TKIP (built on RC4) | Interim fix; deprecated |
| WPA2 | AES with CCMP | Long-time standard; still widely used |
| WPA3 | AES with GCMP or CCMP, plus SAE | Current standard; strongest option |

## TKIP and AES

**Temporal Key Integrity Protocol (TKIP)** was designed as a stopgap so older hardware built for WEP could be upgraded by firmware. It changes keys per packet and adds an integrity check, but it still relies on RC4 and has known weaknesses. It is now deprecated, and newer Wi-Fi standards do not allow it for high-speed modes. If you see a router set to "WPA2 TKIP" or "TKIP+AES", choose AES only.

**Advanced Encryption Standard (AES)** is a strong symmetric block cipher used throughout modern security. In WPA2 it is used through **CCMP** (Counter Mode with CBC-MAC Protocol), which provides both confidentiality and integrity. WPA3 uses AES as well, with GCMP available for its stronger enterprise mode.

A simple rule: TKIP is old and weak; AES is current and strong.

## WPA2

WPA2 comes in two flavors:

- **WPA2-Personal (PSK)**: everyone uses the same pre-shared key (the Wi-Fi password). It is easy to set up for homes and small offices, but anyone who knows the password can join, and a captured handshake can be attacked offline by guessing passwords. A long, random passphrase makes that guessing impractical.
- **WPA2-Enterprise (802.1X)**: each user authenticates with their own credentials or certificate, checked by a RADIUS server. Removing one employee's access does not require changing the Wi-Fi password for everyone.

## WPA3

WPA3 improves on WPA2 in several ways:

- **SAE (Simultaneous Authentication of Equals)** replaces the PSK handshake in WPA3-Personal. It resists offline dictionary attacks, so capturing the handshake does not let an attacker test passwords at leisure.
- **Forward secrecy**: even if the password is later learned, previously captured traffic cannot be decrypted.
- **Protected management frames** are required, which helps against deauthentication attacks.
- **WPA3-Enterprise** offers an optional 192-bit security mode for high-security environments.

Many routers offer a **WPA2/WPA3 transition** mode so older clients can still connect. That is a compatibility compromise; pure WPA3 is stronger when every device supports it.

## Authentication, authorization and accounting

Enterprise networks use a central server for **AAA**: authentication (who are you), authorization (what can you do) and accounting (what did you do). The network device, such as a wireless access point, switch or VPN concentrator, does not store user passwords itself. It passes the request to the AAA server.

### RADIUS

**Remote Authentication Dial-In User Service** is the most common AAA protocol for network access.

- Uses UDP (commonly ports 1812 for authentication and 1813 for accounting).
- Combines authentication and authorization in one step.
- Encrypts only the password field in its messages.
- Open standard supported by nearly every vendor. It is the usual back end for WPA2/WPA3-Enterprise and 802.1X.

### TACACS+

**Terminal Access Controller Access-Control System Plus** is most often used to control administrator access to network devices such as routers and switches.

- Uses TCP port 49.
- Encrypts the entire message body, not just the password.
- Separates authentication, authorization and accounting, so an organization can control exactly which commands each admin may run.
- Originally developed by Cisco, now published as an open specification.

| | RADIUS | TACACS+ |
|---|---|---|
| Transport | UDP | TCP |
| Encryption | Password only | Entire payload |
| AAA functions | Authentication and authorization combined | All three separated |
| Typical use | Network access for users (Wi-Fi, VPN) | Device administration |

### Kerberos

**Kerberos** is a ticket-based authentication protocol and the default in Windows Active Directory domains. A user proves their identity once to the Key Distribution Center (on a domain controller) and receives a ticket-granting ticket. They then request service tickets to reach file servers, printers and other resources without retyping a password. This is what gives domain users single sign-on. Kerberos is sensitive to time: if a computer's clock differs too much from the domain controller (five minutes by default in Active Directory), authentication fails. It uses port 88.

### Multifactor authentication

Wireless and remote access can require more than one factor. For example, a VPN or 802.1X connection might require a certificate stored on the device (something you have) plus the user's password (something you know). RADIUS servers can integrate with MFA services that send a push prompt or require a code.

## Choosing a configuration

| Situation | Recommended setup |
|---|---|
| Home or small office, modern devices | WPA3-Personal, long passphrase |
| Home with a few older devices | WPA2/WPA3 transition mode, AES only |
| Business with staff turnover | WPA2- or WPA3-Enterprise with RADIUS |
| Network team managing switches | TACACS+ for admin logins |
| Windows domain resource access | Kerberos (automatic) |

## Exam tips

- TKIP is tied to the original WPA and is deprecated; AES is the right answer for strong Wi-Fi encryption.
- WPA3 SAE is the feature that defeats offline password guessing against captured handshakes.
- "Each user has their own login for Wi-Fi" points to Enterprise mode with RADIUS.
- TACACS+ uses TCP and encrypts the whole packet; RADIUS uses UDP and encrypts only the password.
- Kerberos uses tickets and breaks when clocks drift too far apart.
