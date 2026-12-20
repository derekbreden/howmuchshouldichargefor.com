# Three-gate check

Hold any new experience or substantial redesign to [Top of the pole](../README.md) through three crisp gates — run on demand, never as a per-edit, commit, or build hook.

| Gate | Owner | What it proves | Spec |
| --- | --- | --- | --- |
| **Gate 1 · Executable DOM & state checks** | Automated (Playwright) | Zero overflow, collisions, bad contrast, bogus `$0` disclaimers, dark-pattern gates, dead headlines, leaked private margins, or mutated saved quotes at mobile (375×812) and desktop (1280×800). | [gate1-automated.md](gate1-automated.md) |
| **Gate 2 · Builder's cold walkthrough** | Builder / Designer | Element-by-element cold reading and input-sequence check at phone and desktop widths: within 3 seconds, does a stranger know what to enter first and how to find it? | [gate2-walkthrough.md](gate2-walkthrough.md) |
| **Gate 3 · One bare-query blind visit** | Fresh isolated session | Structurally isolated `{query, url}` visit with zero story leakage — first impression, expected first move, real friction, and whether they leave ready to act or go back to Google. | [gate3-blind-visit.md](gate3-blind-visit.md) |

## Before designing: start from the search

Use the [3-stage search flow](https://github.com/derekbreden/browser-tools/blob/main/studio/search.md):

1. Pull exact search wording and real accounts; group by shared work and split wherever the first credible opening or unit changes.
2. Build one working checkpoint end to end, then try 2–3 genuinely different opening/interaction spikes (not cosmetic tweaks) before picking a winner.
3. Run the three gates below on the winner before publishing.

## What the search leaves out

“How much should I charge for brownies?” A baker trying to clear $300 for a trip may already know the price classmates will pay and need to know how many pieces must sell; a calculation that silently assumes every piece sells can send them away happy and short of money.

Before designing — and again after Gate 3 — answer three questions for the team (keep them out of the Gate 3 blind brief):

1. **What did this person need that we never discovered they needed?** Look for decisions made outside the page, details guessed, or jobs our cases omitted. Say what evidence would change our minds.
2. **What would they search for next?** Keep exact wording or “no search” and why. Separate prediction, stated intention, and any actual search.
3. **What might they confidently walk away believing that is wrong?** Compare their remembered takeaway with the page math and facts behind it.

### Keep four claims distinct

A model, related search, or rival tool suggests a **hypothesis**. A firsthand account shows a need **observed** for that person. Saying how **representative** it is requires naming the sample, who was left out, and the denominator. Showing a change is **useful** means watching someone make that decision with and without it. Label automated checks, simulated visits, and real human observations separately.

## Evidence

- `tally.py` summarizes historical tool-comparison verdicts into `../checked.json`.
- `phone.mjs` opens a persistent phone-sized Chrome profile when manually testing return/localStorage behavior.
- [existing-tools](existing-tools): historical comparison of twelve existing tools and Google's answer (17 December 2026).
- [family-photos](family-photos): five test cards and early build reports for `site/charge/family-photos/`.
