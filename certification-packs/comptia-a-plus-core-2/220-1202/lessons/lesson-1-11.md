Most organizations now run email, file storage and collaboration in cloud suites such as Microsoft 365 or Google Workspace. Setting up a new user is less about installing software and more about creating the identity, assigning the right license, and configuring sync and sharing so the user can work securely from any device.

## The building blocks

A cloud productivity suite bundles several services under one sign-in:

| Category | Examples of what it provides |
|---|---|
| Email | Hosted mailboxes, calendars, contacts |
| Storage | Personal cloud drive plus shared team or department storage |
| Word processing | Documents edited in a browser or desktop app |
| Spreadsheets | Shared workbooks with simultaneous editing |
| Presentation tools | Slide decks built and presented from anywhere |
| Videoconferencing | Online meetings with screen sharing and recording |
| Instant messaging | Chat channels and direct messages for teams |

Because everything shares one identity, a single account controls access to all of it, which is convenient and also why that account must be protected with MFA.

## Email systems

Cloud email is hosted by the provider, so the technician's job is client setup and troubleshooting:

- **Web access**: the user signs in through a browser; nothing to install.
- **Desktop and mobile clients**: modern clients use **autodiscover** or provider sign-in to configure themselves from the email address and password. Manual settings are a fallback.
- **Protocols**: suites typically use their own protocols or Exchange ActiveSync for full sync of mail, calendar and contacts. Generic IMAP (synchronizes mail with the server) and POP3 (downloads mail, usually removing it from the server) may be available but are often disabled by policy.
- **Mailbox features**: shared mailboxes for teams, distribution groups, mailbox size limits, and retention policies set by the organization.

## Cloud storage and sync settings

Cloud storage clients (for example OneDrive or Google Drive for desktop) keep files in the cloud and sync them to devices. Settings worth knowing:

- **Selective sync / choose folders**: only selected folders are synced to a particular computer, saving disk space.
- **Files on demand / streaming**: files appear in File Explorer or Finder but download only when opened. Marking a file **always keep on this device** keeps a local copy for offline use.
- **Known folder backup**: redirects Desktop, Documents and Pictures into cloud storage so they are protected automatically.
- **Shared folders and libraries**: team storage that appears alongside personal files; permissions are inherited from the team or site.
- **Sync status icons**: show whether a file is synced, syncing, cloud-only or in an error state. A red error icon often points to a file that is open, too long a path, an unsupported character, or a full storage quota.
- **Bandwidth limits and metered connections**: the client can throttle uploads and downloads or pause on metered networks.

Sync is not the same as backup. Deleting a synced file deletes it everywhere, though most services keep a recycle bin and version history for a limited period.

## Collaboration tools

Cloud document tools allow **co-authoring**: several people edit the same document, spreadsheet or presentation at once, with changes saved automatically and **version history** available to roll back mistakes. Sharing is controlled by links and permissions:

- Share with specific people, the whole organization, or anyone with the link (often restricted by policy).
- Grant view, comment or edit rights.
- Set expiration dates on external sharing links where supported.

Videoconferencing and instant messaging are frequently built into one hub application. Support tasks include installing the desktop client, granting camera, microphone and screen-sharing permissions (on macOS, under Privacy & Security), and checking that network and firewall rules allow the service.

## Identity synchronization

Many organizations already have accounts in an on-premises directory such as Active Directory. **Identity synchronization** copies those user accounts, groups and (depending on configuration) password hashes to the cloud identity service, so users sign in to cloud apps with the same username and password they use at work. Microsoft's tools for this are Entra Connect and Entra Cloud Sync.

Key points:

- The on-premises directory is usually the **source of truth**. Changes such as name updates, new users or disabled accounts are made on-premises and then flow to the cloud on the next sync cycle.
- If a new hire cannot sign in to the cloud suite, check whether the account has synced yet and whether it is in a scope (such as an organizational unit) that is included in synchronization.
- Disabling the on-premises account should disable cloud access after sync, which matters during offboarding.
- Pairing identity sync with **single sign-on** gives users one set of credentials everywhere.

## Licensing assignment

Having an account is not enough: the user also needs a **license** that enables the services.

- Licenses are typically **per user** under a subscription, and one license often covers installs on several of that user's devices (the exact number depends on the plan).
- Different plans include different services: one plan may include desktop apps and a large mailbox, while a cheaper plan includes only web apps.
- Licenses can be assigned to individuals or, more efficiently, through **group-based licensing**, where membership in a group grants the license automatically.
- When an employee leaves, remove or reassign the license so the company is not paying for an unused seat, after preserving any mailbox or files according to policy.

A classic ticket: "The user can sign in but has no mailbox" or "Office says unlicensed product." The fix is to assign the correct license in the admin portal, then have the user sign out and back in.

## Typical new-user setup

1. Create the account in the directory (or confirm it synced from on-premises).
2. Assign the correct license or add the user to the licensing group.
3. Enroll MFA and any device management required by policy.
4. Install or sign in to the desktop apps, email client and sync client.
5. Configure sync folders, known folder backup and access to shared team storage.
6. Verify email, file access, meetings and chat all work.

## Exam tips

- No license, no service: an account without a license cannot use the mailbox or apps.
- Identity synchronization lets users keep the same credentials on-premises and in the cloud; the on-premises directory usually remains authoritative.
- Files on demand saves local disk space; "always keep on this device" provides offline access.
- Sync is not backup; deletions sync too, so rely on version history and recycle bins carefully.
- Co-authoring and version history are the key benefits of cloud document tools.
- Group-based licensing scales better than assigning licenses one user at a time.
