Most breaches involve an account doing something it should not, whether a stolen password, a forgotten ex-employee login or an over-privileged service account. Identity and access management (IAM) is the set of processes and technologies that decide who someone is, what they can touch, and for how long.

## The account lifecycle

**Provisioning** creates an account and grants access when someone joins or changes roles. **Deprovisioning** removes or disables access when they leave or move. Both should be driven by an authoritative source, usually HR, and ideally automated.

Common problems:

- **Privilege creep**: a user changes jobs several times and keeps every old permission.
- **Orphaned accounts**: accounts with no current owner, such as a contractor who left. They are attractive to attackers because nobody notices their use.
- **Slow deprovisioning**: a terminated employee who can still reach email or cloud apps for days.

**Identity proofing** happens before an account is issued: verifying that the person is who they claim to be, for example by checking a government ID, confirming an employment record, or a video verification for remote hires. Weak proofing lets an attacker get a legitimate account issued to them, which is why help-desk reset processes are also a target.

## Permissions and least privilege

Assign the minimum access needed for the job (**least privilege**), preferably to groups or roles rather than individuals, so access is easy to review and remove. Every permission has implications: write access to a share also means the ability to encrypt or delete its contents if the account is compromised.

## Account types

| Type | Description | Key control |
|---|---|---|
| User | Standard day-to-day account | Least privilege, MFA |
| Privileged (global) | Admin rights across the domain or tenant | Separate from the user's normal account, MFA, PAM vaulting, heavy monitoring |
| Privileged (local) | Admin on a single machine | Unique random passwords per machine (for example, Windows LAPS) to stop lateral movement |
| Service | Used by applications or scheduled jobs, not humans | No interactive login, long random secrets or managed identities, rotation |
| Third-party | Vendors, contractors, partners | Time-limited, scoped, sponsored by an internal owner |
| Emergency access ("break glass") | Used only when normal admin paths fail | Credentials sealed or vaulted, use triggers alerts, reviewed after every use |

## Federation and single sign-on

**Single sign-on (SSO)** lets a user authenticate once and reach many applications. **Federation** extends trust across organizations: your company's identity provider vouches for you to a partner's or a SaaS vendor's application, so the vendor never stores your password.

| Technology | What it does | Notes |
|---|---|---|
| SAML | XML-based standard where an identity provider (IdP) sends a signed assertion about the user to a service provider (SP) | Common for enterprise web SSO to SaaS apps |
| OAuth | Authorization framework: lets an app get a token to act on your behalf with limited scope, without your password | Answers "what may this app do?", not "who is this user?". OpenID Connect adds an identity layer on top of OAuth 2.0 |
| LDAP | Protocol for querying and updating directory services such as Active Directory | TCP/UDP 389; LDAPS (LDAP over TLS) uses 636 |

A classic OAuth example is a printing website asking permission to read your photos from a cloud drive: you approve a limited scope, and the site gets a token, not your credentials.

## Multifactor authentication

MFA combines factors from different categories: something you know, something you have, something you are (plus context such as location). Two passwords is not MFA.

| Method | Category | Notes |
|---|---|---|
| Hard token | Have | Dedicated device such as a key fob or FIDO2 security key |
| Soft token | Have | Authenticator app on a phone generating codes or approving pushes |
| Biometrics | Are | Fingerprint, face; usually unlocks a local key rather than being sent to the server |
| OTP | Have (typically) | One-time codes, either time-based (TOTP) or counter-based (HOTP); SMS delivery is the weakest option because of SIM swapping |
| Backup codes | Have | Pre-generated single-use codes for when the main factor is lost; store them securely |

Push notifications can be abused through "MFA fatigue" (spamming approval requests); number matching helps. Phishing-resistant methods such as FIDO2 keys and passkeys are strongest.

## Access control models

| Model | How decisions are made | Example |
|---|---|---|
| Discretionary (DAC) | The owner of a resource decides who gets access | A user shares a file from their folder |
| Mandatory (MAC) | The system enforces labels (classification) and clearances; users cannot override | A Secret-cleared user cannot open Top Secret files |
| Role-based (RBAC) | Permissions attach to job roles; users get roles | Everyone in "Payroll" can run payroll reports |
| Rule-based | Administrator-defined rules apply to everyone | Firewall ACLs, "block logins from outside the country" |
| Time-based | Access only during set windows | Contractors can log in 8:00-18:00 on weekdays |
| Just-in-time (JIT) | Privileges are granted on request for a short time, then removed automatically | An admin elevates for 60 minutes to apply a patch |

Watch the naming: RBAC usually means role-based; rule-based is the one with system-wide rules.

## Access management and policy

Authentication proves identity; authorization decides what that identity may do. Policies come in two forms: **technical (logical)** controls enforced by systems, such as conditional access rules or account lockout settings, and **administrative (business)** policies written for people, such as an acceptable use policy or an approval process for admin rights.

**Access reviews** (recertification) periodically ask managers or resource owners to confirm each person's access is still needed. They catch privilege creep and orphaned accounts.

## Passwords and beyond

- **Length** matters more than complexity; a long passphrase beats a short string of symbols.
- **Complexity** rules help a little but encourage predictable patterns such as `Password1!`.
- **Reuse** is dangerous because breached passwords are tried everywhere (credential stuffing). Password history settings prevent reusing recent passwords.
- **Expiration** forces changes after a period. Current NIST guidance advises against routine forced changes, recommending changes when compromise is suspected instead; some organizations and regulations still require expiration.
- **Minimum age** stops users from changing their password repeatedly to cycle back to an old favourite.
- **Compromised credential monitoring** checks passwords against known breach lists and watches for company credentials appearing in dumps.
- **Account auditing** and **policy reports** confirm that settings are actually applied and show weak, stale or non-expiring accounts.

**Password managers** generate and store unique strong passwords. **Passwordless** authentication removes the password entirely, and a **passkey** is a FIDO2/WebAuthn credential: a key pair where the private key stays on the user's device and unlocks with a biometric or PIN. Because the key is bound to the real site, passkeys resist phishing.

## Exam tips

- Leaver still has access? The fix is deprovisioning tied to HR; recurring prevention is access reviews.
- SAML = XML assertions for SSO; OAuth = delegated authorization tokens; OpenID Connect = authentication on top of OAuth.
- MAC uses labels and clearances; DAC lets owners decide; RBAC follows job roles; rule-based applies global rules.
- JIT access and break-glass accounts both reduce standing privilege, but break-glass is for emergencies only and must be alerted on.
- SMS OTP is MFA but the weakest kind; passkeys and hardware keys are phishing-resistant.
