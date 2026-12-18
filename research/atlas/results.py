"""Build results.json from the 17 December Google captures and editorial notes.

A numbered comparison is a result on the query's own page. A hostname picks
a tool from the separate rival search. The comparison is an editorial choice,
not a new score. The proposed interactions and outputs describe unbuilt work.
"""
import json
from pathlib import Path
from urllib.parse import urlsplit


HERE = Path(__file__).resolve().parent
EVIDENCE = HERE.parent / "charge" / "evidence"

# Gap, first interaction, takeaway, comparison name and source, lesson.
IDEAS = {
    "Q01": (
        "In a follow-up test, Google AI Mode suggested $125 to $150 for a neighbor’s family session. A beginner still has to work out what that hour pays after editing.",
        "Sweep across a contact sheet to choose the keepers. Each selected frame adds editing time and changes the hourly pay beside the session price.",
        "A reply to the family with the session price, number of edited photos and gallery date.",
        "Fotostudio", "fotostudio.io",
        "Count travel and editing alongside the shoot. The hands-on check found that Fotostudio asks for email before showing the full packages.",
    ),
    "Q02": (
        "Review42 plots prices by tier. A first-time designer still has to decide how many ideas and redraws a client’s budget buys.",
        "Start with one sketch and a finished logo. Branch a second direction off the sketch or add a revision to the chosen design and watch the fee split between them.",
        "A fixed fee with the concepts, revision rounds, final files and price for another round.",
        "Absurd Design", "absurd.design",
        "Borrow its separate lines for concepts, revisions and rights. Let a beginner check those fees against the hours each branch takes.",
    ),
    "Q03": (
        "FreelanceRates prices finished minutes. Two edits of the same length can start with very different amounts of footage and end with a different number of files.",
        "Trim a reel of raw footage to one finished cut. Pull a vertical version off the cut to see which hours carry over and what reframing and captions add.",
        "A quote listing the master cut, each extra export, revision rounds and the total fee.",
        "Video Editing Quote Builder", "flaviocopes.com",
        "Its public tutorial counts exports separately. Keep that example editable in the browser and identify any sample rates as estimates.",
    ),
    "Q04": (
        "RecipePricer costs a batch down to the dozen. A baker still has to decide who absorbs the extras when an order uses only part of a batch.",
        "Pack a twelve-cookie box from a full baking sheet. Mark the leftovers as sold, samples or waste and see how much this box needs to cover.",
        "A price for one dozen and a second price for a larger order that uses the whole batch.",
        "RecipePricer", 6,
        "Keep the batch and dozen costs together. RecipePricer starts with a wizard and charges for saving or exporting.",
    ),
    "Q05": (
        "Care.com gives a rate for a number of children and weekly hours. A sitter who already quoted one family still has to price a second child joining for part of the night.",
        "Put each family on a clock face. Drag a second child’s arrival and pickup around the dial to price only the overlap and see each family’s share.",
        "Two texts with the agreed hours, each family’s total and what a later pickup would cost.",
        "Wyndy", "wyndy.com",
        "Keep its ages and local pay reference visible while the sitter works out tonight’s bill.",
    ),
    "Q06": (
        "Bergreen’s examples span $300 to $10,000. A first wedding photographer still has to fit coverage and weeks of spare-time editing into one promise.",
        "Stretch coverage from the ceremony through the first dance. Watch the photos spill into the evenings available for editing and see the fee and gallery date move together.",
        "A choice of two coverage windows for the couple, each with a price, last event covered and delivery date.",
        "Wedding Photography Pricing Calculator UK", "thesoc.net",
        "Separate shooting from editing as this UK tool does. Show what the couple’s budget pays per hour when a beginner has no rate yet.",
    ),
    "Q07": (
        "Self-Made Web Designer asks beginners for their market rate. Website Profit Course quotes setup and monthly fees but leaves out the hours behind both.",
        "Build a small sitemap by duplicating the home page or drawing a new layout. Mark who supplies the copy and watch design hours separate from monthly upkeep.",
        "A proposal naming the pages, who provides content, the launch fee and the monthly work included.",
        "Website Profit Course", 7,
        "Keep its split between setup and monthly cost. Make it possible to trace each total to a particular page or task.",
    ),
    "Q08": (
        "BakeProfit shows hourly earnings for a batch. A home baker still has to decide what to ask a friend for one plain loaf versus one with mix-ins.",
        "Fill the oven shelf with loaves and fold extras into just one. Compare the price to cover ingredients with the price to pay for hands-on time across that bake.",
        "A pickup menu for plain loaves and mix-ins, plus a private tally of what a discount for friends leaves unpaid.",
        "BakeProfit", 8,
        "Keep its per-loaf breakdown. Separate active work from proofing and show how many orders fit in a week.",
    ),
    "Q09": (
        "Prusa accounts for failed prints. The maker still has to decide what profit justifies tying up a printer for the order.",
        "Fill a build plate from the slicer’s time and grams. Add one more copy than fits and see the second run move the finish time and profit per machine hour.",
        "A quantity quote with setup, unit price and earliest pickup, plus a private check on the cost of a failed plate.",
        "Prusa Research", "blog.prusa3d.com",
        "Keep its G-code import and printable breakdown. Show a failure allowance and desired profit as separate amounts.",
    ),
    "Q10": (
        "Lawnly factors in driving and crew speed. A neighbor asking for an overgrown lawn to be cut still needs a first visit price and a regular one.",
        "Mow a strip across a yard and set how long the pass took. Add a second pass through the tall grass to see the first cut rise above the weekly price.",
        "A two-price offer covering the first cut and regular mowing, with trimming and travel included.",
        "Lawnly", 9,
        "Preserve its visit time and earnings per crew hour. Keep the customer quote available without the paid app.",
    ),
    "Q11": (
        "CreatorsJet splits filming, ad use and raw footage. A creator still has to check whether a brand’s offer covers production and the rights it added later.",
        "Lay the original offer under a calendar of ad placements. Extend the run or let the brand advertise from the creator’s account to see the extra fee beside the original total.",
        "A counteroffer with filming, raw files and ad rights priced separately, including the date permission ends.",
        "Zebracat", "zebracat.ai",
        "Keep its editable fees for ad use and advertising through the creator’s account. Check what the base video fee pays after production costs.",
    ),
    "Q12": (
        "Fresh Eggs already compares costs with sellers in the same state. The next question is how many regular customers a flock can supply when laying slows.",
        "Fill cartons from a week’s actual count. Set eggs aside for home, then replay a slow winter week to see which standing orders still fit and what a dozen costs.",
        "A weekly pickup list with a dozen price, available cartons and a shortfall warning for the seller.",
        "Fresh Eggs", 8,
        "Keep its open cost breakdown and label the state comparison as sellers’ listing prices. Show a slower week alongside this one.",
    ),
    "Q13": (
        "Per-stitch guides leave out a problem one embroiderer reported. Color changes and trims made a design run twice as long for the same stitch count.",
        "Play two stitch patterns side by side. Add stops for trims and thread changes and watch one design take longer at the same stitch count.",
        "A quote separating one-time setup from the price per garment, including the price for a repeat order.",
        "Printavo", "printavo.com",
        "Printavo advertises machine time alongside stitches. Its form blocked inspection, so the calculation remains unverified.",
    ),
    "Q14": (
        "PxP offers three ways to price artwork. An artist gets different answers from size and hours and still has to choose a consistent price for the next piece.",
        "Hang two canvases side by side. Resize one and change the gallery’s cut to see what each size pays per hour after materials.",
        "A wall label and matching studio price list, with a private breakdown of earnings after gallery fees.",
        "Art in Context", "artincontext.org",
        "Its method comparison and printable price list are strong. Keep them visible without the banner and floating video seen during use.",
    ),
    "Q15": (
        "Homewyse estimates a homeowner’s bill by ZIP code and area. A washer still has to decide when the trip and setup alone set the price.",
        "Stretch a driveway outline to its dimensions and shade a stained section. See where cleaning time pushes the quote past the minimum trip charge.",
        "A driveway estimate with area, minimum fee, stain treatment and a separate walkway option.",
        "Constructly Tools", "constructlytools.com",
        "Keep its minimum and bundle discount visible. Let the operator set the minimum from travel, equipment and setup time.",
    ),
    "Q16": (
        "Thunder Lighting Supply prices installation and removal in detail. The installer still has to allow for timers, cords and greenery and turn the estimate into a proposal.",
        "Trace lights along the eaves of a house and tap the peaks. Toggle who supplies the strands to see materials, hanging and January removal change on the same roof.",
        "A marked roofline and season quote naming who supplies, removes and keeps the lights.",
        "Thunder Lighting Supply", 8,
        "Preserve its separate crew hours for installation and removal. The hands-on check put the calculator nearly seven screens down.",
    ),
    "Q17": (
        "Homewyse asks for a ZIP code and item count. An assembler still has to explain why a dresser with six drawers costs more than a simple table.",
        "Unpack a flat-pack dresser on screen. Add drawers or a second matching unit and watch assembly time grow while the trip charge stays put.",
        "A per-piece estimate with one visit minimum and an explicit allowance for packaging removal.",
        "Homewyse", 5,
        "Keep its separate disposal and minimum labor lines. Give the assembler control of the time and rate for each piece.",
    ),
    "Q18": (
        "Daji’s estimate pairs a market range with one shop’s flat rate. A detailer still has to price the time and supplies for the car in front of them.",
        "Tap the rear seat on a cutaway car to mark pet hair. Trace a carpet stain to add treatment time and supplies to the quote.",
        "A vehicle inspection sheet with the base detail, optional treatments and total for approval.",
        "SNS Auto Supply", "snsautosupply.com",
        "Bring its consumables and time per vehicle into a single inspection. Show what this car earns before planning a whole shop’s year.",
    ),
    "Q19": (
        "ShiftFlow gives a recurring discount and add-ons. A cleaner still has to decide which tasks belong only on the first visit and what the repeat work will pay.",
        "Walk through a floor plan and tap the oven, blinds or baseboards. Set each task to once or every visit and watch two cleaning schedules and prices take shape.",
        "A room-by-room checklist and paired prices for the first clean and the regular visit.",
        "ShiftFlow", 7,
        "Keep its time on site and crew cost beside the price. Let a cleaner replace national assumptions with times from a completed visit.",
    ),
    "Q20": (
        "Nuzzo prices a visit or overnight. Sitters still have to explain what happens when pickup falls late on the last day of a multi-night stay.",
        "Drag pickup into the last afternoon of a stay. Compare the same dates billed by night and by 24-hour period, with any uncovered hours highlighted.",
        "A dated booking summary with each overnight, the partial day, extra dogs and the agreed pickup time.",
        "Nuzzo", 6,
        "Keep its per-service and extra-pet breakdown. Carry the calculation through every date to one total for the owner.",
    ),
    "Q21": (
        "TutorTab shows fees at the midpoint of an hourly range. The tutor cannot try a different fee or see what it pays once travel and preparation count.",
        "Place a lesson on a weekly timetable. Move it online to reclaim the commute or repeat it with shared prep and see the pay for each hour actually worked.",
        "A per-lesson offer and a dated monthly total for the parent, plus the tutor’s effective hourly pay.",
        "Crunch Milk", "crunchmilk.pages.dev",
        "Keep weekly and monthly income together. Show exactly which lessons and preparation hours produced those totals.",
    ),
    "Q22": (
        "One Long Beach salon lists ranges by braid size. A braider still has to price the requested length, time in the chair and who brings the hair.",
        "Tighten the parting grid from medium to small and pull a braid down to waist length. See the change in chair hours, packs of hair and price.",
        "A visual size and length menu with appointment duration and separate prices for included hair or client-supplied hair.",
        "Koko African Hair Braiding", 3,
        "Keep the salon’s size categories. Anchor each one to the braider’s own last appointment and material cost.",
    ),
    "Q23": (
        "Taxstra estimates a buyer’s cost at a fixed $45 freelance rate. A bookkeeper still has to separate a backlog from the fee for staying current.",
        "Fan out a year of statements. Mark the last reconciled month and watch catch-up work stack above the recurring fee as accounts and transactions accumulate.",
        "A first invoice and ongoing monthly proposal with included accounts, transaction limits and cleanup months.",
        "Peak Bookkeeping", "peak-bk.github.io",
        "Keep its first-month, recurring and one-time totals. Let the bookkeeper set the rates behind them from their own workload.",
    ),
    "Q24": (
        "Roomstead explains how to gather comparable rooms. The homeowner still has to reconcile nearby asking rents that include different bills and amenities.",
        "Pin three nearby room listings side by side. Add utilities to the listings that exclude them, then place your room among the comparable monthly totals.",
        "A listing draft naming the rent and included bills, plus a private comparison with the homeowner’s costs.",
        "June Homes", "junehomes.com",
        "Keep its checks for parking, furnishings and private bath. Show actual nearby asking prices supplied by the owner alongside the estimate.",
    ),
    "Q25": (
        "USPS and carrier comparison tools estimate postage. A seller still has to decide what the buyer should see at checkout and what each order will leave after shipping.",
        "Price the same box for a nearby ZIP and a distant one using two carrier quotes. Move a flat shipping fee between them to see who absorbs the difference on each sale.",
        "A checkout shipping rule with a customer-facing price and a margin check for both destinations.",
        "Voolist", "voolist.com",
        "Keep its view of profit after marketplace fees. Let the seller try a partial shipping charge alongside free shipping and full postage.",
    ),
}


def page_row(result):
    return {
        "title": result["title"],
        "url": "https://" + result["url"],
        "step": result["step"],
        "side": result["side"],
        "how": result["how_checked"],
        "left": result["left_to_them"],
    }


def build():
    pages = {}
    for path in sorted(EVIDENCE.glob("pageone-*.json")):
        pages.update(json.loads(path.read_text(encoding="utf-8")))

    rivals = [
        row
        for path in sorted(EVIDENCE.glob("rivals-*.json"))
        for row in json.loads(path.read_text(encoding="utf-8"))["found"]
    ]
    results = []
    for key, page in sorted(pages.items()):
        gap, action, output, name, source, lesson = IDEAS[key]
        rows = [page_row(r) for r in page["results"]]
        if isinstance(source, int):
            url = rows[source - 1]["url"]
        else:
            url, = (r["url"] for r in rivals
                    if urlsplit(r["url"]).hostname.removeprefix("www.") == source)
        results.append({
            "id": key, "q": page["query"], "gap": gap, "try": action, "output": output,
            "rival": {"name": name, "url": url, "lesson": lesson}, "rows": rows,
        })
    return results


if __name__ == "__main__":
    data = build()
    (HERE / "results.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
