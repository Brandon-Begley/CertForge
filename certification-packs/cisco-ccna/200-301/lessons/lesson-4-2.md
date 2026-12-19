Network engineers move files on and off devices all the time: backing up a running configuration before a change, restoring a known-good configuration, or loading a new IOS XE image. Older habits used TFTP and FTP, which send everything, including credentials, in cleartext. The modern expectation is to use file transfers that ride on SSH: SCP (Secure Copy Protocol) and SFTP (SSH File Transfer Protocol). This lesson covers how to set them up, the copy syntax, and how to verify what you transferred.

## Why not TFTP and FTP

| Protocol | Transport | Authentication | Encryption | Notes |
|---|---|---|---|---|
| TFTP | UDP 69 | None | None | Simple, no directory listing, anyone on the path can read or alter the file |
| FTP | TCP 20/21 | Username and password in cleartext | None | Credentials can be sniffed |
| SCP | TCP 22 (SSH) | SSH user credentials | Yes | Simple copy, no interactive browsing |
| SFTP | TCP 22 (SSH) | SSH user credentials | Yes | Full file-transfer protocol with listing, resume, rename |

SCP and SFTP both use the SSH session for authentication and encryption, so the same port 22 and the same SSH prerequisites apply. Configuration files contain secrets (SNMP communities, shared keys, password hashes), so protecting them in transit matters.

## SSH prerequisites

Both protocols depend on SSH being enabled on the device. If you have not already done it:

```
Router(config)# hostname R1
R1(config)# ip domain name corp.example
R1(config)# crypto key generate rsa modulus 2048 label SSH-KEY
R1(config)# ip ssh version 2
R1(config)# ip ssh rsa keypair-name SSH-KEY
R1(config)# ip ssh source-interface Loopback0
```

A hostname other than the default and a domain name are required before the RSA key can be generated with the default label. A modulus of at least 2048 bits is the current expectation.

## The device as a client (pushing and pulling files)

This is the most common case: the router or switch connects out to a file server and copies a file. Use the `copy` command with a URL that includes the protocol, user and host.

```
R1# copy running-config scp://backup@10.10.60.5/configs/R1-2027-02-10.cfg
Address or name of remote host [10.10.60.5]?
Destination username [backup]?
Destination filename [configs/R1-2027-02-10.cfg]?
Password:
Writing configs/R1-2027-02-10.cfg !
7342 bytes copied in 1.204 secs (6098 bytes/sec)
```

SFTP works the same way:

```
R1# copy sftp://backup@10.10.60.5/images/cat9k_iosxe.17.15.02.SPA.bin flash:
Destination filename [cat9k_iosxe.17.15.02.SPA.bin]?
Password:
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
1342177280 bytes copied in 412.881 secs (3250771 bytes/sec)
```

You can set default client credentials so you do not have to put them in the URL each time:

```
R1(config)# ip sftp username backup
R1(config)# ip ssh source-interface Loopback0
```

Avoid embedding passwords in URLs (`scp://user:password@host/...`) because the command can end up in command history, accounting logs and archive files.

## The device as an SCP server

Sometimes it is easier to pull a file from your laptop into the device, or to let an automation server grab configurations. IOS XE can act as an SCP server. It needs AAA with exec authorization so the incoming session lands at privilege 15:

```
R1(config)# aaa new-model
R1(config)# aaa authentication login default local
R1(config)# aaa authorization exec default local
R1(config)# username netadmin privilege 15 algorithm-type scrypt secret S3cure!Pass
R1(config)# ip scp server enable
```

From a workstation:

```
$ scp cat9k_iosxe.17.15.02.SPA.bin netadmin@10.10.1.1:flash:/cat9k_iosxe.17.15.02.SPA.bin
$ scp netadmin@10.10.1.1:running-config ./R1-running.cfg
```

If the user lands at privilege 1, or exec authorization is missing, the transfer fails even though SSH logins work. A common error from the client side is that the connection is closed right after authentication.

## Backing up and restoring configurations

| Task | Command | Effect |
|---|---|---|
| Save running to NVRAM | `copy running-config startup-config` | Survives reload |
| Back up to server | `copy running-config scp://...` | Off-box copy |
| Restore to startup | `copy scp://... startup-config` | Replaces startup-config; takes effect at reload |
| Load into running | `copy scp://... running-config` | **Merges** with the current running config |
| Replace running | `configure replace scp://...` or `configure replace flash:file` | Makes running config match the file exactly |

The merge behaviour trips people up. Copying a file into `running-config` adds and overwrites the commands in the file, but it does not remove anything that exists only in the current running configuration. If you need the device to match the file exactly, use `configure replace`, which calculates and applies the differences (including removals).

The `archive` feature can automate backups, for example on every `write memory`:

```
R1(config)# archive
R1(config-archive)# path scp://backup@10.10.60.5/configs/$h-
R1(config-archive)# write-memory
```

## Upgrading software files

After copying a new image, verify it before you use it. A corrupted image can leave a device unbootable.

```
R1# verify /md5 flash:cat9k_iosxe.17.15.02.SPA.bin
....................................Done!
verify /md5 (flash:cat9k_iosxe.17.15.02.SPA.bin) = 4f2a9c0e5b7d18a3c6e1f09b2d7a4e61
```

Compare that hash (or a SHA-512 with `verify /sha512`) with the value published on the Cisco software download page. Check free space first with `dir flash:` or `show flash:`; copying a large image to a nearly full flash fails partway through.

Most current IOS XE platforms run in **install mode**, where the `.bin` file is expanded into packages and booted from `packages.conf`:

```
Switch# install add file flash:cat9k_iosxe.17.15.02.SPA.bin activate commit
```

Older platforms or devices in **bundle mode** boot the `.bin` file directly with a `boot system flash:<file>` statement, followed by saving the configuration and reloading. `show version` tells you which mode the device is running in and which image booted.

## Troubleshooting transfers

| Symptom | Likely cause |
|---|---|
| `%Error opening scp://... (Connection refused)` | No SSH or SCP service on the remote host, or ACL/firewall blocking TCP 22 |
| Authentication failure | Wrong user/password, or user lacks rights on the server path |
| Connection closed straight after login (device as SCP server) | `ip scp server enable` missing, or no `aaa authorization exec` / privilege 15 |
| Transfer times out | No route back from the server to the source address; set `ip ssh source-interface` to a reachable address |
| `%Error copying ... (No space left on device)` | Flash full; delete old images or run `install remove inactive` |
| Hash mismatch after copy | Corrupted transfer; copy again before attempting to boot |

## Exam tips

- SCP and SFTP both run over SSH on TCP 22, so they need a working SSH configuration (hostname, domain name, RSA key, SSH version 2).
- For the device to be an SCP server you need `ip scp server enable` plus AAA with exec authorization giving privilege 15.
- `copy <file> running-config` merges; it does not remove extra commands. `configure replace` makes the running configuration match the file.
- Always check an image hash with `verify /md5` or `verify /sha512` before setting it to boot.
- TFTP and FTP send data (and FTP credentials) in cleartext; choose SCP or SFTP when a question asks for secure transfer.
