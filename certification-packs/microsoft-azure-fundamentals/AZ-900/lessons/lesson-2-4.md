Identity has become the main security boundary in the cloud. When users sign in from home, from phones, and from partner companies, the old idea of "inside the firewall is safe" no longer holds. This lesson covers the Azure identity services (Microsoft Entra ID and Microsoft Entra Domain Services), the ways users prove who they are, how outside users are brought in, how access is controlled with Conditional Access and Azure role-based access control (RBAC), and the security models and tools (Zero Trust, defense in depth, and Microsoft Defender for Cloud) that tie it together.

## Directory services: Microsoft Entra ID and Entra Domain Services

**Microsoft Entra ID** (formerly Azure Active Directory, or Azure AD) is Microsoft's cloud-based identity and access management service. It stores users, groups, and application registrations, and it authenticates sign-ins to Azure, Microsoft 365, and thousands of software-as-a-service (SaaS) applications. Microsoft operates it as a global service, so you do not manage servers, patching, or replication.

Key capabilities:

- **Authentication**: verifying identities, including self-service password reset, MFA, and smart lockout.
- **Application management**: single sign-on to cloud and on-premises apps, plus app registrations for your own software.
- **Device management**: registering and joining devices so that device state can be used in access decisions.
- **Identity protection**: detecting risky sign-ins, such as sign-ins from unusual locations or leaked credentials.

Many organizations still run on-premises Active Directory Domain Services (AD DS). **Microsoft Entra Connect** (or the lighter Entra Cloud Sync agent) synchronizes users and groups from AD DS to Entra ID so that people use one identity in both places.

Entra ID is not a drop-in replacement for AD DS. It uses modern web protocols (OAuth 2.0, OpenID Connect, SAML) rather than Kerberos, LDAP, and Group Policy. Older applications that need those classic protocols can use **Microsoft Entra Domain Services**, a managed domain service. It provides domain join, Group Policy, LDAP, and Kerberos/NTLM authentication without you deploying, patching, or monitoring domain controllers. Microsoft runs two domain controllers for the managed domain, and identities flow one way from Entra ID into it.

| Need | Service |
|---|---|
| Sign in to Microsoft 365, Azure portal, SaaS apps | Microsoft Entra ID |
| Lift-and-shift a legacy app that needs LDAP or Kerberos, without running DCs | Microsoft Entra Domain Services |
| Keep on-premises AD identities in sync with the cloud | Microsoft Entra Connect / Cloud Sync |

## Authentication methods

**Authentication** proves who someone is. **Authorization** decides what they can do afterward. Azure supports several approaches that improve both security and convenience.

- **Single sign-on (SSO)** lets a user sign in once and reach many applications without signing in again. Fewer passwords means fewer weak or reused passwords, and when someone leaves, disabling one identity removes access everywhere.
- **Multifactor authentication (MFA)** requires two or more different kinds of evidence: something you know (password or PIN), something you have (phone or security key), and something you are (fingerprint or face). A stolen password alone is no longer enough. **Microsoft Entra multifactor authentication** supports app notifications, one-time codes, and other methods.
- **Passwordless** methods remove the password entirely, replacing it with something you have plus something you are or know. Common options are:
  - **Windows Hello for Business**, which ties a biometric or PIN to a specific PC.
  - **Microsoft Authenticator app**, which turns a phone into a passwordless credential.
  - **FIDO2 security keys and passkeys**, which use public-key cryptography and resist phishing because the key is bound to the real site.

Passwordless sign-in is generally the most secure and the most convenient option, which is why Microsoft promotes it as the long-term goal.

## External identities

**Microsoft Entra External ID** covers people outside your organization. Two scenarios matter for AZ-900:

- **Business-to-business (B2B) collaboration**: partners, vendors, and contractors sign in with their own work account, social account, or one-time passcode, and appear as guest users in your directory. You control which apps they can use, but you do not manage their passwords.
- **Customer identity (CIAM)**: apps that serve consumers or business customers let those customers sign up and sign in with local accounts or social identities such as Google or Facebook. External ID in an external tenant is the current option; Azure AD B2C is the older product it succeeds for new customers.

There is also **B2B direct connect**, a mutual trust between two Entra organizations that is mainly used for Microsoft Teams shared channels.

## Microsoft Entra Conditional Access

**Conditional Access** is the policy engine in Entra ID that decides how a sign-in is allowed. It works as "if these signals, then this decision":

| Signals (if) | Decisions (then) |
|---|---|
| User or group membership | Allow access |
| Location or IP address | Require MFA |
| Device platform and compliance state | Require a compliant or hybrid-joined device |
| Application being accessed | Block access |
| Real-time sign-in risk | Require password change (for user risk) |

Example: "If a user signs in from outside the corporate network to the finance app, require MFA. If the sign-in comes from a country where the company does not operate, block it." Users on a trusted, compliant laptop in the office get a smoother experience. Conditional Access requires Microsoft Entra ID P1 or P2 licensing.

## Azure role-based access control (RBAC)

**Azure RBAC** controls what identities can do with Azure resources. A **role assignment** has three parts:

1. **Security principal**: who (a user, group, service principal, or managed identity).
2. **Role definition**: what actions are allowed (for example Owner, Contributor, Reader, or a custom role).
3. **Scope**: where (management group, subscription, resource group, or single resource).

Assignments are inherited downward. A Reader role assigned at a subscription lets the user read every resource group and resource in it. Permissions are additive, so if a user has Reader at the subscription and Contributor on one resource group, they can change resources in that resource group.

| Built-in role | Can do |
|---|---|
| Owner | Everything, including granting access to others |
| Contributor | Create and manage resources, but not grant access |
| Reader | View resources only |
| User Access Administrator | Manage access for others |

RBAC is enforced by Azure Resource Manager, so it applies whether the request comes from the portal, Azure CLI, PowerShell, or an API. Follow **least privilege**: grant the smallest role at the narrowest scope, and assign roles to groups rather than individuals.

Do not confuse Azure RBAC (access to Azure resources) with Entra roles such as Global Administrator (access to the directory itself).

## Zero Trust

**Zero Trust** is a security model that assumes no network location or device is trusted by default. Its three principles are:

- **Verify explicitly**: authenticate and authorize using every available signal (identity, location, device health, data sensitivity).
- **Use least privilege access**: give just-in-time and just-enough access.
- **Assume breach**: segment access, encrypt end to end, and use analytics to detect threats, as if an attacker is already inside.

Conditional Access, MFA, and RBAC are practical tools for putting Zero Trust into effect.

## Defense in depth

**Defense in depth** layers protections so that if one fails, the next still slows the attacker. Microsoft describes seven layers, from the outside in:

1. **Physical security**: datacenter buildings and hardware (Microsoft handles this).
2. **Identity and access**: SSO, MFA, Conditional Access, auditing sign-ins.
3. **Perimeter**: DDoS protection and perimeter firewalls.
4. **Network**: segmentation, network security groups, limiting inbound and outbound traffic.
5. **Compute**: securing VMs, patching, endpoint protection.
6. **Application**: secure code, keeping secrets out of code (for example in Azure Key Vault).
7. **Data**: encryption and access control on the information attackers ultimately want.

## Microsoft Defender for Cloud

**Microsoft Defender for Cloud** is a cloud-native application protection platform (CNAPP). It helps in three ways:

- **Cloud security posture management (CSPM)**: continuously assesses resources against security benchmarks, shows a **secure score**, and gives recommendations such as "enable MFA on accounts with owner permissions." Foundational CSPM is free.
- **Cloud workload protection**: paid Defender plans (for servers, storage, databases, containers, and more) detect threats and raise security alerts.
- **DevOps security**: scans code repositories and pipelines for misconfigurations and exposed secrets.

Defender for Cloud covers Azure, other clouds (AWS and Google Cloud through connectors), and on-premises machines (usually through Azure Arc), which makes it a hybrid and multicloud tool rather than an Azure-only one.

## Exam tips

- Entra ID uses modern protocols; if a scenario needs LDAP, Kerberos, or Group Policy without managing domain controllers, the answer is Microsoft Entra Domain Services.
- MFA means different types of factors. A password plus a security question is still one factor type (something you know).
- Conditional Access acts at sign-in using signals; Azure RBAC decides what you can do with resources after sign-in.
- RBAC permissions inherit downward and are additive. The scopes are management group, subscription, resource group, and resource.
- Zero Trust's three principles are verify explicitly, use least privilege, and assume breach. Do not mix them up with the defense-in-depth layers.
- Defender for Cloud gives the secure score and protects hybrid and multicloud workloads, not only Azure.
