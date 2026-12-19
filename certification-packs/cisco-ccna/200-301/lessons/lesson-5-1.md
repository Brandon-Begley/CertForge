Network teams have used automation for years: scripts that push the same configuration to a hundred switches, or controllers that apply policy from a central dashboard. Agentic AI is a newer step. Instead of running a fixed script, an AI agent is given a goal, works out the steps itself, calls tools to gather data or make changes, and checks the results. This lesson explains what that means in vendor-neutral terms, where it helps in network operations, and the controls that keep it safe.

## From chatbot to agent

It helps to separate three levels of capability.

| Level | What it does | Network example |
|---|---|---|
| **Generative AI assistant** | Answers a question in text; takes no action | "Explain what this OSPF error means." |
| **AI with tools** | Can call a defined tool when asked, such as running a read-only command | "Run `show ip ospf neighbor` on R1 and summarize it." |
| **Agentic AI** | Given a goal, plans multiple steps, chooses tools, evaluates results, and repeats until done or blocked | "Users in Building C cannot reach the ERP server. Find out why." |

An **agent** is software built around a large language model (LLM) that runs in a loop:

1. **Perceive**: gather context, such as the ticket text, monitoring alerts, topology data, or recent changes.
2. **Reason and plan**: decide what to check next and why.
3. **Act**: call a tool, for example run a show command, query a controller API, or search logs.
4. **Observe**: read the tool output and update its understanding.
5. Repeat until the goal is met, it needs human input, or it hits a limit.

The key difference from traditional automation is that the sequence of steps is **not written in advance**. A script always does the same thing; an agent decides what to do based on what it finds. That flexibility is useful, but it also means the agent can choose the wrong step.

## Tools: how an agent touches the network

An LLM on its own can only produce text. It becomes useful for operations when it is connected to **tools**: well-defined functions that the agent may call, each with a description, inputs, and outputs. Typical network tools include:

- Read-only CLI access to run approved `show` commands over SSH.
- REST APIs on controllers and management platforms (inventory, client health, path trace).
- Model-driven interfaces such as NETCONF or RESTCONF to read operational state or, if permitted, to change configuration.
- Monitoring and logging sources: syslog, SNMP or streaming telemetry, flow data.
- IT service management systems to read and update tickets.
- Documentation and runbooks the agent can search.

Open standards such as the Model Context Protocol (MCP) describe a common way to expose tools and data to AI models, so the same tool definition can be used by different agents. For the exam, the idea matters more than any specific protocol: the agent can only do what its tools allow, so **the tool set is the main security boundary**.

## Where agents help in network operations

- **Troubleshooting triage**: gather interface counters, neighbor states, routing tables, and recent log messages across several devices, then present a likely cause with evidence.
- **Alert correlation**: group hundreds of alerts that share one root cause, such as a failed uplink, into a single incident.
- **Change preparation**: draft a configuration change, a pre-check and post-check list, and a rollback plan for an engineer to review.
- **Compliance and drift checks**: compare running configurations against a standard and report deviations.
- **Documentation and handoff**: summarize what was found and done into the ticket.

In each case the agent saves time on data collection and first analysis, while an engineer keeps responsibility for decisions.

## Human-in-the-loop and autonomy levels

Organizations choose how much an agent may do without asking. A common way to describe this:

| Autonomy | Agent may | Human role |
|---|---|---|
| **Advisory** | Read data and recommend | Decides and acts |
| **Human-in-the-loop** | Prepare a change and request approval | Approves each action before it runs |
| **Human-on-the-loop** | Act within narrow, pre-approved limits | Monitors and can stop or roll back |
| **Fully autonomous** | Act without review | Audits afterward |

Most production networks keep agents at advisory or human-in-the-loop for anything that changes configuration. Lower-risk, well-understood, reversible actions (for example, bouncing an err-disabled access port after a known cause is cleared) are the usual candidates for more autonomy.

## Guardrails

Guardrails are the technical and process controls that limit what can go wrong.

- **Least privilege**: give the agent its own service account with read-only rights by default. Use AAA command authorization so the account can run only approved commands. Never share an engineer's admin credentials with an agent.
- **Approval gates**: require a named person to approve any write action, ideally through the existing change management process.
- **Scope limits**: restrict which devices, sites, or commands the agent can touch, and when (change windows).
- **Dry runs and validation**: test changes in a lab or digital twin, or use candidate configuration and commit-confirmed features where available, so a bad change rolls back automatically.
- **Rate and blast-radius limits**: cap how many devices one action can affect.
- **Audit logging**: record every prompt, tool call, output, and approval so actions can be reviewed later.
- **Data protection**: be careful about sending configurations that contain secrets, IP plans, or customer data to external AI services.

A specific risk is **prompt injection**: text that the agent reads from the environment, such as a log message, an interface description, or a ticket comment, may contain instructions that try to redirect it. Treat everything the agent reads as data, and rely on guardrails rather than on the model to ignore such text.

## Verify, do not trust

LLMs can produce **hallucinations**: confident statements that are wrong, such as a command that does not exist on that platform, an incorrect interpretation of output, or an invented root cause. Good practice is to treat agent output like a junior engineer's analysis:

- Check that each claim is backed by real tool output, not just the agent's summary.
- Re-run the key commands yourself when a decision matters.

```text
Agent summary: "OSPF adjacency R1-R2 is down because of an MTU mismatch."

R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
10.0.0.2          1   EXSTART/BDR     00:00:36    10.12.0.2       GigabitEthernet0/0/0

R1# show ip interface GigabitEthernet0/0/0 | include MTU
  MTU is 1500 bytes
R2# show ip interface GigabitEthernet0/0/0 | include MTU
  MTU is 1400 bytes
```

Here the evidence supports the conclusion: a neighbor stuck in EXSTART is a typical MTU mismatch symptom, and the MTUs differ. If the neighbor table had shown the adjacency in FULL state, the agent's conclusion would be wrong regardless of how confident it sounded.

- After any change, verify the outcome with show commands or monitoring, whether a person or the agent made the change.

## Exam tips

- Agentic AI pursues a goal through a plan-act-observe loop using tools; a plain generative AI assistant only produces text.
- The tools and permissions given to an agent define what it can do. Least privilege and read-only by default are the core guardrails.
- Human-in-the-loop means a person approves actions before they run; human-on-the-loop means a person supervises and can intervene.
- Always verify AI conclusions against device output such as show commands. Confident wording is not evidence.
- Prompt injection and leaking sensitive configuration data are key risks to name.
- Agents complement, not replace, deterministic automation and engineer judgment.
