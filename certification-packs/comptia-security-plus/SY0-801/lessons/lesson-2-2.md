Knowing who is likely to attack you, and why, shapes which defenses you buy and which alerts you take seriously. A small retailer, a defense contractor, and a city water utility face very different adversaries, and a control that stops a bored teenager may barely slow down a foreign intelligence service.

## Describing a threat actor

Three attributes are used to compare actors:

| Attribute | Question it answers |
|---|---|
| **Internal or external** | Does the actor already have legitimate access (employee, contractor) or are they outside the organization? |
| **Resources and funding** | How much money, staff, time, and infrastructure can they devote? |
| **Sophistication and capability** | Can they only run existing tools, or can they write custom malware, find new vulnerabilities, and stay hidden for months? |

Internal actors are dangerous because they start inside the trust boundary and know where valuable data lives. External actors must first gain access, but they may have far more resources.

## Common threat actors

### Nation-state (state-sponsored)

Groups working for or supported by a government. They typically have the deepest resources and highest sophistication, can develop or buy zero-day exploits, and are patient. Their campaigns are often called **advanced persistent threats (APTs)** because they establish long-term, stealthy access. Motivations include espionage, gaining political or military advantage, stealing intellectual property, and preparing to disrupt critical infrastructure. Some also run financially motivated operations.

### Organized crime (crime syndicates)

Professional criminal groups run like businesses, with specialists for malware development, initial access, negotiation, and money laundering. They are well funded and often highly capable. Their main goal is **financial**: ransomware, extortion, banking fraud, business email compromise, and selling stolen data. Some offer their tools to others as a service, such as ransomware-as-a-service.

### Hacktivists

Attackers driven by a **cause**: political, social, religious, or environmental. Common tactics are website defacement, denial-of-service attacks, and leaking documents to embarrass a target. Skill and resources vary widely, from loose online collectives to capable groups.

### Insider threats

Current or former employees, contractors, or partners who misuse legitimate access. A malicious insider might steal customer lists before joining a competitor, or sabotage systems after being disciplined. Motivations include **revenge**, **financial** gain, and sometimes recruitment by a competitor or foreign state. Insiders are hard to detect because their activity often looks like normal work. Useful controls include least privilege, separation of duties, user behavior monitoring, data loss prevention, and prompt offboarding.

### Accidental or unintentional insiders

Not every insider incident is malicious. A user who emails a spreadsheet to the wrong address, an administrator who leaves a storage bucket public, or an employee who falls for a phishing message causes real harm without intent. Training, safe defaults, and guardrails such as DLP and configuration scanning address this group.

### Unskilled attackers

Individuals with limited ability who rely on tools and exploits written by others, sometimes called script kiddies. They have few resources and little capability, but they are numerous and will scan the whole internet for easy targets. Basic hygiene (patching, strong authentication, no exposed default services) defeats most of their attempts. Motivations are often **notoriety**, curiosity, or thrill-seeking.

### Competitors

Rival organizations that may try to obtain trade secrets, bid information, customer lists, or product designs, or to damage a rival's reputation or operations. This is a form of corporate espionage. Methods may include recruiting insiders or hiring outside attackers.

### Terrorists

Groups seeking to cause fear and disruption in pursuit of ideological or political goals. In cyberspace this could mean targeting critical infrastructure, spreading propaganda, or attacks intended to cause public panic. Their technical capability varies.

## Motivations

| Motivation | Description | Commonly associated actors |
|---|---|---|
| **Financial** | Making money through theft, fraud, ransom, or selling data or access | Organized crime, some insiders |
| **Extortion** | Forcing payment by threatening to leak data or keep systems locked | Organized crime (ransomware) |
| **Espionage** | Secretly gathering sensitive government, military, or business information | Nation-states, competitors |
| **Intellectual property theft** | Stealing designs, source code, formulas, research | Nation-states, competitors, insiders |
| **Influence** | Shaping opinions, elections, or decisions, often through disinformation | Nation-states, hacktivists |
| **Political** | Advancing a political agenda or harming a political opponent | Nation-states, hacktivists |
| **Ideological** | Acting on beliefs about how the world should be | Hacktivists, terrorists |
| **Fear and chaos** | Disruption for its own sake or to frighten the public | Terrorists, some nation-states |
| **Revenge** | Retaliation for a real or perceived wrong | Disgruntled insiders and former employees |
| **Notoriety** | Gaining fame or bragging rights | Unskilled attackers, some hacktivists |
| **General curiosity** | Exploring systems to see what is possible | Unskilled attackers, hobbyists |
| **Ethical** | Exposing wrongdoing or reporting flaws to improve security | Hacktivists or researchers who believe they are serving the public good |

Ethical motivation covers people such as researchers who probe systems to report flaws responsibly. Testing without permission can still be illegal, even with good intentions, which is why authorized penetration tests and bug bounty programs exist.

Motivations overlap. A nation-state group may steal intellectual property (espionage) and also deploy ransomware to fund operations (financial). A disgruntled insider may sell data to a competitor (revenge and financial).

## Applying this in scenarios

Clues in a question usually point to the actor:

- Long-term, stealthy access to a defense contractor with custom malware: **nation-state / APT**.
- Files encrypted and a ransom note demanding cryptocurrency: **organized crime**, financial or extortion motive.
- A website defaced with a protest message after a controversial company decision: **hacktivist**, ideological or political motive.
- An employee who was passed over for promotion deletes project files: **malicious insider**, revenge motive.
- Many failed logins from a widely shared exploit kit with no follow-up: **unskilled attacker**.
- A new hire uploads a rival firm's design files they brought from a previous job: **competitor**-related IP theft (and potentially an insider at the original firm).

## Exam tips

- Nation-states have the most resources and sophistication and are most closely linked to APTs.
- Organized crime is primarily about money; ransomware is the classic example.
- Hacktivists are driven by causes; defacement and DDoS are common tactics.
- Insiders can be malicious or accidental; both are internal actors.
- Unskilled attackers use others' tools and are stopped by basic hygiene.
- Read for clues about funding, patience, and goals to identify the actor.
