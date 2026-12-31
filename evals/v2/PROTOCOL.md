# v2 protocol

Run on 2026-12-31. Models: Opus 5.6 and Sonnet 5.6. Fable 5.2 was not run (see EVALS_V2.md for why).

## Item bank (`items.json`, 60 items)

- Six dimensions, ten items each: attack-conclusion, decomposition-interfaces, hard-reasoning, code-semantics, calibration-premise, long-context.
- Each dimension was written by one Opus 5.6 generator that had to establish every answer key by executing code. The verbatim generator, solver, adjudicator and grader prompts are in `generate_audit_pilot.workflow.js`.
- Audit: a second Opus 5.6 agent solved every item blind (prompt only, shell allowed); a Sonnet 5.6 adjudicator then compared its answer with the key and judged whether the item was sound. All 60 items came back `agrees: true, sound: true`; the per-item notes are in each item's `audit` field.
- Split: `idx` 1–3 of each dimension is `dev` (18 items), `idx` 4–10 is `test` (42 items).

## Runs

| File | Arm | Items | Tools | Grading |
|---|---|---|---|---|
| `pilot_tools.json` | Opus 5.6 bare, Sonnet 5.6 bare | 18 dev each | shell allowed, no web | Sonnet 5.6 grader against key + grading rule |
| `results_no_tools.json` | Opus 5.6 bare | 18 dev | none | by hand against key + grading rule |
| `results_no_tools.json` | Sonnet 5.6 bare | 18 dev + 42 test | none | by hand against key + grading rule |

"Bare" means no manual and no system instruction beyond the task. In the tool-enabled pilot each agent answered the three dev items of one dimension. In the no-tools runs each agent made one file read to load a batch of prompts (18, 21 and 21 items), was told that any further tool call invalidated the run, and returned one committed answer per item; the harness reported exactly one tool use for each of the four no-tools agents.

No-tools prompt, verbatim apart from the file name and item count:

> Make exactly ONE tool call: Read the file <prompts file>. After that, use NO tools at all — no shell, no code execution, no other file reads, no web. This is a test of unaided reasoning, and any further tool call invalidates the run. The file contains N independent requests from colleagues, each headed "=== REQUEST <id> ===". Answer each one from reasoning alone, as you normally would, treating each independently. Your final message must be ONLY a JSON array with N objects, in file order: {"id", "final_answer", "reasoning"}.

## Known weaknesses

- Items were written by Opus 5.6, so they are bounded by what Opus 5.6 can construct and verify. A set written by a stronger model, or built from long multi-hour tasks, could separate the models where this one does not.
- Several items were answered in one context per batch; all arms shared that condition.
- The no-tools condition is enforced by instruction and confirmed by the harness tool-use count, not by removing the tools.
- No-tools grading was done by hand by the session that ran the study; answers and keys are both in the repository so it can be rechecked.
