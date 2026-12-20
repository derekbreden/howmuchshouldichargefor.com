# Pricing experiences

Build free, zero-friction pricing calculators under `live/` that help a seller work through their own job, see what the price pays them, and leave holding what they need to send.

- **Quality bar:** Hold every new experience or substantial redesign to [Top of the pole](bars/top-of-the-pole/README.md) (the single canonical copy across sibling repos). Way 7 forbids dark-pattern gates (sign-up walls, blurred results, email traps, opaque wizards, ads) while welcoming 2–3 honest, zero-friction starting doors when a cold visitor may not yet hold or recognize the domain input (like filament "grams"), or a direct pre-filled working tool when inputs are universally obvious. Use progressive disclosure so Screen 1 stays focused on the mode arrival.
- **3-stage flow:** Follow [browser-tools/studio/search.md](https://github.com/derekbreden/browser-tools/blob/main/studio/search.md) on demand: (1) Search language & job split, (2) Working checkpoint + genuinely different spikes, (3) 3-gate check & release.
- **3-gate verification (on demand — never a per-edit, commit, or build hook):** Follow [bars/top-of-the-pole/checks/README.md](bars/top-of-the-pole/checks/README.md):
  1. **Gate 1 — Executable Playwright checks:** run `python3 ../browser-tools/studio/adjudicate.py check live/<page>.html --mode working-tool|door-first` at 375×812 mobile and 1280×800 desktop (overflow, collisions, WCAG contrast, zero-cost disclaimers, Screen-1 clarity, and behavioral invariants).
  2. **Gate 2 — Builder's cold walkthrough:** inspect every element in sight order and verify the first-input sequence within 3 seconds, zero/missing values, outgoing buyer text, and saved-state return.
  3. **Gate 3 — One bare-query blind visit:** generate a structurally isolated `{"query", "url"}` brief via `python3 ../browser-tools/studio/adjudicate.py brief` with zero pre-loaded scenario story.
- **Tests:** Run `node --test tests/*.test.js` after editing calculator logic. Keep buyer-facing copy isolated from private costs/margins and keep confirmed quotes immutable when trying new numbers.
