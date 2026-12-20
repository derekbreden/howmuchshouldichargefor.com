# The totem pole

A person types "how much should i charge for family photos" into Google. What they get back
sits somewhere on a pole. Each step up means another kind of maker gave the question their
attention, and the person is left with less of the work to do themselves.

Derek's words for the top, 18 December 2026: "what a team of design and engineer and interchangeable-third-leg does", against "what an engineer with bootstrap does". On 20 December 2026 he clarified and confirmed (`"Correct"`) the third leg as an **Insider-User** ("industry-insider-user"): someone who *is* the actual user and has the professional craft to bridge to Design + Engineering and steer their high polish toward correct UX for the user at hand (a working trade seller on `howmuchshouldichargefor.com`, a Sunday family Pitch host/player sitting in Grandpa's chair on `familycardhouse`, a working machinist/planner on `bomcad`). In the three first screens drawn on 18 December (`first-screens/designed/`) the third leg was explored as a camera maker, a cartoonist and a data journalist.

Each step keeps what the one below it gave. A calculator at the top still has the designer's picture in it: the person reads the answer from the picture and operates the picture. More boxes and more explanation in text do not climb the pole. A form that shows its working in words is still a form.

Score every page with exactly one step, the highest one it truly reaches.

| Step | Code | What the person gets | Who had to be involved | What the person still does alone |
|---|---|---|---|---|
| 0 | `thread` | Strangers' replies: a forum, Reddit, Quora, a Facebook group, a comment section | Nobody | Reads many opinions, decides whom to believe, does all the thinking |
| 1 | `advice` | An article of advice in prose, with at most a rule of thumb | A writer | Turns general advice into their own numbers |
| 2 | `numbers` | An article with real going rates, a price table, or a formula written out to apply by hand. A marketplace "cost guide" and an AI summary of such articles belong here | A writer who gathered numbers | Finds their place in a range, does the arithmetic |
| 3 | `picture` | An infographic, chart or visual guide. A designer shaped it, and it is still the same for everyone | A designer | Reads themselves into someone else's picture |
| 4 | `form` | A form that returns a number: a few boxes, one result, little or no explanation | An engineer, briefly | Trusts a number they cannot inspect, then works out what to do with it |
| 5 | `considered` | A calculator designed around this kind of work: asks what this person actually knows, in their own units, starts from sensible defaults, shows how it reached the number, and lets them change one thing and watch what happens | A designer and an engineer who understand the work | Decides, with the tradeoffs in front of them |
| 6 | `complete` | Goes past the number: shows what each choice means for them (take-home pay, hours, how many jobs), names the next steps, hands them something to use (a quote, a price list, a message to send), and leads to the next tool they need | A team that stayed with the problem | Acts |

## Telling the steps apart

- A page is `numbers`, not `advice`, only if a reader could take a figure from it and say it to a customer.
- A page is `picture` only if the picture carries the answer. A stock photo or a decorative header does not count.
- A page is `form` or higher only if it takes something from the person and gives a result back on the page. A button that leads to a sign-up, a sales call or an app download before any result is shown counts as the step of whatever they can see without signing up.
- `considered` needs all five: inputs in this job's own terms (per dozen, per session, per finished minute, per square foot), defaults already filled in, the working shown (a breakdown, not one bare figure), a way to change an input and see the result move, and a picture that carries the answer and moves with it. The last is judged by looking at the page, never from a list of what it can do. An engineer alone can pass the first four; the fifth is where the designer shows.
- `complete` needs `considered` plus at least two of: consequences shown (what this price means per month, per hour, after costs and tax), next steps named, something to take away (a quote, price list, invoice or message), a path to another tool for the next job.
- A spreadsheet template to download is `form` if it only totals, `considered` if it meets the tests above.
- Pages scored on 17 December 2026 were scored before the picture test was written, so some marked `considered` or `complete` may be forms with explanations. Our own photo tool was one: six builds passed as `complete` with no designer in them.

## Also record

- `maker`: who made it and why, in a few words (a blog paid by ads, a marketplace, a software company's marketing page, a trade association, a working professional, a hobbyist, a forum).
- `gate`: anything between the person and the result: sign-up, email, payment, app install, heavy ads, a wall of text before the tool. `none` if nothing.
- `left_to_them`: one sentence on what the asker still has to work out alone after this page.

## Whose side it is on

How much was built says nothing about whether it serves the person. A tool can reach step 5 and still be used against them. Open it the way a person arriving from Google would, use it to the end, and check five things:

1. The tool is working on screen when the page opens. No button has to be pressed before anything appears.
2. Everything it will ask is visible from the start. No wizard that hides what is ahead.
3. The whole result is shown without an email, an account, a phone number or a payment.
4. Nothing covers it: no ad over the tool, and no article to scroll through first.
5. What it offers next is for the person, such as the next tool or a file to take away.

A kind of work is **taken** when a considered tool passes these, **polluted** when its only considered tools fail them, and **open** when nothing considered exists. Reading a tool's code does not answer these. Record the result in `evidence/hands-on.json`.
