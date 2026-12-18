"""Join the frozen judgements to the archived seller summaries for the offline reader."""
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

root = Path(__file__).resolve().parent


def rows(path):
    with path.open(encoding='utf-8', newline='') as stream:
        yield from csv.reader(stream, delimiter='\t')


def table(name):
    it = rows(root / name)
    next(it)
    yield from it


archive = {}
for path in sorted((root.parent / 'charge' / 'evidence').glob('askers-*.tsv')):
    for key, eligible, *fields, gist in rows(path):
        if eligible == 'yes':
            assert key not in archive
            archive[key] = gist

ideas = defaultdict(dict)
for job, code, text in table('predictions.tsv'):
    assert code not in ideas[job]
    ideas[job][code] = text
assert len(ideas) == 13
for prompts in ideas.values():
    assert set(prompts) == {m + str(i) for m in 'ABC' for i in range(1, 6)}

cases = []
seen = set()
for stage, job, key, a, b in table('readings.tsv'):
    assert key not in seen
    seen.add(key)
    choices = [x.split() if x != '-' else [] for x in (a, b)]
    for code in choices[0] + choices[1]:
        assert code in ideas[job] and (stage == '2' or code[0] != 'C')
    cases.append(dict(stage=int(stage), job=job, id=key, summary=archive[key], votes=choices))

for stage, expected in [(1, (147, 30, 38)), (2, (155, 25, 31))]:
    counts = Counter()
    for case in cases:
        if stage != case['stage']:
            continue
        left, right = map(set, case['votes'])
        counts['total'] += 1
        counts['both'] += bool(left & right)
        counts['either'] += bool(left | right)
        counts.update(set(code[0] for code in left & right))
    print(stage, counts)
    assert (counts['total'], counts['both'], counts['either']) == expected

data = json.dumps(dict(ideas=ideas, cases=cases), ensure_ascii=False, indent=1)
(root / 'evidence.js').write_text('const evidence = ' + data + '\n', encoding='utf-8')
