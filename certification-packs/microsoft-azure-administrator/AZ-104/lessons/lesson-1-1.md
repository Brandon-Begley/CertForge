Every Azure deployment starts with identities. Before anyone can be given a role on a subscription or a file share, they need an account in Microsoft Entra ID (the service formerly called Azure Active Directory). As an Azure administrator you create and maintain those users and groups, assign product licenses, invite people from outside the organization, and let users fix their own forgotten passwords. This lesson walks through each of those tasks in the portal, the Azure CLI, and Microsoft Graph PowerShell.

## Tenants, users, and where they come from

A **tenant** is a dedicated instance of Microsoft Entra ID that belongs to one organization. Every Azure subscription trusts exactly one tenant for sign-in. Users in a tenant arrive in one of three ways:

| Source | How it gets there | Where you edit it |
|---|---|---|
| **Cloud-only user** | Created in the Entra admin center, the Azure portal, CLI, PowerShell, or a bulk CSV upload | Entra ID |
| **Synchronized user** | Copied from on-premises Active Directory by Microsoft Entra Connect Sync or Cloud Sync | On-premises AD (most attributes are read-only in the cloud) |
| **Guest (B2B) user** | Invited from another organization or a personal account | Their home directory owns the credentials; you manage the guest object |

The **user principal name (UPN)** is the sign-in name, for example `dana@contoso.com`. The domain part must be a verified domain in the tenant or the default `*.onmicrosoft.com` domain.

## Creating users

In the portal: **Microsoft Entra ID > Users > New user > Create new user**. You supply the UPN, display name, and an initial password (auto-generated or typed), and you can fill in properties such as job title, department, and usage location on the same page.

Azure CLI:

```bash
az ad user create \
  --display-name "Dana Ortiz" \
  --user-principal-name dana@contoso.com \
  --password 'TempP@ss-2026!' \
  --force-change-password-next-sign-in true
```

Microsoft Graph PowerShell (the AzureAD and MSOnline modules are retired; use `Microsoft.Graph`):

```powershell
Connect-MgGraph -Scopes "User.ReadWrite.All"
$pw = @{ Password = 'TempP@ss-2026!'; ForceChangePasswordNextSignIn = $true }
New-MgUser -DisplayName "Dana Ortiz" -UserPrincipalName "dana@contoso.com" `
  -MailNickname "dana" -AccountEnabled -PasswordProfile $pw -UsageLocation "US"
```

For many users at once, use **Users > Bulk operations > Bulk create**, download the CSV template, fill it in, and upload it. Bulk invite and bulk delete work the same way.

Deleted users go to **Deleted users** and can be restored for 30 days, after which they are permanently removed.

## Creating groups

Groups make access manageable: you assign roles, licenses, and app access to a group instead of to individuals.

**Group types**

- **Security group**: used for access to resources, Azure RBAC role assignments, and licensing.
- **Microsoft 365 group**: adds a shared mailbox, calendar, SharePoint site, and Teams capability. Membership is users only.

**Membership types**

| Membership type | How members are added | Notes |
|---|---|---|
| **Assigned** | Owners or admins add members manually | Works with any license level |
| **Dynamic user** | A rule evaluates user attributes | Requires Microsoft Entra ID P1; you cannot add members by hand |
| **Dynamic device** | A rule evaluates device attributes | Security groups only; requires P1 |

A dynamic rule looks like this:

```text
(user.department -eq "Finance") and (user.country -eq "Canada")
```

When a user's department changes, Entra ID adds or removes them automatically. That is the main reason to use dynamic membership: no one has to remember to update the group.

CLI example for an assigned security group and a member:

```bash
az ad group create --display-name "SG-Finance-Readers" --mail-nickname "sg-finance-readers"
az ad group member add --group "SG-Finance-Readers" \
  --member-id $(az ad user show --id dana@contoso.com --query id -o tsv)
```

A group can also be marked **role-assignable** at creation time (the "Microsoft Entra roles can be assigned to the group" toggle). That setting cannot be changed later, and such groups cannot have dynamic membership.

## Managing user and group properties

User properties fall into a few buckets: identity (name, UPN), job information (title, department, manager, employee ID), contact information, and settings such as **account enabled** and **usage location**. Edit them on the user's **Properties** page, or with `az ad user update` or `Update-MgUser`.

Things that commonly come up:

- **Block sign-in** by setting account enabled to No. The account and its group memberships remain; this is the usual first step when someone leaves.
- **Revoke sessions** forces refresh tokens to be invalidated so the user must sign in again.
- **Synchronized users**: attributes sourced from on-premises AD must be changed on-premises; the cloud copy is overwritten at the next sync.
- **Group owners** can manage membership without being administrators. Assigning a team lead as owner reduces help-desk tickets.
- **Group properties** include name, description, membership type, and expiration policy (for Microsoft 365 groups). Changing a group from assigned to dynamic removes manually added members that do not match the rule.

Administrative units let you scope admin rights. For example, a regional help-desk admin can reset passwords only for users in the "Europe" administrative unit.

## Managing licenses

Many Entra and Microsoft 365 features are licensed per user: Entra ID P1 and P2, Microsoft 365 E3/E5, and so on. Two rules matter most:

1. **Usage location must be set** before a license can be assigned directly, because availability differs by country. With group-based licensing, a user who has no usage location inherits the tenant's location, so set it explicitly for users based in other countries.
2. Licenses can be assigned **directly to a user** or **to a group** (group-based licensing).

**Group-based licensing** assigns the license to every member of a group and removes it when they leave the group. It requires a P1 (or a plan that includes it, such as Microsoft 365 E3). Combined with a dynamic group, a new hire gets the right licenses the moment HR fills in their department. You can disable individual service plans inside a license, for example assigning Microsoft 365 E3 but turning off one app.

Things to know:

- Group-based licensing does not flow through **nested** groups; only direct members of the licensed group receive it.
- If the tenant runs out of licenses, assignment fails for the remaining users and the group shows an error state. Check **Licenses > All products** or the group's **Licenses** blade for errors.
- A user can hold the same license both directly and through a group; removing one path leaves the other in place.

In the portal: **Microsoft Entra ID > Licenses > All products**, select a product, then **Assign**, or open a group and choose **Licenses > Assignments**.

## Managing external users (B2B collaboration)

**Microsoft Entra B2B collaboration** lets you invite people who sign in with their own organization's account, a Microsoft account, or a one-time passcode sent by email. The invited person appears in your tenant with **User type = Guest**. Their password and MFA live in their home tenant; you control what they can access.

Inviting a guest:

- Portal: **Users > New user > Invite external user**, enter the email and an optional message.
- PowerShell: `New-MgInvitation -InvitedUserEmailAddress partner@fabrikam.com -InviteRedirectUrl "https://myapps.microsoft.com" -SendInvitationMessage`.

Once redeemed, the guest can be added to groups and given Azure roles like any other user.

**External collaboration settings** (under **External Identities**) control the guardrails:

| Setting | What it controls |
|---|---|
| Guest user access restrictions | How much of the directory guests can see (same as members, limited, or most restricted) |
| Guest invite restrictions | Who can invite: anyone, members and specific admin roles, only the Guest Inviter role and admins, or no one |
| Collaboration restrictions | Allow invitations only to listed domains, or block listed domains |

**Cross-tenant access settings** go further and control inbound and outbound B2B with specific partner tenants, including whether to trust their MFA and device compliance claims. B2B direct connect (used by Teams shared channels) is also configured there.

Guest accounts should be reviewed. **Access reviews** (Entra ID Governance or P2) can ask group owners or guests themselves to confirm continued need, and remove those who do not respond.

## Self-service password reset (SSPR)

SSPR lets users reset a forgotten password or unlock their account without calling the help desk. Configure it at **Microsoft Entra ID > Password reset**.

Key settings:

| Setting | Options |
|---|---|
| **Self service password reset enabled** | None, Selected (one group), All |
| **Number of methods required to reset** | 1 or 2 |
| **Methods available** | Microsoft Authenticator notification or code, email, mobile phone (SMS or call), office phone, security questions. Since September 30, 2025 these methods are enabled in the **Authentication methods policy**, not in the legacy SSPR settings |
| **Registration** | Require users to register when signing in; number of days before re-confirming |
| **Notifications** | Notify users on reset; notify all admins when another admin resets |
| **On-premises integration** | Password writeback through Entra Connect Sync or Cloud Sync |

Microsoft now manages most authentication methods centrally in the **Authentication methods policy**, and users register SSPR and MFA methods together in one combined registration experience. The Password reset blade still controls who is in scope, how many methods are needed, and registration and notification behavior.

Points that cause confusion:

- **Testing with a pilot group**: set scope to **Selected** and choose a group. You can select only one group, so nest pilot users into it if needed.
- **Administrators** always have SSPR enabled with a stronger two-method policy, regardless of your settings, and they cannot use security questions.
- **Hybrid users** need **password writeback** so the new password is written to on-premises AD. Writeback requires Entra ID P1.
- **Licensing**: SSPR for cloud users is included with Entra ID P1 and with Microsoft 365 business plans that include it; password change (knowing the old password) is available to everyone.

## Exam tips

- If a direct license assignment fails with no obvious cause, check that **usage location** is set on the user.
- Dynamic membership needs Entra ID **P1**, and you cannot manually add members to a dynamic group.
- Group-based licensing ignores **nested** group members; only direct members are licensed.
- SSPR scope **Selected** accepts exactly one group; admins are always covered by their own stricter policy.
- Guests are controlled by **external collaboration settings** (who can invite, which domains) and **cross-tenant access settings** (per-partner trust).
- Synchronized users' attributes are edited **on-premises**, not in the portal.
