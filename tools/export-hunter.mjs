// Usage from the Wordverse root: node tools/export-hunter.mjs path/to/academy.js
import { writeFile } from 'node:fs/promises';
import { createServer,build } from 'vite';
const v=await createServer({server:{middlewareMode:true,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true}});
try {
  const {teenDays}=await v.ssrLoadModule('/src/teenSchedule.ts');
  const {adultCalendar,conceptKey}=await v.ssrLoadModule('/src/generalTerms.ts');
  const {days}=await v.ssrLoadModule('/src/expedition.ts');
  const plan={basic:days.map(d=>d.count),teen:teenDays.map(d=>d.key),adult:adultCalendar.map(conceptKey)};
  if(Object.values(plan).some(a=>a.length!==365)) throw Error('Expected three years');
  const bundle=await build({configFile:false,publicDir:false,logLevel:'error',build:{lib:{entry:'src/hunterRules.ts',formats:['iife'],name:'HunterRules'},minify:false,write:false,target:'chrome100'}});
  const script=[bundle].flat()[0].output[0].code;
  await writeFile(process.argv[2], '// Generated from Wordverse src/hunterRules.ts and the three course calendars.\n'+script+'\nconst hunterCalendar = '+JSON.stringify(plan)+';\n');
} finally {await v.close()}
// The same small display patch is shared by the offline game and the school.
const labels=await build({configFile:false,publicDir:false,logLevel:'error',build:{lib:{entry:'src/shortHun.ts',formats:['iife'],name:'BichumHun'},minify:false,write:false,target:'chrome100'}});
const { readFile }=await import('node:fs/promises');
const { join, dirname }=await import('node:path');
const rows=JSON.parse(await readFile('src/shortHun.json','utf8'));
const out=join(dirname(process.argv[2]),'short-hun.js');
const tail=`
const briefClues = ${JSON.stringify(Object.fromEntries(Object.entries(rows).map(([k,row])=>[k,row[2]])))};
for(const id of Object.keys(briefClues)){
  const row = D.symbols[id];
  if(!row) continue;
  const label = BichumHun.shortHun(id, row[0]);
  if(row[0] !== label){
    D.symbols[id] = [label, ...row.slice(1)];
    easy[id] = briefClues[id];
  }
}
`;
await writeFile(out,'// Generated from Wordverse shortHun.ts and shortHun.json.\n'+[labels].flat()[0].output[0].code+tail);
