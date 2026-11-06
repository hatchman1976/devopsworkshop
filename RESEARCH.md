# Workshop content research

Sources checked 6 November 2026. This document supports the workshop content and facilitator notes. Advice below combines the requested emphasis with the cited evidence. Interview formats and hiring expectations vary by employer and seniority.

## Presenter background verified in existing presentations

- SREcon26 `src/index.html`, `#whoami`, lines 111–152: Australia and United States imagery, ThousandEyes logo, “SWE/SRE Engineering Manager 15 years.”, AWS and data centre imagery, and `@hatchman76`.
- The more recent QCon26 `src/index.html`, lines 104–138, provides career roles suitable for a broad journey: Tester, Lead Tester, Business Analyst, Developer, Lead Developer, Technical Architect, .NET and SharePoint/BizTalk consulting, Configuration Management Lead, DevOps Engineer, DevOps Architect, and Head of Platform Engineering. These are role credits, not a dated chronological employment record. Avoid inventing dates, employers or qualifications.
- QCon26 `#whoami` notes, lines 166–175, confirm the same geography, employer and software/SRE management framing.
- SREcon26 `#takeaways`, `#what-about-expertise`, `#generative-AI-student-learning`, and `#ai-tool-or-operator` support the existing theme: useful AI productivity should coexist with engineers retaining causal understanding, learning through practice, and the ability to intervene when automation is wrong.
- Public presentation: [SREcon26](https://srecon26.hatchman76.com). Source projects: [SREcon26 source](https://github.com/hatchman1976/srecon26/blob/main/src/index.html) and [QCon26 source](https://github.com/hatchman1976/qcon26/blob/main/src/index.html). Career details were checked against the existing local checkouts; upstream line numbers may change.

## Role definitions and foundations

- **DevOps** describes collaboration and practices across software delivery and operation. “DevOps engineer” is a job title whose remit varies. AWS describes shared lifecycle responsibility, automation, infrastructure as code, CI/CD and operational feedback. Suggested slide: “Software engineering and infrastructure meet here.” [AWS: What is DevOps?](https://aws.amazon.com/devops/what-is-devops/)
- **Platform engineering** builds shared capabilities for internal users, typically application teams. Treat the platform as a product: learn developer needs, provide useful self-service paths, measure whether those paths help. [CNCF platform glossary](https://tag-app-delivery.cncf.io/wgs/platforms/glossary/), [CNCF maturity model](https://tag-app-delivery.cncf.io/whitepapers/platform-eng-maturity-model/)
- **SRE** applies software engineering to operating reliable services. Google's originating model explicitly hires software engineers to build systems that replace work traditionally performed by operators. Explain reliability in terms of users and tradeoffs, rather than making uptime the only goal. [Google SRE: Introduction](https://sre.google/sre-book/introduction/)
- Teach university study as a useful foundation in programming, operating systems, networks, algorithms and distributed systems, supplemented by practical operation and teamwork. Avoid the absolute claim that no relevant college course exists. Likewise, graduate candidates should develop fundamentals and evidence of learning, rather than expect to arrive as experienced experts in every infrastructure specialty.
- **Toil** is repetitive operational work that is automatable, reactive, lacks lasting value and grows with service size. Reduce it through engineering. Not every manual action is toil: exploration, incident judgment and a reviewed one-off action can be valuable. [Google SRE: Eliminating Toil](https://sre.google/sre-book/eliminating-toil/)
- **SRE fundamentals**: service level indicator (SLI), service level objective (SLO), error budget, useful alerts, safe change, incident response, learning after failure and capacity planning. An SLO is a target for user-facing reliability, and an error budget helps prioritize reliability against other work. [Google SRE Workbook: Implementing SLOs](https://sre.google/workbook/implementing-slos/)

## CV and ATS advice

- Treat ATS compatibility as a practical requirement alongside readable, honest evidence for people. Avoid promising a universal “ATS score” or guaranteed interview threshold. ATS products and employer configurations differ.
- Use a simple single-column document, ordinary section headings, selectable text, consistent dates and clear role titles. Keep name and contact details in the document body. Follow the employer's requested format and verify the extracted or parsed information when the application offers a preview. Greenhouse identifies columns, graphics, image-only documents, tables, headers/footers and text boxes as possible parsing problems. [Greenhouse: Unsuccessful resume parse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)
- Tailor each application to the actual job. Use the role's terminology where it truthfully describes demonstrated experience. Prioritize relevant projects, internships, coursework and practical work. Harvard advises tailoring, concise organization, clear impact, and knowing one's material accurately. [Harvard MCS: Impactful resumes](https://careerservices.fas.harvard.edu/resources/hes-create-impactful-resumes-and-cover-letters/)
- Two pages is a sensible target or ceiling for this workshop. A strong single page can suit a new graduate. Country and employer norms vary. Keele explicitly gives a two-page norm with some employers preferring one page and says no universal CV model works for every person and employer. [Keele: Making applications](https://www.keele.ac.uk/careers/students/adviceandguidance/makingapplications/)
- Explain knockout application questions separately from CV parsing. Greenhouse documents configurable rejection based on answers to questions. Do not imply every ATS rejects applicants through a keyword score. [Greenhouse: Auto-reject](https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject)
- Replace vague claims such as “world-class excellence” with what was built, the candidate's contribution and the observed outcome. If quoting money saved, p95/p99 latency, throughput, traffic saturation or capacity, be ready to explain the baseline, measurement period, denominator, method, tradeoffs, individual contribution and uncertainty. Label practice examples as fictional. Do not manufacture numbers to improve a CV.

## Interview process and preparation

Present the recruiter screen, hiring manager discussion, technical task or take-home, coding, system design and SRE fundamentals as a **common menu**, not a mandatory sequence. Some employers combine, reorder or omit rounds. Ask the recruiter about format, scope, timing, accommodations, evaluation and permitted AI/tool use. GitLab's published SRE process is one concrete example of a questionnaire, screen, technical discussion, team interviews and manager discussion. [GitLab SRE job family](https://handbook.gitlab.com/job-description-library/engineering/infrastructure/site-reliability-engineer/)

Recommended preparation prompts:

- Recruiter: concise motivation, relevant experience, practical constraints and thoughtful questions about the role.
- Hiring manager: a project the candidate owned, a difficult bug, collaboration, feedback and a learning example. Coursework and group projects count when explained honestly.
- Technical task: clarify acceptance criteria, timebox, document assumptions and tradeoffs, provide run instructions, include focused tests, and discuss what would change for production. For take-homes, clarify expected time and scope before starting.
- Coding: choose a fluent language, clarify inputs, describe a plan, handle errors and edge cases, test the result and explain complexity. SRE-adjacent practice could parse log lines and aggregate errors while tolerating malformed input.
- System design: clarify users, workload and reliability requirements, estimate scale, sketch a simple design, identify failures, discuss consistency, timeouts/retries, backpressure, observability, security, deployment and cost.
- Fundamentals: diagnose before changing things, formulate a hypothesis, choose evidence, reduce user impact, verify recovery, then discuss prevention and learning.

Microsoft's official interview guidance supports clarification, planning, coding in a strong language, testing, edge cases, networking and distributed-system tradeoffs. It is an example of employer expectations, not a universal graduate syllabus. [Microsoft: Technical interviews](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing)

Role-specific depth can include Linux processes, permissions, filesystems, sockets and resource pressure; Windows services, event logs and PowerShell; cloud IAM/networking/storage/managed services and costs; or containers and Kubernetes scheduling, networking, probes, requests/limits and rollout behavior. Kubernetes supports both Linux and Windows worker workloads, with distinct operating-system constraints. Do not teach Linux-specific mechanisms as universal Windows behavior. [Kubernetes: Windows containers](https://kubernetes.io/docs/concepts/windows/intro/)

## AI, open models and agents

- AI can help draft scripts, CLI commands, tests and investigations. Treat this as a useful workflow to evaluate on one's own tasks, not a universal measured productivity claim. Confidence of presentation does not establish correctness. Candidates should explain commands and code, validate assumptions, inspect effects, test in a disposable environment and keep production authority with approved humans and systems.
- Experience with approved major-provider tools and APIs is useful. Hands-on local/open-model experience can add evidence: model selection, serving, retrieval, quantization, adapters or fine-tuning, evaluation and resource cost. These are learning opportunities rather than universal hiring requirements.
- **Open-weight** does not automatically mean **open source**. Downloadable weights alone do not establish access to all materials and permissions needed to study, modify and share the system. Check the exact model license, data information, code and parameters. [Open Source Initiative: Open Source AI Definition](https://opensource.org/ai/open-source-ai-definition)
- Prefer the simplest workflow that passes task-specific checks. Route routine work to an adequate cheaper/faster model and escalate genuinely difficult work. Parallel agents can handle independent work, but add token use, coordination and failure paths. Judge quality, cost, latency and verification effort together. Anthropic documents these tradeoffs and routing/parallelization patterns. [Anthropic: Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- Reasoning settings affect latency and billed token use. Exact controls differ by model and change over time, so teach evaluation and budgeting rather than a fixed “best” setting. [Claude platform: Extended thinking](https://platform.claude.com/docs/en/build-with-claude/extended-thinking)
- **OpenClaw** is an agent framework/runtime, not a language model or a fine-tuning method. Its documented multi-agent setup provides separate workspaces, session state and model configuration. Workspace separation alone is not a hard security sandbox. Mention as an optional project example, with tool permissions and safe test boundaries. [OpenClaw: Multi-agent routing](https://docs.openclaw.ai/concepts/multi-agent)

## Short workshop exercises

1. **Role sorting, 3 minutes:** compare a developer self-service request, repetitive alert response and a risky deployment. Discuss who might own the work and what software could improve it.
2. **CV rewrite, 5 minutes:** replace a vague fictional “world-class cloud expert” bullet with a truthful project, contribution and test result. Then tailor it to a Kubernetes role and a Windows role without inventing experience.
3. **Explain the metric, 3 minutes:** challenge a fictional “reduced latency by 40%” claim. Ask which percentile, baseline, load, measurement window and tradeoffs support it.
4. **Coding, 8 minutes:** aggregate 5xx errors by service from sample logs, ignoring or reporting malformed records. Discuss tests and memory bounds.
5. **Design, 8 minutes:** design a small workshop registration service. Add a traffic spike, duplicate requests and a failed dependency one at a time.
6. **SRE scenario, 5 minutes:** p95 latency rises after a release, errors remain flat and saturation increases. Ask what evidence to request, how to mitigate safely, and how to tell whether users recovered.
7. **AI review, 5 minutes:** inspect an AI-generated command in a disposable example. Ask about target, permissions, read/write effects, failure modes and tests. No production credentials or real destructive command execution.

Timing is a facilitator choice. Select exercises to suit the available session duration rather than implying every workshop must contain every exercise.
