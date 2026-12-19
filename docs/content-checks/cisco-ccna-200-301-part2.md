# CCNA 200-301 v2.0 check report (b): chunks c5, c6, c7 (objectives 4.1 to 5.6)

Checker: independent fact-check, 2026-12-19.

## Scope checked
- c5 (4.1 to 4.4): 4 lessons, 24 questions, 40 flashcards, 2 drills
- c6 (4.5 to 5.1): 4 lessons, 24 questions, 40 flashcards, 2 drills
- c7 (5.2 to 5.6): 5 lessons, 30 questions, 50 flashcards, 2 drills
- Total: 13 lessons, 78 questions, 130 flashcards, 6 drills. All answer keys, exhibits, ACL wildcards, NAT tables and syslog lines were re-derived by hand.
- Drills were checked against the engine rules in certforge/packages/drills/src/registry.ts. Distractors leave out items that share the correct answer, so repeated answers such as SCP/SFTP = TCP 22 cannot produce a second right choice. All drills pass: at least 8 items, at least 4 distinct answers, unique prompts, distinct sequence steps.

## Changes (8 text edits in 6 places; all ids unchanged; items.json re-parsed OK)

1. c5/items.json q-4.3-02, choice d explanation. **Problem:** it said the router changed the port "because another host already used 51522". In the exhibit neither host kept 51522, so the stated cause does not match the table. **Fix:** the explanation now just says the table shows port 1032 for this flow. The overall explanation was reworded the same way. The key (b) is unchanged and correct.
2. c5/lessons/lesson-4-3.md, translation-table paragraph. **Fix:** same softening; it no longer claims the shared source port caused the port change. IOS/IOS XE port-preservation behaviour varies, so the text describes only what the table shows.
3. c5/lessons/lesson-4-1.md, "How fallback really works" and the exam tip. **Problem:** fallback was described as happening "only if no server responds" / "only when servers are unreachable". The same lesson says a shared-key mismatch shows up as an error and also falls back, so the wording contradicted itself. **Fix:** fallback now happens "only when the group returns an error, typically because no server responds; never on a reject". Source: Cisco "Configuring Authentication" (ERROR moves to the next method, FAIL stops): https://www.cisco.com/en/US/docs/ios-xml/ios/sec_usr_aaa/configuration/15-2mt/sec-cfg-authentifcn.html and Cisco tech note 200606: https://www.cisco.com/c/en/us/support/docs/security-vpn/terminal-access-controller-access-control-system-tacacs-/200606-aaa-authentication-login-default-local.html
4. c5/items.json fc-4.1-02. **Fix:** same error-versus-reject wording as change 3.
5. c7/lessons/lesson-5-6.md, example messages. **Problem:** `%PLATFORM-2-PS_FAIL: Power supply module 1 failure` is an NX-OS style message and not a standard IOS XE one. **Fix:** replaced with `%SYS-2-MALLOCFAIL: Memory allocation of 65536 bytes failed ...`, a well-known severity-2 IOS message. The severity table example for level 2 was updated to match.

## FLAGS file items (c5 to c7)
- c5, TACACS+ key mismatch and fallback: q-4.1-01 is correct (a reject does not fall back). The lesson wording was tightened (changes 3 and 4).
- c5, Type 7 wording: correct (reversible; `secret` gives type 8 or 9).
- c5, SFTP server on IOS XE: Cisco's SFTP guide says "The SFTP server is not supported". The device is an SFTP client only. The content never claims an SFTP server; only the SCP server is configured. `ip sftp username` exists. Source: https://www.cisco.com/c/en/us/td/docs/Sanity_test/INC9625337/b_1710_sec_9300_cg1/m9_1710_sec_sftp_cg.html. Unusual Cisco URL path, but it is cisco.com.
- c6, the following are consistent with standard Cisco behaviour; no change: outbound ACLs do not filter router-originated traffic; numbered ACLs can be edited by sequence number through `ip access-list extended 110`; DAI allows 15 pps on untrusted ports by default and err-disables above that; storm control drops by default; ACL range 200-299 is not IPv4 (the q-4.6-01 distractor is correctly wrong); the MCP mention is vendor-neutral and accurate.
- c7, ios_ntp_global schema: verified. `config.servers[].server` with `state: merged` is valid. Source: https://docs.ansible.com/ansible/latest/collections/cisco/ios/ios_ntp_global_module.html
- c7, show snmp user / show snmp group / show logging layouts: these match real IOS XE output closely enough for study use. See the uncertain item below.

## AI topics (5.1, 5.2)
Vendor-neutral; no invented Cisco AI product claims. The prompt-safety guidance is sound: no secrets (including hashes and community strings), redaction with placeholders, minimum data, an approved enterprise tool for internal data, and human review before production. The agent material covers least privilege, approval gates, audit, prompt injection and hallucination. Keys for q-5.1-01 to 06 and q-5.2-01 to 06 are correct.

## Left uncertain (no change made)
- lesson-5-4 `show snmp group` sample shows `notifyview: <no notifyview specified>`. On real IOS, configuring `snmp-server host ... version 3 priv nmsuser` usually fills in a generated notify view (`*tv.FFFFFFFF...`). Cosmetic only; no question depends on it.
- q-4.2-03 keys "SSH enabled with a generated RSA key pair" as a client-side requirement. Cisco's prerequisite says only "SSH must be enabled". This is the conventional textbook answer and the other options are clearly wrong, so it was left as is.
