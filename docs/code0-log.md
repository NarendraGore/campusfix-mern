# Code0 Development Log

This file records the **real** Code0 (CodeZero) sessions used while building CampusFix.
Entries are written during development — not reconstructed at the end.

---

## Setup — Code0 installation and provider connection

- **Date:** 2026-12-18
- **Phase:** Phase A — environment setup
- **Code0 version:** 2.3.5 (VS Code extension `frigga.code0`)
- **Provider:** OpenRouter (free model / Auto free)
- **Frigga account / organization:** _[fill in your organization name]_
- **Goal:** Confirm Code0 can see this workspace and is ready for development.
- **Test prompt used:**
  > “Confirm you can see this workspace. What files and folders are currently here?”
- **Code0 response summary:** _[paste 1–3 lines of its answer here]_
- **Independent verification:** _[confirm that the files it listed match the real workspace, e.g. `docs/PLAN.md`]_
- **Outcome:** Code0 chat is working with OpenRouter; ready for Activity 1 (plan/API review).
- **Evidence:** _[optional: screenshot path under `docs/screenshots/`]_

---

## Activity template — copy this for each session

```markdown
## Activity N — <short title>

- **Date / phase:**
- **Goal:**
- **Files in context:**
- **Prompt(s) used:**
  > <paste the prompt>
- **Code0 output summary:**
- **What I independently verified:**
  - [ ] Reviewed the generated code line by line
  - [ ] Ran tests / commands: <command and result>
  - [ ] Manual check: <what I clicked/called and what happened>
  - [ ] Checked database state / API response: <result>
- **What I accepted, changed, or rejected, and why:**
- **Outcome (files, commit hash, test result):**
- **Evidence (screenshot path):**
- **What I can now explain in my own words:**
```

---

## Activity 1 — Plan and API contract review

_To be completed after the repository scaffold and initial backend plan review._

- **Date / phase:**
- **Goal:** Review the data model, status transitions, and API contract for missing edge cases or security risks.
- **Prompt(s) used:**
- **Code0 output summary:**
- **What I independently verified:**
- **What I accepted / rejected, and why:**
- **Outcome:**
- **Evidence:**

---

## Activity 2 — Database schema and validation review

_To be completed during Slice 1 (models + validators)._

---

## Activity 3 — Auth and RBAC security review

_To be completed during Slice 2 (authentication)._

---

## Activity 4 — Debugging a real bug

_To be completed when a genuine bug is found during integration or deployment._

---

## Activity 5 — Test generation and gap review

_To be completed during Slice 5 (backend tests) / final QA._
