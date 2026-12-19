# How much should I charge for…

**The address finishes the question.** Start with the work in front of you, change the example and review the reply before sharing it.

![Six questions from the kitchen and yard](research/launch/six.jpg)

[Try four brownies for $6](research/bake-sale/index.html) in a design study. Compare the sign and the order with pencil. The [family studio](https://github.com/derekbreden/browser-tools/tree/main/studio) also replays the original calculator alongside both designs. With the two projects side by side, run `python3 ../browser-tools/studio/round.py build` and open the address it prints.

| Open a calculator | Try this in the example |
| --- | --- |
| [A dozen homemade cookies](https://howmuchshouldichargefor.com/a-dozen-homemade-cookies) | A batch makes 18. Sell the spare six to another buyer or offer all 18 to the first one. Check the prep list. |
| [A loaf of sourdough](https://howmuchshouldichargefor.com/a-loaf-of-sourdough) | Check $10 for a plain loaf. See how many confirmed orders would cover the work in one bake. |
| [Brownies](https://howmuchshouldichargefor.com/brownies) | Try to keep $30 after $8 in costs. Compare selling 19 at $2 with selling 16 at $2.50. |
| [Raking leaves as a kid](https://howmuchshouldichargefor.com/raking-leaves-as-a-kid) | Take a $15 offer for a yard with a thick layer of leaves. Agree on a time limit or offer a smaller job. Save the neighborhood price card. |
| [Lawn mowing](https://howmuchshouldichargefor.com/lawn-mowing) | Price an overgrown first cut with regular visits every two weeks. Skip a week and check the season total. |
| [Shoveling snow](https://howmuchshouldichargefor.com/shoveling-snow) | Trace a path to one lane, clear the pile at the street and check the price of a return if it snows again. |

![Four working quotes side by side](research/launch/four.jpg)

| Open a calculator | Try this in the example |
| --- | --- |
| [Family photos](https://howmuchshouldichargefor.com/family-photos) | Switch from 25 to 30 edits. See what an extra 25 minutes does to a $100 session. |
| [A logo as a beginner](https://howmuchshouldichargefor.com/a-logo-as-a-beginner) | Add a second concept, a second revision and a print PDF. See what fits a $250 budget. |
| [Editing a video](https://howmuchshouldichargefor.com/editing-a-video) | Keep the minute-long promo. Add a vertical version and captions. Check which work carries over. |
| [Pressure washing a driveway](https://howmuchshouldichargefor.com/pressure-washing-a-driveway) | Add the walkway. Mark one slab for a second pass. Compare the drawing with the scope of the quote. |

Run `python3 preview/pricing.py` to compare [the kitchen and yard tools](http://127.0.0.1:8080/six) or [the first four tools](http://127.0.0.1:8080/review). Each calculator also opens independently at its short path. Only `live/` is served on the pricing site. Customer details and quotes stay in the browser unless you share them.

## 3D printing

[Try eight, nine and ten planters](research/print-studio/index.html) on two printers or [work backwards from sales to a printer budget](research/print-studio/alternative.html).

| Start with | Try this |
| --- | --- |
| [The cost of one print](https://howmuchshouldichargefor.com/3d-printing-cost-calculator) | Compare spools. Change printer usage and recovery time. See what three sales a month could buy, then try four. |
| [A buyer’s offer](https://howmuchshouldichargefor.com/3d-prints) | Put three on a plate. Keep a $32 reply for eight. Change the order to ten and compare the new minimum with the earlier reply. |
| [A finish time](https://howmuchshouldichargefor.com/3d-print-time-calculator) | Use one sliced plate or a time estimate in a text G-code file. Try a second printer and work back from a deadline. |

Each calculator can open a copy in the others. Apply the changes or return to the original. **My experiments** keeps named versions in this browser. Save an editable file to take the assumptions and any earlier reply to another device. The buyer’s copy contains only the wording on the slip.

## Research

[What does that price buy?](research/receipts/index.html) compares the earlier and current screens for all ten calculators. See a changed job and read exactly what each buyer gets.

[Would you send that quote?](research/review/index.html) follows all ten jobs from a phone search to the buyer’s next request. Compare the opening screens and see what the sellers found when they reopened their quotes.

[What did the search leave out?](research/intent/index.html) compares three prompts against 302 seller posts and follows a baker from an initial price to a fundraising decision. [Practice interviewing a searcher](research/intent/study/index.html) before introducing the idea of a target.

[What the first readers saw](research/launch/reading.md) covers the six kitchen and yard jobs, the buyer’s reading of the offer and the changes people tried on returning.

[Download the interactive report](https://raw.githubusercontent.com/derekbreden/howmuchshouldichargefor.com/main/research/atlas/index.html) and open the saved HTML in a browser. It works offline. Choose **Launch plan** to try the early design studies.

| Explore | What's inside |
| --- | --- |
| [Search report and evidence](research/atlas/) | 1,654 exact Google completions, 31 editorial families, US Keyword Planner ranges, 25 first pages and five additional comparisons |
| [Early photo calculator](site/charge/family-photos/index.html) | A price, information about the local market and an editable message to the customer |
| [Three ways to operate the picture](research/charge/first-screens/designed/index.html) | [See them move together](research/charge/first-screens/designed/three.gif) or open the comparison locally |
| [What people ask](research/plain-questions/index.html) and [what Google offers](research/charge/index.html) | The original studies, with their own dated source material |
| [What makes an answer useful](bars/top-of-the-pole/index.html) | Work through one real job, check how the price holds up when the job changes, then inspect the finished reply |

The checkout includes the history, research, design studies, tests and companion tools from [browser-tools](https://github.com/derekbreden/browser-tools). To see the working pages, serve the checkout locally with `python3 -m http.server 8080 --bind 127.0.0.1` and open the paths in the table under that address.

## Companion file tools

Open [the start page](site/index.html) from disk or serve `site/` as the root of a static HTTPS site. The pages share a name and navigation. Each tool has a direct URL and can be the first page someone visits. No installation, build, login, remote script, analytics or upload service is required. The name is provisional.

| Entry point | Input | Useful result |
| --- | --- | --- |
| `/join-photos/` | Pasted images, a selection or dropped files | Full-size PNG, arranged horizontally or vertically |
| `/carry-notes/` | Two CSVs, TSVs or pasted tables with headers | The fresh rows in order with notes matched by unique ID. Optional Review sheet for exceptions |

**Join photos** uses the original pixel dimensions by default. The size controls can shrink pictures to a common width or height. The limit is 48 million source pixels in total, 100 images and 16,384 pixels per output side. Canvas limits can be smaller depending on the device. The PNG contains a single frame.

**Carry notes** treats cell values as text. It can read its own untouched Excel output again. To use arbitrary or edited workbooks, paste a range or save as UTF-8 CSV. Excel output retains text such as 0012. Review flags missing, blank or repeated identifiers and conflicting notes. It stays separate when the updated sheet is used again. Input limits are 16 MB per text file, 200,000 data rows, 512 columns and a million cells per table.

### Try a second visit

1. Join two images with visible edges. Paste the result into its destination, then stack a different pair. Check each edge and both dimensions.
2. Run a weekly report, save the workbook, close the tab and reopen the tool. Use that workbook on the left and a shuffled export on the right. Check that a missing ID cannot move somebody else's note, and that existing notes survive.
3. For field research, ask someone with another batch coming up to show how they did the job. After the next batch, find out what they chose and whether the output worked. Distinguish a voluntary return from repeated downloads during one visit.

## Local checks

Run `python3 -m http.server 8080 --bind 127.0.0.1 --directory site` to check static hosting locally. The browser clipboard requires a secure context and permission from the browser.

Use Node 22 for `node --test tests/*.test.js`. The independent workbook reader test is `python3 tests/workbook.py` with openpyxl.

For pixel checks, run `python3 tests/fixtures.py` with Pillow and NumPy. Select a.png then b.png, download the original layout, switch to Stack with left alignment and download again. Run the before and after CSV files through Carry notes. Verify all three exports with `python3 tests/fixtures.py --horizontal PATH1 --vertical PATH2 --csv PATH3`.
