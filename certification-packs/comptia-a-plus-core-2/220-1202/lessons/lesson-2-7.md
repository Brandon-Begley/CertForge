A single unlocked laptop or a forgotten guest account can undo every firewall and antivirus product an organization owns. Workstation hardening is the set of small, repeatable settings a technician applies so that each computer is a hard target on its own, and many support tickets come down to applying exactly these settings.

## Encrypting data at rest

Data at rest is data sitting on a drive rather than moving across a network. If a laptop is stolen, the thief can pull the drive and read it in another computer unless it is encrypted.

| Tool | Scope | Notes |
|---|---|---|
| BitLocker | Whole volume | Windows Pro, Enterprise, and Education. Uses the TPM to protect the key; save the recovery key somewhere safe (account, printout, or directory) |
| Device Encryption | Whole volume | A simplified BitLocker available on many Windows Home devices that meet hardware requirements |
| EFS (Encrypting File System) | Individual files and folders on NTFS | Tied to the user's account and certificate; not available on Windows Home |
| BitLocker To Go | Removable drives | Protects USB flash drives and external disks |

Full-volume encryption protects against a lost or stolen device. It does not protect files from someone who is already signed in, and it does not replace backups. Losing the BitLocker recovery key after a hardware change can mean losing the data.

## Password considerations

Strong passwords are built from several properties:

- **Length**: the single biggest factor. Each extra character multiplies the number of guesses an attacker needs. A long passphrase of several unrelated words beats a short, cryptic string.
- **Character types**: mixing uppercase, lowercase, numbers, and symbols enlarges the set of possible characters.
- **Complexity**: avoiding dictionary words, names, and predictable substitutions such as `P@ssw0rd`.
- **Uniqueness**: never reusing a password across sites, so a breach at one service does not unlock others.
- **Expiration**: forcing a change after a set period. Many organizations still use it, though current NIST guidance recommends changing passwords when compromise is suspected rather than on a fixed schedule, because forced changes push users toward predictable patterns.

On a standalone Windows computer these rules live in **Local Security Policy** (`secpol.msc`) under Account Policies > Password Policy. In a domain they come from Group Policy.

## BIOS/UEFI passwords

Firmware passwords protect the computer before the operating system loads.

- A **supervisor/administrator (setup) password** is required to enter firmware setup and change settings such as boot order or Secure Boot. This stops someone from booting a USB drive to bypass Windows.
- A **user/power-on password** is required before the system will boot at all.
- Some systems also support a **drive password** that locks the storage device itself.

On many desktops a firmware password can be cleared by moving a jumper or removing the CMOS battery, so physical security still matters. Many business laptops store it in a way that is much harder to reset, so record these passwords carefully.

## End-user best practices

Technology only works if people use it well. Teach users to:

- **Lock the screen** whenever they step away. In Windows, press `Windows+L`. Configure a screensaver or screen timeout that requires sign-in on resume, so a forgotten lock still happens automatically after a few minutes.
- **Log off** shared or unattended computers at the end of the day.
- **Secure critical hardware**: use cable locks for laptops in open areas, never leave devices in a vehicle, and keep portable drives in locked storage.
- **Protect PII and passwords**: no passwords on sticky notes, no customer records left on screen or on the printer, and shred printed sensitive data.
- **Use a password manager** to generate and store unique passwords, protected by one strong master password and ideally multifactor authentication.

## Account management

Every account should have only the access it needs and should exist only while it is needed.

| Setting | Purpose | Where to configure (Windows) |
|---|---|---|
| Restrict user permissions | Daily work on a standard account, not an administrator account (least privilege) | Settings > Accounts, or Local Users and Groups |
| Restrict login times | Allow sign-in only during business hours | Domain user properties (Logon Hours), or `net user name /times:` |
| Disable guest account | Remove anonymous, untracked access | Local Users and Groups (disabled by default in current Windows) |
| Failed attempts lockout | Lock the account after a set number of wrong passwords to stop guessing | Local Security Policy > Account Lockout Policy |
| Timeout/screen lock | Lock an idle session automatically | Settings, Group Policy, or screensaver settings |
| Account expiration date | Disable a temporary account automatically on a set date | User properties, or `net user name /expires:` |

Account lockout has three related values: the threshold (how many bad attempts), the lockout duration (how long the account stays locked), and the window for resetting the failed-attempt counter. A threshold that is too low generates help desk calls; none at all invites brute-force guessing.

Expiration dates are ideal for contractors, interns, and temporary staff: the account disables itself even if nobody remembers to remove it.

## Change default administrator credentials

Attackers know the default account names and passwords for operating systems, applications, and devices. Rename or disable built-in administrator accounts where practical, set strong unique passwords, and create named administrator accounts so actions can be traced to a person. Current Windows versions disable the built-in Administrator account by default; leave it disabled unless there is a specific need.

## Disable AutoRun and AutoPlay

**AutoRun** automatically executes a program listed in an `autorun.inf` file on inserted media. Malware once spread widely this way through USB drives. **AutoPlay** is the related Windows feature that prompts or acts when media is inserted. Modern Windows no longer honors AutoRun for USB flash drives, but hardening guides still call for turning off AutoPlay for all drives, which you can do in Settings > Bluetooth & devices > AutoPlay or enforce through Group Policy.

## Disable unused services

Every running service is code that could contain a vulnerability. If a workstation does not need a service, such as a remote access service, an old file-sharing protocol, or a vendor updater for removed software, stop it and set its startup type to **Disabled** in the Services console (`services.msc`). Research a service before disabling it, because some are dependencies for others. Uninstalling unneeded applications and Windows features shrinks the attack surface in the same way.

## Putting it together

A technician preparing a new laptop for a sales employee might: enable BitLocker and store the recovery key, set a firmware supervisor password, create a standard user account, confirm the guest account is disabled, apply a lockout policy and a five-minute screen lock, turn off AutoPlay, remove trial software, and give the user a cable lock with a short talk about locking the screen in public.

## Exam tips

- Length matters more than complexity; a long passphrase is stronger than a short mixed-character password.
- BitLocker encrypts whole volumes; EFS encrypts individual files. Both require Pro or higher editions; Windows Home may offer only Device Encryption.
- A firmware supervisor password stops boot-order changes; a user/power-on password stops booting at all.
- Account expiration suits temporary workers; login-time restrictions suit staff who should only sign in during shifts.
- Lockout stops password guessing; screen timeout protects an unattended, already signed-in session.
- AutoRun runs code from inserted media automatically; disabling it (and AutoPlay) blocks a classic malware path.
