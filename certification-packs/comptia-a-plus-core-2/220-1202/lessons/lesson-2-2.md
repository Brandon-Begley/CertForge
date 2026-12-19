Most security tickets on a Windows desktop come down to a handful of built-in tools: Defender, the firewall, account types, permissions and encryption. Knowing which setting solves which problem lets you fix issues without third-party software and without giving users more power than they need.

## Microsoft Defender Antivirus

Defender Antivirus is built into Windows 10 and 11 and is managed in the **Windows Security** app under Virus & threat protection.

- **Real-time protection** can be turned off temporarily for troubleshooting, but Windows turns it back on automatically after a short time. Installing another antivirus product causes Defender to step back into a passive or disabled state on most consumer systems.
- **Definitions** (security intelligence updates) normally arrive through Windows Update. You can also trigger them manually from the Protection updates page with Check for updates.
- An out-of-date definition file is one of the first things to check when a known piece of malware is not detected.

## Windows Defender Firewall

The firewall filters traffic entering and leaving the computer. It keeps separate settings for three **network profiles**: Domain, Private and Public. A laptop on hotel Wi-Fi should be on the Public profile, which is the most restrictive.

- **Activate or deactivate**: each profile can be turned on or off. Turning it off is a troubleshooting step only, never a fix.
- **Port-based rules**: Windows Defender Firewall with Advanced Security lets you create inbound or outbound rules that allow or block a specific TCP or UDP port, such as allowing inbound TCP 3389 for Remote Desktop.
- **Application-based rules**: allow or block a specific program regardless of which port it uses. The simpler "Allow an app through firewall" screen manages these.

## Users and groups

| Account | What it can do |
|---|---|
| Administrator | Full control: install software, change system settings, manage other users |
| Standard user | Run apps and change their own settings; needs admin credentials for system changes |
| Guest | Very limited temporary access. Disabled by default in modern Windows, and should stay disabled |
| Power Users group | Legacy group from older Windows versions that had some extra rights. It still exists for compatibility but grants no special rights in current Windows |

A **local account** exists only on one computer. A **Microsoft account** signs in with an email address and can synchronize settings, OneDrive files and some app data across devices, and allows online password recovery.

## Sign-in options

Windows offers several ways to sign in, configured under Settings > Accounts > Sign-in options:

- **Username and password**: the traditional method.
- **PIN**: a Windows Hello PIN is tied to that specific device and backed by the TPM where available. A stolen PIN is useless without the physical device, unlike a stolen password.
- **Fingerprint** and **facial recognition**: Windows Hello biometrics that need compatible hardware, such as an infrared camera for face sign-in.
- **Passwordless**: Windows Hello can be set so that the account signs in only with a PIN or biometric, removing the password from daily use.
- **SSO**: on a domain or Microsoft Entra ID joined device, signing in to Windows can also sign the user in to corporate apps.

## NTFS versus share permissions

| | NTFS permissions | Share permissions |
|---|---|---|
| Applies to | Local and network access | Network access only |
| Granularity | Files and folders (Full control, Modify, Read & execute, List, Read, Write) | Whole shared folder (Full Control, Change, Read) |
| Set on | Security tab | Sharing > Advanced Sharing > Permissions |

When a user connects over the network, both sets apply and the **most restrictive** effective result wins. If the share allows Change but NTFS allows only Read, the user can only read.

**Inheritance** means new files and subfolders automatically get the parent folder's NTFS permissions. You can disable inheritance on a folder to set unique permissions. **Explicit deny** beats allow. A common trick: copying a file to a different folder makes it take the destination's permissions, while moving it within the same NTFS volume keeps its original permissions.

**Attributes** such as Read-only, Hidden, System and Archive are separate from permissions. Read-only is not a security control because any user with permission can clear it.

## Run as administrator and UAC

Even administrators run most programs with standard rights. **Run as administrator** (right-click a program) launches it with full elevated rights for that one session. **User Account Control (UAC)** is the prompt that appears when something requests elevation. An administrator sees a consent prompt (Yes or No); a standard user sees a credential prompt asking for an admin's username and password. UAC stops malware from silently making system changes, so it should not be disabled.

## BitLocker, BitLocker To Go and EFS

| Feature | What it encrypts | Notes |
|---|---|---|
| BitLocker | Entire internal volume, including the OS drive | Uses a TPM when available; store the recovery key safely (for example in a Microsoft account or AD). Not available in Windows Home |
| BitLocker To Go | Removable drives such as USB flash drives | Unlocked with a password or smart card |
| EFS | Individual files and folders on NTFS | Tied to the user's certificate; another user on the same PC cannot open the files. Not available in Windows Home |

Windows Home editions may offer a simpler "Device encryption" feature on supported hardware, but not the full BitLocker management tools.

## Active Directory tasks

In a business, computers are joined to an **Active Directory domain** so that accounts and settings are managed centrally. Joining a computer needs a Pro, Enterprise or Education edition and is done in Settings > System > About (or System Properties) with a domain account that is allowed to add computers to the domain.

Common admin tasks in Active Directory Users and Computers include:

- **Organizational units (OUs)**: containers for users and computers. Moving an object into a different OU changes which Group Policy applies to it.
- **Group Policy**: settings such as password rules or mapped drives applied to OUs. `gpupdate /force` applies new policy immediately; `gpresult /r` shows what applied.
- **Security groups**: assign permissions to groups rather than individual users, then add users to the right groups.
- **Login scripts**: run at sign-in, often to map drives or printers; set on the user's Profile tab.
- **Home folders**: a personal network folder, also set on the Profile tab, usually mapped to a drive letter.
- **Folder redirection**: a Group Policy feature that stores folders such as Documents or Desktop on a server, so they are backed up and follow the user.

## Exam tips

- When NTFS and share permissions combine, the more restrictive one wins; local users only see NTFS permissions.
- BitLocker is whole-volume, EFS is per-file, and neither is in Windows Home.
- A Windows Hello PIN is device-specific, which is why it is considered safer than a reused password.
- Moving a computer object to a new OU is how you change which Group Policy applies to it.
- UAC prompts standard users for admin credentials; admins only click to consent.
- Guest should be disabled; the Power Users group is legacy and grants nothing special now.
