# CHECK-REPORT: AWS Certified Cloud Practitioner (CLF-C02)

Checked on 2026-12-19 against official AWS documentation. Chunks: c1 to c4.

## Scope checked

| Chunk | Lessons | Questions | Flashcards | Drills (items) |
|---|---|---|---|---|
| c1 | 5 | 30 | 50 | 1 (9) |
| c2 | 5 | 30 | 50 | 1 (12) |
| c3 | 5 | 30 | 50 | 2 (19) |
| c4 | 4 | 24 | 40 | 1 (11) |
| **Total** | **19** | **114** | **190** | **5 (51)** |

Changed: 7 questions (1 answer key was wrong, 1 question rewritten), 6 flashcards, 1 drill item, and 9 lesson files.
All four items.json files still parse with Python. No ids were changed. A backup of the pre-check state is at
a local backup.

## Changes

### Answer key and accuracy fixes (most important)

1. **c2/items.json q-2.3-01 (the answer key was wrong).** The keyed answer said "Changing the account's AWS Support plan" is a root-only task. AWS's current list of tasks that require root credentials does not include changing the Support plan. That list also says the account name and contacts no longer need root, and that root is required to change the email, password, or access keys and to close an account only for standalone accounts. I replaced choice b with "Activating IAM user and role access to the Billing and Cost Management console", which is still root-only, and rewrote the explanations. The key stays b.
   Source: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_root-user.html
2. **c2/items.json fc-2.3-02 and c2/lessons/lesson-2-3.md (the root-only task list and an exam tip).** I removed "Change or cancel the AWS Support plan" and "account name". I added that root is needed for the root email, password, access keys, and account closure only on standalone accounts. I also fixed the exam tip, which called "changing the support plan" a classic root-only task. Same source.
3. **c1/items.json q-1.3-05 (rewritten, same id and objective).** The old key was Snowball Edge for a company with 400 TB. Since 2025-11-07, Snowball Edge has been available only to existing customers, and AWS points new customers to DataSync or Data Transfer Terminal. A generic company could therefore not use the keyed answer. The new scenario has 400 TB of NAS data and a 10 Gbps Direct Connect link, and asks for an automated online transfer. The key is now AWS DataSync. Snowball Edge stays as a distractor, and its explanation notes the availability change.
   Sources: https://docs.aws.amazon.com/snowball/latest/developer-guide/snowball-edge-availability-change.html , https://aws.amazon.com/blogs/storage/aws-snow-device-updates
4. **c1/items.json fc-1.3-10 and c1/lessons/lesson-1-3.md (Snow Family).** I replaced the vague "check current availability" wording with the facts: Snowball Edge is for existing customers only since 2025-11-07, Snowcone and Snowmobile are retired, and new customers have Data Transfer Terminal. I noted that DataSync is AWS's recommendation for most migrations and updated the exam tip to match. Same sources.
5. **c1/lessons/lesson-1-3.md (Migration Hub and Application Discovery Service).** I added that both services closed to new customers on 2025-11-07 and that AWS Transform is the successor. Migration Hub stays only as a distractor in q-1.3-02, and that distractor is still correct as written.
   Sources: https://docs.aws.amazon.com/migrationhub/latest/ug/migrationhub-availability-change.html , https://docs.aws.amazon.com/application-discovery/latest/userguide/application-discovery-service-availability-change.html
6. **c3/lessons/lesson-3-6.md (S3 maximum object size).** Changed 5 TB to 50 TB. The limit was raised in December 2025.
   Source: https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-s3-maximum-object-size-50-tb

### Support plan updates (FLAGS c4 and c2)

7. **What I verified.** AWS's paid plans are now Business Support+, Enterprise Support, and Unified Operations. Developer and Business are discontinued on 2027-01-01 and closed to new subscriptions as of 2025-12-02. Enterprise On-Ramp customers are being moved to Enterprise Support, and On-Ramp is discontinued on 2027-01-01. All three legacy plans remain in GovCloud. A designated TAM first appears at Enterprise Support, so **q-4.3-01's key (Enterprise Support) is correct**, and q-4.3-04 and fc-4.3-02/03 are also correct.
   Sources: https://docs.aws.amazon.com/awssupport/latest/user/aws-support-plans.html , https://docs.aws.amazon.com/awssupport/latest/user/support-plans-eos.html , https://aws.amazon.com/premiumsupport/plans/
8. **c4/lessons/lesson-4-3.md.** I replaced "being phased out" with the actual dates. I also corrected the feature lists. Enterprise Support had listed Concierge and Infrastructure Event Management, which the current docs do not list for it. The current docs list a response within 15 minutes, a designated TAM, AWS Security Incident Response at no extra cost, strategic business reviews, and AWS Countdown. For Unified Operations the docs list a designated TAM plus Domain Specialist Engineers, Infrastructure Event Management, Countdown Premium, critical workload reviews and runbooks, and a response target of under 5 minutes. Same sources.
9. **c2/items.json fc-2.4-05 and c2/lessons/lesson-2-4.md (two places).** The plans that unlock the full Trusted Advisor checks were listed as "Business, Enterprise On-Ramp, Enterprise". They are now "Business Support+, Enterprise Support, Unified Operations", with a note that the legacy plans retire on 2027-01-01. Same sources.
10. **c2/items.json q-2.4-06 (explanation only).** The Shield Response Team requires Shield Advanced plus a Business or Enterprise Support plan, according to the current WAF/Shield docs, which still use the legacy plan names. The explanation now says "Business-level or Enterprise-level AWS Support plan", and the key is unchanged. The lesson-2-4 wording "(with Business or Enterprise support)" matches the docs, so I left it.
    Source: https://docs.aws.amazon.com/waf/latest/developerguide/ddos-srt-support.html

### Service renames

11. **Security Hub vs. Security Hub CSPM (FLAGS c2).** The original Security Hub is now called Security Hub CSPM and does the posture checks against standards. The new AWS Security Hub became generally available in December 2025 and correlates findings from GuardDuty, Inspector, Macie, CSPM, and partners. I fixed c2/items.json fc-2.2-07, the c2/lessons/lesson-2-2.md table row, and the c2/lessons/lesson-2-4.md bullet.
    Sources: https://aws.amazon.com/about-aws/whats-new/2025/12/security-hub-near-real-time-risk-analytics , https://aws.amazon.com/blogs/aws/aws-security-hub-now-generally-available-with-near-real-time-analytics-and-risk-prioritization
12. **Amazon Quick to AWS Quick (FLAGS c3).** The official docs now say "AWS Quick" and "AWS Quick Sight", evolved from Amazon QuickSight. A third-party report dates the rename to 2026-11-09. The exam guide revision of 2026-10-29 still says "Amazon Quick", so the content uses "AWS Quick" and mentions the exam-guide name. Changed: c3/items.json q-3.7-05 (distractor a), q-3.7-06 (choice e and the explanation), fc-3.7-10 front, c3/lessons/lesson-3-7.md (3 places), c4/items.json q-4.2-06 explanation, and c4/lessons/lesson-4-2.md ("Amazon QuickSight").
    Source: https://docs.aws.amazon.com/quicksight/latest/user/quickstart.html
13. **AppStream 2.0 to Amazon WorkSpaces Applications (FLAGS c4).** The rename was confirmed in late 2025. The exam guide still says AppStream 2.0, so I kept that name and added the new one. Changed: c4/items.json q-3.8-03 (choice d, its explanation, and the question explanation), fc-3.8-08, and c4/lessons/lesson-3-8.md (the table row and the paragraph). The q-3.8-06 distractor is unchanged and still correct.
    Source: https://aws.amazon.com/appstream2/ (the product page now titled "Amazon WorkSpaces applications")

### Drill fix

14. **c3/items.json drill-clf-storage-service-match.** The item "cheapest long-term archive of rarely read data", with the answer "S3 Glacier Deep Archive", would accept the "Amazon S3" answer from another item as a second right answer, because Deep Archive is an S3 storage class. I replaced it with "managed NetApp ONTAP file system for NFS, SMB and iSCSI", answer "Amazon FSx for NetApp ONTAP". This is covered in lesson 3-6, and the drill still has 9 distinct answers.

## FLAGS checked with no change needed

- **c1.** Snowmobile is retired. The Region and AZ wording ("more than 30 Regions", "at least three AZs in new Regions") is vague but accurate. The Sustainability pillar was added in late 2021, which is correct.
- **c2.** "MFA is enforced for root users by default" (IAM docs) is consistent with the lesson's wording. Centralized root access for member accounts in Organizations is described correctly. OpsWorks has been retired (May 2024), so that statement is correct. AZs are within about 100 km of each other, which is correct.
- **c3.** SageMaker AI and Amazon Data Firehose use the current names. Forecast, Fraud Detector, QLDB, and FSx File Gateway do not appear anywhere in the content. Deep Archive retrieval is within 12 hours for standard and 48 hours for bulk, which is consistent with q-3.6-01, q-4.1-06, and both lessons. Aurora keeps 6 copies across 3 AZs, which is correct. The Lambda 15-minute limit is correct.
- **c4.** CUR 2.0 through AWS Data Exports is correct.

## Left uncertain or for a human to decide

- **The Quick rename date** (2026-11-09) comes from a third-party blog. I could not find the official AWS "What's New" URL, but the official docs already use "AWS Quick". If the exam's live questions still say "Amazon Quick" or "QuickSight", the dual naming in the content covers that.
- **Snow Family in the exam.** I did not re-check whether the 2026-10-29 exam guide's in-scope service list still includes the Snow Family. The content now teaches the current availability and keeps Snowball Edge only as an existing-customer option and a distractor.
- **Amazon Timestream** appears in lesson-3-4 and as a distractor in q-3.4-03. I believe Timestream for LiveAnalytics closed to new customers in 2025 while Timestream for InfluxDB remains, but I did not verify this on the web. It is only a distractor, so the question is still correct. I did not change it.
- **The SRT support-plan requirement** is stated in the AWS docs with the legacy names "Business Support plan or Enterprise Support plan". I worded it as Business-level or Enterprise-level. Whether Business Support+ qualifies is implied but not stated explicitly.
