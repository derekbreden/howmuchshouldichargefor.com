# Gate 1 · Executable DOM & state checks

Run real Playwright assertions in headless Chromium against the rendered page at **mobile (375×812)** and **desktop (1280×800)** viewports:

```sh
python3 ../browser-tools/studio/adjudicate.py check live/<page>.html --mode working-tool
# or for door-first openings (e.g. 3D printing cost):
python3 ../browser-tools/studio/adjudicate.py check live/3d-printing-cost-calculator.html --mode door-first
# with behavioral state assertions (dead headline, private margin isolation, saved quote immutability):
python3 ../browser-tools/studio/adjudicate.py check live/<page>.html --spec <spec.json>
```

## What Gate 1 enforces

1. **Zero runtime errors or broken assets** — no uncaught JS `pageerror` exceptions and no HTTP `>= 400` local asset requests.
2. **Zero horizontal overflow** — `scrollWidth <= clientWidth` at both 375px and 1280px.
3. **Zero layout collisions or occluded controls** — no overlapping sibling labels/controls and no interactive controls blocked at their click center.
4. **WCAG contrast** — computed text-over-effective-background contrast meets `>= 4.5:1` (normal text) / `>= 3.0:1` (large text) on visible headings, labels, and active interactive controls.
5. **No bogus `$0` deduction disclaimers** — never display `"after costs"`, `"after fees"`, or `"after expenses"` when cost/fee inputs are `$0` (on load and after zeroing cost inputs).
6. **Screen-1 clarity (Wrenches #1 & #2, reconciled Way 7)** — zero dark-pattern gates (sign-up walls, blurred results, email traps); zero top-level formula bloat; and in `door-first` mode, visible first-step doors with no giant pre-computed dollar total before user input.
7. **Interactive state invariants (via `--spec`)** — flipping a consequential input updates the primary headline; changing a private cost/wage while holding price fixed leaves buyer-facing quote copy byte-identical; saving/pinning a quote then changing trial inputs leaves the saved quote untouched.

Passing Gate 1 is the mechanical floor — never a substitute for Gates 2 and 3.
