# AZ-104 check report (2026-12-19)

Scope: c1, c2, c3: 15 lessons, 90 questions, 150 flashcards, 6 drills. I checked all of them. All three items.json files still parse, and no ids were changed.

## Changes

### c1
| File / id | Problem | Fix | Source |
|---|---|---|---|
| items q-1.1-01 (explanation and stem) | The explanation said users with no usage location cannot get licenses through group-based licensing. Those users actually inherit the tenant's location. | The stem now says "directly". The explanation now separates direct assignment from group-based assignment. | https://learn.microsoft.com/en-us/microsoft-365/admin/manage/manage-group-licenses |
| items fc-1.1-01; lesson-1-1 (licensing rule, exam tip) | Same group-licensing error. | Reworded both. | same |
| lesson-1-1 SSPR table | Methods were shown as an SSPR setting. Since 2025-09-30, methods can be managed only in the Authentication methods policy. | Added a note to the table row. "Selected" with one group is confirmed correct. | https://learn.microsoft.com/en-us/entra/identity/authentication/tutorial-enable-sspr |
| lesson-1-3 `az policy assignment create` | `--policy "Require a tag on resources"` passes the display name. The CLI takes only the name or resource ID, so the command would fail. | Added a lookup of the definition name from its display name. | https://learn.microsoft.com/en-us/cli/azure/policy/assignment |
| lesson-1-3 resource move; fc-1.3-07 | The flashcard front asks about RBAC, but the back never answered it. | Added that role assignments made directly on the moved resource are not moved and must be re-created. | learn.microsoft.com move-resource-group-and-subscription (from knowledge; not re-fetched) |
| lesson-2-1 Azure Files identity table; fc-2.1-09 | Entra Kerberos was described as hybrid-only. Cloud-only identities are now supported in Azure Public. | Updated both. | https://learn.microsoft.com/en-us/azure/storage/files/storage-files-identity-auth-hybrid-identities-enable |
| lesson-2-2 default access tier; fc-2.2-08 | The lesson said the default tier could only be Hot or Cool. Cold can also be the account default. | Changed to Hot, Cool or Cold, with Archive set per blob only. | https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview |
| lesson-2-2 object replication CLI note | "The CLI then applies the returned policy to the source" implied that step happens automatically. | Now says you create the policy on the source yourself, with the destination's policy and rule IDs. | https://learn.microsoft.com/en-us/azure/storage/blobs/object-replication-overview |
| lesson-2-2 infrastructure encryption; fc-2.2-07; q-2.2-04 choice d explanation | The writers flagged encryption scopes as a possible distractor. A scope can require infrastructure encryption when it is created, even if the account has none. | Added that nuance to all three. The q-2.2-04 key is still d: no choice offers a scope, and a scope would not cover the existing data. | https://learn.microsoft.com/en-us/azure/storage/common/infrastructure-encryption-enable (search result) |
| drill-az104-cmk-setup | The sequence was ambiguous: "create key" and "enable identity" could go in either order. | Merged the identity step into the grant step and added a note that the identity must already exist. The order is now unique. | learn (CMK configure) |

### c2
| File / id | Problem | Fix | Source |
|---|---|---|---|
| lesson-3-2 encryption at host steps; drill-az104-encryption-at-host | `az provider register` / "Re-register the Microsoft.Compute provider" is not a documented step. | Replaced with checking that the feature state is Registered (`az feature show`). Feature registration is still required, as the writers flagged. | https://learn.microsoft.com/en-us/azure/virtual-machines/disks-enable-host-based-encryption-portal |
| lesson-3-2 ADE paragraph; q-3.2-03 choice c explanation | The retirement date was missing. The restriction is stronger than "not used together". | Added the ADE retirement date (2028-09-15). Encryption at host cannot be enabled on a VM that has ever had ADE. | same; ADE overview / migrate pages (search) |
| q-3.3-03 choice a | `az container update` does not exist in Azure CLI. | Rewrote the distractor as "redeploy in place with `az container create --cpu 2`", which is rejected for CPU. The key is still c. | ACI update docs (knowledge) |
| q-3.4-06 item f and explanation | The order was ambiguous: an imported certificate can come before the hostname is added. | Changed item f to "free App Service managed certificate", which requires the hostname first. | App Service managed cert docs (knowledge) |
| lesson-3-4 backup section; fc-3.4-06 | Automatic backups on Basic and above is correct (hourly, 30 days). However, "custom backups can include a linked database" is out of date: the option was removed for new configurations in Nov 2025 and Apr 2026, and ends 3/31/2028. | Updated both, and added that Basic tier backs up the production slot only. | https://learn.microsoft.com/en-us/azure/app-service/manage-backup |
| lesson-3-3 Container Apps sizing | 4 vCPU / 8 GiB applies only in workload-profiles environments. Consumption-only environments are capped at 2 vCPU / 4 GiB. | Added the cap. | https://learn.microsoft.com/en-us/azure/container-apps/containers |
| lesson-2-3 identity-based access bullet | Same Entra Kerberos cloud-only update as c1. | Updated. | see c1 |

### c3
| File / id | Problem | Fix | Source |
|---|---|---|---|
| lesson-4-1 default outbound access | "Newly created VNets default to private subnets" was imprecise. It applies to the portal and to Microsoft.Network API versions released after 2026-03-31. Existing VNets and deployments pinned to older API versions are unchanged. | Reworded. | https://learn.microsoft.com/en-us/azure/virtual-network/ip-services/default-outbound-access |
| lesson-4-3 Bicep LB rule fragment | Comma-separated properties inside a multi-line object are not valid Bicep. | Put each property on its own line. | Bicep syntax |

## Flag items verified with no change needed
- Account redundancy after an unplanned failover is LRS for both GRS and GZRS; planned failover keeps geo-redundancy. The lesson was already correct (storage-disaster-recovery-guidance).
- Object replication: hierarchical namespace is not supported, and Archive-tier blobs fail to replicate. q-2.2-02 and the lesson were correct.
- Bastion: AzureBastionSubnet must be /26 or larger for every SKU except Developer. Basic has 2 fixed instances. Custom ports and shareable links need Standard or higher; session recording needs Premium. Developer is free, uses a shared pool, needs no subnet, and is available in limited regions (bastion configuration-settings, quickstart).
- The Disk Backup roles (Disk Backup Reader, Disk Snapshot Contributor) and the Backup report tables (CoreAzureBackup, AddonAzureBackupJobs/Policy/Storage) match what I know of the docs; I did not re-fetch them.
- Enhanced VM backup policy: required for Trusted Launch, supports multiple backups per day, and keeps instant-restore snapshots up to 30 days. Consistent with the docs as I know them; not re-fetched.
- `az storage account keys renew --key key1` is valid (the CLI accepts key1, key2, primary, secondary).

## Left uncertain
- Bastion Developer SKU: I could not confirm on an official page that it is limited to the same VNet (no peering) and one connection at a time. The lesson wording is unchanged.
- Container Apps: TCP scale rules are listed as able to scale to zero (fc-3.3-10, lesson-3-3). I did not re-verify this.
- User delegation SAS is still described as Blob/Data Lake only. Newer Files or Queue user delegation SAS previews may exist; I did not verify.
