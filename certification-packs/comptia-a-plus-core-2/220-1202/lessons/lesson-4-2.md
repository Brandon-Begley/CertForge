Most outages are not caused by hardware failing on its own; they are caused by someone changing something. Change management is the discipline of planning, approving, and recording changes so that they succeed, and so that when one does go wrong, the team can undo it quickly and knows exactly what happened.

## Documented business processes

Before any change is requested, the organization needs written processes that everyone follows. These define how to request a change, who approves which kinds of change, and what must be prepared first. Key building blocks include:

- **Rollback plan**: the exact steps to return systems to their state before the change. A rollback plan should be tested or at least walked through, and it should say how long it takes and at what point you decide to use it.
- **Backup plan**: confirmation that current data and configurations are backed up (and restorable) before work begins. Rollback without a backup is often just hope.
- **Sandbox testing**: trying the change first in an isolated environment that resembles production, such as a test virtual machine or lab network. Sandbox results reveal compatibility problems without affecting real users.
- **Responsible staff members**: named people who own the request, perform the work, and are available if something breaks. A change with no clear owner is a change nobody will fix at 3 a.m.

## The change request

A change starts with a **request form** (often a record in the ticketing or ITSM tool). A good request answers these questions:

| Element | Question it answers | Example |
|---|---|---|
| Purpose of the change | Why are we doing this? | Patch a critical vulnerability in the VPN appliance |
| Scope of the change | What exactly is included, and what is not? | Firmware upgrade on two VPN appliances; no client changes |
| Change type | Which approval path applies? | Normal change |
| Date and time | When will the work happen? | Saturday 22:00 to 23:30 maintenance window |
| Affected systems and impact | Who or what will notice? | Remote users lose VPN for about 20 minutes |
| Risk analysis | What could go wrong, how likely, how bad? | Medium risk; vendor reports issues with one older config |
| Rollback plan | How do we undo it? | Reload saved config and previous firmware image |

### Change types

| Type | Description | Approval |
|---|---|---|
| Standard | Routine, low-risk, well-understood change with a proven procedure, such as adding a user to a group or replacing a failed toner cartridge | Pre-approved; follows the documented procedure without a board review each time |
| Normal | Anything that is not standard or emergency; most planned changes | Reviewed and approved through the normal process, often by a change advisory board |
| Emergency | Must be done right away to restore service or close an urgent security hole | Expedited approval by a smaller group or designated authority; documented and reviewed after the fact |

An emergency change still gets documented. The paperwork is shortened or done afterward, not skipped.

### Timing: maintenance windows and change freezes

A **maintenance window** is a scheduled period, usually when few people are working, set aside for changes and expected downtime. Users are told in advance. A **change freeze** is a period during which non-emergency changes are not allowed at all, typically around critical business events such as quarter-end financial close, a major product launch, or a retailer's holiday season.

### Risk analysis and risk level

Risk analysis weighs the likelihood that the change causes a problem against the impact if it does. The result is a **risk level** (for example low, medium, high) that determines how much testing, review, and approval is needed. A risk analysis should also consider the risk of not making the change; delaying a security patch has its own danger.

## Approval and implementation

1. **Change board approval**: a change advisory board (CAB), made up of representatives from IT and the business, reviews normal changes. They check the plan, risk, timing, and conflicts with other changes, then approve, reject, or ask for more information.
2. **Implementation**: the responsible staff carry out the change as written, during the approved window. If the work starts to go beyond the approved scope, stop and get approval rather than improvising.
3. **Peer review**: another qualified person checks the work, either before it goes live (reviewing a script or configuration) or immediately after (confirming the settings match the plan). A second set of eyes catches typos that can cause outages.
4. **End-user acceptance**: the people who actually use the system confirm it works for them. A server that "came back up" is not the same as the accounting team being able to run their reports.
5. **Documentation and closure**: record what was done, any deviations, test results, and whether rollback was needed. Update the CMDB and any affected documentation.

## A worked example

A technician wants to deploy a new version of the company's PDF software to 300 workstations.

- They test the installer in a sandbox VM with the standard image and confirm it does not break the document management plug-in.
- They fill in a change request: purpose (vendor ending support for the old version), scope (300 workstations in two departments), type (normal), schedule (Thursday after hours), impact (users must restart), risk (low to medium), and rollback (uninstall and reinstall the previous package through the deployment tool).
- The CAB approves but asks for a pilot group of 20 users first.
- After the pilot, a peer reviews the deployment settings, the full rollout runs, and selected users confirm they can open and sign documents. The change record is closed with results.

## Exam tips

- Standard changes are pre-approved and low-risk; normal changes go to the CAB; emergency changes get fast-tracked approval but are still documented.
- No rollback plan, no change. If a scenario asks what is missing from a change request, the rollback or backup plan is a frequent answer.
- A change freeze blocks non-emergency changes for a period; a maintenance window is when approved changes are performed.
- Sandbox testing happens before approval and implementation, not after the change is live.
- End-user acceptance confirms the business outcome; peer review confirms the technical work.
- If the work grows beyond the approved scope, stop and seek approval rather than expanding the change on the fly.
