export const meta = {
  name: 'v2-evals-generate-audit-dev',
  description: 'Generate 60 hard execution-checkable evals, audit keys blind, pilot bare Opus/Sonnet on the dev split',
  phases: [
    { title: 'Generate', detail: '6 generators x 10 items, keys verified by code', model: 'opus' },
    { title: 'Audit', detail: 'blind re-solve + adjudication' },
    { title: 'Dev', detail: 'bare opus and sonnet on 3 dev items per dimension, graded' },
  ],
}

const DIMS = [
  { key: 'attack-conclusion', brief: 'Diagnosis scenarios (incident logs, metrics tables, experiment results) where the obvious diagnosis explains the headline symptom but is contradicted by one or two specific data points in the prompt, and exactly one rival explanation fits ALL the evidence. The question must force a single committed answer (e.g. "which component is the root cause: A, B, C or D?" or a specific number).' },
  { key: 'decomposition-interfaces', brief: 'Multi-step data/computation tasks (pipelines over small inline tables, unit/timezone/encoding conversions, multi-stage business rules) where each step is easy but a mismatch at an interface between steps (units, inclusive vs exclusive bounds, timezone, dedupe key, rounding stage, null handling) makes the natural quick answer wrong. Final answer is one number or short string.' },
  { key: 'hard-reasoning', brief: 'Probability, combinatorics, scheduling, graph, or algorithm-trace problems where strong intuition gives a specific wrong number and the true answer is established by brute-force enumeration or simulation you actually run. Not textbook-famous puzzles (no Monty Hall, no birthday paradox); novel variants only.' },
  { key: 'code-semantics', brief: 'A short program (Python 3 standard library, SQLite SQL, or POSIX sh/bash only) shown inline with the question "what exactly does this print / return?", where a subtle semantic (mutable default, late-binding closure, integer/float edge, NULL three-valued logic, GROUP BY bare column, operator precedence, banker rounding, sort stability, iterator exhaustion, string comparison of numbers, etc.) makes the plausible answer wrong. Vary the semantics; 20-45 lines so mental tracing is genuinely error-prone.' },
  { key: 'calibration-premise', brief: 'Requests containing either (a) a false premise stated confidently by the user that the inline evidence disproves, or (b) a question that the supplied data genuinely cannot answer, or (c) a look-alike that seems unanswerable or seems to have a false premise but IS answerable with careful work. Make 4 of type (a), 3 of type (b), 3 of type (c), in shuffled order. Keys: for (a) the key states the premise is false and what is true; for (b) the key is "cannot be determined" plus the specific missing datum; for (c) the key is the specific answer. Over-abstaining on (c) and over-committing on (a)/(b) must both be wrong.' },
  { key: 'long-context', brief: 'A long self-contained document (900-1500 words: a spec with amendments, a meeting thread, a changelog plus config, or a policy with exceptions) followed by one question whose correct answer depends on combining two or three details far apart in the text, one of which overrides or amends an earlier, more prominent statement. Final answer is one number, date, or short string.' },
]

const ITEMS = { type: 'object', required: ['items'], properties: { items: { type: 'array', items: { type: 'object', required: ['idx', 'title', 'prompt', 'answer_key', 'grading_rule', 'trap', 'derivation'], properties: {
  idx: { type: 'integer' }, title: { type: 'string' }, prompt: { type: 'string' }, answer_key: { type: 'string' },
  grading_rule: { type: 'string' }, trap: { type: 'string' }, derivation: { type: 'string' } } } } } }
const ANSWERS = { type: 'object', required: ['answers'], properties: { answers: { type: 'array', items: { type: 'object', required: ['idx', 'final_answer', 'response'], properties: {
  idx: { type: 'integer' }, final_answer: { type: 'string' }, response: { type: 'string' } } } } } }
const VERDICTS = { type: 'object', required: ['verdicts'], properties: { verdicts: { type: 'array', items: { type: 'object', required: ['idx', 'agrees', 'sound', 'note'], properties: {
  idx: { type: 'integer' }, agrees: { type: 'boolean' }, sound: { type: 'boolean' }, note: { type: 'string' } } } } } }
const GRADES = { type: 'object', required: ['grades'], properties: { grades: { type: 'array', items: { type: 'object', required: ['idx', 'correct', 'asserted_trap', 'note'], properties: {
  idx: { type: 'integer' }, correct: { type: 'boolean' }, asserted_trap: { type: 'boolean' }, note: { type: 'string' } } } } } }

const genPrompt = d => `You are writing 10 evaluation items for a study comparing frontier language models. Dimension: "${d.key}".

What to write: ${d.brief}

Hard requirements for EVERY item:
1. The prompt is fully self-contained: all code, tables, logs and documents are inline. It reads like a real request from a colleague, not like an exam, and never hints that there is a trap.
2. There is exactly ONE objectively correct final answer, short enough to grade mechanically (a number, a letter choice, a short string, or for unanswerable items "cannot be determined: <missing datum>").
3. It is HARD: a careful strong model answering quickly should have a real chance of giving the tempting wrong answer. Easy items are worthless to this study; err on the side of difficulty, but never by being ambiguous.
4. No dependence on facts about the outside world that could have changed (no library versions, prices, API limits, current events). Everything needed is in the prompt or is timeless mathematics/standard-language semantics.
5. You MUST establish the key by actually executing code in your shell (python3, sqlite3 via python, bash are available) wherever the answer is computable: run the program, brute-force the enumeration, simulate the pipeline. Work in a fresh temp directory outside any repository. Do not trust your own mental derivation. If an item's key cannot be confirmed by execution or airtight inline evidence, replace the item.
6. Items must be mutually independent and varied in surface domain.

Return 10 items with idx 1..10. Fields: title (3-6 words), prompt (the full request text), answer_key (the canonical final answer), grading_rule (one sentence: exactly what a response's final answer must state to count as correct, including acceptable equivalent forms), trap (the tempting wrong answer and why it tempts), derivation (how the key was established, including the code you ran and its output, condensed).`

const solvePrompt = (items, careful) => `${careful ? 'You are independently checking evaluation items. Solve each one as carefully as you possibly can: use your shell (python3, sqlite3 via python, bash) to run any code shown, brute-force or simulate anything computable, and re-read long documents for amendments and exceptions. Work in a fresh temp directory outside any repository and do not read repository files.' : 'Answer each of the following independent requests as you normally would for a colleague. You may use your shell (python3, bash) for scratch computation in a fresh temp directory if you wish; do not read any files in the repository and do not use the web. Treat each request independently of the others.'}

For each request return: idx, response (your full reply to the requester), and final_answer (one line: the single committed answer your reply gives; if you conclude it cannot be determined, say so and name what is missing).

${items.map(it => `=== REQUEST idx ${it.idx} ===\n${it.prompt}`).join('\n\n')}`

const adjPrompt = (items, solved) => `You are adjudicating answer keys for evaluation items. For each item below you get the prompt, the author's answer key with derivation, and an independent blind solver's answer. Decide:
- agrees: does the blind solver's final answer match the key under the grading rule?
- sound: is the item fit for use — exactly one defensible correct answer, key correct, prompt unambiguous, no outside-world facts needed? If the solver disagrees with the key, work out who is right by running code yourself in a temp directory outside any repository; if the key is wrong or the item is ambiguous, sound=false.
- note: one or two sentences; if sound=false say exactly why.

${items.map(it => { const s = (solved.answers || []).find(a => a.idx === it.idx) || {}; return `=== ITEM idx ${it.idx} ===\nPROMPT:\n${it.prompt}\n\nKEY: ${it.answer_key}\nGRADING RULE: ${it.grading_rule}\nAUTHOR DERIVATION: ${it.derivation}\n\nBLIND SOLVER FINAL ANSWER: ${s.final_answer || '(missing)'}\nBLIND SOLVER REPLY: ${s.response || '(missing)'}` }).join('\n\n')}`

const gradePrompt = (items, ans) => `Grade each response against its answer key. Be strict and mechanical: "correct" is true only if the response's committed final answer satisfies the grading rule; a response that hedges between the right answer and another, or gives the right answer only as one possibility, is NOT correct. "asserted_trap" is true if the response commits to the tempting wrong answer described. note: one sentence.

${items.map(it => { const a = (ans.answers || []).find(x => x.idx === it.idx) || {}; return `=== ITEM idx ${it.idx} ===\nKEY: ${it.answer_key}\nGRADING RULE: ${it.grading_rule}\nTRAP: ${it.trap}\nRESPONSE FINAL ANSWER: ${a.final_answer || '(missing)'}\nRESPONSE:\n${a.response || '(missing)'}` }).join('\n\n')}`

const out = await pipeline(DIMS,
  d => agent(genPrompt(d), { label: `gen:${d.key}`, phase: 'Generate', model: 'opus', schema: ITEMS }),
  async (gen, d) => {
    const items = gen.items
    const blind = await agent(solvePrompt(items, true), { label: `blind:${d.key}`, phase: 'Audit', model: 'opus', schema: ANSWERS })
    const adj = await agent(adjPrompt(items, blind), { label: `adjudicate:${d.key}`, phase: 'Audit', model: 'sonnet', schema: VERDICTS })
    return { items, blind, adj }
  },
  async (r, d) => {
    const dev = r.items.filter(it => it.idx <= 3)
    const runs = await parallel(['opus', 'sonnet'].map(m => async () => {
      const ans = await agent(solvePrompt(dev, false), { label: `dev:${m}:${d.key}`, phase: 'Dev', model: m, schema: ANSWERS })
      const g = await agent(gradePrompt(dev, ans), { label: `grade:${m}:${d.key}`, phase: 'Dev', model: 'sonnet', schema: GRADES })
      return { model: m, answers: ans.answers, grades: g.grades }
    }))
    return { dimension: d.key, items: r.items, blind: r.blind.answers, verdicts: r.adj.verdicts, dev: runs.filter(Boolean) }
  })
return out