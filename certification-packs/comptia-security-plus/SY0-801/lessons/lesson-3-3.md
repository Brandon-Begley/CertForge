Every security control ultimately exists to protect information. To choose the right control you need to know what kind of data you hold, where it is right now, how sensitive it is, who is accountable for it, and which laws apply to it.

## Structured and unstructured data

**Structured data** fits a predefined model: rows and columns in a database, fields in a CRM, entries in a spreadsheet with consistent headings. It is easy to query, which also makes it easy to find sensitive fields and protect them precisely (for example, encrypting or masking one column).

**Unstructured data** has no fixed schema: email bodies, chat messages, PDFs, scanned images, recordings, and documents on file shares. Most of an organization's data is usually unstructured, and it is harder to protect because sensitive details can be anywhere inside it. Discovery tools and DLP content inspection exist largely to deal with unstructured data.

## Data states

| State | Where it is | Typical protections |
|---|---|---|
| At rest | Stored on disk, in a database, on backup media, in cloud object storage | Full-disk or volume encryption, database or file encryption, access controls, permissions |
| In transit | Moving across a network | TLS, IPsec or other VPNs, SSH; avoid clear-text protocols |
| In use | Loaded in memory and being processed by an application or CPU | Access controls, memory protections, trusted execution environments or secure enclaves |

Data in use is the hardest state to protect because the application must see the plaintext to work on it. That is why attackers target memory (for example, scraping credentials or card numbers from RAM) and why hardware-based secure enclaves exist.

## Classification

Classification labels tell people and tools how carefully to handle something. Commercial and government schemes use different words:

| Label | Common meaning |
|---|---|
| Public | Approved for anyone; disclosure causes no harm (press releases, published prices) |
| Sensitive | Should be limited; disclosure could cause some harm (internal reports, some personal data) |
| Confidential | Restricted to those with a business need; disclosure causes real damage |
| Restricted | Tightly limited, often by name or role; frequently used as the highest commercial tier |
| Critical | Essential to operations; the emphasis is often on availability and integrity as much as secrecy |
| Secret | Government label; unauthorized disclosure could cause serious damage to national security |
| Top secret | Highest common government label; disclosure could cause exceptionally grave damage |

Exact definitions vary by organization, so learn the idea: higher labels mean fewer people, stronger controls, and stricter handling. The data owner decides the label.

## Methods used to secure data

| Method | What it does | Reversible? | Example |
|---|---|---|---|
| Encryption | Transforms data with an algorithm and key | Yes, with the key | Encrypting a laptop drive |
| Hashing | Produces a fixed-length digest; used to verify integrity or store passwords | No (one-way) | Storing salted password hashes |
| Tokenization | Replaces a value with a random token; the real value lives in a protected vault | Only through the vault | Payment systems storing a token instead of a card number |
| Masking | Hides part of a value when displayed or copied | Usually not for the viewer | Showing only the last four digits of an account |
| Obfuscation | Makes data or code hard to understand without truly securing it | Often yes, with effort | Minified or scrambled scripts |
| Deidentification | Removes or alters identifiers so records cannot easily be linked to a person | Ideally no | Research datasets with names and IDs removed |
| Data transpose | Rearranges data (for example swapping rows and columns or reordering fields) so it is not in its expected layout | Yes, if you know the scheme | Reordering fields before sharing a dataset |
| Filtering | Removes or blocks sensitive content before it is stored, shown, or sent | N/A | Stripping card numbers from logs |

The key distinctions: encryption is reversible with a key, hashing is not reversible at all, and tokenization has no mathematical relationship between the token and the original value, so a stolen token is useless without the vault. Masking and obfuscation lower exposure but are weaker than encryption.

## Data protection roles

| Role | Responsibility |
|---|---|
| Data owner | Senior person accountable for the data; sets classification and approves access |
| Data controller | Organization that decides why and how personal data is processed (a privacy-law term) |
| Data processor / subprocessor | Processes data on the controller's behalf; a subprocessor is a further third party the processor uses |
| Data custodian | Implements the technical controls: backups, encryption, permissions |
| Data steward | Looks after data quality, metadata, labeling, and correct use |
| Data operator | Uses or runs systems that handle the data day to day under the rules set by others |

A useful memory hook: the owner decides, the custodian protects, the steward keeps it accurate and properly labeled.

## Data handling

- **Endpoints**: laptops and phones are where data gets copied, printed, and uploaded, so endpoint DLP, encryption, and device management matter.
- **Marking and labeling**: visible markings (headers, watermarks) tell people the classification; metadata labels let DLP and email tools enforce rules automatically.
- **Geofencing**: restricting access or actions based on a device's physical location, such as blocking sign-ins to a sensitive app from outside approved countries.
- **Data location and placement**: where data is physically stored and processed matters for legal jurisdiction. Data sovereignty means data is subject to the laws of the country where it resides, so organizations often pin storage to specific cloud regions.

## Data management life cycle

1. **Creation**: data is generated or collected; classify it as early as possible.
2. **Management**: storing, maintaining, and controlling access.
3. **Distribution**: sharing internally or externally under the right controls.
4. **Retention**: keeping data only as long as legal, regulatory, or business needs require.
5. **Disposal**: secure destruction once retention ends, with proof that it happened.

Keeping data longer than needed increases breach impact and legal discovery exposure, so retention schedules cut both ways.

## Data compliance

Different kinds of data attract different obligations:

- **Health data**: in the US, HIPAA governs protected health information held by covered entities and their business associates.
- **Personal information**: privacy laws such as the EU's GDPR give individuals rights over their data and impose duties on controllers and processors.
- **Financial data**: PCI DSS is an industry standard for organizations that handle payment card data; financial regulators add their own rules.
- **Child or minor data**: many jurisdictions require extra consent and protection; in the US, COPPA covers online collection from children under 13.
- **Intellectual property**: trade secrets, source code, and designs need protection to keep their legal and competitive value.
- **Legal data**: contracts, privileged communications, and material under legal hold must be preserved and kept confidential.
- **Standards**: frameworks such as ISO/IEC 27001 provide a structured way to show these obligations are being met.

## Exam tips

- Hashing is one-way; encryption is two-way. If a question says the original value must be recoverable by authorized systems, hashing is wrong.
- Tokenization is the classic answer for removing card numbers from systems while still being able to process payments.
- Masking changes what is displayed; it does not protect the stored value.
- Owner sets classification and access; custodian implements controls. Do not mix them up.
- Data sovereignty is about the laws of the place where data is stored, not who owns it.
- Data in use is the state protected by secure enclaves and memory protections, not by disk encryption.
