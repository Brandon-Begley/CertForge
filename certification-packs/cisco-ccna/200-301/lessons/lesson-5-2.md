Generative AI assistants are now part of everyday network operations. Engineers use them to explain an unfamiliar `show` output, draft an access list, summarize a page of syslog messages, or turn a change request into a checklist. The quality and the safety of what comes back depend almost entirely on what you send. This objective is about choosing the best prompt: one that protects sensitive data, gives the model a useful role, states clear instructions, and asks for an output you can actually use.

## Why the prompt matters

A large language model (LLM) produces text by predicting what most likely comes next, given everything in its input. It has no access to your network unless you paste information in or connect it to tools, and it cannot tell which details you consider secret. That leads to two practical rules:

- **Garbage in, garbage out.** A vague prompt ("fix my OSPF") gets a vague, generic answer. A specific prompt with context, constraints, and a requested format gets a focused answer.
- **Whatever you paste has left your control.** Once text is sent to an external service, it may be logged, retained, or reviewed according to that provider's terms. Treat the prompt box like an email to an outside party.

A well-built prompt usually has four components, and the exam expects you to recognize each one.

| Component | Question it answers | Example fragment |
|---|---|---|
| Data classification | Is the data I am including allowed to go to this tool? | "Hostnames and IPs below are replaced with placeholders." |
| Persona (role) | Who should the model act as? | "Act as a senior Cisco network engineer reviewing a change." |
| Instructions (task and constraints) | What exactly should it do, and what should it avoid? | "Identify why OSPF neighbors are stuck in EXSTART. Do not suggest reloading the device." |
| Output format | What shape should the answer take? | "Return a numbered list of likely causes, then the IOS XE commands to verify each one." |

## Data classification: decide what can be shared

Before writing anything, classify the data you want to include. Most organizations use labels such as Public, Internal, Confidential, and Restricted. Your company's acceptable-use or AI policy decides which labels may go to which tools. A typical policy looks like this:

| Data | Typical classification | Send to a public/unapproved AI tool? |
|---|---|---|
| Generic protocol questions ("How does OSPF elect a DR?") | Public | Yes |
| Sanitized config snippets with placeholders | Internal | Usually, if policy allows |
| Full running configs, topology diagrams, internal IP plans | Confidential | Only to an approved, enterprise-contracted tool |
| Passwords, enable secrets, SNMP community strings, pre-shared keys, private keys, API tokens | Restricted | Never |
| Customer or employee personal data | Restricted/regulated | Never without explicit approval |

Practical habits:

- **Never paste secrets.** Strip `enable secret`, `username ... secret`, `snmp-server community`, `key-string`, `pre-shared-key`, TACACS+/RADIUS keys, certificates, and API tokens. Note that type 7 passwords are trivially reversible, and even type 8 or 9 hashes should not be shared.
- **Redact or tokenize identifiers.** Replace public IP addresses, hostnames, site names, and customer names with placeholders such as `HQ-RTR1`, `203.0.113.0/24` (a documentation range), or `<CUSTOMER_A>`. Keep the structure intact so the answer still makes sense.
- **Share the minimum.** If the problem is one interface, paste that interface and the relevant routing section, not the whole config.
- **Use the approved tool.** Many enterprises provide an internal or contracted assistant that does not train on your data and keeps logs in-region. If one exists, sensitive-but-allowed material belongs there, not in a personal account on a public chatbot.

A redacted snippet looks like this:

```
interface GigabitEthernet0/0/1
 description WAN-to-<ISP_A>
 ip address 198.51.100.2 255.255.255.252
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 <REDACTED>
```

## Persona: give the model a role

A persona sets the expertise level and point of view. "You are a Cisco network engineer with CCNP-level routing experience" tends to produce answers that use correct terminology and IOS XE syntax. "Explain this to a new help desk technician" produces simpler language. The persona should match the audience of the output, not just flatter the model. A persona alone does not make answers correct, so it must be combined with clear instructions and your own verification.

## Instructions: say exactly what you want

Good instructions are specific, scoped, and include constraints:

- State the goal: "Find the reason the trunk between SW1 and SW2 is not passing VLAN 30."
- Provide context: platform and version ("Catalyst 9300, IOS XE 17.12"), what you already checked, and the relevant output.
- Set constraints: "Use only commands available in privileged EXEC mode," "Do not change the spanning-tree configuration," "If you are not sure, say so."
- Ask for reasoning you can check: "For each suggested cause, show the command that would confirm it."

Avoid instructions that hand over judgment you must keep. "Write the config and I will paste it into production" is a poor instruction; "Draft the config for review in the lab" is better. AI output can be confidently wrong, invent commands that do not exist, or mix syntax from different platforms. A human reviews and tests before anything touches production.

## Output format: make the answer usable

If you need to paste the result into a ticket, a script, or a table, say so. Examples:

- "Return only the IOS XE configuration commands in a single code block, with no commentary."
- "Respond in a table with columns: Interface, Problem, Evidence, Fix."
- "Output valid YAML suitable for an Ansible variables file."
- "Summarize in no more than five bullet points for a change advisory board."

Specifying the format reduces rework and makes errors easier to spot, because structured output is easier to compare against what you expected.

## Comparing candidate prompts

Exam questions may show several prompts and ask which one is best. Score each against the four components.

**Prompt A:** "Here is our full core router config including passwords so you have everything. Why is BGP down?"
Fails data classification badly (secrets and full config) and has no format.

**Prompt B:** "Fix BGP."
No context, no persona, no format. Safe, but useless.

**Prompt C:** "Act as a senior network engineer. The router below runs IOS XE 17.9. The eBGP session to 192.0.2.1 is stuck in Active. Secrets and our public prefixes have been replaced with placeholders. List the three most likely causes as a numbered list, and for each give the show command that would confirm it. Do not suggest clearing all BGP sessions."
Sanitized data, clear persona, specific task with constraints, explicit format. This is the best choice.

**Prompt D:** "You are a CCIE. Write a complete new BGP config and I will apply it tonight."
Has a persona but no context, no format, and skips human review.

## A reusable template

```
Role: You are a <role> helping a <audience>.
Context: Platform <model/OS version>. Symptom: <what is wrong>.
          Already checked: <steps>. Data below is sanitized.
Task: <specific goal>.
Constraints: <what not to do, scope limits, "say if unsure">.
Output: <format: table / numbered list / code block only / YAML>.
Data:
<redacted output or config excerpt>
```

## Exam tips

- The "best" prompt is the one that is both safe and specific. A detailed prompt that includes passwords or community strings is never the right answer.
- Look for all four components: classified or sanitized data, a fitting persona, clear instructions with constraints, and a stated output format.
- Redaction means removing secrets and replacing identifying details with placeholders while keeping the structure of the data.
- A persona does not guarantee accuracy. AI-generated commands must be reviewed and tested before use in production.
- Use the organization's approved AI tool for internal data; public consumer tools are for public or fully sanitized information.
