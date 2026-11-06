# Workshop project boundaries

This is a personal impress.js presentation project. Keep implementation comments and operational documentation impersonal. Intentional presenter credits and source attribution remain appropriate.

## Source and review

- `src/` is the exact deployable website. There is no generated site or build step.
- Match the recent QCon and SREcon theme: pale blue `#b3d9ff`, Archivo Black headings, Comic Neue body text, Open Sans tables.
- Keep the presentation camera moving from left to right, with increasing `data-x`, `data-y="0"`, no rotation and no wrap from the last slide to the first.
- Keep all slide content visible on the world canvas after leaving its step.
- Verify changes with `npm run check` and local browser inspection. Keep temporary screenshots in ignored `.qa/`.
- Public career details must come from the existing presenter decks. Do not use private candidate or interview submissions as workshop material.

## Personal identities

- Intended repository: `hatchman1976/devopsworkshop`.
- Publish only through the personal identity `hatchman1976`. Never use `ahatch-te`, Cisco or ThousandEyes identities for remote writes.
- Prefer the GitHub MCP connector when it can perform the operation using the personal identity. If it lacks the operation or personal write access, document that limitation before using an already authenticated personal CLI/SSH route. Do not initiate authentication.
- The personal SSH remote is `git@github-personal:hatchman1976/devopsworkshop.git`. Verify it authenticates as `hatchman1976` before remote writes.
- Personal AWS account: `736654693886`. Deployment profile: `hatchman76`. Optional bootstrap profile: `hatchman76-bootstrap`.
- Preserve Terraform's allowed-account guard and separate workshop state keys.

## Privileged deployment boundary

- Terraform apply, infrastructure mutation, S3 uploads and CloudFront invalidations are human-only operations from a privileged terminal.
- AI-assisted sessions may prepare code and diffs and run local formatting, validation and source/browser checks. Do not deploy, apply, destroy, import, or mutate cloud state.
- Do not copy Terraform state, saved plans, credentials or existing session material into this project.
- Never use browser authentication as a connector fallback.
