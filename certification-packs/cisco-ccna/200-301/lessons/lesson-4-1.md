Every router and switch you manage needs a way to decide who is allowed to log in and what they are allowed to do once they are in. On a small network that can be a handful of local usernames stored on each device. On anything larger, you point the devices at a central AAA server using TACACS+ or RADIUS, and keep a local account only as a fallback. The CCNA expects you to configure both approaches and to understand how they interact.

## Local authentication first

The simplest secure setup uses a local user database and SSH. Two details matter: always use `secret` rather than `password`, and tell the VTY lines to check the local database.

```
Router(config)# username netadmin privilege 15 algorithm-type scrypt secret S3cure!Pass
Router(config)# enable algorithm-type scrypt secret En@ble2027
Router(config)# line vty 0 4
Router(config-line)# login local
Router(config-line)# transport input ssh
Router(config-line)# exec-timeout 10 0
Router(config)# line con 0
Router(config-line)# login local
```

| Command form | What is stored | Use it? |
|---|---|---|
| `username X password Y` | Cleartext, or type 7 with `service password-encryption` (easily reversed) | No |
| `username X secret Y` | One-way hash (type 9 scrypt or type 8 PBKDF2 on current IOS XE; older code used type 5 MD5) | Yes |
| `enable password` | Weak, ignored if `enable secret` exists | No |
| `enable secret` | One-way hash | Yes |

`privilege 15` drops the user straight into privileged EXEC mode. Without it the user lands at privilege 1 (user EXEC, the `>` prompt) and must type `enable`.

Note the difference between `login` and `login local` on a line. Plain `login` checks a line password set with `password` under the line. `login local` ignores that and asks for a username from the local database. If you configure `login local` but no usernames exist, nobody can log in through that line.

## Why centralised AAA

Local accounts do not scale. With 200 switches, removing a departing engineer means 200 configuration changes, and there is no central log of who did what. AAA solves this:

- **Authentication**: who are you? (username and password, possibly MFA on the server side)
- **Authorization**: what may you do? (privilege level, which commands)
- **Accounting**: what did you do? (login times, commands entered)

The network device is the **AAA client** (sometimes called the network access device). It forwards credentials to an AAA server such as Cisco ISE, which checks them against its own store or an external directory.

## TACACS+ compared with RADIUS

| Feature | TACACS+ | RADIUS |
|---|---|---|
| Transport | TCP port 49 | UDP 1812 (authentication), 1813 (accounting); legacy 1645/1646 |
| Encryption | Entire packet body encrypted | Only the password attribute is obscured |
| AAA functions | Separates authentication, authorization and accounting | Combines authentication and authorization in one exchange |
| Per-command authorization | Yes, each command can be checked | Not practical |
| Origin | Cisco-developed, now documented in RFC 8907 | Open standard (RFC 2865/2866) |
| Typical use | Device administration (admins logging into routers and switches) | Network access (802.1X, VPN, Wi-Fi users) |

For managing network devices, TACACS+ is usually the better fit because it can authorize and log every command. RADIUS is still a valid choice for device login, especially in mixed-vendor shops.

## Configuring TACACS+ on IOS XE

Enabling AAA is a deliberate step, because the moment you enter `aaa new-model` the device switches to AAA for every line. The VTY lines immediately start using the default login list (which, if none is defined, means local authentication). Always have a local privileged user before you start.

```
Router(config)# username netadmin privilege 15 algorithm-type scrypt secret S3cure!Pass
Router(config)# aaa new-model
!
Router(config)# tacacs server ISE-1
Router(config-server-tacacs)# address ipv4 10.10.50.11
Router(config-server-tacacs)# key T@cKey-2027
Router(config)# tacacs server ISE-2
Router(config-server-tacacs)# address ipv4 10.10.50.12
Router(config-server-tacacs)# key T@cKey-2027
!
Router(config)# aaa group server tacacs+ ADMIN-TACACS
Router(config-sg-tacacs+)# server name ISE-1
Router(config-sg-tacacs+)# server name ISE-2
Router(config-sg-tacacs+)# ip tacacs source-interface Loopback0
!
Router(config)# aaa authentication login default group ADMIN-TACACS local
Router(config)# aaa authorization exec default group ADMIN-TACACS local
Router(config)# aaa authorization commands 15 default group ADMIN-TACACS local
Router(config)# aaa accounting exec default start-stop group ADMIN-TACACS
Router(config)# aaa accounting commands 15 default start-stop group ADMIN-TACACS
```

The pieces:

- `tacacs server` defines each server and its shared secret. The key must match exactly what is configured for this device on the server.
- `aaa group server` bundles servers so they are tried in order.
- The source interface matters because the server identifies clients by source IP. If the router sources requests from an interface the server does not know, the server ignores or rejects them.
- `aaa authentication login default` applies to all lines that do not name a different list. You can also build a named list and attach it with `login authentication NAME` under a specific line.

## Configuring RADIUS for management

The structure is almost identical:

```
Router(config)# radius server NPS-1
Router(config-radius-server)# address ipv4 10.10.50.21 auth-port 1812 acct-port 1813
Router(config-radius-server)# key R@dKey-2027
Router(config)# aaa group server radius ADMIN-RADIUS
Router(config-sg-radius)# server name NPS-1
Router(config-sg-radius)# ip radius source-interface Loopback0
Router(config)# aaa authentication login default group ADMIN-RADIUS local
Router(config)# aaa authorization exec default group ADMIN-RADIUS local
```

With RADIUS, the server returns the privilege level in an attribute (commonly the Cisco AV pair `shell:priv-lvl=15`). If `aaa authorization exec` is not configured, the device ignores that attribute and the user lands at privilege 1 even though the server said 15. That is a very common "I can log in but I cannot configure anything" problem.

## How fallback really works

The method list is read left to right. In `group ADMIN-TACACS local`, the device tries the TACACS+ group, and moves to `local` **only if the group returns an error**, typically because no server responds. If a server responds with a reject, the login fails immediately and the local database is never checked. That is by design: otherwise anyone could bypass the central policy by guessing a local password.

Consequences:

- A typo in the shared key often shows up as a server error, so the device falls back to local and the login "works" with the local account, hiding the problem.
- A user who exists only in the local database cannot log in while the server is reachable.
- Putting `local` first (`local group ADMIN-TACACS`) means the local database is consulted before the central servers, so local accounts take priority over central policy. That is rarely what you want.

## Verifying

```
Router# show aaa servers
RADIUS: id 1, priority 1, host 10.10.50.21, auth-port 1812, acct-port 1813, hostname NPS-1
     State: current UP, duration 8640s, previous duration 0s
     ...
Router# show tacacs
Tacacs+ Server - public  :
               Server name: ISE-1
            Server address: 10.10.50.11
               Server port: 49
              Socket opens:        112
             Socket closes:        112
             Socket aborts:          0
             Socket errors:          0
           Socket Timeouts:          0
   Failed Connect Attempts:          0
        Total Packets Sent:        336
        Total Packets Recv:        336
Router# test aaa group ADMIN-TACACS jdoe Passw0rd! new-code
User was successfully authenticated.
```

`debug aaa authentication` and `debug tacacs` (or `debug radius`) show the exchange in real time. Increasing failed connect attempts with zero packets received usually means a routing, ACL or firewall problem between the device and server. Socket errors or timeouts while the server is reachable often point to a shared-key mismatch. Clean exchanges that still end in a reject point to the user account or policy on the server.

## Exam tips

- `aaa new-model` changes login behaviour immediately on every line. Create a local privileged user before enabling it or you can lock yourself out.
- Fallback to `local` happens only when the server group returns an error (typically no server reachable), never when a server rejects the user.
- TACACS+ uses TCP 49 and encrypts the whole payload; RADIUS uses UDP 1812/1813 and protects only the password.
- Users logging in at privilege 1 despite the server granting 15 points to a missing `aaa authorization exec` command.
- Prefer `username ... secret` and `enable secret`; `password` variants and type 7 are weak and easily reversed.
- `login` uses a line password; `login local` uses the username database. Under `aaa new-model`, method lists replace both.
