Every security control answers one of two questions: can this person physically reach the equipment, and once they can, what are they allowed to do? A support technician deals with both every day, from issuing a badge to resetting a lost authenticator, so you need to know what each control does and where it fits.

## Defense in layers

No single control stops every attack. Organizations stack controls so that if one fails, another still stands. A typical layering for a server room looks like this:

| Layer | Example controls | Goal |
|---|---|---|
| Perimeter | Fences, bollards, exterior lighting, guards | Keep people and vehicles away from the building |
| Building entry | Badge readers, access control vestibule, video surveillance | Let only authorized people inside |
| Room or rack | Door locks, biometric readers, cable or equipment locks | Protect the most sensitive hardware |
| System | Logins, MFA, least privilege, ACLs | Limit what someone can do once they are at a keyboard |
| Data | Encryption, DLP | Protect information even if other layers fail |

## Physical security controls

- **Bollards** are short, sturdy posts placed in front of entrances or storefronts. They stop vehicles from being driven into a building while still letting people walk past.
- **Fences** mark a boundary and slow down intruders. Taller fences with toppings are harder to climb.
- **Lighting** removes the dark corners an intruder would use and makes video footage usable at night.
- **Security guards** can make judgment calls that no automated system can, such as questioning someone carrying equipment out at midnight.
- **Video surveillance** records events and deters attempts. Cameras are mostly a detective control: they show what happened rather than physically block it.
- **Alarm systems** and **motion sensors** detect intrusion and alert staff or a monitoring company. Motion sensors can also trigger lights or cameras.
- **Door locks** range from traditional keyed locks to electronic locks controlled by badges or PINs. **Equipment locks** include cable locks for laptops and locking server racks.
- **Magnetometers** are walk-through or handheld metal detectors used to find weapons or prohibited devices at an entrance.
- An **access control vestibule** is a small space with two doors where only one can be open at a time. A person badges through the first door, it closes, and only then can they open the second. This stops one person from holding a door open for a group and defeats most tailgating.

## Physical access credentials

| Credential | How it works | Weakness |
|---|---|---|
| Keys | Traditional metal keys | Easy to copy; lost keys mean rekeying locks |
| Key fob | Small proximity token read by a nearby reader | Can be lost or shared |
| Smart card | Card with an embedded chip that stores certificates or credentials; often used for both doors and computer logins | Needs readers; can be lost |
| Mobile digital key | A phone or smartwatch acts as the badge, usually over NFC or Bluetooth | Depends on the phone being charged and secured |
| Badge reader | Reads cards or fobs and logs every entry | Logs are only useful if someone reviews them |

Electronic credentials have a big advantage over keys: a lost badge can be disabled in seconds, and every use is logged.

## Biometrics

Biometric systems authenticate with something you are. Common types include fingerprint scanners, palm print scanners, retina scanners (which read the blood-vessel pattern at the back of the eye), facial recognition, and voice recognition. Biometrics are convenient and hard to share, but they cannot be changed if compromised, and they can produce false accepts (letting in the wrong person) or false rejects (blocking the right person). Changing environmental conditions, such as a cold or a cut finger, can affect accuracy.

## Logical security concepts

- **Principle of least privilege**: give users and services only the access they need to do their jobs, and no more. A receptionist does not need administrator rights.
- **Zero Trust**: never assume a request is safe just because it comes from inside the network. Every request is authenticated, authorized and checked continuously, based on identity, device health and context.
- **Access control lists (ACLs)**: lists of rules that permit or deny access. A file ACL says which users can read or modify a file; a router or firewall ACL says which traffic is allowed.
- **Just-in-time (JIT) access**: elevated permissions are granted only when needed and expire automatically after a short period, rather than being held permanently.
- **Privileged access management (PAM)**: tools and processes that tightly control administrator accounts, often by checking out credentials, recording sessions and rotating passwords.
- **Identity and access management (IAM)**: the overall framework for creating identities, assigning access and removing it when people change roles or leave.
- **Directory services**: a central database of users, groups and devices, such as Microsoft Active Directory, used for authentication and policy.
- **Mobile device management (MDM)**: centrally enforces settings on phones and tablets, such as requiring a passcode, pushing apps or remotely wiping a lost device.
- **Data loss prevention (DLP)**: inspects data in email, uploads or removable media and blocks sensitive information, such as card numbers, from leaving the organization.

## Multifactor authentication

MFA requires two or more different **types** of factor: something you know (password, PIN), something you have (phone, token, smart card), and something you are (biometric). Two passwords are still a single factor.

| Second factor method | Notes |
|---|---|
| Hardware token | Dedicated device that displays a code or plugs in (for example over USB). Strong, but costs money and can be lost |
| Authenticator application | Phone app that generates codes or approves push prompts; no cellular signal needed for codes |
| TOTP | Time-based one-time password: a new code every 30 seconds or so, calculated from a shared secret and the current time |
| OTP | One-time passcode valid for a single use, often delivered by a message |
| SMS | Code sent by text message. Better than nothing, but vulnerable to SIM swapping and interception |
| Voice call | Automated call reads a code aloud; similar weaknesses to SMS |
| Email | Code or link sent to an inbox; only as strong as the email account itself |

## Single sign-on and SAML

**Single sign-on (SSO)** lets a user sign in once and reach many applications without logging in again. This reduces password fatigue and gives administrators one place to disable access. The trade-off is that a compromised SSO account opens everything, so SSO should always be paired with MFA.

**Security Assertion Markup Language (SAML)** is an XML-based standard commonly used to provide SSO to web applications. An identity provider authenticates the user and sends a signed assertion to the application (the service provider), which trusts it instead of asking for a password.

## Exam tips

- An access control vestibule is the classic answer for preventing tailgating; bollards are the answer for stopping vehicles.
- MFA means different factor types. A password plus a PIN is not MFA.
- SMS codes are the weakest common MFA option because of SIM swapping; authenticator apps and hardware tokens are stronger.
- Least privilege limits what a user can do; JIT access limits how long they can do it.
- SAML is a standard that enables SSO; SSO is the user experience, not the protocol.
- DLP stops sensitive data leaving; MDM manages mobile devices. Do not mix them up.
