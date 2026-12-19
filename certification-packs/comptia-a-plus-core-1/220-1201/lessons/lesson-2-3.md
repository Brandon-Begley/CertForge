Behind every "the network is down" call is a set of servers and appliances each doing one job. When you know which host provides names, addresses, files, time, or logins, you can quickly narrow a problem to the service that failed instead of rebooting things at random.

## Server roles

A **server role** is a job a computer performs for clients on the network. One physical or virtual server can hold several roles, and in a small office a single box or even the router may handle many of them.

| Role | What it does for clients | Typical symptom when it fails |
|---|---|---|
| DNS server | Resolves names like `intranet.example.com` to IP addresses | Websites by name fail, but reaching them by IP address works |
| DHCP server | Leases IP address, subnet mask, default gateway, and DNS server settings to clients | New or rebooted devices get a 169.254.x.x (APIPA) address |
| File server (fileshare) | Stores shared folders with permissions, often mapped as network drives | Mapped drives disconnect or show "access denied" |
| Print server | Holds the shared print queues and drivers and manages jobs for many users | Jobs stick in the queue for everyone using that printer |
| Mail server | Sends, receives, and stores email | Mail stays in the outbox or stops arriving |
| Syslog server | Collects log messages from routers, switches, firewalls, and servers in one place | Logs are missing when you investigate an incident |
| Web server | Hosts websites and web applications over HTTP/HTTPS | Browser errors or timeouts for a site |
| AAA server | Handles authentication, authorization, and accounting for network access | Users cannot log in to Wi-Fi, VPN, or network devices |
| Database server | Stores structured data that applications query | Line-of-business apps load but show errors or no data |
| NTP server | Provides accurate time for clients to synchronize to | Clock drift, failed logins, certificate and log timestamp problems |

### A closer look at a few roles

**DNS and DHCP** are the two roles that cause the most widespread outages, because almost everything depends on them. DHCP gives the client its settings, including which DNS server to use; DNS then makes names work.

**Print servers** centralize management. Instead of installing drivers and configuring every desktop, an administrator shares the printer once from the server, and clients connect to the share. Clearing a stuck job often means restarting the print spooler on the server.

**Syslog** is a standard way for devices to send event messages to a central collector, traditionally over UDP 514. Centralizing logs matters because a compromised or crashed device may lose its own local logs.

**AAA** breaks access control into three questions. **Authentication** asks who you are (a username and password, certificate, or token). **Authorization** decides what you are allowed to do once identified. **Accounting** records what you did and when, for auditing. RADIUS and TACACS+ are common AAA protocols; for example, an enterprise Wi-Fi network might send each login to a RADIUS server, which checks the user's directory account.

**NTP** keeps clocks in sync. That sounds minor until clocks drift: Kerberos-based logins in Windows domains fail when the time difference is too large, certificates can appear not yet valid or expired, and correlating logs from different devices becomes guesswork.

## Internet appliances

Appliances are dedicated devices (or virtual appliances) that sit at the network edge or in front of servers.

| Appliance | Purpose |
|---|---|
| Spam gateway | Filters inbound email for spam, phishing, and malicious attachments before it reaches the mail server or users |
| Unified threat management (UTM) | Combines several security functions in one box, such as firewall, intrusion prevention, antivirus scanning, content filtering, and VPN |
| Load balancer | Spreads incoming requests across several servers so no single one is overloaded, and stops sending traffic to a server that fails its health checks |
| Proxy server | Makes requests on behalf of clients; can cache content, filter which sites users may visit, and hide internal addresses |

A UTM is popular with small and medium businesses because it replaces several separate devices with one, but it also becomes a single point of failure and can become a performance bottleneck if every feature is turned on. A load balancer improves both performance and availability, since users keep working if one server behind it goes down. A **forward proxy** acts for internal users going out to the internet; a **reverse proxy** sits in front of internal servers and accepts requests from outside on their behalf.

## Legacy and embedded systems

An **embedded system** is a computer built into a device to do one dedicated job: a medical device, a building controller, a point-of-sale terminal. A **legacy system** is old hardware or software still in use because replacing it is expensive or risky, often after the vendor has stopped issuing updates.

**Supervisory control and data acquisition (SCADA)** systems monitor and control industrial processes such as power distribution, water treatment, pipelines, and manufacturing lines. They gather data from sensors and controllers spread over a large area and let operators make changes from a central location. Many SCADA components were designed long before modern security expectations, run for decades, and cannot simply be patched or rebooted. The usual protection is **isolation**: putting them on separate, tightly firewalled network segments with very limited access.

## Internet of Things (IoT) devices

**IoT** devices are everyday objects with network connectivity: smart thermostats, cameras, doorbells, speakers, light bulbs, door locks, and appliances. They are convenient, but they bring common risks:

- Default or weak passwords that never get changed.
- Infrequent firmware updates, or none at all once the product is discontinued.
- Many devices each adding another potential entry point.

Good practice is to change default credentials, apply firmware updates, disable features you do not use, and place IoT devices on their own network segment or guest network so a compromised camera cannot reach the office file server.

## Putting it together

Picture a small medical office. The router hands out addresses through DHCP and points clients at a DNS server. A Windows server holds the file shares, the shared printers, and a database for the practice software. A UTM at the edge filters traffic and terminates the VPN for the doctor working from home. A spam gateway cleans incoming email. Door badge readers and smart cameras are IoT devices on their own segment. When "nothing works," a technician walks this list asking which single service everything depends on.

## Exam tips

- APIPA addresses (169.254.x.x) point to DHCP; "works by IP but not by name" points to DNS.
- AAA is authentication (who), authorization (what you can do), and accounting (what you did). Do not swap authentication and authorization.
- A load balancer distributes requests across servers; a proxy acts on behalf of clients. They are not the same thing.
- UTM means many security features in one appliance.
- SCADA controls industrial processes; protect it with network isolation because patching is often impractical.
- Time problems (NTP) can show up as login and certificate failures, not just a wrong clock.
