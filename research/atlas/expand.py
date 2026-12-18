"""Collect a dated autocomplete snapshot. A probe is an input, never a result."""
from pathlib import Path
import json, time, string, urllib.parse, urllib.request, urllib.error, sys, datetime, collections
HERE=Path(__file__).resolve().parent
P='how much should i charge for '
def probes():
    yield 'base',''
    for word in string.ascii_lowercase+string.digits:
        yield 'character', word
    for article in ('a ', 'an ', 'my ', 'one ', 'the '):
        for letter in string.ascii_lowercase:
            yield 'article',article+letter
    for term in '''a wedding|a birthday|a custom|a small|a large|a full|an hour|a single|a 1|a 2|a 3|a 4|a 5|a 6|a 10|a 12|2 |3 |4 |5 |6 |8 |10 |12 |20 |24 |30 |50 |100 |half a|one hour|two hours|a day|a dozen|a batch|an extra|weekly|monthly|my first|my time|my old|using my|making a|teaching|giving|helping|delivering|watching|hosting|fixing|training|planning|selling|designing|painting|repairing|writing|creating|building|cleaning|renting|installing|removing|taking|editing|recording|filming|photographing|running|walking|mowing|washing|taking care of|looking after|driving|cutting|moving|cooking|catering|baking|sewing|doing|drawing|playing|singing|organizing|decorating|managing|traveling|setting up|a private|a group|a professional|a basic|a family|a photo|a video|a logo|a website|a portrait|a cake|a loaf|a party|a class|a session|a lesson|a consultation|a rental|a service|a post|a commission|a job|a project|wedding|family|school|event|business|house|office|home|dog|pet|baby|birthday|car|water|digital|social media|brand|custom|commercial|personal|homemade|handmade|freelance|printed|used|extra|overnight|private|virtual|real estate|holiday|christmas|per|rush|delivery|travel|my art|my photos|my services|my car|my house|my work|my room|babysitting|dog sitting|photography|family photos|video editing|tutoring|pressure washing|cleaning a house|lawn care|rent|shipping|cakes|cookies|a dozen cookies|3d printing'''.split('|'):
        yield 'context', term.rstrip()+' '
    for term in '''voice over|voice acting|voiceover|podcast|music production|dj|live music|performing|beats|a beat|a feature|a song|mixing|mastering|wedding officiant|officiating|mc|event planning|balloon|venue|bartending|a speech|speaking|a gig|a funeral|translating|translation|proofreading|copywriting|ghostwriting|a blog|blog posts|newsletters|subtitles|transcription|a sponsored|an ad|youtube|tiktok|instagram|facebook|ugc|onlyfans|a reel|licensing|exclusive|copyright|usage|rights|ad space|advertising|a shoutout|a brand deal|whitelisting|a subscription|commission|reselling|pokemon|collectibles|an app|a mobile app|software|coding|data entry|a spreadsheet|excel|it support|computer|3d modeling|ai |automation|seo|hosting|web hosting|a course|consulting|a workshop|coaching|fitness|a resume|bookkeeping|notary|tax preparation|a haircut|makeup|a tattoo|massage|a ride|renting out|an airbnb|parking|storage|a deposit|late payment|late pickup|a cancellation|overtime|a call out|mileage|labor|drone|a photoshoot|a wedding cake|a cupcake|a meal|a plate|a dessert|a sourdough|bread|eggs|flowers|a bouquet|alcohol|a drink|honey|a dozen eggs|a quilt|crochet|knitting|alterations|a mural|a drawing|a painting|artwork|a design|a flyer|an illustration|a print|stickers|a shirt|a tumbler|a repair|a lawn|a fence|plumbing|a driveway|concrete|landscaping|snow removal|yard work|tree|a pool|mulch|firewood|welding|woodworking|a detail|an oil change|a dump|junk|hauling|animal|a puppy|stud|horse|dog grooming|childcare|daycare|elderly|house sitting|a piano|piano lessons|guitar|math|a ticket|a raffle|a fundraiser|a fundraiser dinner|museum|membership|a stall|a booth|admission|equipment|camera rental|a room|a tenant|a roommate|utilities|a friend|a neighbor|a family member'''.split('|'):
        yield 'occupation',term.strip()
    c=json.loads((HERE.parent/'charge/evidence/census.json').read_text())
    done=set(c['done'])
    for s in string.ascii_lowercase:
        for t in string.ascii_lowercase:
            if P+'|'+s+t not in done: yield 'gap',s+t
    counts=collections.Counter(q[len(P):len(P)+3] for q in c['items'][P] if q.startswith(P) and len(q)>len(P)+2)
    for frag,n in counts.most_common():
        if n>=2: yield 'branch',frag
def main():
    today=datetime.date.today().isoformat()
    file=HERE/('suggest-'+today+'.json')
    data=json.loads(file.read_text()) if file.exists() else {}
    def save():
        file.with_suffix('.tmp').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
        file.with_suffix('.tmp').replace(file)
    failed=0
    for group,s in probes():
        if s in data: continue
        url='https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q='+urllib.parse.quote(P+s)
        try:
            with urllib.request.urlopen(url,timeout=8) as req:
                x=json.load(req)
            assert x[0].casefold()==(P+s).casefold()
            data[s]=dict(group=group,items=x[1])
            if len(data)%15==0:
                save()
                print(len(data),group,len({a for d in data.values() for a in d['items'] if a.startswith(P)}),flush=True)
        except Exception as e:
            print('Failed',repr(s),e,flush=True);failed+=1
            if getattr(e,'code',0) in (403,429) or failed>=5:break
        time.sleep(0.42)
    save()
    print(len(data),'completed')
if __name__=='__main__': main()
