"""Optional spellings for short Korean camera input. Reuse extract.py's CACHE."""
import os,json
from pathlib import Path
_,native,forms,pronouns=json.loads(Path(os.environ['CACHE']).read_text())
known=set(native+forms+pronouns)
# For example, a native verb ending in 다 also licenses its nominal form in 기.
known.update(s[:-1]+'기' for s in forms if s.endswith('다'))
out=Path(__file__).resolve().parents[2]/'data/lens-words.json'
out.write_text(json.dumps(sorted(s for s in known if len(s)<=12),ensure_ascii=False,separators=(',',':'))+'\n')
