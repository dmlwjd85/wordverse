// One untouched design sheet, three 1024 × 512 faces. The masked name,
// live rank and portrait are independent of the approved illustration.
(() => {
  const designs = ['크리스털', '오로라', '별자리'];
  const palette = [
    ['#d7eeff','#ffefff','#c0baff','#230552','#9367ed'],
    ['#fff4f7','#ebfaff','#bcd6ff','#101554','#6586e0'],
    ['#38266c','#181649','#433279','#fff7e1','#ffe3a3']
  ];
  function plate(skin, rank, name) {
    const [a,b,c,ink,rim] = palette[skin];
    const y = [272,267,258][skin];
    const radius = [20,64,25][skin];
    const apprentice = rank === '견습';
    const size = apprentice ? 111 : [0,253,164,111][rank.length];
    const count = Array.from(name).length;
    const split = count > 6;
    const lines = split ? [Math.ceil(count/2),Math.floor(count/2)] : [count];
    // Values interpolated into SVG are finite layout numbers and internal
    // palette constants. User nicknames are always inserted as text nodes.
    return `<svg class="pc-sheet" viewBox="0 0 1024 512" aria-hidden="true">
      <defs>
        <linearGradient id="pcSilk" x1="0" x2="1" y1="0" y2="1">
          <stop stop-color="${c}"/><stop offset=".23" stop-color="${b}"/><stop offset=".5" stop-color="${a}"/>
          <stop offset=".77" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
        </linearGradient>
        <linearGradient id="pcGem" x1=".15" x2=".8" y1="0" y2="1">
          <stop stop-color="#2d0f87"/><stop offset=".14" stop-color="#a765ef"/><stop offset=".29" stop-color="#1863a3"/>
          <stop offset=".36" stop-color="#31d7ea"/><stop offset=".49" stop-color="#4a35bf"/>
          <stop offset=".65" stop-color="#d344bf"/><stop offset=".81" stop-color="#5154d4"/><stop offset="1" stop-color="#192256"/>
        </linearGradient>
        <linearGradient id="pcMetal"><stop stop-color="#fffef2"/><stop offset=".2" stop-color="#94dcff"/>
          <stop offset=".45" stop-color="#fff9ef"/><stop offset=".73" stop-color="#f8b8ff"/><stop offset="1" stop-color="#f8feff"/>
        </linearGradient>
      </defs>
      <image href="assets/board-prism.webp" x="0" y="${-512*skin}" width="1024" height="1536" />
      ${rank === 'S' ? '' : `<g>
        <path d="M160 41 Q255 38 300 85 L300 314 Q292 360 162 376 Q42 364 29 315 L28 98 Q66 41 160 41" fill="url(#pcSilk)" stroke="${rim}" stroke-width="5"/>
        <path d="M160 47 Q253 44 294 89 L294 314 Q286 355 162 370 Q47 357 35 314 L34 99 Q70 46 160 47" fill="none" stroke="url(#pcMetal)" stroke-width="7"/>
        <path fill="${rim}" d="M164 55l6 13 17 4-17 4-6 14-6-14-17-4 17-4z M117 318h90l-30 5-13 13-12-13z"/>
        <text data-rank-mark x="164" y="${208+size*.34}" font-size="${size}" font-weight="1000" font-family="Arial, sans-serif"
         text-anchor="middle" fill="url(#pcGem)" stroke="${skin===2?'#fff1bf':'#37216d'}" stroke-width="6" paint-order="stroke"
         textLength="${rank.length===1?181:236}" lengthAdjust="spacingAndGlyphs"></text>
      </g>`}
      <rect x="280" y="${y-65}" width="383" height="130" rx="${radius}" fill="url(#pcSilk)" stroke="${rim}" stroke-width="4" />
      <rect x="285" y="${y-60}" width="373" height="120" rx="${radius-5}" fill="none" stroke="url(#pcMetal)" stroke-width="5"/>
      ${lines.map((length, i) => `<text data-call-sign x="471" y="${split? y-10+52*i : y+26}" font-family="system-ui,sans-serif"
        font-size="${split?51:84}" font-weight="900" text-anchor="middle" fill="${ink}" stroke="${ink}" stroke-width="2"
        textLength="${Math.min(327,Math.max(1,length)*(split?60:82))}" lengthAdjust="spacingAndGlyphs"></text>`).join('')}
    </svg>`;
  }
  const validPhoto = s => typeof s === 'string' && s.length < 240000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s);
  let pending;
  window.HunterPortrait = (id, data) => {
    if (!pending || id !== pending.id) return;
    const {host, receive} = pending;
    pending = undefined;
    if (host.isConnected && host.closest('dialog')?.open) receive(data);
  };
  window.mountHunterCard = (host, info, player, choose) => {
    const sample = info.mode === 'sample', master = info.mode === 'master';
    const storage = master ? sessionStorage : localStorage;
    const key = 'ch.prism.v1.' + info.scope;
    const faceKey = key + '.portrait';
    const read = k => { try { return storage.getItem(k); } catch { return null; } };
    const remember = (k,v) => {
      try { if (v == null) storage.removeItem(k); else storage.setItem(k,v); return true; }
      catch { return false; }
    };
    let skin = ['0','1','2'].includes(read(key)) ? Number(read(key)) : 1;
    let photo = read(faceKey);
    if (!validPhoto(photo) || sample) photo = null;
    const portraitEnabled = !sample && !info.award;
    const who = () => player() === 'bomi' ? '봄이' : '하루';
    const number = n => n.toLocaleString('ko-KR');
    const total = number(info.unlocked) + ' / ' + number(info.total);
    host.className = 'bp-id pc-wrap' + (info.award ? ' pc-award' : '');
    host.innerHTML = `
      <div class="pc-caption"><span>${sample?'자격증 미리보기':master?'마스터 체험':info.award?'새 자격증 발급':'나의 자격증'}</span><span>눌러서 뒤집기 ↻</span></div>
      <button type="button" class="pc-flip" aria-pressed="false">
        <span class="pc-rotor">
          <span class="pc-front"><span class="pc-print"></span><span class="pc-portrait" hidden><img alt=""></span><span class="pc-shine"></span></span>
          <span class="pc-back"><span class="pc-mark">BICHUM　✧　CATCH HUNTER</span>
            <strong>${info.level} · ${info.title}</strong><span>포획 범위　${total} 뜻별</span>
            <span>${sample?'미리보기 · 로그인 후 내 등급 확인':master?'마스터 체험 · 기록에 남지 않아':info.next?'다음 목표　'+info.next:'모든 등급을 모았어!'}</span>
          </span>
        </span>
      </button>
      ${!info.award ? `<div class="pc-styles" role="group" aria-label="자격증 디자인">${designs.map((label,i)=>`<button type="button" data-skin="${i}" aria-label="${label} 프리즘"><i></i>${label}</button>`).join('')}</div>` : ''}
      ${sample?'':`<div class="pc-stats"><span>${info.level} · ${info.title}</span><span>포획 범위 ${total}</span></div>`}
      ${portraitEnabled ? `<details class="pc-custom"><summary>자격증 얼굴 바꾸기</summary>
        <div class="pc-choices"><button type="button" data-hero="haru">하루</button><button type="button" data-hero="bomi">봄이</button>
          <button type="button" data-take>직접 찍기</button><button type="button" data-pick>사진 선택</button></div>
        <div class="pc-notice">${master?'체험 사진은 이번 실행 중에만 보여.':'사진은 이 기기의 이 우주에만 저장해.'} 사진을 지우려면 캐릭터를 골라 줘.</div>
        <div role="status"></div>
      </details>` : ''}
    `;
    const el = s => host.querySelector(s);
    const card = el('.pc-flip');
    const picture = el('.pc-portrait');
    const notice = el('[role=status]');
    function draw() {
      const nickname = sample ? '별빛' + who() : info.name;
      host.dataset.design = String(skin);
      card.setAttribute('aria-label', (sample?'미리보기 ':master?'체험 ':'') + nickname + ' ' + info.level + ' ' + designs[skin] + ' 프리즘 자격증 · 뒤집기');
      card.setAttribute('aria-pressed','false');
      const face = el('.pc-print');
      face.innerHTML = plate(skin,info.rank,nickname);
      const labels = face.querySelectorAll('[data-call-sign]');
      const letters = Array.from(nickname);
      const size = Math.ceil(letters.length / labels.length);
      labels.forEach((line, i) => {
        line.textContent = letters.slice(i*size, (i+1)*size).join('');
      });
      if (el('[data-rank-mark]')) el('[data-rank-mark]').textContent = info.rank;
      picture.hidden = !photo && player() !== 'bomi';
      picture.classList.toggle('pc-bomi',!photo);
      if (picture.hidden) picture.firstChild.removeAttribute('src');
      else picture.firstChild.src = photo || 'assets/friends.webp';
      host.querySelectorAll('[data-skin]').forEach(b=>b.setAttribute('aria-pressed', String(Number(b.dataset.skin)===skin)));
      host.querySelectorAll('[data-hero]').forEach(b=>b.setAttribute('aria-pressed',String(!photo && b.dataset.hero===player())));
    }
    draw();
    card.onclick = () => card.setAttribute('aria-pressed',String(card.getAttribute('aria-pressed')!=='true'));
    card.onpointermove = e => {
      const box=card.getBoundingClientRect();
      const dx=(e.clientX-box.left)/box.width-.5, dy=(e.clientY-box.top)/box.height-.5;
      card.style.setProperty('--pc-y', (dx*13)+'deg');
      card.style.setProperty('--pc-x', (-dy*10)+'deg');
      card.style.setProperty('--pc-light', (dx*116+50)+'%');
    };
    card.onpointerleave = card.onpointercancel = () => card.removeAttribute('style');
    for (const b of host.querySelectorAll('[data-skin]')) b.onclick = () => {
      skin=Number(b.dataset.skin);
      remember(key,String(skin));
      draw();
    };
    if (!portraitEnabled) return;
    for (const b of host.querySelectorAll('[data-hero]')) b.onclick=()=>{
      pending = undefined;
      if (photo && !remember(faceKey,null)) { notice.textContent='사진을 지우지 못했어. 다시 시도해 줘.'; return; }
      photo=null;
      choose(b.dataset.hero);
      draw();
      notice.textContent=who()+'로 바꿨어.';
    };
    function request(camera) {
      if (!window.BichumDevice?.portrait) {
        notice.textContent='사진은 캐치헌터 앱에서 선택할 수 있어.';
        return;
      }
      const id = Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
      pending={host,id,receive(data) {
        if (data === null) { notice.textContent=''; return; }
        if (!validPhoto(data)) { notice.textContent='사진을 불러오지 못했어. 카메라 권한이나 사진을 확인해 줘.'; return; }
        if (!remember(faceKey,data)) { notice.textContent='기기 저장 공간을 확인해 줘.'; return; }
        photo=data;
        draw();
        notice.textContent='내 사진으로 바꿨어.';
      }};
      window.BichumDevice.portrait(camera,id);
    }
    el('[data-take]').onclick=()=>request(true);
    el('[data-pick]').onclick=()=>request(false);
  };
})();
