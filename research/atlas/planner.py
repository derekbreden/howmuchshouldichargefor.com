"""Recreate the historical Planner text input from the two snapshots and comparison list."""
import json, re, csv
from classify import HERE, PREFIX, sources

def keywords():
    _, exact = sources()
    questions = [r['q'] for r in json.loads((HERE/'results.json').read_text())]
    questions += [PREFIX+r['suffix'] for r in json.loads((HERE/'field.json').read_text())]
    controls = {p+s[len(PREFIX):] for p in ('how much to charge for ', 'what to charge for ') for s in questions}
    controls.update(['photography pricing calculator', 'family photography pricing calculator', 'video editing pricing calculator',
                     'logo design pricing calculator', 'pressure washing estimate calculator', 'driveway pressure washing calculator',
                     'balloon arch calculator', 'catering pricing calculator', 'rush fee calculator',
                     'bulk pokemon card calculator', 'equipment rental rate calculator', 'how much should i charge',
                     'how much should i charge for'])
    return sorted(x for x in exact | controls if re.fullmatch("[a-z0-9' -]+", x) and len(x)<=80 and len(x.split())<=10)

def checksum(s):
    value = 0
    for c in s:
        value = (131*value + ord(c)) % 1000000007
    return value

if __name__=='__main__':
    inputs=keywords()
    with (HERE/'bands.csv').open(encoding='utf-8') as f:
        bands=dict(list(csv.reader(f))[1:])
    levels = dict(zip(['0–10','10–100','100–1K','1K–10K','Unknown','No separate row'],'01234x'))
    assert inputs==list(bands) and checksum('\n'.join(inputs))==970566156
    assert checksum(''.join(levels[x] for x in bands.values()))==90505150
    (HERE/'keywords.txt').write_text('\n'.join(inputs)+'\n',encoding='utf-8')
    print(len(inputs), 'Planner inputs verified against the displayed rows')
