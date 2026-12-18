"""Join reviewed wording groups to the Google suggestions. No site pages are generated."""
from pathlib import Path
import csv
import json
import re

HERE = Path(__file__).resolve().parent
PREFIX = "how much should i charge for "


def sources():
    raw = (HERE.parent / "plain-questions/needs.js").read_text(encoding="utf-8")
    needs = json.loads(raw.split(" = ", 1)[1].strip().rstrip(";"))
    families = [f for f in needs["families"] if f["o"] == "o05"]
    original = {q: i for i, family in enumerate(families) for q in family["s"]}
    census = json.loads((HERE.parent / "charge/evidence/census.json").read_text(encoding="utf-8"))
    wave = json.loads((HERE / "suggest-2026-12-18.json").read_text(encoding="utf-8"))
    groups = list(census["items"].values()) + [probe["items"] for probe in wave.values()]
    exact = {q for group in groups for q in group if q.startswith(PREFIX)}
    return original, exact


def classify():
    original, exact = sources()
    expected = original.keys() | exact
    placements = {}
    paths = set()
    with (HERE / "labels.tsv").open(encoding="utf-8") as f:
        for group in csv.DictReader(f, delimiter="\t"):
            path = group["path"] or None
            status = group["status"]
            if status not in {"job", "review", "other"} or (status == "job") != bool(path):
                raise ValueError(group)
            if path:
                if path in paths or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", path):
                    raise ValueError(f"Invalid or duplicate proposed path {path}")
                paths.add(path)
            for wording in group["wordings"].split("|"):
                q = wording if wording.startswith("how much ") else PREFIX + wording
                if q in placements or q not in expected:
                    raise ValueError(f"Duplicate or unknown suggestion {q}")
                row = dict(q=q, original=original.get(q), family=int(group["family"]),
                           job=group["job"], path=path, status=status)
                if group["note"]:
                    row["note"] = group["note"]
                placements[q] = row
    missing = expected - placements.keys()
    if missing:
        raise ValueError(f"{len(missing)} suggestions need review\n" + "\n".join(sorted(missing)))
    return sorted(placements.values(), key=lambda r: (r["family"], r["job"].casefold(), r["q"]))


if __name__ == "__main__":
    jobs = classify()
    data = ",\n".join(json.dumps(row, ensure_ascii=False) for row in jobs)
    (HERE / "jobs.json").write_text("[\n" + data + "\n]\n", encoding="utf-8")
    print(len(jobs), "suggestions,", len({r["path"] for r in jobs if r["path"]}), "candidate calculators")
