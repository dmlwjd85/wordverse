// Local OCR and collection. Firebase provides identity, entitlement and certificate only.
(() => {
  const root = document.body;
  const modal = $('#pop');
  let ready = false;
  let practice = 0;
  const wideHome = matchMedia('(orientation:landscape) and (min-width:525px)');
  function placePicker() {
    if (wideHome.matches) $('.actorPick').prepend($('.myStar'));
    else $('.controlsLens').before($('.myStar'));
  }
  wideHome.addEventListener('change', placePicker);
  placePicker();
  let previewItem;

  tier = 1;
  progress = 0;
  let role = null;
  const { roster, rankName, createPassport } = BichumPassport;
  const demo = [0, 4, 5, 6, 2];
  const samples = new Set(demo.map((i) => awards[i][0]));
  const scoped = () => (role ? role.scope : 'guest');
  const need = (id) => Number(roster[id]?.[0] ?? 11);
  const priorOwner = sessionStorage.getItem('bichum.beat.scope') || 'guest.';
  let returnId = new URLSearchParams(location.search).get('root');
  const temporary = () => !!role?.preview || !role?.paid;
  const dataStore = () => temporary() ? sessionStorage : localStorage;
  window.HunterGate = {
    dataStore, temporary,
    freeChoice: () => temporary(),
    practiceOnly: () => !role?.paid,
    roster,
    need,
    can: (id) => (role?.paid ? need(id) <= tier : samples.has(id)),

    suffix: () => scoped() + '.',
    hint: (id) =>
      !role?.paid
        ? '비춤 어휘 이용권으로 포획이 열려.'
        : rankName(need(id)) + ' 자격증으로 이 별을 잡을 수 있어.',
  };
  // Only the dictionary key is kept. Re-create missing word entries from
  // the bundled offline dictionary when switching children or restarting.
  function addWord(data) {
    if (!data) return false;
    const {w,h,g}=data, key=w+':'+h;
    if(keys.has(key))return true;
    const k=[...w].map((c,i)=>D.symbols[c+h[i]]?.[1]);
    if (!k.every(Boolean)) return false;
    keys.set(key,{w,h,k,g,d:[1,1,1],f:0});
    return true;
  }
  function loadBook() {
    localBookKey = 'prism-stars-v1.' + scoped();
    bag.clear();
    for (const [id, entry] of readBag()) bag.set(id, entry);
    try {
      sessionStorage.setItem('bichum.beat.scope', HunterGate.suffix());
      sessionStorage.setItem('ch.session',temporary()?'1':'0');
    } catch {}
    for (const id of bag.keys()) for (const key of linksFor(id))
      if (!keys.has(key)) addWord(BichumReader.dictionaryWord(key));
    globalThis.StarMap?.restore();
    refresh();
    if (ready && returnId && priorOwner === HunterGate.suffix() && D.symbols[returnId]) {
      book.ch = returnId[0];
      albumControl('slot',returnId);
      returnId = null;
      history.replaceState(null, '', 'prism.html#play');
    }
    if (ready && !temporary() && !modal.open) offerPractice();
  }
  // Import only once, on this device, with explicit consent for the selected universe.
  function offerPractice() {
    const guestKey = 'hunt.review.1.prism-stars-v1.guest';
    if(!sessionStorage.getItem(guestKey) || sessionStorage.getItem('ch.skip.'+scoped()))return;
    const scope=scoped();
    const saved=localBookKey;
    localBookKey='prism-stars-v1.guest';
    const guest=readBag(sessionStorage);
    localBookKey=saved;
    const eligible=[...guest].filter(([id])=>samples.has(id)&&HunterGate.can(id)&&!bag.has(id));
    if(!eligible.length)return;
    showModal('연습 별도 데려올까?', '<p>'+esc(role.name)+'의 가방에 아직 없는 별 '+eligible.length+'개를 1성으로 데려와. 기존 카드는 그대로야.</p><button class="primary" id="takeGuest">내 가방에 담기</button><button class="textbtn" id="leaveGuest">나중에</button>');
    $('#leaveGuest').onclick=()=>{sessionStorage.setItem('ch.skip.'+scope,'1');modal.close()};
    $('#takeGuest').onclick=()=>{
      if(scope!==scoped()||temporary())return;
      const copy=new Map(bag);
      for(const [id] of eligible)if(!copy.has(id)&&HunterGate.can(id))copy.set(id,{counts:[1,0,0],last:0,perfect:0});
      try {
        localStorage.setItem('hunt.review.1.'+saved,JSON.stringify(Object.fromEntries(copy)));
        for(const [id] of eligible)guest.delete(id);
        if(guest.size)sessionStorage.setItem(guestKey,JSON.stringify(Object.fromEntries(guest)));
        else sessionStorage.removeItem(guestKey);
        modal.close();loadBook();
      } catch {say('공간을 확인하고 다시 시도해 줘.')}
    };
  }
  const passport = createPassport({
    app: true,
    card(container, data) {
      mountHunterCard(container, data, () => lakeHunter, who => {
        pixelEvent('hunter', who);
        refresh();
      });
    },
    apply(next) {
      const changed = role?.scope !== next?.scope || !!role?.paid !== !!next?.paid;
      role = next;
      tier = role?.tier ?? 1;
      if (!changed && px.stage === 'locked' && HunterGate.can(getAward()[0])) {
        enterFight();
        render();
      }
      if (changed) {
        licenses.clear();
        found.clear();
        traces.clear();
        home();
        loadBook();
      }
      refresh();
    },
    seek(id) {
      if (!ready) return say('사전을 여는 중이야. 잠시 뒤에 다시 만나자.');
      chooseStar(id);
      start();
    },
  });
  document.addEventListener('close',e=>{
    if(e.target.matches?.('.b-pass')&&ready&&!temporary()&&!modal.open) offerPractice();
  },true);
  $('#openPass').onclick = () => passport.open();
  loadBook();
  ensureGrades(() => {
    // Some roots only have a verified dictionary example, no camera term.
    // An isolated row keeps the reading of neighbouring syllables undecided.
    BichumReader.extraWords.forEach(addWord);
    const examples = new Map();
    for (const [key, row] of keys) {
      for (let i = 0; i < row.w.length; i++) {
        const id = row.w[i] + row.h[i];
        const item = roster[id];
        if (item && item[1] === row.w && item[2] === i) examples.set(id, key);
      }
    }
    for (const [id, [t, , , terms]] of Object.entries(roster)) {
      const symbol = D.symbols[id];
      if (symbol && examples.has(id)) {
        if (!symbol[3]) playableIds.push(id);
        symbol[3] = examples.get(id);
      }
      if (terms || !symbol || symbol[3]) continue;
      const key = id[0] + ':' + id[1];
      keys.set(key, { w: id[0], h: id[1], k: [symbol[1]], d: [t, t, t], f: 0, g: easy[id] || '' });
      symbol[3] = key;
      playableIds.push(id);
    }
    StarMap.setup();
    ready = true;
    loadBook();
  });

  function previewStar() {
    previewItem = sampleFor(demo[practice]);
    const [id, , key] = previewItem;
    const name = key.split(':')[0];
    const star = $('#tryStar');
    const practiceButton = $('#practiceLens');
    practiceButton.setAttribute('aria-label', practiceButton.querySelector('span').textContent + ' · ' + name);
    star.innerHTML = guardian(id, 100, 0);
    star.setAttribute('aria-label', name + ' 포획 연습');
    $('#sampleWord').textContent = name;
  }
  function refresh() {
    const guest = HunterGate.practiceOnly();
    const cameraButton = $('#openLens'), trial = $('#practiceLens');
    const primary = guest ? trial : cameraButton;
    const secondary = guest ? cameraButton : trial;
    const modes = $('.modesLens');
    if (secondary.parentElement !== modes) {
      modes.before(primary);
      $('#albumLens').after(secondary);
    }
    primary.classList.add('turnOn');
    secondary.classList.remove('turnOn');
    $('#launch').classList.toggle('trialHome', guest);
    $('#launch').classList.toggle('still', !motionOn());
    trial.querySelector('span').textContent = guest ? '바로 플레이' : '별 만나기';
    cameraButton.querySelector('span').textContent = guest ? '렌즈 사냥' : '한자 사냥 시작';
    cameraButton.setAttribute('aria-label', guest ? '렌즈 사냥 · 이용권 필요' : '한자 사냥 시작');
    $('#photoLens').lastChild.textContent = guest ? '사진 읽기 · 이용권 필요' : '비춤 렌즈로 사진 읽기';
    previewStar();
    $('#scopeNote').textContent = role?.preview ? '마스터 체험 중 · 아이의 기록은 바뀌지 않아.' : temporary() ? '연습 별은 앱을 닫기 전까지 모을 수 있어.' : '이 기기에 내 별을 모으고 있어.';
    const badge = $('#openPass');
    badge.textContent = role
      ? '자격증 · ' + rankName(tier)
      : '헌터 자격증';
    badge.setAttribute('aria-label', '헌터 자격증 ' + (role ? role.name + ' ' + rankName(tier) : '미리보기 및 로그인'));
    $('#launch').classList.toggle('bomi', lakeHunter === 'bomi');
    $('#bagSize').textContent = bag.size || '';
    for (const b of $$('[data-who]'))
      b.setAttribute('aria-pressed', String(b.dataset.who === lakeHunter));
  }
  function home() {
    CatchChallenge.close();
    HunterVoice.stop();
    modal.close();
    selectEncounter(sampleFor(0));
    root.classList.add('inLens');
    render();
    refresh();
  }
  function start() {
    modal.close();
    root.classList.remove('inLens');
    pixelEvent('shoot');
  }
  function photo(frame) {
    if (!role?.paid) return passport.open();
    const result = BichumReader.scan(frame, () => false, true);
    if (!result) return say('글자가 잘 보이게 한 문장을 크게 찍어 줘.');
    const { text, marks } = result;
    const ink = new Map(marks.map((m) => [m.i, m.c]));
    const line = text
      .split('')
      .map((c, i) => (ink.has(i) ? `<b style="color:${esc(ink.get(i))}">${esc(c)}</b>` : esc(c)))
      .join('');
    const readings = BichumReader.explain(text);
    const parts = readings
      .map(
        (h,i) => `<section class="readPart"><b>${esc(h.word)}</b>
      ${h.parts.some(p=>p&&speechIndex[p.meaning]&&speechIndex[p.sound])?`<button class="listenWord" data-listen="${i}">▷ 뜻음 듣기</button>`:''}
      <p>${h.parts
        .filter(Boolean)
        .map((p) => `${esc(p.meaning)} <b style="color:${esc(p.color)}">${esc(p.sound)}</b>`)
        .join('　')}</p>
      ${esc(h.meaning)}</section>`,
      )
      .join('');
    showModal(
      '사진 속 한 문장',
      `<p class="readLine">${line}</p>${parts || '뜻을 확실히 아는 낱말을 찾지 못했어.'}
      <p class="fineprint">사진으로는 뜻을 볼 수 있어. 별을 잡으려면 ‘한자 사냥 시작’을 눌러 봐.</p>`,
    );
    for (const b of modal.querySelectorAll('[data-listen]')) b.onclick=()=>{
      if(inLibrary()||!effect.sound)return say('소리가 꺼져 있어. 설정에서 켤 수 있어.');
      HunterVoice.read(readings[+b.dataset.listen].parts.filter(p=>p&&speechIndex[p.meaning]&&speechIndex[p.sound]).flatMap(p=>[p.meaning,p.sound]));
    };
  }
  function camera() {
    if (!role?.paid) return passport.open();
    if (!window.BichumDevice)
      return say('카메라는 안드로이드 앱에서 열 수 있어. 포획 연습을 해 볼까?');
    BichumDevice.openCamera(motionOn(), !inLibrary() && !!effect.haptic);
  }
  window.LensApp = {
    read: (frame) => role?.paid && ready ? BichumReader.scan(frame, key => keys.has(key) || !!BichumReader.dictionaryWord(key)) : null,
    capture(r) {
      if (!role?.paid || !ready || !r?.id || !root.classList.contains('inLens')) return false;
      if (!keys.has(r.id) && !addWord(BichumReader.dictionaryWord(r.id))) return false;
      if (r.at !== 0 || r.length !== r.text?.length || !loadSighting(r.text, { entry: { id: r.id }, at: r.at, length: r.length })) return false;
      start();
      return true;
    },
    photo,
    error: say,
    back() {
      if (CatchChallenge.close() || passport.back()) return true;
      if (modal.open) modal.close();
      else if (!root.classList.contains('inLens')) home();
      else return false;
      return true;
    },
  };
  $('#openLens').onclick = camera;
  $('#photoLens').onclick = () =>
    !role?.paid
      ? passport.open()
      : window.BichumDevice
        ? BichumDevice.choosePhoto()
        : say('사진은 안드로이드 앱에서 열 수 있어.');
  $('#albumLens').onclick = openPack;
  $('#practiceLens').onclick = () => {
    selectEncounter(previewItem, true);
    practice = (practice + 1) % demo.length;
    start();
  };
  $('#tryStar').onclick = () => $('#practiceLens').click();
  for (const arrow of $$('[data-cycle]')) arrow.onclick = () => {
    practice = (practice + Number(arrow.dataset.cycle) + demo.length) % demo.length;
    previewStar();
  };
  $('#lensReturn').onclick = home;
  for (const b of $$('[data-who]'))
    b.onclick = () => {
      pixelEvent('hunter', b.dataset.who);
      refresh();
    };
  $('#lensFaq').onclick = () => {
    showModal(
      '캐치헌터 · 뜻별을 잡는 법',
      `<p class="readPart"><b class="localHero">1　동그란 렌즈로 낱말 찾기</b><br>
      원 한가운데에 낱말 하나를 맞춰 봐. 주변 글자까지 읽고, 낱말만 보이면 자주 쓰는 뜻을 보여 줄게. 흐리면 글자를 톡 눌러. 테두리가 금빛으로 빛나면 포착! 화면 효과를 켜면 글자마다 별이 톡톡 튀어 올라.</p>
      <p class="readPart"><b class="localHero">2　한 글자씩 잡아 봐!</b><br>발견한 별의 뜻과 소리를 먼저 만나 봐. 자격증으로 잡을 수 있는 글자마다 게임이 하나씩 나와. ‘수상’은 물 수 한 판, 위 상 한 판! 뜻과 음을 일반 5회, 희귀 6회, 초희귀 7회 맞혀 봐. 한 판을 끝낼 때마다 그 별이 가방에 들어와.</p>
      <p class="readPart"><b class="localHero">3　별 도감 채우기</b><br>새 낱말과 이어질 때마다 두 번째부터 성장 +2! 일반 80%, 희귀 17%, 초희귀 3%로 시작해서 높은 등급일수록 더 자주 반짝여. 홈에서 화살표로 별을 고르고 연습해 봐.</p>
      <p class="readPart"><b class="localHero">4　별과 한 판 더</b><br>‘한 판 더’를 누르면 다른 게임으로 또 만날 수 있어. 카드가 세 장 이상이면 옆으로 넘겨 봐. 카드 밑의 별자리에서 새 낱말로 이어 갈 수 있어.</p>
      <p class="fineprint">상단 자격증을 눌러 세 가지 프리즘을 골라 봐. 카드를 누르면 뒷면이 보여.</p><p class="fineprint">헌터 자격증에서 비춤 어휘 계정으로 로그인해 아이의 우주를 골라 주세요. 로그인과 이용권 확인, 학습 기록 조회와 자격증 저장에 인터넷을 써요. 글자 인식용 사진과 문장은 기기에서만 처리해요. 자격증에 직접 넣은 사진은 이 기기에 저장되며, 기본 캐릭터를 다시 선택하면 지워져요. 도감은 아이별로 이 기기에만 저장돼요. 앱을 지우면 도감이 사라져요. 마스터 체험과 무료 연습 별은 앱을 닫기 전까지 유지돼요. 로그인한 뒤 자격이 맞는 연습 별을 1성으로 옮길 수 있어요.</p>
      <button class="textbtn" id="lensNotices">사전 출처와 이용 조건</button>`,
    );
    $('#lensNotices').onclick = async () => {
      const notices = await (await fetch('notices.txt')).text();
      showModal('자료 출처', `<pre class="sourceInfo">${esc(notices)}</pre>`);
    };
  };
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-passport')) {
        e.stopImmediatePropagation();
        passport.open();
        return;
      }
      const action = b.dataset.pixel;
      if (action === 'seek') root.classList.remove('inLens');
      if (['lake', 'exit', 'camera'].includes(action) || b.hasAttribute('data-step')) {
        e.stopImmediatePropagation();
        home();
        if (action === 'camera') camera();
      }
    },
    true,
  );
  // Keep the camera action next to the album on the small screen.
  const updateHud = () => {
    const button = $('.lakeHud [data-pixel="pass"]');
    if (!button) return;
    button.dataset.pixel = 'camera';
    button.setAttribute('aria-label', '다른 낱말 비추기');
    button.textContent = '다시 비추기';
  };
  new MutationObserver(updateHud).observe($('#app'), { childList: true });
  updateHud();
  modal.addEventListener('close', refresh);
  refresh();
})();
