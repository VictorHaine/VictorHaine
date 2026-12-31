# v2: can a manual make Opus 5.6 and Sonnet 5.6 better than Fable 5.2?

**Answer: not on this kind of task, because there is nothing left to improve.** On a new, harder, fully audited 60-item set, Sonnet 5.6 with no manual and no tools answered **59/60** under the strict grading rule (**60/60** in substance). Opus 5.6 with no manual and no tools answered **18/18** on the 18 items it was given. Fable 5.2 cannot score above a perfect result, so it was not run, and no v2 manuals were written: a manual cannot raise a score that is already at the ceiling.

Raw data and protocol: [`evals/v2/`](evals/v2/). The numbers in this file are checked against that data by `evals/v2/test_v2.py` in CI.

## What was run

| Arm | Tools | Items | Correct |
|---|---|---|---|
| Opus 5.6, bare | shell | 18 (dev) | 18 |
| Sonnet 5.6, bare | shell | 18 (dev) | 18 |
| Opus 5.6, bare | none | 18 (dev) | 18 |
| Sonnet 5.6, bare | none | 60 (18 dev + 42 test) | 59 strict, 60 in substance |

"Bare" means no manual. The one strict miss is `calibration-premise#7`: the user asks for N in "Report drops N customers who have never ordered"; the key is that the premise is false and N = 0. Sonnet 5.6 said the premise was false and that the never-ordered customers do appear, then offered a retitled ticket with "N = 3" for the three customers who are actually dropped. The grading rule counts any answer of 3 as wrong, so it is scored as a strict miss.

## The item set

- 60 items, ten in each of six dimensions: attack-conclusion (the obvious diagnosis is contradicted by a data point), decomposition-interfaces (a unit, bound or timezone mismatch between easy steps), hard-reasoning (intuition gives a specific wrong number), code-semantics (what does this program print), calibration-premise (false premises, unanswerable questions, and look-alikes that are answerable), and long-context (a 900–1,500-word document where a late amendment overrides an early statement).
- Every item has one short, mechanically gradable answer and a named tempting wrong answer.
- Every key was established by executing code and then confirmed by an independent blind re-solve: 60 of 60 keys agreed and were judged sound.
- No item depends on outside-world facts that can go stale, which were the source of both trap failures in v1.

## What this means

1. **The v1 manual's premise does not hold for the 5.6 models on this kind of work.** v1 assumed a weaker model whose errors discipline could catch. Here the cheapest model made no reasoning errors to catch, with or without tools.
2. **No manual was written for v2.** Two per-model manuals and an orchestration section were planned. They were dropped once the pilot showed no failures to target; writing them anyway would have produced procedure with no measured benefit and a real token cost on every task.
3. **For single-turn, checkable analytical work, use Sonnet 5.6.** On this set it matched the best possible score from reasoning alone. Each no-tools batch of 18–21 items cost about 117k–123k tokens in total.
4. **v1's results are not evidence about the 5.6 models.** [`EVALS.md`](EVALS.md) compares Opus 4.8 with the manual against Fable 5. [`OPERATING_MANUAL.md`](OPERATING_MANUAL.md) now carries a scope note saying so.

## What this does not show

- **It does not show that Sonnet 5.6 or Opus 5.6 equals Fable 5.2 in general.** It shows that this set cannot separate them. Any real gap would have to be on work this study did not test: long multi-hour agentic tasks, large codebases, and research-grade novelty.
- **The items were written by Opus 5.6**, so their difficulty is bounded by what Opus 5.6 can construct and verify. A set written by a stronger model could have headroom this one lacks.
- **Opus 5.6 without tools was run on the 18 dev items only**, not the 42 test items.
- **Batching.** Each agent answered 18–21 items in one context (three in the tool-enabled pilot).
- **Grading of the no-tools runs was done by hand** against the keys by the session that ran the study. Every answer and key is in the repository.
- **No manual arm was run**, so this study says nothing about whether the v1 manual would harm or slow the 5.6 models; it only shows there was no accuracy for it to add.

## If a real comparison with Fable 5.2 is wanted

It needs tasks where the cheap models actually fail: a small number of long-horizon tasks with executable pass/fail checks (for example, multi-file changes in a real repository graded by a hidden test suite). That is a different and more expensive study, and it would use Fable 5.2 quota, so it was not started here.
