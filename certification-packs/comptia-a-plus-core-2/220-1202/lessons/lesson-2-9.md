Deleting files or formatting a drive does not make data disappear, and many data breaches trace back to old computers, copiers, and drives that left an organization with readable data on them. Choosing the right destruction or sanitization method depends on the media type, whether the hardware will be reused, and what laws or contracts apply.

## Why deletion is not enough

When you delete a file, the file system usually just marks the space as available. The data stays on the disk until something overwrites it, and free recovery tools can often bring it back. A quick format behaves similarly: it rebuilds the file system structures but leaves the old data in place. Real sanitization either overwrites or cryptographically destroys the data, or physically destroys the media.

A widely used framework, NIST SP 800-88, groups methods into three levels:

| Level | Meaning | Example |
|---|---|---|
| Clear | Protects against simple, non-invasive recovery | Overwriting all user-addressable space |
| Purge | Protects against laboratory recovery techniques | Firmware secure erase or cryptographic erase; degaussing magnetic media |
| Destroy | Media can no longer be used at all | Shredding, disintegrating, incinerating |

## Physical destruction

Physical destruction is the choice when the drive will not be reused and the data is sensitive, or when a drive is failed and cannot be wiped.

| Method | How it works | Notes |
|---|---|---|
| Drilling | Holes driven through the platters or memory chips | Cheap and quick to do in-house; fragments of a platter may still hold data, so it is less thorough than shredding |
| Shredding | Industrial shredder cuts the drive into small pieces | Thorough; works on HDDs, SSDs, phones, and tapes if particle size is small enough for flash chips |
| Degaussing | A strong magnetic field scrambles magnetic domains | Works only on magnetic media (HDDs, tapes). Does nothing to SSDs or flash. An HDD is usually unusable afterward because its factory servo information is erased too |
| Incineration | Media burned at high temperature | Complete destruction; usually performed by specialized facilities that can handle the emissions |

Other physical options include crushing or bending drives with a press. For flash storage, the memory chips themselves must be destroyed, because data lives on the chips, not in a spinning platter.

## Recycling or repurposing

When hardware will be reused inside the organization, donated, sold, or returned at the end of a lease, the drive must be sanitized without destroying it.

### Erasing/wiping

Wiping software overwrites every addressable sector, typically with zeros or random data. One full overwrite pass is generally considered sufficient for modern hard drives; older multi-pass schemes add time without meaningful benefit on current HDDs.

SSDs need a different approach. Because of wear leveling and spare capacity hidden from the operating system, overwriting from the OS may miss some cells. Use the drive's built-in **secure erase** or **sanitize** command, usually through the manufacturer's utility or firmware setup, or a **cryptographic erase**, which destroys the encryption key on a self-encrypting drive so the stored data becomes unreadable.

### Low-level formatting

Historically, a low-level format laid down the physical tracks and sectors on a drive. Modern drives receive this at the factory, and users cannot redo it. Tools sold as "low-level format" utilities today actually perform a zero-fill overwrite of the whole drive, which does wipe the data. On an exam, treat low-level formatting as a method that removes data far more thoroughly than a standard format.

### Standard formatting

A standard format creates a new, empty file system. A **quick format** only rewrites the file system structures, so data is easily recovered. In Windows Vista and later, a **full format** of a volume also writes zeros over the volume's sectors, which is better, but it covers only that partition rather than the whole disk, and it is not a substitute for a proper sanitization tool on SSDs. Standard formatting alone is appropriate only for reusing a drive internally where the data is not sensitive.

### Choosing a method

| Situation | Reasonable choice |
|---|---|
| Laptop reassigned to another employee in the same department | Wipe and reimage |
| HDDs from retired servers being donated to a school | Full overwrite with verification, documented |
| SSDs from executives' laptops being sold | Manufacturer secure erase or crypto erase, verified, or destroy |
| Failed drive containing medical records | Physical destruction (it cannot be wiped) |
| Backup tapes at end of retention | Degauss or shred |

## Outsourcing destruction

Many organizations hire a **third-party vendor** to handle large volumes. Vendors may shred on-site in a truck or collect media for off-site processing. Points to check:

- **Chain of custody**: documentation of who handled each device and when, from pickup to destruction.
- **Certificate of destruction or recycling**: a signed record listing serial numbers or asset tags, the method used, and the date. It is the organization's proof that the data was handled properly if an auditor or regulator asks.
- Vendor credentials and contract terms, including liability if data is later found.

Even when destruction is outsourced, the organization remains responsible for the data, so it should keep its own inventory of what was handed over and match it against the certificate.

## Regulatory and environmental requirements

- **Data regulations and contracts** can dictate how sensitive data must be disposed of and how long records must be kept first. Healthcare, financial, payment card, and privacy laws commonly include such requirements. Data retention policies also decide when disposal is allowed; destroying records that are under a legal hold can be a serious problem.
- **Environmental rules** govern electronic waste. Computers, batteries, CRT monitors, and printer components contain materials such as lead and mercury that must not go into ordinary trash. Use certified e-waste recyclers and follow local regulations, which differ by location.

Sanitize first, then recycle: a recycler is not automatically a data-destruction provider unless the contract says so.

## Exam tips

- Degaussing works only on magnetic media. It does not erase SSDs, flash drives, or optical discs.
- A quick format leaves data recoverable; overwriting or secure erase is needed before reuse outside the organization.
- For SSDs, use the drive's secure erase/sanitize feature or crypto erase rather than a traditional overwrite tool.
- Use physical destruction when a drive is failed, or when the data is sensitive and the drive will not be reused.
- A certificate of destruction is the proof of disposal from a third-party vendor; keep it with your asset records.
- Drilling is quick but less thorough than shredding or incineration.
