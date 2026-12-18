"""Write README.md, needs.md, standard.json and standard.js from ways.py and ledger.py.

    python3 bars/top-of-the-pole/source/build.py

ways.py holds the standard's own words. ledger.py holds every unmet need, each placed under the
way that answers it; its source ids point into needs-askers.json, needs-tools.json and
needs-arrival.json beside it, by position. Edit those two files, never the four this writes.
standard.js is what index.html draws: the standard, the cases from cases.md and, when
checked.json is there, what readers with no context found.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from ledger import L
from ways import *

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLICE = {"A": "askers", "T": "tools", "R": "arrival"}
SIZE = {"A": 46, "T": 34, "R": 38}

# every source need appears exactly once
seen = [s for e in L for s in e["src"]]
for k, size in SIZE.items():
    ids = sorted(int(s[1:]) for s in seen if s[0] == k)
    assert ids == list(range(1, size + 1)), (k, ids)
assert len(seen) == 118

keys = [w["key"] for w in WAYS]
for i, w in enumerate(WAYS, 1):
    w["n"] = i
    w["entries"] = [e for e in L if e["way"] == w["key"]]
    for j, e in enumerate(w["entries"], 1):
        e["id"] = f"{i}.{j}"
none = [e for e in L if e["way"] == "none"]
for j, e in enumerate(none, 1):
    e["id"] = f"open {j}"
assert all("id" in e for e in L)

def src_text(e):
    parts = [f"{SLICE[s[0]]} {s[1:]}" for s in e["src"]]
    return ", ".join(parts) + (" (merged)" if len(parts) > 1 else "")

def anchor(w):
    return re.sub(r"[^a-z0-9 -]", "", f"{w['n']} {w['name']}".lower()).replace(" ", "-")

merged = [e for e in L if len(e["src"]) > 1]
n_entries = len(L)

# README.md
r = []
r.append("# Top of the pole\n")
r.append(f"**{SENTENCE}**\n")
r.append("That is the bar. It is named for the top of the scale in [research/charge/pole.md](../../research/charge/pole.md), where a tool goes past the number and the person is left only to act. Every tool this team builds is held to it, in every kind of work, and a critic who never saw the tool being made should be able to judge it with this page, [the cases](cases.md) and [the ledger of needs](needs.md).\n")
r.append("## Why it exists\n")
r += [p + "\n" for p in WHY]
r.append("## How new work arrives\n")
r += [p + "\n" for p in ARRIVES]
r.append("## Where to start\n")
r += [p + "\n" for p in START]
r.append("See [how to look for missing needs](checks/README.md#what-the-search-leaves-out), [the prompt experiment](../../research/intent/index.html) and [the study for real searchers](../../research/intent/study/index.html).\n")
r.append("## What it asks\n")
r.append(f"Seven ways the bar is raised. Each comes from needs in the evidence; together they hold all but {len(none)} of the {n_entries} entries in [the ledger](needs.md). Examples marked as illustration show what meeting a way looks like for one real person. They are not a list of features, and closing them does not meet the bar.\n")
for w in WAYS:
    r.append(f"### {w['n']}. {w['name']}\n")
    r.append(f"**{w['claim']}**\n")
    r += [p + "\n" for p in w["passage"]]
    r.append(f"**When it is met.** {w['met']}\n")
    r.append("**Where the best today stops.**\n")
    r += [f"- {who}: {how}" for who, how in w["falls_short"]]
    r.append("")
    r.append(f"**Failing looks like this.** {w['tell']}\n")
    nm = sum(len(e['src']) for e in w['entries'])
    r.append(f"Needs under this way: {len(w['entries'])} entries holding {nm} needs, in [the ledger](needs.md#{anchor(w)}).\n")
r.append(f"## {DISCLAIMER['title']}\n")
r.append(DISCLAIMER["rule"] + "\n")
r.append(DISCLAIMER["example"] + "\n")
r.append("[![Two brownies drawn to scale, with a message to take orders](brownie-comparison.png)](https://howmuchshouldichargefor.com/brownies)\n")
r.append("## How to tell\n")
r.append(JUDGING + "\n")
r.append(CHECK_INTRO + "\n")
r.append("[Team procedure and briefs for independent readers](checks/README.md)\n")
for name, body in CHECK:
    r.append(f"**{name}.** {body}\n")
r.append(CHECK_FAIL + "\n")
r.append(CHECK_SPREAD + "\n")
r.append(CHECK_COUNTS + "\n")
r.append("## What the standard does not yet answer\n")
r.append("These needs are in the evidence and no way answers them. They are the first place the standard grows.\n")
for e in none:
    key = e["src"][0]
    r.append(f"- **{e['need']}** {UNANSWERED_WHY[key]} ([{e['id']}](needs.md#what-no-way-answers-yet))")
r.append("")
r.append("## Where it applies\n")
r.append(APPLIES + "\n")
r.append("## Files here\n")
r.append(f"- [needs.md](needs.md): all 118 unmet needs from the study, in {n_entries} entries, each under the way that answers it, with its evidence and weight.")
r.append("- [cases.md](cases.md): twenty real situations from the posts for readers to play.")
r.append("- [standard.json](standard.json): this standard as data.")
r.append("- [index.html](index.html): a page that draws the standard from `standard.js`.")
r.append("- [source](source): `ways.py` holds the standard's words and `ledger.py` every need. `python3 bars/top-of-the-pole/source/build.py` writes this file, needs.md, standard.json and standard.js from them, so edit those two and run it.\n")
readme = "\n".join(r)

# needs.md
m = []
m.append("# The ledger of unmet needs\n")
m.append(f"Every unmet need found in the study of \"how much should i charge for\" ([research/charge](../../research/charge/README.md)), placed under the way of [the standard](README.md) that answers it. Three readers each read one slice of the evidence: the askers (494 coded posts), the tools (first pages, 75 strong tools, the makers behind them) and the arrival (Google's suggestions, first pages, tools opened by hand). They found 46, 34 and 38 needs. Here they are 118 needs in {n_entries} entries.\n")
m.append(f"Two needs are merged only when two slices saw the same need. {len(merged)} entries are merged, removing {118 - n_entries} repeats; each says which slices it came from. Sources give the slice and the need's position in that reader's list.\n")
m.append("File names refer to [research/charge/evidence](../../research/charge/evidence). Counts over posts come from the coded columns of `askers-*.tsv` (494 on-topic posts) or from hand-tagging their one-line gists; a post id opens at reddit.com/comments/ID. Weight is the reader's: **many** shows up across kinds of work or in a large share of posts, **some** in a clear minority, **few but telling** in a handful that show something the others miss.\n `sellers.json` is in [research/field-service](../../research/field-service).")
m.append("## Merged entries\n")
for e in merged:
    m.append(f"- {e['id']}: {src_text(e)}")
m.append("")
for w in WAYS:
    m.append(f"## {w['n']}. {w['name']}\n")
    m.append(f"{w['claim']}\n")
    for e in w["entries"]:
        m.append(f"**{e['id']}** {e['need']}\n")
        m.append(f"- Evidence: {e['evidence']}")
        m.append(f"- Weight: {e['weight']}")
        m.append(f"- From: {src_text(e)}\n")
m.append("## What no way answers yet\n")
for e in none:
    m.append(f"**{e['id']}** {e['need']}\n")
    m.append(f"- Evidence: {e['evidence']}")
    m.append(f"- Weight: {e['weight']}")
    m.append(f"- From: {src_text(e)}")
    m.append(f"- Why it is open: {UNANSWERED_WHY[e['src'][0]]}\n")
needs = "\n".join(m)

# standard.json
def jn(e):
    return {"id": e["id"], "need": e["need"], "evidence": e["evidence"], "weight": e["weight"], "from": src_text(e)}
std = {
    "sentence": SENTENCE,
    "why": "\n\n".join(WHY + ARRIVES),
    "start": "\n\n".join(START),
    "ways": [{
        "name": w["name"], "claim": w["claim"], "passage": "\n\n".join(w["passage"]),
        "needs": [jn(e) for e in w["entries"]], "met": w["met"],
        "falls_short": [{"who": a, "how": b} for a, b in w["falls_short"]], "tell": w["tell"],
    } for w in WAYS],
    "disclaimer": DISCLAIMER,
    "check": "\n\n".join([JUDGING, CHECK_INTRO] + [f"{a}. {b}" for a, b in CHECK] + [CHECK_FAIL, CHECK_SPREAD, CHECK_COUNTS]),
    "unanswered": [dict(jn(e), open=UNANSWERED_WHY[e["src"][0]]) for e in none],
}

for name, text in [("README.md", readme), ("needs.md", needs), ("standard.json", json.dumps(std, indent=1, ensure_ascii=False) + "\n")]:
    open(os.path.join(OUT, name), "w").write(text)
print("entries", n_entries, "merged", len(merged), "open", len(none), "open needs", sum(len(e['src']) for e in none))
for w in WAYS:
    print(w["n"], len(w["entries"]), sum(len(e['src']) for e in w['entries']))


# standard.js, for index.html
def cases():
    out, group, cur = [], None, None
    keys = {"Who": "who", "Has": "has", "Does not know": "unknown", "Waiting": "waiting", "Must leave with": "leave"}
    for line in open(os.path.join(OUT, "cases.md")):
        line = line.rstrip()
        if line.startswith("## "):
            group = line[3:]
        elif line.startswith("### "):
            m = re.match(r"### (.*) \(([a-z0-9]+)\)$", line)
            cur = {"group": group, "title": m.group(1), "id": m.group(2)}
            out.append(cur)
        elif line.startswith("- **") and cur is not None:
            m = re.match(r"- \*\*(.+?):\*\* (.*)$", line)
            cur[keys[m.group(1)]] = m.group(2)
    return out

page = {
    "sentence": SENTENCE, "why": WHY, "arrives": ARRIVES, "start": START,
    "ways": [{
        "n": w["n"], "name": w["name"], "claim": w["claim"], "passage": w["passage"], "met": w["met"],
        "falls_short": [{"who": a, "how": b} for a, b in w["falls_short"]], "tell": w["tell"],
        "needs": [dict(jn(e), n=len(e["src"])) for e in w["entries"]], "count": sum(len(e["src"]) for e in w["entries"]),
    } for w in WAYS],
    "disclaimer": DISCLAIMER,
    "check": {"judging": JUDGING, "intro": CHECK_INTRO, "readers": [{"name": a, "body": b} for a, b in CHECK],
              "fail": CHECK_FAIL, "spread": CHECK_SPREAD, "counts": CHECK_COUNTS},
    "unanswered": std["unanswered"], "applies": APPLIES, "cases": cases(),
    "totals": {"needs": 118, "entries": n_entries, "merged": len(merged), "open": len(none)},
    "checked": None,
}
checked = os.path.join(OUT, "checked.json")
if os.path.exists(checked):
    page["checked"] = json.load(open(checked))
open(os.path.join(OUT, "standard.js"), "w").write(
    "// Written by source/build.py. Edit source/ways.py and source/ledger.py, never this file.\n"
    "window.STANDARD = " + json.dumps(page, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("cases", len(page["cases"]), "standard.js", os.path.getsize(os.path.join(OUT, "standard.js")), "bytes")
