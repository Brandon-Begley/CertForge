AI assistants now appear in office suites, help desk portals, browsers, and operating systems. Technicians are expected to support these tools, help set the rules for using them, and explain to users where they fall short.

## What we mean by AI here

In everyday IT, "AI" usually means **generative AI**: large language models and similar systems that produce text, code, images, or summaries in response to a prompt. They predict likely output based on patterns learned from large amounts of training data. They do not look facts up in a reliable database unless they are specifically connected to one, and they do not "know" whether what they produce is true.

## Application integration

AI is increasingly built into existing applications rather than used only as a separate website.

| Integration | Example |
|---|---|
| Productivity suites | Drafting emails, summarizing meetings, or building slides from a document |
| Help desk and ticketing | Chatbots that answer common questions, suggest knowledge base articles, or summarize tickets |
| Operating systems and browsers | Built-in assistants that search settings, summarize pages, or explain errors |
| Development and scripting | Code assistants that suggest or explain scripts |
| Security tools | Summarizing alerts or spotting unusual patterns in logs |

Integration raises support questions: which users get access, what data the assistant can read (mail, files, chats), and whether that data leaves the organization. When an assistant can read everything the user can read, any over-permissioned share suddenly becomes easier to find.

## Policy

Organizations need a written policy on AI use, often as part of or alongside the acceptable use policy.

### Appropriate use

A typical policy answers:
- **Which tools are approved?** For example, a company-licensed assistant is allowed, while consumer chatbots are not used for work data.
- **What data may be entered?** Commonly forbidden: customer PII, health or payment data, passwords, source code, and confidential business plans.
- **What needs human review?** AI output used in customer communication, code, legal, or financial work should be checked by a person before use.
- **Disclosure:** whether employees must say when content was AI-assisted.

### Plagiarism

AI output can closely reproduce existing material, and presenting AI-generated work as entirely your own may break academic rules or company policy. Policies should state when AI assistance must be disclosed and remind users that they remain responsible for the originality and correctness of what they submit. Copyright questions around AI-generated content are still being settled and vary by jurisdiction.

## Limitations

### Bias

A model learns from its training data. If that data over-represents some groups or viewpoints, the output can reflect those imbalances, for example in screening resumes or writing job descriptions. Bias is not always obvious, so decisions that affect people need human oversight.

### Hallucinations

A **hallucination** is output that sounds confident and plausible but is false or made up: a non-existent command switch, a fake citation, or a registry key that does not exist. Hallucinations are especially risky in IT because a script or command that looks right may be run without checking.

Example: a technician asks an assistant for a PowerShell command to clear a print queue. The answer includes a cmdlet parameter that does not exist. Testing it in a lab, or checking official documentation, catches the problem before it reaches production.

### Accuracy

Even without outright hallucinations, answers can be outdated (the model's knowledge has a cutoff date), incomplete, or wrong for your specific version or environment. Treat AI output as a draft or a starting point. Verify it against authoritative sources, test it, and keep a human accountable for the final result.

## Private vs. public AI

| Aspect | Public AI service | Private (enterprise or self-hosted) AI |
|---|---|---|
| Who runs it | A provider, open to the general public | The organization, or a provider under a business contract |
| Data security | Data is sent to and processed by the provider; protections depend on its terms | Data stays within the organization's controls or contractual boundaries |
| Data source | Trained on broad data from many sources; the organization does not control it | Can be connected to the organization's own approved data |
| Data privacy | Prompts may be stored and, depending on the service terms and settings, used to improve the model | Contracts or self-hosting can prevent prompts from being retained or used for training |

### Data security

Anything typed into an AI tool is data leaving your hands. If a user pastes a customer list into a public chatbot, that is potentially a data breach, regardless of intent. Controls include approved-tool lists, data loss prevention (DLP) rules, and user training.

### Data source

Know where the model's information comes from. A private assistant grounded in the company knowledge base can answer "What is our VPN setup process?" accurately; a public model trained on general internet data can only guess. The quality and trustworthiness of the source data limits the quality of the output.

### Data privacy

Privacy regulations about PII and health data still apply when the data goes into an AI tool. Before enabling an assistant, organizations should review where prompts and outputs are stored, for how long, who can access them, and whether they are used for training.

## A sensible approach for technicians

1. Use only approved AI tools for work.
2. Never enter credentials, regulated data, or confidential information into unapproved tools.
3. Verify commands and scripts before running them, ideally in a test environment.
4. Watch for bias in outputs that affect people.
5. Disclose AI assistance where policy requires it.

## Exam tips

- A hallucination is confident but false output; the fix is verification, not trust.
- Bias comes from training data and can produce unfair results even when no one intended it.
- Public AI tools may retain or learn from what you type; private or enterprise tools give the organization more control over data.
- Pasting PII or confidential data into a public AI tool is a data security and privacy problem, even if the user meant well.
- AI policies typically cover approved tools, allowed data, human review, and disclosure to avoid plagiarism.
