# AGENTS.md

This repository is being converted into a custom multi-page wedding website for Talia and Craig.

## Resume reminder - 2026-11-21

The full website completion goal was paused on November 21 and Craig explicitly resumed it on November 22, 2026. Continue with Chrome and the separate design and technical reviewers as required in the workflow below. Stay's pending-content presentation now has both final approvals; see DESIGN_DECISIONS.md. If a later session starts without clear intent to continue, check whether Craig wants to resume the unfinished goal.

November 22, 2026 handoff: Craig narrowed the immediate focus to Home, Events, and household RSVP; defer Our Story. The five-photo Home carousel and household RSVP flow are implemented locally. Technical final review approved its working-tree candidate; design review is blocked only on fresh rendered Chrome and interaction evidence. Before marking these changes complete or starting unrelated significant work, use Chrome at 390x844, 768x1024, and 1440x1000, verify all five carousel images and keyboard/reduced-motion behavior, and review Events plus RSVP entry/form/validation/success. See the latest checkpoint in DESIGN_DECISIONS.md and queue in feature_list.txt. Personal photos and review captures remain local and ignored.

Before the next styling or visual redesign work, inspect Craig's [Wedding Moodboard in Canva](https://www.canva.com/design/DAHbCRQRzOo/cQfoypQUatm2IZzz-4wbYQ/view#35), then use it to guide the site's styling. Chrome inspection on November 22 confirmed that viewer page 35 of 40 is titled "color palettes" (the slide's printed number is 26). It contains several palette references; exact swatch values and the chosen combination have not been confirmed. Read the references before changing the site's palette. The shared view link works in Chrome without the Canva plugin; direct Canva tools require its plugin and account connection.

## Git branching and integration

- The active development integration branch is `redesign/homepage-approved`. It contains the current approved homepage and is the base for ongoing page work.
- Start a short-lived feature branch from `redesign/homepage-approved` for each substantial page or coherent feature (for example, `feature/events-page`). After the work passes the required checks and independent reviews, merge that branch back into `redesign/homepage-approved`.
- Git's `main` branch is the original template. Do not merge ongoing page work into `main`; use it only when Craig explicitly authorizes a release integration.
- `redesign/editorial-wedding-site` is superseded for new work. Preserve its existing checkout and uncommitted files; do not reset, clean, or use it as the base for new feature branches unless Craig directs otherwise.
- `experiment/hero-with-names` records the approved homepage experiment at the same starting commit as `redesign/homepage-approved`; continue product development on `redesign/homepage-approved`.

Personal photographs are kept locally in the ignored pictures_to_use/ folder and must not be committed or pushed.

November 22, 2026: Craig chose one invitation code per household, with separate RSVP/event/dietary responses for each named person. The current completion target is a verified local site with clearly marked pending content; deployment and real guest-list/credential issuance are outside this phase. Use the shared Canva link through Chrome; installing Canva is optional.

Before substantial UI or architecture work, read PROJECT_BRIEF.md.

## General rules

- Preserve working backend functionality unless explicitly asked to change it.
- Do not remove RSVP, authentication, database, or admin functionality merely because it is not currently visible in the redesign.
- Prefer incremental changes over large rewrites.
- Keep the application running after each meaningful change.
- Run the project's linting, type checking, and relevant tests before considering a task complete.
- Fix errors introduced by your changes.
- Keep the user's personal photographs and review images local. Never add or force-add them to Git, including copies under public/. Before a commit or push, check staged/tracked image paths; the existing template illustration and code-native icons are not personal photographs. Adding a personal photo to a public website or remote asset store requires a separate user decision.

## Design

The existing visual design is not authoritative.

Follow PROJECT_BRIEF.md for visual direction.

Read DESIGN.md and DESIGN_DECISIONS.md before homepage work. These documents capture the approved Italian Journal / Editorial Cover direction and supersede conflicting template visual guidance in CLAUDE.md. Record accepted design changes and material verification limits in the project files.

The site is English-only. Journal styling is an aesthetic direction, not a public journal title or edition label.

Do not default to generic AI-generated UI patterns such as:
- grids of rounded cards
- excessive pills
- glassmorphism
- gradients without a design reason
- generic SaaS layouts

The design should be editorial, photography-led, and appropriate for a luxury Italian destination wedding.

## Architecture

This must remain a true multi-page Next.js application.

Prefer reusable components and shared layouts.

Avoid duplicating wedding information across routes.

Where content is likely to change, prefer structured configuration/data.

## Workflow

### Required independent reviews

Follow [REVIEW_WORKFLOW.md](REVIEW_WORKFLOW.md). The user explicitly requested separate design and technical reviewer agents before substantive implementation and after every significant website change, regardless of deployment.

- The **primary implementation agent** must spawn both `design_reviewer` and `technical_reviewer` for a preflight review of the proposed approach before substantive implementation. Wait for both reports and resolve approach blockers before editing.
- After each coherent significant change and applicable checks, obtain both independent final reviews of the actual candidate before marking it complete or starting unrelated significant work. This applies to local and uncommitted changes even when no push or deployment is planned. Fix blockers and renew affected reviews after later edits; stale sign-offs do not cover changed content.
- Use the significance guidance in REVIEW_WORKFLOW.md; group related edits into one change rather than reviewing every keystroke. When uncertain, require review. Before any later push or deployment, verify the candidate still matches the reviewed contents; unchanged contents do not need a duplicate review just for deployment.
- Read the definitions in [.codex/agents/design_reviewer.toml](.codex/agents/design_reviewer.toml) and [.codex/agents/technical_reviewer.toml](.codex/agents/technical_reviewer.toml). If named role selection is unavailable, pass each file's complete `developer_instructions` and task context to its separate spawned reviewer. A task name alone does not load the definition.
- Reviewers inspect and report only: do not implement, publish, or spawn more reviewers. This section's orchestration requirements apply to the primary agent, preventing recursive review delegation.
- Design review follows the latest approved project direction and requires current rendered evidence for UI approval. Explicitly report missing required verification. Design may be `NOT_APPLICABLE` only when there is no UI or website-content impact; technical review still applies.
- Reviews remain scoped to the requested change. Separate blockers from optional suggestions, preserve deferred user decisions, and summarize both verdicts and verification limits. Reviewer approval does not authorize publication or enforce Git/Vercel restrictions.

### Project records

The user's feature queue is feature_list.txt in the project root. Keep this as the single feature queue; do not create a duplicate elsewhere.

Read [BACKLOG.md](BACKLOG.md) for open decisions, required follow-up, and optional ideas. [README.md](README.md#project-status-and-pending-work) links the project status sources. Keep the backlog current alongside the feature queue, recording completed items and changed decisions. Never store private guest lists or issued credentials in these files.

When the user asks about project status, pending items, or what to address next, inspect the current implementation and verification notes in DESIGN_DECISIONS.md as well as BACKLOG.md and feature_list.txt. Reconcile the sources; do not report stale backlog items as still pending when the code or a later user decision resolves them. Distinguish implemented features, unverified behavior, open decisions, required inputs, and optional ideas.

For large changes:

1. Inspect the relevant existing code first.
2. Explain the proposed approach.
3. Identify functionality that must be preserved.
4. Implement the change.
5. Run checks.
6. Summarize changed files and any remaining issues.

Do not redesign multiple major pages simultaneously unless explicitly requested.

## Content

Do not invent final wedding logistics, addresses, venues, dates, hotel recommendations, shuttle details, or RSVP rules.

Use clearly identifiable placeholder content when information is unknown.

## Responsive design

Always verify layouts conceptually at:
- mobile
- tablet
- desktop

Mobile must not be treated as a shrunk desktop layout.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
