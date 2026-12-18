# What comes after “for”?

[Save the report](https://raw.githubusercontent.com/derekbreden/howmuchshouldichargefor.com/main/research/atlas/index.html) to open locally in a browser. The report has no external runtime, network requests or installation step. Its source links open online. In **Families**, choose **Original 19 groups as captured** to inspect the earlier map. In **All questions**, combine filters and save just that selection as CSV. **Launch plan** pairs the four interactive sketches with links to their working calculators.

## How the counts fit together

| US English autocomplete | Exact wordings in the union | Additional exact wordings |
| --- | ---: | ---: |
| Selected opening in the first map, 17 December 2026 | 191 | 191 |
| Deeper collection across 20 openings | 646 | 455 |
| 639 further prompts, 18 December | 1,654 | 1,008 |

The original 259 also included 68 questions beginning differently. Preserving those makes 1,722 rows. Only Google’s returned predictions count. A prompt supplied to Google cannot establish demand for itself. Location, time and choice of prompts affect what appears. The last 117 branches still added 62 new phrases. [Google explains how predictions are selected](https://support.google.com/websearch/answer/7368877).

The 31 families and 573 possible tools are editorial decisions. The 12 additional families contain 299 phrases including eight from the original map. For example, the request for a rush fee changes an existing booking. A new commitment can displace work already promised to someone else. That distinction matters more to the proposed calendar than a job title does.

The **Google volume** tab uses historical Google Ads Keyword Planner observations for the United States, Google, all languages, December 2025 through November 2026. Of 1,654 exact continuations, 1,520 fit the input and 731 received numerical bands. A dash, a missing separate row and a phrase outside the input are three distinct cases. Ranges include close variants and should not be summed. [Google defines the historical metrics](https://support.google.com/google-ads/answer/3022575).

## Reproduce the report

From this directory, run these commands with Python 3 and its standard library.

```sh
python3 classify.py
python3 results.py
python3 planner.py
python3 build.py
```

| Material | Role |
| --- | --- |
| `../plain-questions/needs.js`, `../charge/evidence/census.json`, `suggest-2026-12-18.json` | Three frozen prediction sources. The last snapshot stores every prompt ending, its group and the returned strings. |
| `labels.tsv`, `briefs.json` | Reviewed wording groups, possible tool paths, ambiguous cases, excluded questions and one design brief per family. The family number indexes the brief, starting at zero. |
| `jobs.json` | Rebuilt by the classifier, which checks every phrase has one assignment and every proposed path is unique. |
| `../charge/evidence/`, `results.py`, `results.json` | 198 ordinary result positions from 25 signed-in Google searches in Lincoln, Nebraska. The 75-page competitor survey is separate. The rebuild joins the captures to design proposals. |
| `field.json` | Five additional Google searches with one inspected example per search. Each row separates observations from the proposed interaction. |
| `bands.csv`, `keywords.txt` | Saved historical bands and the reconstructed list of 1,591 submitted phrases including 71 comparisons. The Planner script checks the submitted spellings and ordered band codes against the capture. |
| `report.html.in`, `index.html` | Template and self-contained output. The four drawings use hypothetical inputs and are separate from the observed price and search evidence. |

The optional collection script `expand.py` makes network requests and resumes a dated file. Rebuilding the report needs no new collection. For a later study, preserve this snapshot, compare the returned phrases, review any new assignments and record separate dates and market settings for the new volume data. Historical rows cannot be reproduced by sending today's searches.
