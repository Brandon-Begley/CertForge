Phone and tablet support calls are often about connectivity: no data, a headset that will not pair, an app that cannot find the user's location, or email that stopped syncing. Many organizations also manage these devices centrally, so a technician needs to understand both the settings on the device and the policies pushed to it.

## Cellular and wireless data

Each radio on a mobile device can be turned on or off on its own, and **airplane mode** turns them all off at once. Modern devices let you turn Wi-Fi and Bluetooth back on while airplane mode stays on. A surprising number of "no internet" tickets end with someone finding airplane mode or mobile data switched off.

### Cellular generations

| Generation | What to know |
|---|---|
| 3G | Older generation; major US carriers shut down their 3G networks around 2022, so 3G-only devices no longer work on them |
| 4G / LTE | Widely deployed; the baseline for mobile data and voice over LTE |
| 5G | Faster speeds and lower latency; low- and mid-band 5G covers wide areas, while high-band (millimeter wave) 5G is very fast but short range and easily blocked |

If a phone shows full bars but data is slow or missing, check that **mobile data** is enabled, that the plan has not hit its data limit, whether **data roaming** is needed when traveling, and that the correct APN settings are present when using a carrier that requires them.

### Hotspot

The phone's **personal hotspot** shares its cellular connection over Wi-Fi with other devices. Set a strong password, use WPA2 or WPA3 if the option exists, and turn it off when not needed to save battery and data.

### Wi-Fi

Joining Wi-Fi means picking the network name (SSID) and entering the passphrase, or installing a profile pushed by the organization. Devices prefer known Wi-Fi networks over cellular data, which saves on data use. If a device keeps joining the wrong network, "forget" the unwanted network.

### SIM and eSIM

The **SIM** (Subscriber Identity Module) identifies the subscriber to the carrier. A physical SIM is a small removable card in a tray. An **eSIM** is built into the device and is provisioned digitally, usually by scanning a QR code or through the carrier's app. eSIM makes it easy to hold more than one line or add a travel plan without swapping cards. When a phone says "No SIM," reseat the physical SIM, check for damage, or confirm the eSIM profile is still installed and active.

## Bluetooth pairing

Pairing follows a predictable sequence:

1. **Enable Bluetooth** on the phone or computer.
2. **Enable pairing** on the accessory, often by holding a button until a light flashes. This makes it discoverable.
3. **Find the device** in the Bluetooth settings list and select it.
4. **Enter or confirm the PIN or passkey.** Modern devices usually show a matching number on both screens to confirm; some older accessories use a fixed PIN listed in their manual.
5. **Test connectivity** by playing audio, typing, or making a call.

If pairing fails, check that the accessory is charged and in pairing mode, that it is not still connected to another device, and that it is within range. Removing (forgetting) the old pairing on both sides and starting over fixes many problems.

## Location services

| Method | How it works | Strengths and limits |
|---|---|---|
| GPS | Receives signals from navigation satellites | Accurate outdoors with a view of the sky; weak indoors; can take time to get a first fix |
| Cellular location | Estimates position from nearby cell towers | Works indoors; less precise |
| Wi-Fi location | Matches nearby Wi-Fi networks against a database | Good indoors in built-up areas |

Phones combine these methods for faster, more accurate results. Location access is controlled both globally and **per app**. If a mapping or delivery app cannot find the user, check that location services are on and that the app has permission. Location services also support finding a lost device and remote locking or wiping it.

## Mobile device management (MDM)

**MDM** lets an organization enroll devices and control them centrally.

### Corporate vs BYOD

| | Corporate-owned | Bring your own device (BYOD) |
|---|---|---|
| Owner | Organization | Employee |
| Control | Full device can be configured and wiped | Usually only the work apps and data are managed |
| Privacy concerns | Few | Users worry about the company seeing personal data |
| Typical approach | Full enrollment | Work profile or container separating work and personal data |

### What MDM can enforce

- Screen lock with a minimum passcode length or biometrics
- Device encryption
- Minimum OS version and required updates
- Wi-Fi, VPN, and email profiles pushed automatically
- Blocking jailbroken or rooted devices
- Remote lock and remote wipe; on BYOD devices, a **selective wipe** removes only corporate data

### Corporate applications

MDM can install, update, and remove **corporate apps** automatically, and can restrict which apps may be installed. Some organizations use an internal app catalog so staff can install approved apps on their own.

## Synchronization

Phones keep **mail, calendar, contacts, and files** in sync with servers or cloud services so the same data shows up on every device.

- **Mail.** Business mail commonly syncs with a Microsoft Exchange or Microsoft 365 account; other accounts use IMAP for receiving and SMTP for sending. Configuration usually only needs the email address and password, but sometimes needs server names.
- **Calendar and contacts.** Sync from the same account as mail, or from a cloud account tied to the phone's platform.
- **Cloud storage.** Apps such as OneDrive, Google Drive, or iCloud Drive keep files available across devices.
- **Business applications.** CRM and other line-of-business apps sync their own data with company servers.

### Recognizing data caps

Syncing photos, video, and large files can use a lot of mobile data. If a user's plan has a cap, set large syncs and backups to **Wi-Fi only**, check per-app cellular data usage in settings, and watch for warnings that the user is close to the plan limit, after which the carrier may slow or charge for extra data.

## Exam tips

- Check airplane mode and the mobile data toggle before deeper troubleshooting.
- eSIM is provisioned digitally, often by QR code; a physical SIM is a removable card.
- Bluetooth order: enable, put the accessory in pairing mode, find it, enter or confirm the PIN, test.
- GPS needs a view of the sky; cellular and Wi-Fi location help indoors.
- With BYOD, MDM typically manages only the corporate container and uses a selective wipe.
- Set large syncs to Wi-Fi only when users are near their data cap.
