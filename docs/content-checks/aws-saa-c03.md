# SAA-C03 content check report

Checked 2026-12-19 against the SAA-C03 exam guide (revised 2026-10-29).

## Scope checked

| Chunk | Lessons | Questions | Flashcards | Drills |
|---|---|---|---|---|
| c1 (1.1-2.2) | 5 | 30 | 50 | 2 (10 recall items, 1 sequence) |
| c2 (3.1-3.5) | 5 | 30 | 50 | 1 (11 recall items) |
| c3 (4.1-4.4) | 4 | 24 | 40 | 1 (11 recall items) |
| **Total** | **14** | **84** | **140** | **4** |

Every question was checked for a single best answer under its stated constraint (LEAST overhead, MOST cost-effective, and so on), for distractors that might also be correct, and for key/explanation agreement. Both RCU arithmetic items were recomputed (240 and 120). The transfer-time figures (1 Gbps = about 10.8 TB/day; 20 TB, 40 TB, 100 TB and 500 TB examples) were also recomputed and are correct. Recall drill answers are distinct and none is a second right answer for another prompt. All three items.json files re-parse as valid JSON, and all ids are unchanged.

## Changes

### Questions (2 rewritten, 2 explanations corrected)

| File | Id | Problem | Fix | Source |
|---|---|---|---|---|
| c1/items.json | q-2.2-01 | Distractor d was labelled "Pilot light" but described only templates and AMIs with no data replica. That contradicts the lesson's own definition (pilot light = live data replica). A true pilot light with Aurora Global Database could also be argued to meet a 10-minute RTO more cheaply, so the key was arguable. | Rewrote d to an unlabelled templates + AMIs + daily snapshot copies option (RPO of up to a day), so warm standby (b) is clearly the cheapest option that meets the targets. Explanation updated. | Lesson 2-2 DR table; AWS DR whitepaper definitions |
| c3/items.json | q-4.4-02 | The stem said the services between the two VPCs talk over Elastic IPs. That traffic would go out through the internet gateway, not the Transit Gateway, so the scenario contradicted itself. The keyed d also claimed EIP traffic is "billed at a higher rate", which is true only against same-AZ private traffic. | Stem now says the TGW volume is between the two VPCs, and separately that services inside each VPC call each other through EIPs even in the same AZ. d is now "within each VPC use private IPs", with an accurate explanation: public/EIP traffic is billed per GB each way even in one AZ, and same-AZ private traffic is free. Key stays b+d. | aws.amazon.com/ec2/pricing/on-demand (data transfer: public/Elastic IPv4 charged in each direction) |
| c1/items.json | q-1.2-05 | The explanation said MACsec was on "certain dedicated high-speed connections". That was vague. | Now states that MACsec is on 10, 100 and 400 Gbps dedicated connections only, and never on hosted connections. The key (VPN over DX) stays correct. | https://aws.amazon.com/directconnect/faqs/ ; https://docs.aws.amazon.com/directconnect/latest/UserGuide/hosted_connection.html |
| c1/items.json | q-1.3-05 | The choice c explanation and the overall explanation said imported key material "must be rotated manually". This is outdated since June 2025: on-demand rotation of imported material is supported. | Reworded to: no automatic rotation, only on-demand rotation after importing new material, or manual rotation. The key (b) is unchanged. | https://aws.amazon.com/about-aws/whats-new/2025/06/aws-kms-on-demand-key-rotation-imported-keys/ |

### Flashcards (4 corrected)

| File | Id | Fix | Source |
|---|---|---|---|
| c1 | fc-1.3-03 | Imported key material: added on-demand rotation; still no automatic rotation. | KMS on-demand rotation (above) |
| c2 | fc-3.1-03 | Max S3 object size changed from 5 TB to 50 TB (raised December 2025). The 5 GB single-PUT limit is unchanged. | https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-s3-maximum-object-size-50-tb/ |
| c2 | fc-3.5-10 | Branding changed to "AWS Quick Sight, the BI feature of AWS Quick (formerly Amazon QuickSight)". The current docs say "AWS Quick", not "Amazon Quick Suite". | https://docs.aws.amazon.com/quick/latest/userguide/what-is.html |
| c3 | fc-4.4-05 | VPN tunnel bandwidth: added up to 5 Gbps Large Bandwidth Tunnels (TGW or Cloud WAN attachments only). The standard tunnel is still 1.25 Gbps. | https://docs.aws.amazon.com/vpn/latest/s2svpn/VPNTunnels.html ; https://aws.amazon.com/about-aws/whats-new/2025/11/aws-site-to-site-vpn-5-gbps-bandwidth-tunnels/ |

### Lessons (8 edits)

| File | Fix | Source |
|---|---|---|
| c1/lessons/lesson-1-3.md | KMS key-type table: imported key material rotation changed from "Manual only" to no automatic rotation, with on-demand or manual rotation. | KMS on-demand rotation |
| c2/lessons/lesson-3-1.md | Max object size changed to 50 TB. | S3 50 TB announcement |
| c2/lessons/lesson-3-3.md | Time series row: noted that Timestream for LiveAnalytics is closed to new customers (since 2025-06-20); Timestream for InfluxDB is the current option. | https://docs.aws.amazon.com/timestream/latest/developerguide/AmazonTimestreamForLiveAnalytics-availability-change.html |
| c2/lessons/lesson-3-5.md | Snowball Edge: replaced the hedge with the fact that it has been closed to new customers since 2025-11-07, with the alternatives (Data Transfer Terminal, DataSync, partners, Outposts for edge). Quick row renamed to AWS Quick Sight / AWS Quick. | https://docs.aws.amazon.com/snowball/latest/developer-guide/snowball-edge-availability-change.html ; Quick docs |
| c3/lessons/lesson-4-1.md | Same Snowball Edge correction, plus Data Transfer Terminal. "Amazon QuickSight" changed to "AWS Quick Sight (formerly Amazon QuickSight)". | as above |
| c3/lessons/lesson-4-3.md | Database Savings Plans: replaced "check current coverage" with the verified facts. They launched December 2025 and cover Aurora, RDS, DynamoDB, ElastiCache, DocumentDB, Neptune, Keyspaces, Timestream and DMS, with OpenSearch added in 2026. There are eligibility limits, and a plan cannot stack with a reservation on the same usage. | https://aws.amazon.com/about-aws/whats-new/2025/12/database-savings-plans-savings/ ; https://aws.amazon.com/savingsplans/faqs/ |
| c3/lessons/lesson-4-4.md | VPN row: added 5 Gbps Large Bandwidth Tunnels. Hosted Direct Connect speeds changed from "sub-1 Gbps up to tens of Gbps" to 50 Mbps to 25 Gbps. | VPN docs; https://docs.aws.amazon.com/directconnect/latest/UserGuide/hosted_connection.html |

## FLAGS file items: verification results

- **c1 KMS custom rotation period / on-demand rotation**: confirmed, and the lesson is correct. The imported-material wording was fixed (see above).
- **c1 Organizations centralized root access and RCPs; Control Tower preventive controls via SCPs or RCPs**: confirmed. Control Tower added RCP-based controls in November 2024 (https://aws.amazon.com/about-aws/whats-new/2024/11/aws-control-tower-configurable-resource-control-policies/). No change.
- **c1 MACsec on Direct Connect**: confirmed for 10/100/400 Gbps dedicated connections only, and not on 1 Gbps or hosted connections. q-1.2-05 is valid; its explanation was tightened.
- **c1 RDS Multi-AZ failover / Aurora Global Database lag wording**: "typically one to two minutes" and "typically under a second" are consistent with AWS docs. No change.
- **c2 Snowball Edge / Data Transfer Terminal**: confirmed, and fixed.
- **c2 FSx File Gateway**: not mentioned anywhere in the saa content, so no action.
- **c2 Quick branding**: fixed to the current "AWS Quick" / "AWS Quick Sight".
- **c2 S3 3,500/5,500 per prefix; Lambda 1,769 MB = 1 vCPU; spread placement group 7 per AZ; ElastiCache for Valkey**: all correct. No change.
- **c3 Database Savings Plans**: confirmed launched, and the lesson was firmed up.
- **c3 Timestream for LiveAnalytics**: confirmed closed to new customers on 2025-06-20.
- **c3 Aurora I/O-Optimized ~25%; gp3 3,000 IOPS/125 MiB/s baseline; Aurora Serverless v2 scale to zero (auto-pause on supported versions)**: correct as written.

## Left uncertain / notes for the editor

- q-3.2-01 (multi-hour video transcoding): AWS Elemental MediaConvert would be the truly lowest-overhead transcoding service, but it is not among the options. AWS Batch on Spot is the best answer among the options given. Consider avoiding "transcoding" wording in future items that target Batch.
- Lesson 3-2 refers to "AWS Auto Scaling (the scaling plans service)". I did not re-verify the current status of scaling plans. This is low risk for SAA-C03, which still lists AWS Auto Scaling.
- The Database Savings Plans coverage list may keep growing. The lesson gives coverage as of 2026.
