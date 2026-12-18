Networks fail in messy, confusing ways, and the fastest technicians are rarely the ones who guess best. They are the ones who follow a repeatable process, so they do not skip evidence, break something else while fixing the first problem, or solve the same outage twice.

## Why use a methodology at all?

When a user says "the internet is down", that sentence could describe a dead switch port, an expired DHCP lease, a DNS outage, a broken firewall rule, or a single misbehaving browser. Jumping straight to a fix is tempting, but it often wastes time and can make things worse. A structured method gives you:

- **Consistency** – every technician on a team works the same way, so hand-offs are smooth.
- **Safety** – you think about side effects *before* changing production gear.
- **Evidence** – you test ideas instead of trusting hunches.
- **Memory** – documentation means the next person (often future you) starts ahead.

CompTIA's model has seven steps. Learn them in order; the exam expects you to know which step comes next and what belongs inside each one.

## The seven steps

| # | Step | The question you are answering |
|---|------|--------------------------------|
| 1 | Identify the problem | What exactly is wrong, and for whom? |
| 2 | Establish a theory of probable cause | What is the most likely reason? |
| 3 | Test the theory to determine the cause | Is my theory actually right? |
| 4 | Establish a plan of action and identify potential effects | How will I fix it, and what could that change break? |
| 5 | Implement the solution or escalate as necessary | Apply the fix, or hand it to someone who can. |
| 6 | Verify full system functionality and implement preventive measures if applicable | Does everything work now, and can I stop this recurring? |
| 7 | Document findings, actions, outcomes, and lessons learned | What should the next person know? |

### Step 1: Identify the problem

This is the information-gathering stage. Resist the urge to fix anything yet. Useful activities include:

- **Gather information** from logs, monitoring dashboards, alerts, and ticket history.
- **Question users** with open, specific questions: "What were you trying to do? What did you see? When did it last work?"
- **Identify symptoms** precisely. "Slow" and "no connection" lead in very different directions.
- **Determine whether anything changed.** Recent patches, new cabling, firewall edits, or a moved desk are prime suspects. Change records are gold here.
- **Duplicate the problem if possible.** If you can reproduce it, you can later prove it is gone.
- **Approach multiple problems individually.** If a user reports that printing fails *and* Wi-Fi drops, open separate lines of investigation instead of assuming one cause.

Also define the **scope**: one user, one floor, one site, or everyone? Scope narrows the search dramatically. If one person is affected, look near that person; if a whole building is affected, look at shared infrastructure.

### Step 2: Establish a theory of probable cause

Now form a hypothesis based on the evidence. Good habits:

- **Question the obvious.** Is it plugged in? Is the Wi-Fi switch on? Is the user typing the right password? Simple causes are common causes.
- **Consider multiple approaches** to working through the layers of the OSI model:

| Approach | How it works | When it fits |
|----------|--------------|--------------|
| Top-to-bottom | Start at the application (Layer 7) and work down | One app fails while others work |
| Bottom-to-top | Start at the physical layer (Layer 1) and work up | Link lights are off or nothing works at all |
| Divide and conquer | Start in the middle (often Layer 3 with `ping`) and go up or down based on the result | You want to cut the search space in half quickly |

For example, if a host can `ping` its default gateway, Layers 1 through 3 are working locally, so you can focus higher up the stack.

### Step 3: Test the theory to determine the cause

Run a test that can prove or disprove the theory. If you suspect DNS, query a name directly and also try reaching the server by IP address:

```
nslookup fileserver01
ping 10.20.30.40
```

Two outcomes are possible:

- **Theory confirmed** – decide the next steps to resolve the problem and move to Step 4.
- **Theory not confirmed** – form a new theory and test again, or **escalate** if the issue is outside your skills, access, or authority.

Testing should be low-impact. Reading a configuration or running a diagnostic command is fine; making a change "to see what happens" on a production router is not a test, it is an unplanned change.

### Step 4: Establish a plan of action and identify potential effects

Before touching anything, decide how you will fix it and what else the fix might affect. Ask:

- Will rebooting this switch drop every phone on the floor?
- Does this change need approval through the change management process?
- Is there a maintenance window?
- What is the rollback plan if the fix fails?

A plan that ignores side effects can turn a single-user problem into a site-wide outage.

### Step 5: Implement the solution or escalate as necessary

Carry out the plan. If you lack the permissions, the change falls under another team (for example, the ISP circuit or the security team's firewall), or the fix carries risk you cannot accept, escalate with clear notes: symptoms, scope, tests performed, and results. Good escalation notes save the next tier from repeating your work.

### Step 6: Verify full system functionality

Confirm that the original symptom is gone **and** that nothing else broke. Have the user test their real workflow, not just a `ping`. Check that related services still work.

If it applies, add **preventive measures**: replace the batch of faulty patch cables, add monitoring for DHCP scope usage, enable a backup link, or train users. Prevention is what stops the same ticket from reappearing next week.

### Step 7: Document findings, actions, outcomes, and lessons learned

Write down what happened, what you tested, what fixed it, and what you learned. Store it where others can find it, such as the ticketing system or a knowledge base. Documentation:

- speeds up future fixes for the same symptom,
- reveals patterns (the same access switch failing every month),
- supports audits and change reviews.

Documentation is the **last** step in the model, but it is wise to keep notes as you go so nothing is forgotten.

## Putting it together: a short example

A sales team reports they cannot open a shared drive.

1. **Identify:** Only the sales VLAN is affected; it started this morning; a firewall rule change was made overnight.
2. **Theory:** The overnight rule change blocks file-sharing traffic from the sales subnet.
3. **Test:** A test from a sales PC to the file server by IP fails, while other traffic works; the firewall log shows denied SMB traffic from that subnet. Theory confirmed.
4. **Plan:** Correct the rule during an approved emergency change, with the original rule saved for rollback; confirm the fix will not open SMB to other subnets.
5. **Implement:** Apply the corrected rule.
6. **Verify:** Sales users open and save files; other departments are unaffected. Prevention: add peer review for firewall changes.
7. **Document:** Record the cause, the fix, and the new review requirement in the ticket and knowledge base.

## Exam tips

- Memorize the seven steps **in order**; ordering questions are common.
- "Determine if anything has changed" and "question users" belong to **Step 1**, not Step 2.
- "Question the obvious" and the OSI approaches (top-to-bottom, bottom-to-top, divide and conquer) belong to **Step 2**.
- If a theory is not confirmed, you **re-establish a new theory or escalate**; you do not jump to implementing a fix.
- Identifying potential effects happens **before** implementation, in Step 4.
- Documentation is the **final** step, after verification and preventive measures.

## Check yourself

1. A technician has just confirmed that a faulty patch cable caused the outage. Which step comes next?
**Answer:** Establish a plan of action to resolve the problem and identify potential effects (Step 4).

2. In which step would you ask a user whether anything changed on their computer recently?
**Answer:** Step 1, identify the problem.

3. You start troubleshooting by pinging the default gateway, then move up or down the OSI model based on the result. What approach is this?
**Answer:** Divide and conquer.

4. Your theory was disproved and the issue involves a system you have no access to. What should you do?
**Answer:** Escalate the issue (or establish a new theory if one is within your scope).
