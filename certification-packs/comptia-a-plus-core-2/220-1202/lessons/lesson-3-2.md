Phones and tablets are often the device people depend on most, so "my app won't open" or "my battery dies by lunch" lands on the help desk constantly. Mobile troubleshooting uses a short, repeatable toolkit, and knowing the order to try things saves time and avoids wiping devices unnecessarily.

## The mobile troubleshooting toolkit

Most mobile problems are solved by working up this ladder, from least to most disruptive:

| Step | What it does | Data lost? |
|---|---|---|
| Force stop / close the app | Ends the app's running process | No |
| Restart the device | Clears memory and restarts all services | No |
| Check for app and OS updates | Fixes known bugs and compatibility issues | No |
| Clear app cache (Android) | Removes temporary files the app rebuilt | No user data |
| Clear app data / storage (Android) | Returns the app to a just-installed state | App settings and local data |
| Offload app (iOS) | Removes the app but keeps its documents and data | No user data |
| Uninstall and reinstall | Fresh copy of the app | Local app data unless backed up or synced |
| Reset network settings | Clears saved Wi-Fi networks, Bluetooth pairings and VPN settings | Saved network info |
| Factory reset | Returns the device to out-of-box state | Everything not backed up |

Always confirm a backup exists before anything that wipes data, and on managed devices check with the MDM administrator before resetting.

## When apps misbehave

**Application fails to launch.** The app opens and closes immediately, or nothing happens. Restart the device, update the app, then clear the cache (Android) or offload and reinstall (iOS). If the problem started right after an OS update, the app may not yet support the new OS version; check for an app update.

**Application fails to close or crashes.** Force stop the app, then restart. Repeated crashes often come from corrupted cached data, an outdated version, or too little free storage or memory. On Android, clearing cache and then data is a common next step.

**Application fails to install.** Check, in this order:

- **Free storage**: installs need room for the download plus the unpacked app.
- **Compatibility**: the app may require a newer OS version or specific hardware.
- **Account and restrictions**: app store account problems, parental controls, or MDM policies can block installs.
- **Network**: some devices are set to download large apps only over Wi-Fi.

**Application fails to update.** Similar causes: low storage, a paused or stuck download in the store, a weak connection, or an app store account issue. Signing out of and back into the store, or restarting, often clears a stuck queue.

## When the OS misbehaves

**OS fails to update.** Updates need enough free storage, enough battery (or a charger connected), and a stable Wi-Fi connection. Very old devices may simply no longer be supported by the vendor, which means no more updates at all; that is a hardware lifecycle problem, not a fixable error.

**Slow to respond.** Look for low free storage, too many apps running in the background, an app hogging the CPU, or an overheating device throttling itself. A restart is the quickest test; removing unused apps and freeing storage helps long-term.

**Random reboots.** Suspect:

- **Overheating**, such as in a car or in direct sun, or during heavy gaming
- **A failing or swollen battery** that cannot supply steady power
- **A faulty app or OS bug**, especially if it started after an update
- **Hardware damage** from a drop or liquid exposure

A swollen battery is a safety hazard: stop using and charging the device and have the battery replaced.

## Battery life issues

Check the battery usage screen in Settings to see which apps used the most power. Typical culprits:

- High screen brightness and long screen timeout
- Apps refreshing or using location in the background
- Weak cellular or Wi-Fi signal, which makes the radio work harder
- An aging battery; both iOS and Android can show battery health or capacity information on many models

Fixes include enabling the power-saving mode, restricting background activity for heavy apps, lowering brightness, and replacing a worn battery.

## Connectivity issues

| Radio | First checks | Next steps |
|---|---|---|
| Wi-Fi | Airplane mode off, Wi-Fi on, correct network and password | Forget and rejoin the network, restart the router if possible, reset network settings |
| Bluetooth | Bluetooth on, accessory charged and in pairing mode, within range | Unpair (forget) and re-pair, check the accessory is not connected to another device, update the OS |
| NFC | NFC enabled (Android has an NFC toggle), payment app set up | Remove a thick or metal case, hold the phone's NFC antenna area close to the reader |

Remember that NFC only works at a few centimeters, so "tap to pay does not work" is often about distance, placement or a case. Toggling airplane mode on and off is a fast way to reset all radios at once.

## Screen does not autorotate

The accelerometer and gyroscope tell the OS which way the device is held. If the display will not rotate:

1. Check **rotation lock**: on iOS, Portrait Orientation Lock in Control Center; on Android, the Auto-rotate tile in quick settings.
2. Check the app: some apps, and some home screens, only support portrait.
3. Restart the device to reset the sensors.
4. If no app ever rotates, a sensor fault is possible; diagnostic apps or vendor diagnostics can test the sensors.

## Exam tips

- Work from least disruptive (force stop, restart) to most disruptive (factory reset), and back up first.
- Clearing cache keeps user data; clearing app data resets the app; offloading on iOS keeps documents.
- Install and update failures are very often low storage or OS incompatibility.
- Random reboots plus heat or a bulging case point to the battery, which is a safety issue.
- Autorotate problems are usually rotation lock or an app that does not support landscape, not broken hardware.
