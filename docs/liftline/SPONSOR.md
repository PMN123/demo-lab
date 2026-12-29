# Verify the direct Token Factory path

**Status on December 29, 2026 UTC** · Offline contract verified. No live call, account access, spending, credit use, terms acceptance or hosted result. The saved Bolt outputs come from a different, local model.

## Safe checks without an account

```sh
node liftline.cjs plan S05
node tools/rehearse.cjs
node --test tests/transport.test.js tests/gate.test.js
```

Open [the desk](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/index.html) at S05, choose **Shift files → Inspect the direct request offline**, then expand the JSON. The body digest must match the first request digest in the plan. The approval fingerprint covers the list of body digests and is different. The [rehearsal](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/tools/rehearse.cjs) intercepts the POST in memory, injects handwritten JSON, checks an unanswered call, a confirmation and expiry, then removes temporary files. Its [receipt](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/receipts/rehearsal.json) measures contract behavior only.

The [official quickstart](https://docs.tokenfactory.nebius.com/quickstart) specifies a bearer-authenticated Chat Completions endpoint. The [model listing](https://nebius.com/models/nvidia/Nemotron-3.5-Super-VL) and [Nebius model example](https://nebius.com/services/token-factory/models/nvidia-nemotron-models-inference) identify the hosted model. [JSON output](https://docs.tokenfactory.nebius.com/ai-models-inference/json) constrains the response format. The [transport](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/tools/token-factory.cjs) and [reader](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/triage.js) enforce the response and application schemas.

| Contract item | What to inspect |
|---|---|
| Direct runtime | POST `https://api.tokenfactory.nebius.com/v1/chat/completions` with `nvidia/Nemotron-3.5-Super-VL`. No router, automatic fallback, redirection, streaming or retry. |
| Request | Five fictional report IDs, target lift IDs, report text and instructions. No network graph, rider groups, ages, staff replies or scoring keys. Text only. Temperature 0, JSON object, 2,048 completion tokens, 60-second timeout. |
| Completion | One stopped assistant choice, exact model, unique completion ID per batch, positive token accounting and five distinct O, U or X codes. No extra keys, tools, refusals or prose. A mismatch stops processing. |
| Decision | The output changes verification order. It cannot change the confirmed network. Compare the call and its staff-verified result against rules on the identical shift. |

## Before a live request

1. Obtain separate explicit approval covering the authorized account, any required terms, exact model, payload, call count, spending or credits and enforceable spending ceiling. Do not create an account or claim credits as part of the rehearsal. Keep the key private in the approved process environment as `NEBIUS_API_KEY`. Never include it in chat, an argument, browser, source file, recording or exported receipt.
2. Recheck current availability and pricing. At the reviewed public prices of $0.30 per million uncached prompt tokens and $0.90 per million completion tokens, 8,192 prompt and 2,048 completion tokens yield an illustrative $0.0043008 per call or $0.0516096 for twelve. This is **not a billing cap**. The prompt token check occurs after inference. The CLI cannot obtain or enforce account limits. Verify the external ceiling and remaining approved balance first. If unavailable, leave the integration offline.
3. Inspect the full plan. Use only synthetic text and confirm its fingerprint. The terminal requires `APPROVE`, a space and the complete group fingerprint, then `CAP USD`, a space and the approved externally enforced amount. Values below the reviewed estimate are rejected. No key is read before both prompts pass. A timeout or rejected response could still incur usage.

## One-call verification after approval only

The S05 request body has digest `91bd7df11661e68452571e12df64eace786e608198d41304e18d4055bff0f10f`. The approved group must match the current plan exactly. The next block is billable if run with authorization and an active key.

```sh
node liftline.cjs nebius S05 live 4e2ebad409a98dc5c48d3d33c143e56fb8690534ab7d40e48477d34904eedbd4
node liftline.cjs review fixtures/shift.json live/S05.json
```

Compare the provider record with the local ID, timestamps, model, usage and response. Record actual latency, cost, five verdicts, queue, confirmed gain and any failure. A local file cannot authenticate the provider. From a fresh S05 desk, choose **Shift files → Open receipt JSON** and select the verified `live/S05.json`. The saved answer key is available only on the matching built-in drill. Check the imported-result badge and use the simulated staff reply. Report the actual choice even if it loses. One result does not establish performance across all shifts.

To inspect the same authorized receipt in the new two-call workflow, open **Two calls** and compare **Any staff replies** with **At most one wrong report**. The latter admits reply patterns consistent with all but one fresh O or X verdict. An expired report never restricts the patterns. The dashboard displays how far that constrained plan can fall behind if more reports are wrong. Compare against the no-receipt version of the shift and record the actual first and second choices, even if they agree or perform worse. These commands read files only.

```sh
node liftline.cjs two fixtures/shift.json - one
node liftline.cjs two fixtures/shift.json live/S05.json one
```

The CLI exclusively reserves each body digest in `~/.liftline/requests-v1/` and retains a local intent and per-request marker in the output directory. Changing directories or request aliases does not authorize duplicate use. Ledger scope is one local OS user with intact storage. It cannot guard a second machine, altered files or external clients. After interruption, stop and reconcile the provider record and local markers. No automatic reset or retry is provided. Never publish the ledger, live directory or environment.

## Optional full evaluation after separate approval

After S05 succeeds, use a new approval for the other 11. Inspect `node liftline.cjs plan remaining` first. The remaining group estimates $0.0473088 at the reviewed rates. Use the same private output directory.

```sh
node liftline.cjs nebius remaining live a241c3aa9a46a182e9d99c663eb9d7a6ee5e8ccb0f0db38572018e9a21b8c5d6
node liftline.cjs score live
node liftline.cjs pack live live/comparison.json
```

Open the comparison file under **Shift files → Compare all 12 drills**. The desk validates the ordered receipts, checks prompt and body binding, rejects duplicate IDs and recomputes each decision against the frozen staff outcomes. Inspect wins, ties, losses, incorrect indications of service and missing results. No partial batch or local replacement counts as a completed hosted test. Keep raw IDs and usage private pending review. The offline [original comparison](https://github.com/PMN123/liftline/blob/8fe51a3241fdd523f2bf1448a0304ef4ece222d9/evaluation/RESULTS.md) remains separate.

For a different wholly invented network, preview `node liftline.cjs plan-fictional fixtures/library.json`. Its separate command is `node liftline.cjs nebius-fictional fixtures/library.json library-live FINGERPRINT`. It requires the approved `APPROVE FICTIONAL` phrase, fingerprint and cap. Inspect every sentence yourself. Basic pattern filtering cannot identify all sensitive text. Review `library-live/shift.json` alongside its source shift.

The [event rules](https://nebiusaibuilderhackathon.devpost.com/rules) require actual qualifying Nebius use. Offline tests do not establish eligibility or sponsor performance. A public judge path also needs separate approval and a verified way to test without sharing credentials or requiring a paid account.
