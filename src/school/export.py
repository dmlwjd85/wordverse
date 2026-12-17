"""Build the public index from a school export and the approved v1 feed.
Run with python3 export.py school.json current.json. See NOTICE.txt.
"""
from pathlib import Path
import sys, json, re

school, feed = [json.loads(Path(f).read_text(encoding='utf8')) for f in sys.argv[1:]]
allowed = feed['entries']
out = Path(__file__).parent / 'data'
out.mkdir(exist_ok=True)
def save(name, obj):
    (out / (name + '.json')).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')

def clean(text):
    # Keep the Korean explanation, without parenthetical Hanja on learner screens.
    text = re.sub(r'[(（][^()（）]*[㐀-鿿豈-﫿][^()（）]*[)）]', '', text or '')
    return re.sub('[㐀-鿿豈-﫿]', '', text).strip()

def roots(word, origin):
    assert len(word)==len(origin)
    return ''.join(h if c+h in allowed else '·' for c,h in zip(word,origin))

terms, clues = {}, {}
for word, (refs, variants, ambiguous, *_) in sorted(school['terms'].items()):
    assert re.fullmatch('[가-힣]+',word)
    # No review identifiers, locators, editorial notes, usage counts or grade copies.
    senses = [[roots(word,h), topics, clean(definition)] for _,h,topics,definition,*_ in variants]
    terms[word] = [refs,senses,ambiguous]
    if word in school['clues']:
        clues[word] = [[roots(word,h), cue, clean(gloss)] for h,cue,gloss in school['clues'][word]]
save('index',dict(sources=school['sources'],clues=clues))
# Fixed alphabetical ranges give stable diffs when an entry changes.
for i, letter in enumerate('가나다라마바사아자차카타파하'):
    save('terms-'+str(i).zfill(2), {w:v for w,v in terms.items() if (ord(w[0])-0xac00)//588 == (ord(letter)-0xac00)//588 or
        (letter in '가다바사자' and (ord(w[0])-0xac00)//588 == (ord(letter)-0xac00)//588+1)})
