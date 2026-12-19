# Grounded Local Comparables Across All 13 Live Calculators

## The problem every pricing visit runs into next

A cost calculator can prove what a job costs *you* and what it pays *you* per hour. It cannot tell you on its own whether buyers where you live will say yes to that number.

In our independent phone readings of the live calculators ([research/review/index.html](../review/index.html)), when a reader finished setting their price and still wanted to open Google, the next search was almost always a **local or peer comparable**:

- **Sourdough:** *"850g sourdough loaf price near me — I'd like to see whether people around me would go for the $15 one-off loaf before offering it."*
- **Family photos:** *"Shenandoah Valley family photographer 1 hour 25 digital images pricing — to see whether that $275 listing is typical of that area. Statewide listings and a beginner's graduation photo quote leave a pretty big gap."*
- **Logo as a beginner:** *"what do beginner logo designers charge for their first paid logo in the US — I want to know what someone like me actually gets paid before I hit send."*
- **Raking leaves as a kid:** *"how much do kids actually get paid to rake leaves per yard — I saw a 15-year-old asking what sounded fair, but I'd like to know if anyone gets the bigger price."*

Even where a live calculator already includes a benchmark, three recurring failure modes send people back to Google:

1. **Collapsed ranges hide different products.** Showing "$1 to $5 per brownie" or "$30 to $110 per mow" makes a $2.50 home baker feel expensive next to a $1 school bake sale, or makes a solo push-mower operator feel overpriced next to a $30/cut weekly small-lot route deal.
2. **National guides hide scope and local spread.** One national average (or one city's menu) cannot match a buyer comparing a 2½″ square with a 1-dozen minimum against a single wrapped bake-sale brownie, or a ¼-acre *whole lot* against 5,000 ft² of *actual grass*.
3. **Seasonal menus rot quietly.** Checking the existing live Brownies links on December 19, 2026 returned `HTTP 404` on `wakenbakebakery.com/graduation-2026`. Unchecked links turn grounded evidence into dead references within a single season.

---

## Audit of all 13 live calculators (December 19, 2026)

| Live calculator | Current market reference on page | Provenance & geography | What is still missing for the seller |
| --- | --- | --- | --- |
| `family-photos` | **310** photographer pages across all 50 states + DC (`evidence.js`) | Direct business URLs, city, minutes, image count, model (`all_in` vs sitting fee), Dec 17 2026 | Closest to the bar. Still needs town-size / nearest-city matching and beginner-tier peers separated from established studios. |
| `brownies` | 1 bakery piece (`Cake in the Box`, 2½″×2½″, $2.50 min 1 doz), 2 school sales ($1, $2), 2 pan links | Direct links; 1 pan link (`wakenbakebakery.com/graduation-2026`) already **404** | Needs context buckets (bake sale / home baker / retail bakery), live scale comparison against multiple real sellers, date badges, and a user-pinned local menu slot. |
| `a-dozen-homemade-cookies` | 4 cottage/retail bakeries | Direct links, no geography selector or size-per-cookie normalization | Needs cookie weight/diameter parity (2 oz vs 4 oz gourmet cookie) and local pin slot. |
| `a-loaf-of-sourdough` | 2 retail bakeries + King Arthur recipe | Direct links, no loaf-weight parity or local spread | Reader explicitly searched *"850g sourdough loaf price near me"*. Needs gram-weight parity (`~850g` vs mini boules) and regional cottage menus. |
| `lawn-mowing` | 1 national guide (`LawnStarter` 4 lot-size bands) | Single aggregator blog, no local companies, no scope-parity check | Compares *whole property acres* against the user's *grass sq ft*, and hides frequency (weekly vs bi-weekly vs one-time) and whether trim/edge/blow are included. |
| `pressure-washing-a-driveway` | 2 national blog guides (`alldaypowerwashing`, `joinbreasy`) | National averages, no per-sq-ft vs flat-trip split or stain add-on rates | Reader specifically noted the local comparison was hard to read and searched for oil-stain add-on rates. |
| `shoveling-snow` | 2 general guides (`Housecall Pro`, `Schmidt Lawn Care`) | National/single-company prose, no snow-depth or driveway-width parity | Needs regional snow-belt companies with depth triggers (`2–4″` vs `6″+`) and plow-pile add-ons. |
| `raking-leaves-as-a-kid` | 1 Reddit post (`1x9bbro`) | Single peer account | Needs teen/neighbor peer accounts separated from commercial fall-cleanup crews ($150–$400+), tagged by bag count vs piles. |
| `a-logo-as-a-beginner` | 4 sources (Upwork worldwide, SoftRiver studio, Millo, absurd.design) | Worldwide averages + studio packages with broader rights | Reader searched *"what do beginner logo designers charge for their first paid logo in the US"*. Needs US beginner peers separated from agencies by deliverable & rights scope. |
| `editing-a-video` | 2 sources (Upwork range, Flavio Copes tutorial) | Broad worldwide hourly range | Needs project-type parity (60-sec reel vs 10-min YouTube) and revision/raw-footage scope pills. |
| `3d-prints` | **0** external comparables | None | Needs real print-on-demand / local maker examples normalized by print hours, grams, material (PLA vs PETG/resin), and setup fee. |
| `3d-printing-cost-calculator` | **0** external comparables | None | Connects directly into `3d-prints` market ruler without repeating form fields. |
| `3d-print-time-calculator` | **0** external comparables | None | Passes hours directly into cost & market check. |

---

## Five structural rules (zero disclaimers, zero invented numbers)

Every disclaimer ("Prices vary by location; this is only an estimate") is a sign that the screen failed to show what actually differs. Instead of adding cautionary paragraphs, solve each misunderstanding in the structure of the comparison:

### 1. Never collapse unlike sellers into one average
Group real prices into explicit **seller contexts** so the visitor compares like with like:

- **Brownies:** `School bake sales` ($1–$2 impulse cash) · `Home & cottage bakers` ($2–$3 pre-order/pan) · `Retail bakeries` ($5+ storefront specialty).
- **Lawn mowing:** `Small-lot weekly routes` ($30–$45) · `Bi-weekly / one-time cuts` ($40–$60+) · `Full-service commercial crews` ($70–$110).
- **Logo / Video / Photos:** `First paid / student` · `Solo local freelancer` · `Full-service studio / agency`.

When the user switches their own mode (e.g., `Starting out` vs `Business` on Lawn Mowing, or `By the piece` vs `Whole pan` on Brownies), highlight the matching peer bucket automatically while keeping the other tiers one tap away so they can see the whole ladder.

### 2. Normalize units and scope visually on every card
Two prices side by side lie unless their unit and scope stand right next to the dollar figure:

- **Physical goods (Brownies, Cookies, Sourdough, 3D prints):** Draw the user's piece to scale beside the comparable's measured size (`3¼″ × 3″` vs `2½″ × 2½″`), and pin minimum orders (`1 doz min = $30`) directly under the unit price.
- **Field services (Lawn, Snow, Pressure Washing, Cleaning):** Show **basis pills** (`<5,000 ft² turf` vs `¼-acre whole lot`, `Weekly` vs `One-time`) and **scope-match badges** (`✓ Mow`, `✓ Trim`, `✓ Blow`, `✗ Bag`) compared automatically against the checkboxes the user already ticked. When a local company's price excludes bagging or assumes weekly cadence, that mismatch lights up cleanly — no prose warning required.

### 3. Show full provenance and freshness on every single record
Every number not typed by the user carries its exact source right beside it:

- Business or organization name, **linked directly to the pricing page read**
- **City and state** (never a bare US number when local)
- **Exact date checked** (`Checked Dec 19, 2026`)
- **Visible age badge** when a record is over 12 months old (`2023 archive` pill in muted amber — never hidden in footnotes, never silently blended into 2026 numbers)
- **Never fabricate a city adjustment.** If we do not have a verified business in the user's town, show the nearest real regional records plus the user's own local-pin slot — never multiply a national average by a guessed cost-of-living index.

### 4. Keep the first screen calm (progressive disclosure)
The first screen belongs to the user's job, visual diagram, and own price. Local comparables enter in **two quiet layers**:

- **Layer 1 (Always visible on Screen 1, 1 compact row):** A clean **inline market position strip** right beneath the user's price and hourly pay:
  - Example (Brownies): `Your $2.25/ea sits in home-baker range ($2–$3) · Compare 6 real menus ▸`
  - Example (Lawn Mowing): `Your $45/cut sits in weekly local range ($30–$45) · Compare 4 local pros + regional bands ▸`
  - Includes a crisp 1-line **visual ruler bar** with tiny dots for the real listings and a bold pin for *Yours*, taking under 52 px of height.
- **Layer 2 (Expandable Drawer on tap):** Opens the full apples-to-apples **Comparables Drawer** with context filter tabs, live drawn scale/scope comparison, full sourced cards with city + date + clickable links, and the user's own local-pin & live buyer-test tools.

### 5. Close the "my town isn't listed" gap with two real actions
Even a 310-record state directory cannot cover every small valley or neighborhood (as the Shenandoah Valley photo reader proved). Give every drawer two structural escapes:

1. **Pin a local price you saw:** One inline row (`Place or neighbor` + `$ amount`) drops the seller's own spotted local price straight onto the same visual ruler and immediately calculates what *that* local price would pay them per hour for their exact job.
2. **Test your price with real buyers first:** For makers (Brownies, Cookies, Sourdough), offer a 1-tap pre-order message at their chosen price so they confirm demand before buying ingredients. For field services (Lawn, Snow, Pressure Washing), offer a 1-tap scope-clear quote with optional line items so a price-sensitive neighbor can drop an extra instead of walking away.

---

## Standard data schema (`comparables.json`)

Every live calculator stores its verified market records in one plain, auditable JSON structure (built directly from the collection rules in [research/charge/rates/brief.md](../charge/rates/brief.md)):

```json
{
  "calculator": "lawn-mowing",
  "last_verified": "2026-12-19",
  "records": [
    {
      "id": "tommys-llc-palm-harbor-fl",
      "seller": "Tommy's LLC",
      "tier": "local-route",
      "city": "Palm Harbor",
      "state": "FL",
      "region": "Southeast",
      "url": "https://tommysllc.com/",
      "checked": "2026-12-19",
      "price_type": "starting_at",
      "prices": { "weekly": 30, "biweekly": 40, "once": 50 },
      "basis": "turf_under_5000_sqft",
      "basis_label": "<5,000 ft² mowable turf",
      "included": ["mow", "trim", "edge", "blow"],
      "excluded": ["bag"],
      "note": "Monthly plans $120/mo weekly or $80/mo bi-weekly."
    }
  ]
}
```

### Freshness & link-check policy (on-demand, never a commit hook)

- **Fresh (`≤ 12 months`):** Standard neutral provenance stamp (`Checked Dec 2026`).
- **Aging (`13–24 months`):** Visible amber archive pill (e.g., `2023 archive`) and excluded from headline "current range" calculations while still readable for context.
- **Broken (`HTTP 404/410` or removed menu item):** Flagged immediately when running an on-demand verification check (catching seasonal pages like `wakenbakebakery.com/graduation-2026`) and replaced with a verified live page before the next site update.

---

## Rollout plan across all 13 live calculators

1. **Tier A — High local-rate variance (State + metro/small-town samples like `family-photos`):**
   - `lawn-mowing`, `pressure-washing-a-driveway`, `shoveling-snow`, `family-photos` (already 310 records; add town-size filter + beginner tier).
   - Target: 3–5 verified direct local companies per US region (15–25 live URLs each) + verified regional seasonality table, tagged by lot/surface basis and exact scope pills.
2. **Tier B — Portion-size & seller-tier sensitive goods (Scale-drawn menus):**
   - `brownies`, `a-dozen-homemade-cookies`, `a-loaf-of-sourdough`, `3d-prints` (and shared drawer link from `3d-printing-cost-calculator` / `3d-print-time-calculator`).
   - Target: 6–10 live-verified US sellers split across *Fundraiser/Event*, *Home/Cottage*, and *Retail Storefront* (or *Hobby/Etsy* vs *Commercial Print Bureau* for 3D prints), always paired with physical size/weight parity and minimum-order callouts.
3. **Tier C — Experience & rights-tier services (Scope-matched peers):**
   - `a-logo-as-a-beginner`, `editing-a-video`, `raking-leaves-as-a-kid`.
   - Target: 6–8 verified US peer rates explicitly tagged by experience tier (`First paid / teen`, `Solo beginner`, `Established studio`) and deliverables/rights (`1 concept + SVG` vs `full brand kit`; `60s reel` vs `10-min edit`; `piles` vs `bagged to curb`).

---

## Interactive prototype

Open [comparables-prototype.html](comparables-prototype.html) to try this exact two-layer design live on **Brownies** and **Lawn Mowing** — using 100% live-verified seller prices checked on December 19, 2026, with zero invented numbers and zero first-screen clutter.
