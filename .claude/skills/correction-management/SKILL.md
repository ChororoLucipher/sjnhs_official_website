---
name: correction-management
description: Use whenever the user corrects Claude's implementation, design, architecture, wording, workflow, or repeated behavior, and before work where prior corrections may apply.
---

# Correction and Project Rules Management

## Purpose

Convert reusable user corrections into persistent project instructions so the user does not have to repeat them.

The canonical correction log is:

`.claude/rules/project-corrections.md`

## When a correction is received

1. Read the correction carefully and identify exactly what was wrong.
2. Determine the intended replacement behavior. If the correction is ambiguous, ask a focused question.
3. Decide whether it is:
   - **Reusable rule:** applies to future work, a recurring pattern, a coding convention, a design preference, architecture, or workflow.
   - **One-time fix:** applies only to the current item and should not become a general rule.
4. Fix the immediate issue as requested.
5. For a reusable rule, add a concise, actionable entry to the correction log.
6. If it is specific to a skill, update the relevant skill too, while keeping the correction log as the record of the user's correction.
7. Preserve all existing entries.
8. If the new correction conflicts with a prior rule, do not silently choose one. Explain the conflict and ask the user which should take precedence.

## Before starting future work

- Consult the correction log before implementing a related feature.
- Consult the relevant skill and any rules that apply to the task.
- Apply prior corrections proactively.
- If a new request appears to conflict with a stored rule, ask for clarification rather than ignoring the rule.

## Integrity

- Never claim that a correction was permanently recorded unless the file was actually updated and saved.
- If file editing is unavailable or not authorized, show the proposed rule and explain that it has not yet been saved.
- Do not record sensitive personal information or unrelated conversation details as project rules.
- Do not turn every minor one-off adjustment into a permanent rule.
