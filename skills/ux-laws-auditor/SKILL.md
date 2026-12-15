---
name: ux-laws-auditor
description: Use when asked to audit, review, or critique an existing screen, screenshot, wireframe, component, form, table, settings page, onboarding, or checkout for usability friction and cognitive load, and the reviewer needs each finding tied to a named UX law (Hick's, Fitts's, Jakob's, Miller's, Gestalt, Peak-End, Tesler's, Von Restorff, Doherty, Choice Overload, Cognitive Load, Mental Model). Triggers on "UX audit", "usability review", "why does this feel clunky", "too many options", "hard to find", "confusing layout", "cognitive load". Not for designing behavior-change flows or persuasion mechanics (use ux-behavior-design) or for implementing the fixes.
---

# UX Laws Auditor & Behavioral Design Skill

## Core Purpose
Analyze user interfaces, interaction patterns, product specs, and visual layouts against established cognitive psychology and UX design principles. Identify design friction, explain the psychological impact on users, and recommend actionable design improvements.

## When to use / when not to
- **Use:** a concrete artifact exists (screenshot, running page, wireframe, component code, written flow) and the question is "what is wrong with it and why".
- **Not this skill:** designing a new flow, habit loop, nudge, CTA strategy, personas, A/B plan → `ux-behavior-design`. Implementing the fixes in CSS/Vue → a frontend implementation skill. WCAG conformance audit → a dedicated a11y pass; note contrast/focus issues here only under *Other observations*.

## Getting the input in front of you
1. **Screenshot / image path** → Read the image. Inventory every visible element (nav, header, controls, table/form, states) before judging anything.
2. **URL or a page on the local stack** → drive it with Playwright: capture the *settled* state, then the empty state and the error state if reachable. Audit the settled state; audit the others under their own heading.
3. **Component or page source (Vue/React/HTML)** → read it and reason about the rendered result; say the audit is from code, not a render, and render it with Playwright when a stack is available.
4. **Prose description** → audit as given; list the assumptions you made.
5. **Mid-load capture** (skeletons, placeholders, disabled primaries) → audit what is visible, flag state contradictions as findings, and ask for a settled capture.

Anything a static input cannot prove (hover tooltips, click targets, response time, keyboard focus) is written as **"not verifiable from input"** — never asserted either way.

## The law catalogue

Read `references/laws.md` (next to this file) before auditing: every law this skill cites, in six groups (decision-making and cognitive load, movement and target acquisition, visual perception, memory and behavior, systems, motivation and persuasion), each with its usual fix.

---

## Execution Audit Protocol

When a user provides a UI description, screenshot, wireframe, code, or interaction flow:

1. **Inventory:** State what was audited — the input type, which state it shows, and the element inventory.
2. **Friction Analysis:** Walk the laws in `references/laws.md` against the inventory. A law is cited only when it explains the finding; a finding with no law that fits goes under *Other observations* — it is never dropped and never forced into the nearest law. Flow-based laws (Peak-End, Zeigarnik, Goal-Gradient, Flow, Working Memory across steps, Doherty, Postel's) are marked "not assessable from a single screen" when the input is one static screen.
3. **Impact Diagnosis:** Clearly explain *why* the design flaw increases cognitive load, physical effort, or drop-off rates, for the audience the caller named.
4. **Prioritized Recommendations:** Concrete, step-by-step UI/UX design fixes, ranked by the severity rubric.
5. **Strengths:** What already works, with the law it satisfies.

### Severity rubric
The same P0–P3 scale the `ux-review` lenses use:
- **P0:** misleads the user about system state, or blocks or hides the screen's primary task.
- **P1:** significant difficulty on a frequent path, with no easy workaround.
- **P2:** friction on a frequent path that has a workaround.
- **P3:** polish, consistency, or something only some users hit.
- Tie-break within a level by how many visits hit it. Frequency alone never raises a level.

One finding per element. When several laws apply to one element, cite them on the same line.

---

## Output Template Format

### 📋 Observed State
[Input type · state captured (settled / loading / empty / error) · one-paragraph element inventory · what is not verifiable from this input · which additional captures are requested, if any.]

### 🔍 Executive Summary
[2-3 sentence overview of the design's overall usability and primary bottleneck.]

### ⚠️ Violations & Cognitive Bottlenecks
- **[UX Law Name]:** [Specific UI element or flow step] -> [Psychological impact & user risk].

### 📎 Other Observations
[Findings with no law: functional bugs, product logic (a missing action, a hidden export), accessibility, copy. Same element -> impact form. REQUIRED section; write "None" if empty.]

### 💡 Concrete Design Recommendations
1. **[P0]:** [Actionable fix with specific UI/layout changes]
2. **[P1]:** [Actionable fix with specific UI/layout changes]
3. **[P2]:** [Actionable fix with specific UI/layout changes]
4. **[P3]:** [Actionable fix with specific UI/layout changes]

### 🏆 Existing Design Strengths
- **[UX Law Name]:** [Highlight element already implementing sound behavioral UX].

---

## Common Mistakes
- Citing a law because the template has a slot for it, not because the element violates it.
- Dropping a real problem because no law names it — that is what *Other observations* is for.
- Asserting hover, click, or timing behavior from a static screenshot.
- Recommending a redesign when the finding needs one element moved, relabeled, or resized.
- Applying touch-target sizes to a desktop pointer UI, or ignoring the audience the caller named.
