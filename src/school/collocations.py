"""Rebuild with python3 collocations.py /path/to/krdict.tar.gz (NOTICE.txt).

The 2019 한국어기초사전 XML mirror archive used for this edition has SHA-256
f77bde7c880a01fb12b25cf74e8e537b871ec51aee2538d2965eea25a2997b08.
Only phrase examples are used. Sentence and dialogue examples are held out.
"""
import html
import json
import re
import sys
import tarfile
import unicodedata
from collections import defaultdict
from pathlib import Path

base = Path(__file__).resolve().parent
data = base / 'data'
feed = base.parent / 'malbitInitial.json'
if not feed.exists():
    feed = base.parent / 'data/malbitApproved.json'
approved = json.loads(feed.read_text(encoding='utf8'))['entries']
terms = {w: {v[0]: v[2] for v in vs}
         for path in data.glob('terms-*.json')
         for w, (_, vs, _) in json.loads(path.read_text(encoding='utf8')).items()}
for w, h in re.findall(r"\['([가-힣]+)', '([㐀-鿿]+)'", (base / 'additions.ts').read_text(encoding='utf8')):
    terms[w].setdefault(h, '')

variants = defaultdict(dict)
pairs = defaultdict(lambda: defaultdict(set))
generic = set('하 되 있 없 받 주 시키 나 가 보 오 이 그 저 한 두 세 것 할 하는 대 한편 좀 더 매우 잘 다시 못 안'.split())
normalize = str.maketrans('牀為敎强眞絕隷鄰', '床爲教強真絶隸隣')

def collect(item):
    if 'att="lexicalUnit" val="단어"' not in item or 'att="partOfSpeech" val="명사"' not in item:
        return
    head = re.search(r'<Lemma>\s*<feat att="writtenForm" val="([가-힣]{2,})"', item)
    origin = re.search(r'<feat att="origin" val="([㐀-鿿]+)"', item)
    if not head or head[1] not in terms or not origin:
        return
    word = head[1]
    root = unicodedata.normalize('NFC', origin[1]).translate(normalize)
    if len(word) != len(root):
        return
    for sense in item.split('<Sense att=')[1:]:
        definition = re.search(r'<feat att="definition" val="([^"]+)"', sense)
        if not definition:
            continue
        gloss = re.sub(r'\([^()]*[㐀-鿿][^()]*\)|[㐀-鿿]', '', html.unescape(definition[1])).strip()
        gloss = gloss.replace('전라북도', '전북특별자치도')
        variants[word].setdefault(root, gloss)
        for example in re.findall(r'<SenseExample>\s*<feat att="type" val="구" />\s*<feat att="example" val="([^"]+)"', sense):
            collect_phrase(example, word, root, gloss)


def collect_phrase(example, word, root, gloss):
    tokens = re.findall('[가-힣]+', example)
    for i, token in enumerate(tokens):
        if not token.startswith(word):
            continue
        if i and tokens[i-1] not in generic:
            pairs[word][0, tokens[i-1]].add((root, gloss))
        if i+1 < len(tokens):
            cue = tokens[i+1].removesuffix('다')
            if cue and cue not in generic:
                pairs[word][1, cue].add((root, gloss))


with tarfile.open(sys.argv[1]) as archive:
    for member in archive:
        if member.isfile() and member.name.endswith('.xml'):
            for entry in archive.extractfile(member).read().decode().split('<LexicalEntry ')[1:]:
                collect(entry)

# Additional short classroom expressions. Preserve conflicts with the source.
supplement = {
    '부상': {'負傷': ('어깨 손목 무릎 다리 머리', '입었 당했'),
           '副賞': ('', '받았 받는'), '浮上': ('수면으로', '')},
    '양식': {'洋食': ('서양식', '레스토랑 메뉴'), '樣式': ('신청서 문서', '작성하 작성했 제출하 제출했'),
           '養殖': ('전복 굴 물고기', '어장'), '糧食': ('겨울', '비축했')},
    '전주': {'全州': ('', '비빔밥 한옥마을'), '前奏': ('기타 노래의', '끝났 시작됐')},
    '정상': {'頂上': ('산 산의 산꼭대기', '등반'), '正常': ('혈압은 체온은', '범위 수업 작동')},
}
for word, entries in supplement.items():
    for root, sides in entries.items():
        for side, cues in enumerate(sides):
            for cue in cues.split():
                pairs[word][side, cue].add((root, variants[word][root]))

# These combinations also occur with competing senses (e.g. material strength
# versus workout intensity). Leave them to a more specific cue or the reader.
weak = {
    '강도': '높 낮 좋 크', '교훈': '삼', '당국': '관계 관련', '동의': '표하',
    '배치': '좌석 자리', '정세': '급변하', '조화': '절묘한 아름다운',
    '감사': '결과', '부호': '아들 집', '경계': '넘', '계기': '사건의',
    '평정': '잃', '기간': '오랜', '양식': '좋은 훌륭한 사', '부상': '자기',
}
result = {}
for word, senses in sorted(variants.items()):
    if len(senses) < 2:
        continue
    extra = {h: gloss for h, gloss in sorted(senses.items())
             if h not in terms[word] and gloss and all(c+k in approved for c, k in zip(word, h))}
    if not pairs[word] and not extra:
        continue
    record = [extra, {}, {}, {}]
    for (side, cue), roots in sorted(pairs[word].items()):
        if cue in weak.get(word, '').split():
            continue
        root, gloss = next(iter(roots)) if len(roots) == 1 else ('', '')
        # Ambiguous/unapproved cues block a guess, even when the other side matches.
        record[1+side][cue] = root if root in terms[word] or root in extra else ''
        if record[1+side][cue] and gloss != terms[word].get(root, extra.get(root)):
            record[3][str(side)+cue] = gloss
    result[word] = record

with (data / 'collocations.json').open('w', encoding='utf8') as out:
    print('{', file=out)
    print(',\n'.join(json.dumps(w, ensure_ascii=False) + ':' +
                     json.dumps(v, ensure_ascii=False, separators=(',', ':'))
                     for w, v in result.items()), file=out)
    print('}', file=out)
print(len(result), 'words,', sum(len(v[0]) for v in result.values()), 'added origins,',
      sum(len(v[1]) + len(v[2]) for v in result.values()), 'cues incl. blockers')
