set -e
# 문맥 엔진을 크롬 필터와 캐치헌터에 같은 내용으로 넣는다
cd /home/claude/ctx
node build/run.mjs /home/claude/bichum-filter/
D=/home/claude/catchhunter/dictionary/context; mkdir -p $D
cp context.js signs.js reader.js glue.js $D/
node -e "
const fs=require('fs'),z=require('zlib');
const b=z.gzipSync(fs.readFileSync('/home/claude/ctx/data.json'),{level:9});b[9]=255;
fs.writeFileSync('$D/data.json.gz',b);console.log('data.json.gz',(b.length/1e6).toFixed(2)+'MB')"
