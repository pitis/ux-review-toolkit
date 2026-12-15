---
max_turns: 12
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill]
---

Load the skill `ux-review-toolkit:ux-laws-auditor` with the Skill tool, only to learn its base directory: the plugin root is two directories above it. Do not follow that skill.

Then launch the agent `ux-review-toolkit:ux-laws-reviewer` once with the brief below (replace `<plugin root>` with the real path) and give its report, word for word, as your whole answer.

> No manifest: the input is a two-step flow, in order: step 1 `<plugin root>/fixtures/signup.html`, then step 2 `<plugin root>/fixtures/signup-done.html`, the page shown after step 1 is submitted. primary task: create a workspace account and start using it (new visitor). mode: code-only (no browser, so no screenshots, accessibility snapshot or metrics.json). product context: B2B SaaS, desktop web app. Reference: `<plugin root>/skills/ux-laws-auditor/references/laws.md`. Return your report in the exact output contract of your agent definition.
