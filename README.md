# ux-review-toolkit

Multi-agent UX review for Claude Code. One command, five independent lenses, one merged report — the same shape as a multi-agent PR review, applied to a screen instead of a diff.

```
/ux-review-toolkit:ux-review /contacts
/ux-review-toolkit:ux-review https://app.example.com/settings a11y content
/ux-review-toolkit:ux-review /signup /onboarding /dashboard
/ux-review-toolkit:ux-review ./shots/checkout-step-2.png
/ux-review-toolkit:ux-review #412 --comment
```

## What runs

The orchestrator captures evidence **once**, then launches the selected lenses in parallel. Agents never touch the browser; they get files.

What it captures: full-page screenshots at 1440 and 390, the accessibility tree, the console, the dark theme if the app has one, the first keyboard focus stop, reachable empty/error/dialog states, and `metrics.json` — values measured in the page by `skills/ux-review/assets/measure.js`: contrast ratio and target size per control, low-contrast text, tab order, clipped labels, click targets the keyboard cannot reach, sideways overflow at 320px, load timing. Contrast and target-size findings cite a measured number, not an estimate from a screenshot.

| Lens | Agent | Asks | Cites |
|---|---|---|---|
| `laws` | `ux-laws-reviewer` | Which cognitive law does this element break? | Hick's, Fitts's, Jakob's, Miller's, Gestalt, Tesler's, Peak-End, Von Restorff, Doherty, Choice Overload, Cognitive Load, Mental Model, Visibility of System Status, … |
| `behavior` | `ux-behavior-reviewer` | Where does the screen lose the user on the way to its target action? | Funnel stage (Cue → Reaction → Evaluation → Ability → Timing → Experience) + behavior-design pattern |
| `visual` | `ux-visual-reviewer` | How does it score on the ten usability heuristics; is the hierarchy right? | Nielsen H1–H10 scored 0–4, Shneiderman closure and user control, hierarchy, consistency, template tells |
| `a11y` | `ux-a11y-reviewer` | Names, roles, landmarks, contrast, targets, keyboard, focus? | WCAG 2.2 success criteria |
| `content` | `ux-content-reviewer` | Does every string, state, and locale say the right thing? | Copy rules, state coverage, missing i18n keys, truncation risk |

Findings from all lenses share one shape (`element / ref / finding / basis / severity / evidence-type / evidence / fix`). `ref` is the element's id in `metrics.json`, so the merge groups findings by id instead of by matching five descriptions of the same button. `evidence-type` says how the defect is established: `measured` (a value or fact that can be re-checked against a rule — a contrast ratio, a target size, a missing name), `observed` (the thing is in the evidence and the defect is the lens's judgement of it) or `inferred` (reasoning about what users will do). The report ranks P0 → P3, then by evidence type; a finding that is only inferred is capped at P1. The number of lenses that flagged something is shown, but it is not a confidence score: the lenses are told not to overlap.

Every lens ranks severity against one **primary task**, which the orchestrator names once in the evidence manifest. If a lens fails or hits its turn limit, the report says which one and why instead of counting it.

## Targets

| Argument | Behaviour |
|---|---|
| `/route` | Route on the project's dev stack. Base URL and login are read from the project's `CLAUDE.md` / `.env`. |
| `https://…` | Any reachable URL. |
| `/a /b /c` | Flow: two or more routes or URLs, reviewed as one journey in the order given. Each step is captured and measured, with its load time, so the lenses can judge what a single screen cannot: closure after an action, memory across steps, progress, waiting. |
| `shot.png …` | Screenshot-only mode: no capture, no accessibility tree; the report says what could not be verified. |
| `path/Component.vue` | Finds the route that renders it and captures that; otherwise code-only mode. |
| `#123` | Pull request: maps changed UI files to routes, captures those, and gives the lenses the diff. Every finding is marked `introduced` or `pre-existing`. `--comment` posts the summary and the introduced findings to the PR — never without the flag, and never the problems the PR did not touch. |

Evidence and the report land in the session scratchpad, never in a repository.

## Publish as a page

```
/ux-review-toolkit:ux-report /checkout
/ux-review-toolkit:ux-report /settings --update https://claude.ai/artifact/…
```

Turns a review into a published artifact: **Open** and **Fixed** tabs, numbered severity dots on the screenshots, cards that name the UX law each issue breaks, filters by severity and page, and before/after pairs for every visible fix. It takes the reviewed project's own design — colours, fonts, radius from its CSS tokens, Tailwind/UI-kit theme or the running app — so each report looks like the product it reviews. The page is a fixed template (`skills/ux-report/assets/template.html`); a run only writes `data.json` and the screenshots, and `--update` adds another page to an existing report.

## Install

**Claude Code plugin** (agents + command):

```
claude plugin marketplace add pitis/ux-review-toolkit
claude plugin install ux-review-toolkit
```

**Skills only** (Claude Code, Cursor, Codex — via [skills.sh](https://skills.sh)):

```
npx skills add pitis/ux-review-toolkit
```

This installs `ux-review`, `ux-report`, `ux-laws-auditor`, and `ux-behavior-design` as plain skills. Without the plugin's agents, `ux-review` runs the five lenses sequentially in one context instead of in parallel.

## Requirements

- Live capture needs a browser automation tool in the session — Playwright MCP or Chrome automation. Without one, pass screenshots. Measurements need the tool's evaluate/JavaScript call; dark-theme capture needs media emulation (Playwright MCP has both). If another session holds the browser (`Browser is already in use`), the run falls back to screenshot-only mode and says so.
- `gh` for PR targets.
- `ux-report` needs Node and a Claude Code session with Artifacts, which it publishes to.
- After installing the plugin, **restart Claude Code** before the agents resolve by name; in the same session the orchestrator falls back to `general-purpose` agents reading the definitions, which produces the same reports.

## Cost

A full five-lens run on a real screen with source is heavy. Before 0.4.0 it was roughly 150–250k tokens and 5–8 minutes per lens, in parallel; since then each lens reads only the evidence listed for it, and the two checklist lenses (`a11y`, `content`) run on Sonnet while the three judgement lenses use the session's model. Change `model:` in `agents/*.md` if you want otherwise. Narrow with aspects (`/ux-review-toolkit:ux-review /route laws a11y`) when you only need some of them.

## Testing

```
node --test skills/ux-review/assets/measure.test.mjs skills/ux-report/assets/build.test.mjs
claude plugin eval . --ablation none --judge-model sonnet --threshold 0.9
```

`fixtures/` holds three small pages with known, seeded defects (an unlabelled field, 2.54:1 hint text, a count that contradicts the table, a second step that asks for the same name again, …). `evals/` has seven cases — every lens on a single screen, the laws lens on the two-step flow, and the content lens on a pull-request diff. Each runs one lens on a fixture's source, and each grader checks one thing: a seeded defect is found, a correct element is *not* reported, the finding fields are there, or a finding is marked `introduced` / `pre-existing`. Run it before and after changing a lens prompt or the law catalogue. `--ablation none` is needed because the cases launch the plugin's own agents, which a no-plugin arm does not have. `--judge-model sonnet` matters: the default judge (Haiku) marks defects as missing that are in the report, because lens reports are long. A lens does not find exactly the same things on every run, so judge a change on the default three runs per case, not on one.

The evals read source only. To check the measured path, serve the repo (`python3 -m http.server`) and run `/ux-review-toolkit:ux-review http://localhost:8000/fixtures/signup.html`: `metrics.json` should list the hint text at 2.54:1, the 16px password button as `small` and `unnamed`, and "Continue with Google" as `clickable-not-control`.

## Layout

```
.claude-plugin/plugin.json        plugin manifest
.claude-plugin/marketplace.json   lets the repo be added as a marketplace
skills/ux-review/                 orchestrator; assets/measure.js is the in-page measurement
skills/ux-report/                 publishes a review as a tabbed before/after artifact
                                  (test the build: node --test skills/ux-report/assets/build.test.mjs)
skills/ux-laws-auditor/           audit protocol; references/laws.md is the law catalogue
skills/ux-behavior-design/        behavior-design reference (roadmap.sh/ux-design distillation)
agents/ux-*-reviewer.md           the five lenses
fixtures/                         pages with seeded defects
evals/                            `claude plugin eval` cases over the fixtures
```

## License

MIT
