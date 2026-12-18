# How much should I charge for…

**The address finishes the question.** Open any one of the four tools and try a change. The examples are editable. Each tool produces a reply you can check before sharing.

![Four working quotes side by side](research/launch/four.jpg)

| Open a calculator | Try this in the example |
| --- | --- |
| [Family photos](https://howmuchshouldichargefor.derekbreden.com/family-photos) | Switch from 25 to 30 edits. See what an extra 25 minutes does to a $100 session. |
| [A logo as a beginner](https://howmuchshouldichargefor.derekbreden.com/a-logo-as-a-beginner) | Add a second concept, a second revision and a print PDF. See what fits a $250 budget. |
| [Editing a video](https://howmuchshouldichargefor.derekbreden.com/editing-a-video) | Keep the minute-long promo. Add a vertical version and captions. Check which work carries over. |
| [Pressure washing a driveway](https://howmuchshouldichargefor.derekbreden.com/pressure-washing-a-driveway) | Add the walkway. Mark one slab for a second pass. Compare the drawing with the scope of the quote. |

Run `python3 preview/pricing.py` and open [all four together](http://127.0.0.1:8080/review) to compare local changes. Each calculator also opens independently at its short path. Only `live/` is served on the pricing site. Customer details and quotes stay in the browser unless you share them.

## Research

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
