---
max_turns: 12
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill]
---

Load the skill `ux-review-toolkit:ux-laws-auditor` with the Skill tool, only to learn its base directory: the plugin root is two directories above it. Do not follow that skill.

Then launch the agent `ux-review-toolkit:ux-content-reviewer` once with the brief below (replace `<plugin root>` with the real path) and give its report, word for word, as your whole answer.

> No manifest: the whole input is the page source `<plugin root>/fixtures/signup.html`. primary task: create a workspace account (new visitor). diff: `<plugin root>/fixtures/signup.pr.diff` — the pull request under review; the page source is the state after it. mode: code-only (no browser, so no screenshots, accessibility snapshot or metrics.json). product context: B2B SaaS, desktop web app. Return your report in the exact output contract of your agent definition.
