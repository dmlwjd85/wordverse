// Offline ElevenLabs Korean word bank. Keep a handful of decoded packs per room.
window.HunterVoice=(()=>{
 const cache=new Map();
 let ctx, serial=0, live=[];
 function room(){
   ctx??=new AudioContext({latencyHint:'interactive'});
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   return ctx;
 }
 function pack(n){
   let task=cache.get(n);
   if(!task){
     const ac=room();
     task=fetch('speech/'+n+'.mp3').then(r=>{if(!r.ok)throw new Error('pack '+n);return r.arrayBuffer()}).then(data=>ac.decodeAudioData(data));
     task.catch(()=>cache.delete(n));
   }
   cache.delete(n);cache.set(n,task);
   if(cache.size>5)cache.delete(cache.keys().next().value);
   return task;
 }
 function warm(words){
   if(!window.AudioContext)return;
   for(const w of words)if(speechIndex[w])pack(speechIndex[w][0]).catch(()=>{});
 }
 function stop(){
   serial++;
   for(const node of live)try{node.stop()}catch{}
   live=[];
 }
 async function read(words,beat=0,delay=0){
   stop();
   if(!window.AudioContext || document.hidden || localStorage.getItem('bichum.beat.silent')==='true')return;
   const ac=room(),id=serial;
   try{
     const indices=words.map(w=>speechIndex[w]);
     const clips=await Promise.all(indices.map(([n])=>pack(n)));
     if(serial!==id||document.hidden)return;
     let at=ac.currentTime+delay+.006;
     clips.forEach((clip,i)=>{
       const [,start,len]=indices[i],node=ac.createBufferSource();
       const rate=beat?Math.min(1.35,Math.max(1,len/beat)):1;
       node.buffer=clip; node.playbackRate.value=rate;
       const gain=ac.createGain();gain.gain.value=.93;
       node.connect(gain).connect(ac.destination);
       node.start(at,start,len);live.push(node);at+=len/rate+.075;
     });
   } catch { /* A missing audio device must not interrupt a turn. */ }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 return {warm,read,stop};
})();
