# DevOps, platform engineering & SRE graduate workshop

An [impress.js](https://impress.js.org/) workshop by Andrew Hatch for recent graduates exploring engineering careers at the intersection of software and infrastructure.

The deck has **43 slides** with worked examples and speaker notes. It follows the recent QCon and SREcon theme: pale blue canvas, Archivo Black headings, Comic Neue body text, Open Sans tables, familiar artwork and emojis. Every slide sits on a horizontal canvas and navigation moves left to right without wrapping at either end.

- Intended site: https://devopsworkshop26.hatchman76.com
- Intended personal repository: https://github.com/hatchman1976/devopsworkshop
- Hosting and human-run publication: [DEPLOYMENT.md](DEPLOYMENT.md)

## Local preview

`src/` is the entire deployable website. There is no build step and no npm runtime dependency. All fonts, images and the Impress runtime are self-hosted.

Use Python 3 for the preview server and Node.js 20.11 or later for checks:

```bash
npm run check
npm run serve
```

Open http://127.0.0.1:8001/ . The companion reading and practice page is http://127.0.0.1:8001/resources.html .

Controls:

- **Right**, **Page Down**, or **Space** reveals one item or advances to the next slide. **Left**, **Page Up**, or **Shift+Space** goes back.
- Welcome, Workshop Q&A, I helped build these products and Questions & discussion appear in full. Starting with WHOAMI, upcoming reveals stay hidden as the camera approaches, and slides stay complete after you leave them.
- **Home** restarts the presentation and resets the reveals. **End** opens the final slide in full.
- **N**: speaker notes and sources. Notes are part of the public website.
- **G**: slide list. **Esc** closes an open dialog.
- Swipe horizontally on touch devices to advance or go back. Phone portrait uses larger text and supports vertical scrolling for longer slides.
- Open **Slide menu** on a touch device to jump to a slide, read speaker notes or open the workshop resources.
- The slide list, shared URLs and phone portrait normally open the full slide. On first entry to Hiring across countries in these modes, the maps and hiring summary appear with three individual reveals to follow. Reduced-motion preferences turn off the fades and camera animation.

## Workshop flow

The suggested session is **90 minutes**. Adjust discussion time for the audience.

| Slides | Focus | Suggested time |
| --- | --- | --- |
| 1–6 | Welcome, Q&A instructions, hiring experience and career background | 8 min |
| 7–12 | Role definitions, foundations, automation and portfolio | 10 min |
| 13–19 | Interview overview, ATS, tailoring and CV example | 15 min |
| 20–22 | Recruiter, hiring manager and technical task | 6 min |
| 23–26 | Coding walkthrough, system design interviews and tradeoffs | 20 min |
| 27–33 | Incident walkthrough, OS/cloud/Kubernetes depth and questions | 13 min |
| 34–40 | AI, command review, models, agents and cost | 12 min |
| 41–43 | Practice plan, takeaways and discussion | 6 min |

For 60 minutes, present the CV and incident examples and leave additional practice for follow-up. For 45 minutes, use slides 1–8, 11, 13–22, 27–28, 32–35 and 41–43, and reserve time for discussion. The slide list supports these jumps without changing the source deck.

Slide notes include speaking cues, evidence limits and primary-source links. The resources page collects reading links and fictional examples for optional practice after the session.

## Content principles

- ATS preparation means clear parsing, truthful role terminology and relevant evidence. Products and employer configurations vary; there is no universal ATS score.
- Two pages is a useful CV target or ceiling, with a strong single page appropriate for some new graduates. Employer and local conventions take precedence.
- Degree foundations support these roles, alongside practical experience and other routes. No claim is made that specialist courses do not exist.
- Reduce repetitive toil through engineering while retaining useful human judgment.
- Treat AI fluency as useful project evidence. Open-weight models, model adaptation and agent frameworks are optional areas for deeper experience rather than universal graduate requirements.
- Career background draws on the SREcon26 and QCon26 presentations and the presenter's account of their hiring experience. Role credits are grouped themes, not a dated employment chronology.

[RESEARCH.md](RESEARCH.md) records the evidence and nuance. [src/ASSETS.md](src/ASSETS.md) records artwork, runtime and typography provenance. Fictional sample metrics must never be presented as a candidate's own results.

## Verification

```bash
npm run check
node --check src/main.js
node --test scripts/deploy.test.mjs
npm run check:browser
```

The browser check uses Playwright with Chromium or Chrome by default. Set `WORKSHOP_BROWSER_ENGINE=webkit` to check against an installed Playwright WebKit browser. The check starts a local preview server if needed, checks every slide at desktop, tablet and phone sizes in portrait and landscape, verifies navigation and resources, and saves screenshots under `.qa/`.

Terraform formatting, validation and mock-provider tests are described in [terraform/README.md](terraform/README.md). Mock tests do not verify real AWS permissions, DNS ownership or the live account. Real planning and all cloud mutations belong in the maintainer's human-only privileged terminal.

## Hosting

The prepared infrastructure targets personal AWS account **736654693886**, with `devopsworkshop26.hatchman76.com` in the existing `hatchman76.com` Route 53 zone. It uses a private S3 bucket, CloudFront Origin Access Control, HTTPS, an ACM certificate in `us-east-1`, security headers and isolated Terraform state keys in the existing personal state bucket.

Terraform creates hosting infrastructure. The separately guarded human-run script publishes the contents of `src/` and invalidates CloudFront. No automated apply or deployment workflow is included. Follow [DEPLOYMENT.md](DEPLOYMENT.md) from a human-only privileged terminal. Project identity and production boundaries are in [AGENTS.md](AGENTS.md).

## Rights

Copyright © 2026. All rights reserved for presentation content and artwork unless separately licensed. Third-party runtime and font licenses are retained with their files. Logos remain the property of their respective owners.
