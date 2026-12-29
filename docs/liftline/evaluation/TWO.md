# Which two lifts should staff check?

**The second call can depend on the first reply.** In the [Pier Nine exercise](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/index.html#two), the bus bridge could help 34 people immediately. The pier entrance helps only 18 by itself, but it also unlocks a 62-person rail connection if the platform lift is verified next. Check the entrance first. If staff confirm it, check the platform. Otherwise, switch to the bus bridge.

## What the numbers mean

For each possible set of working lifts, calculate the best coverage someone could reach with advance knowledge and at most two calls. Subtract what a given policy actually covers. A gap of 34 means 34 more riders could have met their time limits if the dispatcher had known the outcomes. It does not mean 34 travelers were sent down a wrong route.

[The solver](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/two.js) searches every first call and every pair of follow-up choices, including stopping. With five available lifts this yields 126 plans and 32 possible patterns of staff answers. First minimize the largest gap. Break ties by the sum of the gaps, then by the number of attempts across tied outcomes, then by deterministic iteration order. No staffing or travel probabilities are fitted.

- **Queue twice** takes the existing single-call recommendation, records the hypothetical reply and recalculates the queue.
- **Best fixed pair** chooses both checks in advance. It uses the same objective as the adaptive policy. It may stop early if a second check cannot help.
- **Adaptive** can choose a different second lift after an open or closed reply. Its default mode considers every pattern, independent of the reader's confidence.
- **No reply** consumes a check and holds the asset. The fallback separately minimizes the largest remaining one-call gap, considering all answers for the other lifts. The app flags that the two-answer calculation no longer describes this branch.

## Worked example

Pier Nine was designed to illustrate branching and is excluded from the six-network comparison. With four riders initially covered, two positive replies raise coverage to 84 of 136. If the first call gets no answer and the bus bridge is then confirmed, 38 qualify. The maximum gaps over **answered** calls are 62 for the queue, 45 for the best fixed pair and 34 for the adaptive plan. Counts include only paths using fresh confirmed lifts or no lift at all.

## Six separately authored synthetic networks

| Network | Queue twice | Best fixed pair | Adaptive |
|---|---:|---:|---:|
| Saltglass Terminal | 39 | 39 | 39 |
| Reedwheel Junction | 33 | 33 | 33 |
| Kilnside Arcade | 84 | 35 | 35 |
| Dovetail Cut | 36 | 22 | 22 |
| Bellgrass District | 49 | 45 | 45 |
| Chalkwell Deep | 0 | 0 | 0 |
| **Sum of network maxima** | **241** | **174** | **174** |

The adaptive plan reduced the largest gap relative to the queue on three networks and tied on three. The best fixed pair tied it on **all six**. Chalkwell’s zero deserves scrutiny. Even a dispatcher with perfect information cannot unlock its three-lift path in two calls. Zero gap does not imply universal access.

Across the 192 individual assignments, the adaptive choice outperformed the queue 48 times, tied 110 and lost 34. For example, if only E1 and E3 work at Saltglass, the planner checks E2 then E1 and covers 11. The queue checks E1 then E3 and covers 24. An approach designed to limit the worst case can lose on a particular shift.

As a secondary diagnostic, summing every gap across the 192 assignments gives 2,649 for the queue, 2,217 for fixed pairs and 1,793 for branching. All assignments count equally for this diagnostic. The six worst-case maxima occur in potentially different assignments. Neither total is an estimate of real rider impact.

The [input file](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/evaluation/transfer-cases.json) contains 33 trip groups. A separate Codex agent wrote the networks from six topology prompts and checked only their format. It had read the prior README, which exposed the original heuristic. These are independently authored examples, not a blind field trial. See [the analysis plan](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/evaluation/two-plan.md) and [machine-readable results](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/receipts/two.json).

## What happens if the reader influences planning?

The optional **At most one wrong report** mode excludes patterns contradicting more than one fresh O or X hint. Unclear and expired hints impose no restriction. The worksheet displays the resulting plan’s worst gap over **all** answers as well. If observed replies violate the assumption, it marks the comparison as invalid. A fresh reply is still required before access changes.

On the previously known 12 synthetic shifts, the constrained plan gained 508 timely slots using text rules and 479 using saved local Bolt outputs. The unrestricted plan gained 458. Advance knowledge with two calls would yield 632. The reader that won the original [one-call trial](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/evaluation/RESULTS.md) trailed rules by 29 slots in this exploratory replay. The two-call planner was built after those outcomes were known. There was no new inference, and these figures do not describe Nebius performance.

## Verify

```sh
node liftline.cjs two fixtures/pier-nine.json
node liftline.cjs two fixtures/shift.json receipts/drills/S05.json one
node evaluation/two.cjs
node evaluation/two.cjs --rows
node --test tests/two-audit.test.js tests/two.test.js
```

The independent [Floyd–Warshall check](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/tests/two-audit.test.js) recomputes shortest paths and policy optima on four standard fixtures, the six networks and a constructed branch case. Additional [state checks](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/tests/two.test.js) cover all 1,024 combinations of open, closed, unknown and held assets at Pier Nine, including the unanswered-call fallback. In the browser, expand **Inspect all reply patterns** and download JSON to audit every hypothetical answer.

This exercise assumes accurate replies, steady conditions, equal call costs and fixed travel times. It does not model queueing, train movement, staff availability or new failures between checks. The worksheet expires with its supporting evidence. Staff can withdraw a reply in the main desk.
