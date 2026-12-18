"""Build the offline report with attributable, deduplicated observations."""
import collections, csv, json
from classify import HERE, PREFIX, classify

def read(name):
    return json.loads((HERE / name).read_text(encoding='utf-8'))

def build():
    jobs=classify()
    assert jobs==read('jobs.json')
    index={r['q']:r for r in jobs}
    assert len(index)==len(jobs)
    old=json.loads((HERE.parent/'plain-questions/needs.js').read_text().split(' = ',1)[1].strip().rstrip(';'))
    original=[f for f in old['families'] if f['o']=='o05']
    assert len(original)==19 and sum(len(f['s']) for f in original)==259
    studies=read('results.json')
    assert len(studies)==25 and sum(len(r['rows']) for r in studies)==198
    for r in studies:
        assert r['q'] in index
    field=read('field.json')
    for r in field:
        assert PREFIX+r['suffix'] in index
    briefs=read('briefs.json')
    assert set(range(len(briefs)))=={j['family'] for j in jobs}
    oldwave=read('../charge/evidence/census.json')
    wave=read('suggest-2026-12-18.json')
    previous={q for g in oldwave['items'].values() for q in g if q.startswith(PREFIX)}
    assert len(previous)==646
    seen=set()
    for row in jobs:
        q=row['q']
        row['wave']=0 if row['original'] is not None else 1 if q in previous else 2
        if q in previous: row['earlier']=True
    counts=[]
    for group in dict.fromkeys(v['group'] for v in wave.values()):
        run=[(s,v) for s,v in wave.items() if v['group']==group]
        n=len(seen)
        unique=set()
        for s,v in run:
            for q in v['items']:
                if not q.startswith(PREFIX): continue
                unique.add(q)
                index[q].setdefault('probe',s)
                if q not in previous: seen.add(q)
        counts.append(dict(group=group,n=len(run),unique=len(unique),added=len(seen)-n))
    assert len(seen)==sum(r['wave']==2 for r in jobs)
    bands={}
    if (HERE/'bands.csv').exists():
        with (HERE/'bands.csv').open(encoding='utf-8') as f:
            for r in csv.DictReader(f):
                assert r['query'] not in bands
                bands[r['query']]=r['reported']
    else:
        raise ValueError('Add volume observations first')
    for j in jobs:
        j['band']=bands.get(j['q'],'Not tested')
    examples=['family-photos','a-logo-as-a-beginner','editing-a-video','pressure-washing-a-driveway']
    for p in examples:
        q=PREFIX+p.replace('-',' ')
        assert index[q]['path']==p
    totals=collections.Counter(j['status'] for j in jobs)
    summary=dict(exact=len(previous)+len(seen),probes=len(wave),added=len(seen),jobs=len({r['path'] for r in jobs if r['path']}),families=len(briefs),tested=sum(q in index and q.startswith(PREFIX) for q in bands),completed=len(wave),**totals)
    print(summary,counts)
    data={'jobs':jobs,'counts':counts,'summary':summary,'original':[o['n'] for o in original],'briefs':briefs,'results':studies,'field':field,'bands':bands,'examples':examples}
    doc=(HERE/'report.html.in').read_text(encoding='utf-8')
    body=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    assert doc.count('/*RESEARCH*/')==1
    (HERE/'index.html').write_text(doc.replace('/*RESEARCH*/',body),encoding='utf-8')

if __name__=='__main__': build()
