# DevOps, platform engineering & SRE graduate workshop

An [impress.js](https://impress.js.org/) workshop by Andrew Hatch for recent graduates exploring engineering careers at the intersection of software and infrastructure.

The deck has **41 slides**, five practical exercises and speaker notes throughout. It follows the recent QCon and SREcon theme: pale blue canvas, Archivo Black headings, Comic Neue body text, Open Sans tables, familiar artwork and emojis. Every slide sits on a horizontal canvas and navigation moves left to right without wrapping at either end.

- Intended site: https://devopsworkshop.hatchman76.com
- Intended personal repository: https://github.com/hatchman1976/devopsworkshop
- Hosting and human-run publication: [DEPLOYMENT.md](DEPLOYMENT.md)

## Local preview

`src/` is the entire deployable website. There is no build step and no npm runtime dependency. All fonts, images and the Impress runtime are self-hosted.

Use Python 3 for the preview server and Node.js 20.11 or later for checks:

```bash
npm run check
npm run serve
```

Open http://127.0.0.1:8001/ . The companion reading and exercise page is http://127.0.0.1:8001/resources.html .

Controls:

- **Right / Left**, **Page Down / Page Up**, or **Space / Shift+Space**: move one slide.
- **Home / End**: jump to the first or last slide.
- **N**: speaker notes and sources. Notes are part of the public website.
- **G**: slide list. **Esc** closes an open dialog.
- Back/Next buttons and horizontal swipes support touch devices. Landscape provides more room for the fixed slide canvas.
- A slide's URL hash can be bookmarked or shared. Reduced-motion preferences disable camera animation.

## Workshop flow

The suggested session is **90 minutes**. Adjust discussion and exercises for the audience.

| Slides | Focus | Suggested time |
| --- | --- | --- |
| 1–4 | Welcome, room check and career background | 8 min |
| 5–10 | Role definitions, foundations, automation and portfolio | 10 min |
| 11–17 | Interview overview, ATS, tailoring and CV exercise | 15 min |
| 18–20 | Recruiter, hiring manager and technical task | 6 min |
| 21–24 | Coding and system design exercises and debrief | 20 min |
| 25–31 | SRE exercise, OS/cloud/Kubernetes depth and questions | 13 min |
| 32–38 | AI, command review, models, agents and cost | 12 min |
| 39–41 | Practice plan, takeaways and discussion | 6 min |

For 60 minutes, use the CV and incident exercises in the room and leave coding, design and AI review as follow-up practice. For 45 minutes, use slides 1, 3–6, 9, 11–20, 25–26, 30–33 and 39–41, with one exercise and discussion. The slide list supports these jumps without changing the source deck.

Slide notes include facilitator prompts, evidence limits, suggested answers and primary-source links. The resources page repeats the exercise briefs and reading links in a normal scrolling layout. The technical exercises use fictional situations and do not require any cloud or production access.

## Content principles

- ATS preparation means clear parsing, truthful role terminology and relevant evidence. Products and employer configurations vary; there is no universal ATS score.
- Two pages is a useful CV target or ceiling, with a strong single page appropriate for some new graduates. Employer and local conventions take precedence.
- Degree foundations support these roles, alongside practical experience and other routes. No claim is made that specialist courses do not exist.
- Reduce repetitive toil through engineering while retaining useful human judgment.
- Treat AI fluency as useful project evidence. Open-weight models, model adaptation and agent frameworks are optional areas for deeper experience rather than universal graduate requirements.
- Career facts come from the existing SREcon26 and QCon26 presentations. Role credits are grouped themes, not a dated employment chronology.

[RESEARCH.md](RESEARCH.md) records the evidence and nuance. [src/ASSETS.md](src/ASSETS.md) records artwork, runtime and typography provenance. Fictional sample metrics must never be presented as a candidate's own results.

## Verification

```bash
npm run check
node --check src/main.js
node --test scripts/deploy.test.mjs
npm run check:browser
```

The browser check requires Playwright and Chromium/Chrome. It uses an installed Playwright package or the Codex bundled runtime and does not add a website runtime dependency. It starts a local preview server if needed, checks every slide at desktop, tablet and phone sizes, verifies keyboard/touch controls and saves ignored screenshots and contact sheets under `.qa/`.

Terraform formatting, validation and mock-provider tests are described in [terraform/README.md](terraform/README.md). Mock tests do not verify real AWS permissions, DNS ownership or the live account. Real planning and all cloud mutations belong in the maintainer's human-only privileged terminal.

## Hosting

The prepared infrastructure targets personal AWS account **736654693886**, with `devopsworkshop.hatchman76.com` in the existing `hatchman76.com` Route 53 zone. It uses a private S3 bucket, CloudFront Origin Access Control, HTTPS, an ACM certificate in `us-east-1`, security headers and isolated Terraform state keys in the existing personal state bucket.

Terraform creates hosting infrastructure. The separately guarded human-run script publishes the contents of `src/` and invalidates CloudFront. No automated apply or deployment workflow is included. Follow [DEPLOYMENT.md](DEPLOYMENT.md) from a human-only privileged terminal. Project identity and production boundaries are in [AGENTS.md](AGENTS.md).

## Rights

Copyright © 2026. All rights reserved for presentation content and artwork unless separately licensed. Third-party runtime and font licenses are retained with their files. Logos remain the property of their respective owners.
