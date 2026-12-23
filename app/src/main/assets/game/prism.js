'use strict';
const arcade=true;
// Pure validator for the sandbox. Production must rerun it before reserving a nickname.
// No transliteration, no silent removal of digits, separators or hidden text.
const forbidden =
  /씨발|시발|씨팔|씨바[랄알]?|씹[새년놈할팔알창것덕]|시팔|씹팔|십팔놈|씨벌|지랄|지럴|병신|븅신|빙신|개새[끼기]|개색[기끼]|개쌔[끼기]|개년|개놈|쌍놈|쌍년|새끼야|새꺄|미친[년놈]|미친새끼|좆|존나|졸라[게리]|꺼져|닥쳐|죽어라|느금마|니애미|니엄마|엿먹|쓰레기새끼|창녀|걸레년|섹스|야동|자위행위|강간|보지년|멍청이|찐따|한남충|맘충|꼴통|바보야|개자식|또라이|똘아이|후레자식|염병|등신아|병싄|병쉰|새퀴|쉐끼|개같은|젠장|씨방새|시바[알랄]|등신새끼|조까|뒈져|씹어먹|개새꺄|개새키|썅년|병맛|쌍욕|개소리|똥멍청|느그엄마/;
const staff = /관리자|운영자|운영진|마스터|비춤공식|공식비춤|고객센터|최고관리|운영팀/;
function nicknameIssue(value, banned = []) {
  if (typeof value !== 'string' || !/^[가-힣]+$/u.test(value))
    return '한글로만 적어 주세요. 띄어쓰기와 숫자, 자음만 쓴 글자는 쓸 수 없어요.';
  if (value.length < 2 || value.length > 10) return '두 글자에서 열 글자까지 적어 주세요.';
  const repeat = value.replace(/(.)\1+/gu, '$1');
  const variant = repeat
    .replace(/[씌쒸쉬쓔]/gu, '씨')
    .replace(/뻘/gu, '벌')
    .replace(/[빨벌봘뽤밸]/gu, '발')
    .replace(/새[키퀴]/gu, '새끼')
    .replace(/[쉰싄씬]/gu, '신');
  if (staff.test(repeat)) return '운영자를 가리키는 말은 쓸 수 없어요.';
  if (banned.includes(value) || banned.some((n) => n.replace(/(.)\1+/gu, '$1') === repeat))
    return '이미 사용이 제한된 닉네임이에요. 새 이름을 골라 주세요.';
  if (
    [value, repeat, variant].some(
      (n) =>
        forbidden.test(n) ||
        /[시씨쒸쉬][이으비빼빨바뷔뻘]*[발팔빨벌밸봘]/u.test(n) ||
        /[병븅빙][어엉이]*[신씬쉰싄]/u.test(n),
    )
  )
    return '다른 사람에게 상처를 줄 수 있는 말이에요. 다른 닉네임을 골라 주세요.';
  return '';
}

const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const nf = (n) => n.toLocaleString('ko-KR'),
  abc = ['A', 'B', 'C'];
const sections = ['낱말 등급', '자격증', '사냥 방식', '내 선택', '도트 체험'];
const plans = [
  ['십색 우선', '뜻 난도 우선', '수업 연계'],
  ['크리스털 프리즘', '오로라 프리즘', '별자리 프리즘'],
  ['빛을 비춰요', '별을 이어요', '장면을 찾아요'],
];
const about = [
  '가장 희귀한 색이 사냥 등급을 정해요.',
  '뜻을 이해하기 어려울수록 늦게 열려요.',
  '색과 난도 중 높은 쪽을 따르되, 배운 낱말은 시험을 거쳐 먼저 잡아요.',
];
const colors = ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라', '분홍', '은빛', '금빛'];
const rank = (i) => (i === 1 ? '견습' : D.tiers[i - 1] + '급');
const day = (n) => (n ? n + '일 차' : '처음부터');
const tierDay = (i) => day(D.days[i - 1]);
const keys = new Map(D.list.map((x) => [x.w + ':' + x.h, x]));
const wordId = (r) => r.w + ':' + r.h;
const word = (r, spots = false) =>
  [...r.w]
    .map(
      (c, i) =>
        `<span class="tone t${r.k[i]}" style="--tone:${D.palette[r.k[i] - 1]}">${c}${spots ? `<small>${colors[r.k[i] - 1]}</small>` : ''}</span>`,
    )
    .join('');
const spark = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z"/></svg>`;
const stars = (count = 24) =>
  Array.from(
    { length: count },
    (_, i) =>
      `<i style="left:${((13 * i * i) % 97) + 1}%;top:${((17 * i + 7 * i * i) % 97) + 1}%;--s:${i % 8 ? 2 : 6}px;animation-delay:-${(i % 7) * 0.45}s"></i>`,
  ).join('');

const store = (k, v) => {
  try {
    localStorage.setItem('hunt.review.1.' + k, JSON.stringify(v));
  } catch {}
};
const get = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('hunt.review.1.' + k)) ?? d;
  } catch {
    return d;
  }
};
let choices = get('prismChoice', [2, 1, 0]),
  step = 0,
  current = keys.get('수영:水泳'),
  actor = 'haru',
  photo = '',
  tier = 7,
  progress = 99;
let feedbackTimer = 0;
const say = (t) => {
  const b = $('#toast');
  b.textContent = t;
  b.classList.add('visible');
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => b.classList.remove('visible'), 2800);
};
const heroPic = () =>
  `<div class="duo" aria-hidden="true"><div class="orbit"></div><div class="sparkfield">${stars(36)}</div><img class="duofriends" src="assets/friends.webp" alt=""><img class="duoharu" src="assets/haru.webp" alt=""><b>${spark}</b></div>`;
const guidance = (n, title, copy) =>
  `<div class="intro"><p class="eyebrow">${spark} ${n === 3 ? 'MY HUNTER' : 'STEP 0' + (n + 1) + '　/　03'}</p><h1>${title}</h1><p>${copy}</p></div>`;
function showModal(title, content, wide = false) {
  pauseBite();
  closeHuntCamera();
  const pop = $('#pop');
  stopVideo();
  pop.className = wide ? 'wide' : '';
  pop.innerHTML = `<div class="pophead"><h2 id="popTitle">${title}</h2><button aria-label="닫기" data-act="close" class="close">×</button></div>${content}`;
  if (!pop.open) pop.showModal();
  pop.scrollTop = 0;
}
function pick(n, i) {
  choices[n] = i;
  store('prismChoice', choices);
  $$('[data-option]').forEach((b) => {
    const yes = i === Number(b.dataset.option);
    b.setAttribute('aria-pressed', yes);
    b.closest('.option').classList.toggle('picked', yes);
    b.textContent = yes ? '✓  선택한 시안' : abc[Number(b.dataset.option)] + '안 선택';
  });
  if ($('#nextChoice')) $('#nextChoice').textContent = abc[i] + '안 · ' + plans[n][i];
}
const pickButton = (n, i) =>
  `<button class="pick" data-option="${i}" aria-pressed="${choices[n] === i}">${choices[n] === i ? '✓  선택한 시안' : abc[i] + '안 선택'}</button>`;
const nextBar = (n) =>
  `<div class="nextbar"><div><small>${sections[n]} 선택</small><strong id="nextChoice">${abc[choices[n]]}안 · ${plans[n][choices[n]]}</strong></div><button class="primary" data-step="${n + 1}">${sections[n + 1]} ${n === 2 ? '확인' : '보기'}　→</button></div>`;
function render() {
  if (step !== 4 || !profile.paid || profile.blocked) {
    cancelBite();
    if (px.live || px.stage === 'ask' || px.stage === 'locked') {
      Object.assign(px, {
        stage: 'find',
        index: Math.max(0, px.index),
        live: null,

        flip: false,
        manual: false,
        inspect: false,
        other: [],
        level: 0,
      });
    }
  }
  $('#steps').innerHTML = sections
    .map(
      (s, i) =>
        `<button data-step="${i}" aria-current="${i === step ? 'page' : 'false'}"><b>${i === 4 ? '✦' : i === 3 ? '✓' : '0' + (i + 1)}</b>${s}</button>`,
    )
    .join('');
  $('#me').innerHTML = `<i></i><span>${esc(profile.name)}</span><span>⌄</span>`;
  document.body.classList.toggle('onLake', step === 4);
  document.body.classList.toggle('arcadeMode', arcade && step === 4 && profile.paid);
  if (step === 0 && D.list.length < D.totalWords) {
    $('#app').innerHTML =
      '<section class="panel" role="status">세 가지 등급표를 불러오고 있어요…</section>';
    ensureGrades(() => {
      if (step === 0 && !profile.blocked) render();
    });
    return;
  }
  $('#app').innerHTML = [gradePage, licensePage, huntPage, summary, pixelPage][step]();
  document.body.classList.toggle('inBattle', !!$('.battle'));

  if (arcade && $('.battle')) {
    focusBeam($('.battle'));
    $('.difficultyMark').disabled = !canPickMode();
  }
  if (step === 1 || step === 3 || step === 4) bindCards();
}
function go(n) {
  if (profile.blocked) return blockWarning();
  $('#pop').close();
  stopVideo();
  step = n;
  location.hash = ['grades', 'license', 'hunt', 'review', 'play'][n];
  if (n === 2) resetGame();
  render();
  window.scrollTo(0, 0);
}
function effective(r, i) {
  return i === 2 && r.f ? Math.min(D.days[r.d[i] - 1], r.f) : D.days[r.d[i] - 1];
}
function gradeCards() {
  const r = current;
  return `<div class="wordbar">
 <div class="wordtitle"><strong aria-label="${r.w}">${word(r, true)}</strong><div><h3>${esc(r.g || '뜻풀이 검토 중')}</h3><span>${r.f ? '첫 수업 ' + day(r.f) : '교과 사전'} · ${r.s ? '사전 등재' : '렌즈 사전 보강 필요'}</span></div></div>
 <button class="minor" data-act="search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg> 낱말 찾기</button>
 </div>
 <div class="chips">${['수영:水泳', '수상:水上', '수상:受賞', '사과:沙果', '공룡:恐龍', '실패:失敗', '광합성:光合成', '헌법:憲法'].map((id, i) => `<button class="${current === keys.get(id) ? 'on' : ''}" data-word="${id}">${['수영', '수상 · 물 위', '수상 · 상 받기', '사과 · 과일', '공룡', '실패', '광합성', '헌법'][i]}</button>`).join('')}</div>
 <div class="cards">
 ${plans[0]
   .map((title, i) => {
     const t = r.d[i],
       earlier = effective(r, i) < D.days[t - 1];
     const when = earlier ? day(r.f) : rank(t);
     const start = earlier
       ? '해당 수업과 낱말 시험 통과 시'
       : t === 1
         ? '처음부터 도전 가능'
         : tierDay(t) + ' 자격시험 통과 시';
     return `<article class="option grade opt${i} ${choices[0] === i ? 'picked' : ''}">
 <div class="optname"><b>${abc[i]}</b><h2>${title}</h2>${i === 2 ? '<em>추천</em>' : ''}</div>
 <p>${about[i]}</p>
 <div class="gradevisual"><div class="badge">${spark}<b>${earlier ? '✓' : t === 1 ? '☆' : D.tiers[t - 1]}</b></div>
 <div><h2>${when}</h2><small>${start}</small></div></div>
 <div class="hr"></div><div class="fig"><span>수업 당일 포획 가능</span><strong>${D.stats[i].atLesson}<small> / ${D.total}</small></strong></div>
 <div class="track"><i style="width:${(100 * D.stats[i].atLesson) / D.total}%"></i></div>
 <p class="detail">${i === 0 ? `${r.k.map((k, j) => r.w[j] + ' ' + k + '단계').join(' · ')} 중 최고 ${t}단계예요.` : i === 1 ? `기본 ${r.b}단계${r.m ? ' + 동음 구분 1' : ''}${r.w.length >= 4 ? ' + 길이 1' : ''}. ${r.reason || basis(r) + ' 기준의 추정치예요.'}` : earlier ? `보통은 ${rank(t)}부터예요. ${day(r.f)}에 배운 이 뜻만 먼저 허용해요.` : `두 기준 중 높은 ${rank(t)}에서 열려요. 색이나 난도를 낮추지 않아요.`}</p>
 ${pickButton(0, i)}</article>`;
   })
   .join('')}
 </div>`;
}
function basis(r) {
  return r.reason
    ? '개별 검토'
    : r.ko
      ? '기초사전 ' + r.ko
      : r.l
        ? { 초: '초등 자료', 중: '중등 자료', 고: '고등 자료', 전문: '전문 자료' }[r.l]
        : r.f
          ? '비춤 수업'
          : '근거 부족';
}
function gradePage() {
  return `<section class="hero">
 ${guidance(0, '첫날 만난 <span>수영</span>,<br>언제 잡을 수 있을까?', '‘수’는 주황빛, ‘영’은 금빛이에요.<br>같은 낱말도 포획 기준에 따라 기다리는 시간이 달라져요.')}
 ${heroPic()}
 </section>
 <div class="heading"><h2>낱말 하나로 세 안 비교하기</h2><button data-act="formula" class="textbtn">등급 산정표 ↗</button></div>
 <p class="fine">C안을 추천해요. 드문 색을 유지하면서도 오늘 배운 뜻을 바로 포획할 수 있어요. 먼저 열리는 낱말에는 짧은 확인 문제가 하나 더 필요해요.</p>
 <section id="comparisons">${gradeCards()}</section>
 <p class="fine">365일 과정의 목표 낱말 ${D.total}개를 한글과 한자 조합으로 구분했어요. 이용권과 시험 통과를 가정한 등급 비교예요. 어휘 수업은 99일 차까지 무료이고 렌즈는 첫 사용부터 유료회원 전용이에요.</p>
 <section class="panel evidence"><div><h3>전체 등급표 · ${nf(D.list.length)}개 조합</h3>
 <p>이 중 ${D.reviewed}개는 장면과 개념을 따로 살펴봤어요. 나머지는 검토용 자동 분류예요. 혼합 표기 등 ${D.missing.length}개는 보류했어요.</p></div>
 <button class="minor" data-act="csv">검토표 받기 ↓</button></section>
 ${nextBar(0)}`;
}
function filterWords() {
  const text = $('#q').value.replace(/\s/g, ''),
    mode = $('#scope').value;
  const a = D.list.filter(
    (x) =>
      (x.w.includes(text) || x.h.includes(text)) &&
      (mode === 'all' ||
        (mode === 'class' && x.f) ||
        (mode === 'gap' && !x.s) ||
        (mode === 'review' && x.reason)),
  );
  a.sort(
    (x, y) =>
      Number(y.w === text) - Number(x.w === text) ||
      Number(!!y.reason) - Number(!!x.reason) ||
      Number(!!y.f) - Number(!!x.f),
  );
  $('#hits').innerHTML =
    `<p class="fine">${nf(a.length)}개 조합${a.length > 60 ? ' · 처음 60개만 표시해요. 검색어를 좁혀 보세요.' : ''}</p>` +
    a
      .slice(0, 60)
      .map(
        (x) =>
          `<button class="hit" data-word="${wordId(x)}"><b>${word(x)}</b><span>${esc(x.g || '뜻풀이 검토 중')}<small>${x.h}　·　${basis(x)}${!x.s ? ' · 렌즈 보강 필요' : ''}</small></span><em>→</em></button>`,
      )
      .join('');
}
function formula() {
  showModal(
    '포획 등급 산정표',
    `<p>유료 렌즈를 쓸 때의 모의 계산이에요. 수업 일차는 가입 후 날짜가 아니라 수업을 마친 순서예요. 자격증은 시험을 통과해야 받아요.</p>
 <div class="tablebox"><table><thead><tr><th>헌터</th><th>응시</th><th>빛</th><th>A안</th><th>B안</th><th>C안</th></tr></thead><tbody>${D.days.map((d, i) => `<tr><td>${rank(i + 1)}</td><td>${d ? d + '일' : '시작'}</td><td style="color:${D.palette[i]}">${colors[i]}</td>${D.stats.map((s) => `<td>${nf(s.total[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p>표의 수는 각 시점에 도전할 수 있는 누적 조합 수예요. ‘빛’은 A안의 기준색이며 C안에서는 수업별 허가가 추가돼요. 교과 사전과 비춤 수업의 합집합으로, 렌즈에서 실제 출현을 보장하지 않아요.</p>
 <h3>A　십색 우선</h3><p>구성 글자 중 가장 높은 단계로 정해요. 모든 안에서 기존 사전의 색은 그대로예요. 십색은 같은 음 안의 뜻 순서라 낱말 전체의 출현 빈도와 달라요.</p>
 <h3>B　뜻 난도 우선</h3><p>개별 검토 22개를 먼저 적용해요. 그 외에는 한글과 한자가 함께 일치하는 한국어기초사전의 초·중·고급을 1·4·7로 잡아요. 등급이 없으면 해당 표기가 처음 나오는 초·중·고·전문 자료를 2·5·7·9로 봐요. 자료가 없으면 수업어는 3, 나머지는 5로 임시 배정해요. 동음 구분과 네 글자 이상에 각 1단계를 더해요. 최대 10단계예요.</p>
 <p>교과 자료에는 같은 한글의 다른 뜻이 섞일 수 있어요. 한국어 학습자용 수준도 일곱 살의 실제 난도와 다를 수 있어요. 검토표에서 근거를 확인해 주세요.</p>
 <h3>C　수업 연계</h3><p>평소에는 두 기준 중 높은 등급을 써요. 해당 낱말을 수업에서 배운 뒤 짧은 시험에 통과하면 그 뜻만 먼저 열려요. 다른 뜻이나 같은 색 전체가 열리지는 않아요. 99일 차까지 배운 ${D.stats[2].course[6]}개 중 A안은 ${D.stats[0].course[6]}개, B안은 ${D.stats[1].course[6]}개, C안은 ${D.stats[2].course[6]}개에 도전할 수 있어요.</p>
 <button class="primary" data-act="csv">검토용 CSV 내려받기</button>`,
    true,
  );
}
function download(name, blob) {
  const u = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
function csv() {
  if (D.list.length < D.totalWords) return ensureGrades(csv);
  const data = [
    [
      '낱말',
      '한자',
      '뜻 요약',
      '글자별 십색 단계',
      '첫 목표 수업',
      'A 십색',
      'B 뜻 난도',
      'C 기본',
      'C 낱말 시험 허가 시 최초 가능 일차',
      'B 근거',
      '기본 단계',
      '동음 가산',
      '길이 가산',
      '분류',
      '개별 검토 이유',
      '확인할 사항',
    ],
    ...D.list.map((r) => [
      r.w,
      r.h,
      r.g,
      r.k.join(' · '),
      r.f || '',
      ...r.d.map(rank),
      effective(r, 2),
      basis(r),
      r.b,
      r.m,
      +(r.w.length >= 4),
      r.reason ? '개별 검토' : '자동 초안',
      r.reason,
      r.flags.join(' / '),
    ]),
    ...D.missing.map(([w, h, why]) => [
      w,
      h,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '보류',
      '',
      why,
    ]),
  ];
  const out = data
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+\-@]/g, (x) => "'" + x)
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
  download('bichum-hunter-grades.csv', new Blob(['\ufeff' + out], { type: 'text/csv;charset=utf-8' }));
}

let gradesLoading;
function ensureGrades(after) {
  if (!gradesLoading)
    gradesLoading = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.onload = () => {
        if (D.list.length !== D.totalWords) return reject();
        for (const row of D.list) keys.set(wordId(row), row);
        current = keys.get(wordId(current));
        resolve();
      };
      el.onerror = reject;
      el.src = 'grades.js';
      document.head.append(el);
    });
  gradesLoading.then(after, () => {
    gradesLoading = null;
    say('등급표를 불러오지 못했어요. 다시 시도해 주세요.');
    if (step === 0 && !profile.blocked)
      $('#app').innerHTML = '<button class="primary" data-step="0">등급표 다시 열기</button>';
  });
}

const portraits = ['haru', 'bomi'];
let cam,
  camJob = 0;
function portrait(who = actor) {
  if (who === 'photo' && photo)
    return `<div class="avatar selfie"><img alt="내 사진" src="${photo}"></div>`;
  return `<div class="avatar ${who}"><img alt="${who === 'haru' ? '하루' : '봄이'}" src="assets/${who === 'haru' ? 'haru' : 'friends'}.webp"></div>`;
}
const ten = (t = tier) =>
  `<div class="ten">${D.palette.map((v, i) => `<i style="--t:${i < t ? v : '#78859342'}"></i>`).join('')}</div>`;
const seal = (r) => `<div class="seal"><b>${D.tiers[r - 1]}</b><small>HUNTER</small></div>`;

function pass(i, who = actor, name = profile.name, t = tier) {
  const n = esc(name);
  const p = portrait(who),
    dots = ten(t);
  const start = D.days[t - 1];
  const compact = t === 1 || t > 8;
  const swatches = D.palette
    .map((v, j) => `<i style="--gem:${v}" aria-label="${colors[j]}"></i>`)
    .join('');
  const curves = Array.from(
    { length: 13 },
    (_, k) => `<path d="M-10 ${k * 1.2} Q27 ${-12 + k * 0.8} 55 ${k * 0.42} T115 ${k}"/>`,
  ).join('');
  const waves = `<svg class="wavefoil" viewBox="0 0 100 20" preserveAspectRatio="none"><g fill="none" stroke="white" stroke-width=".2">${curves}</g></svg>`;
  const front = `<div class="opalfilm"></div>${i === 1 ? waves + waves : i === 2 ? '<div class="sparkfield">' + stars(44) + '</div>' : '<div class="refraction"></div>'}
    <div class="auroraRank ${compact ? 'smallRank' : ''}">${D.tiers[t - 1]}</div>
    <div class="auroraName"><div>비춤 헌터</div><span class="crosstar">${spark}</span><b style="font-size:${Math.min(7.4, 36 / name.length)}cqw">${n}</b></div>
    <div class="auroraPhoto">${p}</div><div class="gems">${swatches}</div><div class="foil"></div>`;
  return `<button class="idcard aurora pr${i}" data-flip="${i}" aria-label="${plans[1][i]} 앞뒷면 전환" aria-pressed="false"><span class="rotate"><span class="face">${front}</span>
 <span class="face back"><span class="idbrand">${spark} ${plans[1][i]}</span><span class="back-main"><b>${rank(t)} 헌터</b><span>응시 조건　${start ? start + '일 차 수업 완료' : '처음 시작'}</span><span>${t === 10 ? '모든 빛에 도전할 수 있어요.' : '다음 시험　' + rank(t + 1) + ' · ' + day(D.days[t])}</span></span>${seal(t)}<span class="serial">BICHUM　✧　시안용</span>${dots}</span></span></button>`;
}
function licensePage() {
  return `${guidance(1, '나만의 헌터 자격증', '카드를 누르면 뒤집혀요. 사진과 등급을 바꿔 세 가지 디자인을 비교해 보세요.')}
 <section class="identity panel"><div class="person"><span class="tiny">주인공</span>
 ${portraits.map((p, i) => `<button class="persona" aria-pressed="${actor === p}" data-person="${p}">${portrait(p)}${i ? '봄이' : '하루'}</button>`).join('')}
 <button class="minor" data-act="snap">직접 찍기</button><label class="minor">사진 고르기<input hidden type="file" accept="image/*" class="photoFile"></label>
 ${photo ? '<button class="textbtn" data-act="forget">사진 지우기</button>' : ''}</div>
 <label>등급 체험 <select id="tier">${D.tiers.map((_, i) => `<option value="${i + 1}" ${i > 6 && !profile.paid ? 'disabled' : ''} ${tier === i + 1 ? 'selected' : ''}>${rank(i + 1)}</option>`).join('')}</select></label></section>
 <p class="fine">사진은 이 탭에서만 사용해요. 새로고침하면 사라지고 랭킹에는 닉네임만 보여요. 캐릭터를 고르면 사진이 지워져요.</p>
 <div class="cards credentials">${plans[1]
   .map(
     (
       s,
       i,
     ) => `<article class="option opt${i} ${choices[1] === i ? 'picked' : ''}"><div class="optname"><b>${abc[i]}</b><h2>${s}</h2></div>
 ${pass(i)}<p>${['보석처럼 각진 테두리와 사각 보석으로 빛을 모아요.', '선택한 B안이에요. 얼굴과 닉네임이 잘 보이고 등급에는 진한 테두리가 들어가요.', '밤하늘과 잘 어울려 추천했던 안이에요. 작은 화면에서는 무늬가 복잡해 보여요.'][i]}</p>
 ${pickButton(1, i)}</article>`,
   )
   .join('')}</div>
 <div class="rowlinks"><button class="minor" data-board="prism">프리즘 원안 3장 보기</button><button class="minor" data-step="4">도트 게임으로 →</button></div>
 <div class="heading"><h2>헌터 자격시험</h2><button class="minor" data-act="exam">${rank(tier)} 시험 맛보기　→</button></div>
 <section class="panel levels">${D.days.map((d, i) => `<button style="--col:${D.palette[i]}" data-rank="${i + 1}" class="${i === tier - 1 ? 'on' : ''}">${spark}<b>${rank(i + 1)}</b><small>${d ? d + '일' : '시작'}</small></button>`).join('')}</section>
 <p class="fine">S급부터는 문장에 맞는 뜻을 찾은 뒤 그 뜻의 색도 맞혀요.</p>
 <p class="fine">어휘 99일 차 수업과 A급 시험까지 무료예요. 100일 차부터는 이용권이 필요해요. 비춤 어휘 유료회원은 첫날부터 렌즈를 쓸 수 있어요. 여기서 고른 등급은 사냥 시안에도 적용돼요.</p>
 ${nextBar(1)}`;
}
function bindCards() {
  $$('.idcard').forEach((el) => {
    el.onpointermove = (e) => {
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.x) / box.width,
        y = (e.clientY - box.y) / box.height;
      el.style.setProperty('--shine', x * 135 - 17 + '%');
      el.style.setProperty('--rx', (0.5 - y) * 12 + 'deg');
      el.style.setProperty('--ry', (x - 0.5) * 15 + 'deg');
    };
    el.onpointerleave = () => el.removeAttribute('style');
  });
}
function stopVideo() {
  camJob++;
  cam?.getTracks().forEach((t) => t.stop());
  cam = undefined;
}
async function cameraShot() {
  showModal(
    '자격증 사진 찍기',
    `<p>얼굴을 가운데에 맞춰 주세요. 사진은 기기 밖으로 보내지 않아요.</p><div class="camlive"><video muted autoplay playsinline></video><div id="camnotice">카메라를 준비하고 있어요.</div></div><div class="rowlinks"><label class="minor">기기 카메라 열기<input hidden class="photoFile" capture="user" type="file" accept="image/*"></label><button data-act="take" id="take" class="primary" disabled>사진 찍기</button></div>`,
  );
  const id = ++camJob;
  try {
    const media = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'user' }, width: { ideal: 1080 }, height: { ideal: 1080 } },
    });
    if (id !== camJob || !$('#pop').open) {
      media.getTracks().forEach((t) => t.stop());
      return;
    }
    cam = media;
    const v = $('.camlive video');
    v.srcObject = media;
    await v.play();
    if (id !== camJob) return;
    $('#take').disabled = false;
    $('#camnotice').hidden = true;
  } catch {
    if (id === camJob) {
      stopVideo();
      $('#camnotice').textContent = '기기 카메라를 열거나 사진을 골라 주세요.';
    }
  }
}
function capturePhoto(src, w, h, mirror = false) {
  if (profile.blocked || step !== 1) return;
  if (!w || !h) return say('사진을 다시 골라 주세요.');
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const s = Math.min(w, h);
  if (mirror) {
    ctx.translate(512, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 512, 512);
  photo = c.toDataURL('image/jpeg', 0.93);
  actor = 'photo';
  stopVideo();
  $('#pop').close();
  render();
}
async function selectPhoto(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp|avif|gif|heic|heif)$/i.test(file.type) || file.size > 20 * 1024 * 1024)
    return say('20MB 이하의 사진을 골라 주세요.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!profile.blocked && step === 1) capturePhoto(img, img.naturalWidth, img.naturalHeight);
  } catch {
    say('이 사진은 읽을 수 없어요. 다른 사진을 골라 주세요.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
function exam(which = 0) {
  const questions = [
    [
      '수온이 낮아졌어요.',
      '어떤 장면이 떠오를까?',
      ['물이 차가워졌어.', '숫자가 작아졌어.'],
      0,
      '수영할 때 만나는 물을 떠올려 봐.',
    ],
    [
      '우리 집 수도가 얼어붙었어요.',
      '어떤 뜻의 수도일까?',
      ['나라의 중심 도시', '물이 흐르는 시설'],
      1,
      '겨울에 물이 안 나와서 불편했대.',
    ],
  ];
  if (which === questions.length) {
    if (tier >= 8 && profile.paid) return colorExam(tier);
    showModal(
      '자격시험 연습 완료',
      `<div class="exam">${pass(choices[1])}<h2>두 문제 모두 맞혔어요!</h2><p>예시 문제예요. 실제 자격증은 해당 수업과 정식 시험을 마쳐야 받을 수 있어요.</p></div><button class="primary" data-act="close">자격증으로 돌아가기</button>`,
    );
    bindCards();
    return;
  }
  const [line, q, opts, correct, clue] = questions[which];
  showModal(
    '자격시험 맛보기',
    `<section class="exam"><small>문제 ${which + 1} / 2</small><h2>${line}</h2><p>${q}</p>${opts.map((x, i) => `<button class="minor answer" data-answer="${i}">${x}</button>`).join('')}<p id="feedback" role="status"></p></section>`,
  );
  $$('.answer').forEach(
    (btn) =>
      (btn.onclick = () => {
        if (+btn.dataset.answer === correct) exam(which + 1);
        else $('#feedback').textContent = clue;
      }),
  );
}

// High-rank practice only. Never grants a credential or updates lesson progress.
const colorPrompts = [
  ['수數', '수학 시간에 별이 몇 개인지 세었어.', '수를 세는 장면이야.'],
  ['수水', '강의 수온이 내려가서 물고기가 추울 거야.', '강물이 차가워졌어.'],
  ['수手', '두 손을 흔들며 수신호를 보냈어.', '손짓으로 알려 줬어.'],
  ['수收', '다 읽은 책을 도서관에서 회수했어.', '빌려준 걸 도로 거두는 거야.'],
  ['수受', '동생이 그림 대회에서 금상을 수상했어.', '상을 받는 쪽이 동생이야.'],
  ['수授', '교장 선생님이 우리에게 상장을 수여하셨어.', '상을 주는 쪽이 선생님이야.'],
  ['수輸', '기차가 짐을 항구까지 수송했어.', '짐을 옮기는 거야.'],
  ['수修', '매일 태권도를 배우며 몸과 마음을 수련해.', '몸과 마음을 갈고닦아.'],
  ['수首', '우리나라의 수도는 서울이야.', '나라의 중심이 되는 도시야.'],
  ['수守', '골대 앞에서 수비를 잘해서 골을 막았어.', '우리 골대를 지켰어.'],
];
function colorExam(level, index = 0, deck = null) {
  if (profile.blocked || !profile.paid || ![8, 9, 10].includes(level)) return;
  function shuffle(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const pool = colorPrompts.slice(0, { 8: 3, 9: 6, 10: 10 }[level]);
  deck ??= shuffle(pool);
  const head = rank(level) + ' 십색 시험 맛보기';
  if (index === deck.length) {
    showModal(
      head,
      `<section class="exam colorTest"><p class="eyebrow">십색 연습 완료</p>
    <h2>수의 뜻과 색을 모두 맞혔어!</h2>
    <div class="colorSummary">${pool
      .map(([id]) => {
        const [hun, col] = D.symbols[id];
        return `<span>${hun} <b style="color:${D.palette[col - 1]}">수 · ${colors[col - 1]}</b></span>`;
      })
      .join('')}</div>
    <p>연습 결과는 실제 자격증에 반영되지 않아요.</p>
    <button class="primary" data-act="close">자격증으로 돌아가기</button></section>`,
    );
    return;
  }
  const [id, line, clue] = deck[index];
  const [hun, col] = D.symbols[id];
  const focus = line.lastIndexOf('수');
  const distractors = shuffle(pool.filter((row) => row[0] !== id)).slice(0, level - 6);
  const candidates = shuffle([...distractors, deck[index]]);
  showModal(
    head,
    `<section class="exam colorTest">
     <small>뜻과 색　${index + 1} / ${deck.length}</small>
     <h2>${line.slice(0, focus)}<u>수</u>${line.slice(focus + 1)}</h2>
     <div class="answerRun"><b>?</b><b>수</b><b>?</b></div>
     <p id="ask">밑줄 친 ‘수’의 뜻은?</p><div id="examKeys"></div>
     <p id="feedback" role="status"></p></section>`,
  );
  const board = $('#examKeys');
  const card = $('.answerRun');
  const setKeys = (labels, where, correct, fail, success) => {
    board.innerHTML = labels
      .map((label, i) => `<button class="minor" data-${where}="${i}">${label}</button>`)
      .join('');
    [...board.children].forEach(
      (btn, i) =>
        (btn.onclick = () => {
          if (i !== correct) {
            btn.disabled = true;
            $('#feedback').textContent = fail;
            return;
          }
          $('#feedback').textContent = '';
          success();
        }),
    );
  };
  const colorPart = () => {
    card.children[0].textContent = hun;
    $('#ask').textContent = `‘${hun} 수’는 무슨 색일까?`;
    const options = shuffle(pool.map(([key]) => D.symbols[key][1]));
    setKeys(
      options.map((n) => `<i style="background:${D.palette[n - 1]}"></i>${colors[n - 1]}`),
      'shade',
      options.indexOf(col),
      '다른 색을 골라 봐.',
      reveal,
    );
  };
  const reveal = () => {
    const color = D.palette[col - 1];
    const short = col === 8 ? '분홍' : colors[col - 1][0];
    card.children[2].textContent = short;
    card.style.setProperty('--tone', color);
    card.classList.add('reveal');
    $('.colorTest u').style.color = color;
    $('#ask').textContent = hun + ' 수 · ' + colors[col - 1];
    board.innerHTML = `<button id="examReplay" class="minor">다시 듣기</button><button id="examNext" class="primary">${index + 1 === deck.length ? '결과 보기' : '다음 문제'} →</button>`;
    const audio = new Audio('assets/exam/' + col + '.mp3');
    const play = () => {
      try {
        if (localStorage.getItem('bichum.beat.silent') === 'true') {
          $('#feedback').textContent = '도서관 모드에서는 소리가 나지 않아요.';
          return;
        }
      } catch {}
      audio.currentTime = 0;
      audio.play().catch(() => {});
    };
    const stop = () => {
      audio.pause();
      $('#pop').removeEventListener('close', stop);
    };
    $('#pop').addEventListener('close', stop);
    $('#examReplay').onclick = play;
    $('#examNext').onclick = () => {
      stop();
      colorExam(level, index + 1, deck);
    };
    play();
  };
  setKeys(
    candidates.map(([key]) => D.symbols[key][0]),
    'hun',
    candidates.indexOf(deck[index]),
    clue,
    colorPart,
  );
}

const scenes = [
  {
    id: '수상:水上',
    pre: '호수에서 ',
    post: ' 스키를 탔어.',
    hint: '호수에 떠 있는 배를 떠올려 봐. 배 아래에 뭐가 있지?',
    piece: '물 수 · 위 상',
    back: 'ski',
    link: '‘수중’의 ‘수’도 물을 뜻해요.',
  },
  {
    id: '수상:受賞',
    pre: '그림 대회에서 ',
    post: '했어.',
    hint: '열심히 그린 그림으로 상을 받았어.',
    piece: '받을 수 · 상 줄 상',
    back: 'award',
    link: '‘택배 수령’의 ‘수’도 받는다는 뜻이에요.',
  },
  {
    id: '수영:水泳',
    pre: '수영장에서 ',
    post: '을 배웠어.',
    hint: '헤엄을 치려면 어디에 들어가야 할까?',
    piece: '물 수 · 헤엄칠 영',
    back: 'swim',
    link: '‘수온’의 ‘수’도 물을 뜻해요.',
  },
];
let scene = 0,
  rounds = [],
  licenses = new Set(),
  traces = new Set(),
  found = new Set(),
  growth = 1;
function resetGame() {
  rounds = plans[2].map((_, i) => ({ state: 'find', miss: false, rev: (i + scene) % 2 === 0 }));
}
function stageInfo() {
  const x = scenes[scene],
    r = keys.get(x.id),
    policy = choices[0],
    need = r.d[policy];
  const ready = tier >= need,
    studied = policy === 2 && r.f > 0 && Math.max(progress, D.days[tier - 1]) >= r.f;
  const allowed = ready || (policy === 2 && licenses.has(x.id));
  return { x, r, need, studied, allowed };
}
const bandi = `<span class="bandi"><img src="assets/friends.webp" alt="반디"></span>`;
const bgStars = `<div class="sparkfield">${stars(30)}</div>`;
const cameraIcon = `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg>`;
const lineHTML = (x, r) => `<span>${x.pre}<strong class="twinkle">${r.w}</strong>${x.post}</span>`;
function links() {
  const [a, b] = [
    ['수중:水中', '수온:水溫'],
    ['수령:受領', '수신:受信'],
    ['수온:水溫', '수중:水中'],
  ][scene].map((k) => word(keys.get(k)));
  return `<div class="linked"><svg viewBox="0 0 150 45" preserveAspectRatio="none" fill="none"><path d="M8 30L75 3L142 30" stroke="#a8e8ff" stroke-width="1.6"/></svg><b>✦ ${a}</b><b>${b} ✦</b></div>`;
}
function game(i) {
  const { x, r, studied, allowed, need } = stageInfo(),
    q = rounds[i],
    state = q.state;
  const src = 'assets/picturebook/' + x.back + '.webp',
    locked = state === 'locked';
  const hit = state === 'caught',
    ask = state === 'play',
    line = lineHTML(x, r);
  const stage = state === 'find' ? 2 : locked ? 3 : ask ? 4 : 5;
  const opts = [
    [
      ['물', '물 위'],
      ['받다', '상을 받아'],
    ],
    [
      ['수령', '택배를 받다'],
      ['수중', '물속에 있다'],
    ],
    [scene === 2 ? ['swim', '헤엄치는 사람'] : ['sail', '물 위에 뜬 배'], ['award', '상을 받는 아이']],
  ][i];
  const indices = q.rev ? [1, 0] : [0, 1];
  const optionButtons = indices
    .map((k) => {
      const [a, b] = opts[k];
      const choice = i === 1 ? 1 - k : k;
      return `<button data-answer-id="${i}-${choice}" class="optbtn">${i === 0 ? `<span class="sigil">${choice ? cameraPrize() : droplet()}</span><b>${a}</b>` : i === 1 ? `${spark}<b>${a}</b><small>${b}</small>` : `<img src="assets/picturebook/${a}.webp" alt=""><b>${b}</b>`}</button>`;
    })
    .join('');
  const winText = x.piece
    .split(' · ')
    .map((p, j) => esc(p.slice(0, -1)) + `<b style="color:${D.palette[r.k[j] - 1]}">${p.at(-1)}</b>`)
    .join('　');
  const content = locked
    ? `<div class="lockbox">${bgStars}<span class="glowlock">✦</span><h3>아직 잡을 수 없는 빛이야!</h3><p>${rank(need)}부터 포획할 수 있어.<br>${tierDay(need)} 시험에 도전해 보자.${choices[0] === 2 ? `<br>${day(r.f)} 낱말 시험으로도 열 수 있어.` : ''}</p>
 <button data-trace="${i}" class="gamebtn">${traces.has(x.id) ? '✓ 흔적을 남겼어요' : '별의 흔적 남기기'}</button>
 <button data-jump="${i}" class="simple">${rank(need)} 승급 후 체험 →</button></div>`
    : hit
      ? `<div class="catchbox">${bgStars}<em>✦　포획 성공　✦</em><div class="won">${word(r)}</div>${i === 1 ? links() : ''}<div class="mean">${winText}</div>
 <h3>${esc(r.g)}</h3><p>${x.link.replaceAll('‘수’', '‘<b style="color:' + D.palette[r.k[0] - 1] + '">수</b>’')}</p><div class="starscore">${growth === 1 ? '✦ 첫 포획' : '★ ' + starsAt(growth) + '성'}　 ·　 발견 ${growth}회</div><button class="gamebtn" data-again="${i}">다른 문장 찾기 →</button></div>`
      : `<div class="field">
 ${
   i === 0
     ? `<div class="book"><img src="${src}" alt=""><div class="viewline">${line}</div></div><div class="brackets"></div>`
     : i === 1
       ? `${bgStars}<svg class="path" viewBox="0 0 300 166" fill="none"><path d="m-8 6 62 40 98 38 74-62 86 46M54 46l-27 90 125-52 84 63 61-9" stroke="#85c3fd" stroke-width="1.3" stroke-dasharray="4 4"/><g fill="#c4f8ff"><circle cx="54" cy="46" r="4"/><circle cx="226" cy="22" r="3"/><circle cx="236" cy="147" r="3"/><circle cx="27" cy="136" r="3"/></g></svg><div class="starchip">${ask ? '수' : r.w}</div><div class="viewline">${line}</div>`
       : `<img class="storypic" src="${src}" alt=""><div class="viewline">${line}</div>`
 }
 </div>
 <div class="interaction">
 ${
   ask
     ? `<b>${i === 0 ? '여기서 ‘수’는 어떤 뜻일까?' : i === 1 ? '같은 뜻의 ‘수’를 이어 봐!' : '어떤 장면과 어울릴까?'}</b>
 <div class="optrow">${optionButtons}</div><p role="status">${q.miss ? x.hint : !allowed && studied ? '수업에서 배운 이 뜻만 여는 낱말 시험이야.' : ''}</p>`
     : `<div class="sidekick">${bandi}<b>${['반짝이는 낱말을 찾아봐!', '어떤 별과 연결될까?', '글을 읽고 장면을 떠올려 봐.'][i]}</b></div><button class="gamebtn" data-capture="${i}">예문으로 연습</button>`
 }
 </div>`;
  return `<div class="phone game${i}"><div class="hud"><span>✧ ${rank(tier)} 헌터</span><i></i><small>${!profile.paid ? '체험' : hit ? '포획' : locked ? '포착' : ask ? '사냥' : '비춤'}　${stage}/5</small></div>${content}</div>`;
}
function droplet() {
  return '<svg viewBox="0 0 44 48"><path fill="#55ceff" d="M22 2Q41 24 40 31C40 53 4 52 4 31Q4 24 22 2"/><path stroke="#ecfbff" stroke-width="4" stroke-linecap="round" d="M11 30q0 6 6 8"/></svg>';
}
function cameraPrize() {
  return '<svg viewBox="0 0 44 48" fill="#ffd163"><path d="M10 6h24v12q0 12-10 14v6h8v5H12v-5h8v-6Q10 30 10 18Z"/><path fill="none" stroke="#edad3c" stroke-width="4" d="M10 10H3q0 14 12 15m19-15h7q0 14-12 15"/></svg>';
}
const milestones = [1, 20, 50];
function starsAt(n) {
  return milestones.filter((v) => v <= n).length;
}
function huntPage() {
  const names = [
    '장면을 멈추고 ‘수’의 뜻을 골라요. 그림 한 장과 버튼 두 개로 빠르게 포착해요.',
    '같은 한자 뜻을 가진 낱말을 골라 별자리를 완성해요. 별 사이의 선만 움직여요.',
    '두 그림 중 문장과 어울리는 장면을 골라요.',
  ];
  if (!profile.paid)
    return `${guidance(2, '사냥 게임', '비춤 어휘 유료회원은 첫날부터 렌즈를 사용할 수 있어요.')}<div class="panel gated"><div class="bandicenter">${bandi}</div><h2>비춤 어휘 유료회원 전용</h2><p>비회원과 무료 회원도 어휘 99일 차까지 배우고 A급 시험에 도전할 수 있어요.</p><div class="rowlinks"><button class="minor" data-step="1">자격시험 맛보기</button><button class="primary" data-act="profile">체험 회원 바꾸기</button></div></div>`;
  return `${guidance(2, '같은 한글, 세 가지 사냥', '같은 문장을 서로 다른 방식으로 풀어 보세요. 카메라를 켜지 않는 예시 장면이에요.')}
 <p class="fine">처음에는 A안을 추천해요. 일곱 살도 두 가지 뜻을 바로 비교할 수 있어요. 새 낱말로 뜻을 넓히는 연습은 B안에서 더 많이 할 수 있어요.</p><div class="panel hunthead"><div class="chips">${scenes
   .map((x) => x.pre.trim())
   .map((a, i) => `<button data-scene="${i}" class="${i === scene ? 'on' : ''}">${a}</button>`)
   .join(
     '',
   )}${profile.paid ? '<button data-act="first">1일 차 체험</button><button data-act="locked">✦ 잠긴 별 체험</button>' : ''}</div>
 <button class="minor" data-step="1">${abc[choices[0]]}안 · ${day(progress)} · ${rank(tier)} 변경</button></div>
 <div class="cards games">${plans[2].map((s, i) => `<article class="option opt${i} ${i === choices[2] ? 'picked' : ''}"><div class="optname"><b>${abc[i]}</b><h2>${s}</h2></div><div id="demo${i}">${game(i)}</div><p>${names[i]}</p>${pickButton(2, i)}</article>`).join('')}</div>
 <div class="rowlinks"><button class="primary" data-step="4">선택한 도트 화풍으로 포획해 보기 →</button></div>
 <section class="panel grow"><div class="heading"><h3>별의 성장</h3><button class="textbtn" data-act="leaderboard">도감 랭킹 ↗</button></div>
 <p>첫 포획은 1성! 일반은 1점, 희귀는 3점, 초희귀는 5점씩 쌓여요. 아래에서 성장 단계를 미리 볼 수 있어요.</p>
 <div class="stages">${milestones.map((n, i) => `<button class="${growth === n ? 'on' : ''}" data-count="${n}"><b>${i ? '★ ' + (i + 1) + '성' : '★ 1성'}</b><small>${n}점</small></button>`).join('')}</div>
 <div id="growthInfo">${growthSentence()}</div></section>
 <details class="panel"><summary>렌즈와 게임이 이어지는 방식</summary><p>실시간 카메라가 서로 다른 두 프레임에서 문장과 뜻을 확인하면 포착 버튼을 켜요. 포착 후 카메라 인식을 쉬고, 힌트와 애니메이션을 불러와요. 정답을 고르면 십색과 뜻이 나타나요. 한글과 한자 조합별로 저장하고 원문과 사진은 남기지 않아요.</p>
 <p>세 안 모두 발견 → 비춤 → 포착 → 사냥 → 포획의 순서예요. 잠긴 별의 흔적은 자격을 얻은 뒤 다시 찾을 수 있어요. 현재 화면은 예시 문장과 가상 이용권으로 동작해요.</p></details>
 ${nextBar(2)}`;
}
function growthSentence() {
  const n = starsAt(growth);
  return n === 3 ? '★ 3성 완성!' : `다음 ${n + 1}성까지 ${milestones[n] - growth}점 남았어요.`;
}
function updateGame(i) {
  $('#demo' + i).innerHTML = game(i);
}

function playAction(btn) {
  const d = btn.dataset;
  if (!profile.paid) return say('렌즈는 유료회원 전용이에요.');
  if (d.act === 'first') {
    tier = 1;
    progress = 1;
    scene = 2;
    licenses.clear();
    resetGame();
    render();
    return;
  }
  if (d.scene !== undefined || d.again !== undefined || d.act === 'locked') {
    if (d.act === 'locked') {
      tier = 1;
      progress = 0;
      scene = 1;
      licenses.clear();
    } else scene = d.scene !== undefined ? +d.scene : (scene + 1) % 3;
    resetGame();
    render();
    return;
  }
  if (d.count) {
    growth = +d.count;
    render();
    return;
  }
  const { x, allowed, need, studied } = stageInfo();
  if (d.capture !== undefined) {
    const i = +d.capture;
    rounds[i].state = allowed || studied ? 'play' : 'locked';
    updateGame(i);
  } else if (d.trace !== undefined) {
    traces.add(x.id);
    updateGame(+d.trace);
    say('별의 흔적을 이 화면에 남겼어요.');
  } else if (d.jump !== undefined) {
    tier = need;
    progress = D.days[tier - 1];
    resetGame();
    render();
    say('승급한 상태로 바꿨어요. 다시 포착해 보세요.');
  } else if (d.answerId) {
    const [i, k] = d.answerId.split('-').map(Number);
    if (rounds[i].state !== 'play' || (!allowed && !studied)) return;
    if (k !== (scene === 1 ? 1 : 0)) {
      rounds[i].miss = true;
      updateGame(i);
      return;
    }
    if (studied) licenses.add(x.id);
    found.add(x.id);
    traces.delete(x.id);
    rounds[i].state = 'caught';
    updateGame(i);
  }
}

// Local review session. Open the lens only on an explicit camera request.
const awards = [
  [
    '수水',
    0,
    '수상:水上',
    0,
    '호수에서 ',
    ' 스키를 탔어.',
    ['물', '셈'],
    '스키 아래에서 찰랑거리는 게 뭘까?',
    0,
  ],
  ['수受', 4, '수상:受賞', 0, '그림 대회에서 ', '했어.', ['물', '받다'], '잘 그려서 상을 받았어.', 1],
  [
    '상上',
    3,
    '수상:水上',
    1,
    '물 위를 달리는 ',
    ' 택시를 탔어.',
    ['위', '아래'],
    '배가 물에 둥둥 떠 있어.',
    0,
  ],
  [
    '상賞',
    5,
    '수상:受賞',
    1,
    '달리기 대회에서 ',
    '했어.',
    ['위', '잘해서 받는 상'],
    '달리기를 잘한 아이에게 메달을 걸어 줬어.',
    1,
  ],
  [
    '수數',
    7,
    '수학:數學',
    0,
    '사탕을 세며 ',
    '을 배워.',
    ['물', '셈'],
    '하나, 둘, 셋! 몇 개인지 세어 봐.',
    1,
  ],
  [
    '중中',
    8,
    '수중:水中',
    1,
    '물속을 찍는 ',
    ' 카메라야.',
    ['속', '밖'],
    '물고기와 나란히 헤엄치면서 찍지.',
    0,
  ],
  [
    '영泳',
    6,
    '수영:水泳',
    1,
    '수영장에서 ',
    '을 배웠어.',
    ['헤엄치다', '달리다'],
    '물속에서 팔다리를 저으며 앞으로 나아가.',
    0,
  ],
  ['수手', null, '수건:手巾', 0, '손을 씻고 ', '으로 닦았어.', ['손', '셈'], '어디를 닦았지?', 0],
  [
    '수收',
    null,
    '수집:收集',
    0,
    '하루가 구슬을 하나씩 ',
    '했어.',
    ['거둘', '손'],
    '한곳에 모으고 있어.',
    0,
  ],
  [
    '수授',
    null,
    '수업:授業',
    0,
    '선생님이 미술 ',
    '에서 그림을 가르쳐 주셔.',
    ['줄', '물'],
    '선생님이 배움을 나누어 줘.',
    0,
  ],
  ['수輸', null, '수송:輸送', 0, '기차가 짐을 ', '해.', ['나를', '셈'], '다른 곳으로 옮겨 가.', 0],
  ['수修', null, '수리:修理', 0, '고장 난 시계를 ', '했어.', ['고칠', '물'], '시계가 다시 움직여.', 0],
  [
    '수首',
    null,
    '수도:首都',
    0,
    '우리나라의 ',
    '는 서울이야.',
    ['머리', '손'],
    '나라를 대표하는 중심 도시야.',
    0,
  ],
  [
    '수守',
    null,
    '수비:守備',
    0,
    '골대 앞에서 ',
    '를 했어.',
    ['지킬', '물'],
    '상대가 골을 못 넣게 막아.',
    0,
  ],
  [
    '수樹',
    null,
    '가로수:街路樹',
    2,
    '길가에 늘어선 ',
    '에 새싹이 났어.',
    ['나무', '물'],
    '가지마다 새잎이 돋아나.',
    0,
  ],
  [
    '수搜',
    null,
    '수사:搜査',
    0,
    '경찰이 범인을 찾으려고 ',
    '에 나섰어.',
    ['찾을', '셈'],
    '단서를 하나씩 찾아봐.',
    0,
  ],
  [
    '화和',
    null,
    '평화:平和',
    1,
    '둘이 화해하자 교실에 ',
    '가 찾아왔어.',
    ['화할', '될'],
    '이제 사이좋게 지내.',
    0,
  ],
  [
    '화化',
    null,
    '변화:變化',
    1,
    '애벌레가 나비가 되는 ',
    '를 봤어.',
    ['화할', '될'],
    '전과 모습이 달라졌어.',
    1,
  ],
];
const px = {
  stage: 'find',
  index: 0,
  miss: false,
  earned: null,
  flip: false,

  live: null,

  manual: false,
};
const getAward = () => px.live ?? awards[px.index];

const mural = {
  game: [
    '인게임 화풍',
    'A 햇살 카툰　·　B 미니어처　·　C 도트 모험',
    '선택한 C안은 작은 빛과 포획 순간을 선명하게 구분해요. 글자는 크게, 불꽃은 정답 뒤에만 보여요.',
  ],
  water: [
    '한자 포획 카드',
    'A 수호룡　·　B 물의 힘　·　C 천체 유물',
    'C안을 추천해요. 테두리를 공유하면서 낱말마다 다른 상징을 넣을 수 있어요. 같은 구도가 반복되지 않게 성장 단계에 따라 그림이 바뀌어요.',
  ],
  license: [
    '처음 비교한 자격증',
    'A 은하 훈장　·　B 탐험 여권　·　C 프리즘',
    'C의 빛이 각도에 따라 달라지는 점을 살려 두 번째 시안을 만들었어요.',
  ],
  prism: [
    '프리즘 자격증',
    'A 크리스털　·　B 오로라　·　C 별자리',
    '선택한 B안은 닉네임과 얼굴이 잘 보여요. 밝은 바탕에 묻히기 쉬운 등급 글자는 가장자리를 진하게 했어요.',
  ],
};
function board(id) {
  const [title, labels, notes] = mural[id];
  showModal(
    title,
    `<p>${labels}</p><img class="boardpic" src="assets/board-${id}.webp" alt="${labels}"><p>${notes}</p><a href="assets/board-${id}.webp" download="bichum-${id}.webp">시안 이미지 받기 ↓</a>`,
    true,
  );
}
function pulse() {
  return (
    '<div class="fireworks" aria-hidden="true">' +
    Array.from({ length: 48 }, (_, j) => {
      const a = (j * Math.PI * 2) / 48;
      const d = j % 2 ? 42 : 54;
      return `<i style="--x:${Math.cos(a) * d}cqw;--y:${Math.sin(a) * d}cqw;--pc:${D.palette[j % 10]};--d:${(j % 4) * 55}ms"></i>`;
    }).join('') +
    '</div>'
  );
}

const harmonyExample = [
  '화음:和音',
  0,
  '두 목소리가 어울려 예쁜 ',
  '이 났어.',
  '두 소리가 참 잘 어울려.',
];
const variants = {
  화和: [harmonyExample],
  수水: [
    ['수온:水溫', 0, '바다가 따뜻해져서 ', '이 올랐어.', '물고기가 사는 곳의 온도야.'],
    ['온수:溫水', 1, '따뜻한 ', '로 발을 씻었어.', '수도꼭지에서 나와.'],
    ['수영:水泳', 0, '수영장에서 ', '을 했어.', '첨벙첨벙! 어디에서 헤엄쳐?'],
    ['수도:水道', 0, '추운 날 ', '가 얼어 버렸어.', '수도꼭지를 틀어도 안 나와.'],
  ],
  수數: [
    ['개수:個數', 1, '구슬의 ', '를 세어 봐.', '하나, 둘, 셋!'],
    ['수량:數量', 0, '모은 카드의 ', '을 세어 봐.', '몇 장인지 알고 싶어.'],
  ],
};
function sampleFor(i, forced) {
  const a = awards[i],
    choices = variants[a[0]] || [];
  const alt = forced || globalThis.StarMap?.variant(a[0],stats(a[0]).count) || choices[(stats(a[0]).count % (choices.length + 1)) - 1];
  if (!alt) return a;
  const [k, pos, pre, post, hint] = alt;
  if (globalThis.StarMap && !choices.includes(alt) && keys.has(k)) {
    const item=fromWord(keys.get(k),pos,pre,post);
    item[7]=hint;
    return item;
  }
  return [a[0], a[1], k, pos, pre, post, a[6], hint, a[8]];
}
// A word by itself is not unique: 水上 and 受賞 have separate scenes.
function encounterForStory(settings) {
  const word = settings.get('word');
  const art = settings.get('story');
  const at = settings.get('at');
  const tale = tales.find(
    (t) => t.word === word && (!art || String(t.art) === art) && (at === null || String(t.at) === at),
  );
  if (!tale) return awards.find((a) => a[2].split(':')[0] === word);
  const row = keys.get(tale.key);
  const [start, end] = tale.line.split(word);
  const item = fromWord(row, tale.at, start, end);
  const featured = awards.find((a) => a[0] === tale.id && a[2] === tale.key);
  if (featured && tale.word !== '수상' && tale.word !== '수중') item[7] = featured[7];
  return item;
}
function selectEncounter(item, wordCatch = false) {
  cancelBite();
  const idx = awards.findIndex((a) => a[0] === item[0]);
  Object.assign(px, {
    index: idx,
    stage: 'find',
    live: [...item],
    wordCatch,
    hunt: null,
    receipts: null,
    earned: null,
    flip: false,
    miss: false,
    manual: false,
  });
  fishing.mode = rarityFor(item[0]);
}
function chooseStar(id) {
  const i = awards.findIndex((a) => a[0] === id);
  if (i >= 0) {
    selectEncounter(sampleFor(i));
    return;
  }
  if (globalThis.StarMap?.next(id))return;
  const row = keys.get(D.symbols[id][3]);
  const pos = [...row.w].findIndex((c, i) => c + row.h[i] === id);
  if (globalThis.HunterGate && !globalThis.HunterGate.roster[id][3]) {
    const [,word,at] = globalThis.HunterGate.roster[id];
    selectEncounter(fromWord(row,pos,word.slice(0,at),word.slice(at+1)));
    return;
  }
  const context = row.g && row.g.length <= 34 ? row.g : '';
  const item = fromWord(row, pos, '', context ? ' · ' + context : '');
  selectEncounter(item);
}
function reward() {
  if (px.receipts?.length > 1) return CatchChallenge.reward();
  const [id, , key] = getAward(),
    r = keys.get(key);
  const earned = px.earned;
  const caption = earned.raised
    ? `★ ${earned.level}성 달성!`
    : earned.first
      ? special(id)
        ? '귀한 별을 잡았어!'
        : '새 별을 만났어!'
      : '다시 만났어!';
  return `<div class="prizeBox">
 <div class="prizeTitle">✦　${earned.extra&&!earned.raised?'새 연결! 성장 +2':caption}　✦</div>
 <button class="reward ${globalThis.StarMap&&linksFor(id).length>=5?"linked":""} ${px.flip ? 'up' : ''}" aria-pressed="${px.flip}" data-pixel="turn" aria-label="카드 뒤집기">
 <span class="twosides"><span class="rside rfront">${skyCard(id, fishing.mode)}</span>
 <span class="rside rback"><span class="rframe"></span><span class="bigroot"></span><span class="meaning">${titleFor(id)}</span><span class="backMeaning">${esc(easy[id])}</span><span class="related">${word(r)}</span></span></span></button>
 <div class="afterWord">${word(r)}${key==="수중:水中"&&id==="중中"?" · 물속의 ‘속’":""}　<small>${earned.bonus ? '퍼펙트! 성장 +' + rule().bonus + ' 보너스 +1' : rule().title + ' · 성장 +' + rule().bonus}</small></div>
 ${growthPanel(id)}
 <div class="again"><button data-pixel="again">같은 별 한 판 더</button><button class="pixelBtn" data-pixel="next">다음 별 →</button></div>
 <div class="lakeLink endLinks">${globalThis.StarMap ? StarMap.links(id):'<a class="jamLink" href="rhythm.html?pair='+encodeURIComponent(id)+'">♫ 리듬</a>'}<button data-pixel="comets">☄ 유성 낚시</button><button data-pixel="lake">호수로</button></div>
 </div>`;
}
function hunterOptions() {
  return `<div class="hunterSelect"><b>나의 헌터</b>${portraits.map((who) => `<button data-pixel="hunter" data-value="${who}" aria-pressed="${lakeHunter === who}"><i class="face-${who}"></i>${who === 'haru' ? '하루' : '봄이'}</button>`).join('')}</div>`;
}
let lakeHunter = get('lakeHunter', 'haru') === 'bomi' ? 'bomi' : 'haru';
function night() {
  const [id, , key, which, start, end] = getAward(),
    r = keys.get(key);
  const ask = px.stage === 'ask',
    caught = px.stage === 'caught',
    locked = px.stage === 'locked';
  const need = globalThis.HunterGate?.need(id) ?? r.d[choices[0]];
  const focusWord = [...r.w].map((c, i) => (i === which ? `<em>${c}</em>` : c)).join('');
  const example = px.wordCatch && globalThis.CatchChallenge
    ? `${esc(start)}<strong>${word(r)}</strong>${esc(end)}`
    : `${esc(start)}<strong>${focusWord}</strong>${esc(end)}`;
  const display = ask ? (fishing.hits / rule().goal) * 100 : 0;
  return `<div class="starsky ${lakeHunter === 'bomi' ? 'withBomi' : ''} ${ask ? 'battle' : ''} ${motionOn() ? '' : 'quiet'} ${caught ? 'result' : ''} rarity${fishing.mode}" id="sky">
 ${ask&&globalThis.StarMap?'<div class="skyLayer" aria-hidden="true"></div>':''}
 ${skyLit ? aurora() : ''}${bgStars}
 ${ask ? battleUI() : `<div class="lakeHud"><button data-pixel="pass" aria-label="자격증 열기">${rank(tier)}　${esc(profile.name)}</button>${px.stage === 'find' ? '<button class="pickMode" data-pixel="chooseMode">' + rule().title + ' ⌄</button>' : ''}<button class="miniPack" data-pixel="bag">${fieldKit('journal')} 도감 ${bag.size}</button></div>`}
 ${
   caught
     ? reward()
     : `<div class="encounter ${ask ? 'angling' : ''}">
 <div class="lineGame ${start.length + end.length + r.w.length > 16 ? 'long' : ''}">${example}</div>
 <div class="pixelSun ${locked ? 'dim' : ''}">${orbitBits()}${(ask || locked) && globalThis.CatchChallenge ? CatchChallenge.stars(display) : guardian(id, display)}</div>
 ${
   locked && globalThis.CatchChallenge && px.wordCatch
     ? CatchChallenge.intro()
     : locked
     ? globalThis.HunterGate
       ? `<div class="pxbox"><b>${globalThis.CatchChallenge ? titleFor(id) : "빛이 일렁이고 있어!"}</b>${globalThis.CatchChallenge ? `<p>${esc(easy[id])}</p>` : ""}<p>${globalThis.HunterGate.hint(id)}</p><button class="pixelBtn" data-passport>헌터 자격증 보기</button><button class="lakeLink" data-pixel="lake">다음에 만날래</button></div>`
       : `<div class="pxbox"><b>희미한 별빛이 보여!</b><p>${rank(need)} 자격증이 필요해.${choices[0] === 2 && r.f ? ' ' + day(r.f) + ' 낱말 시험으로도 열려.' : ''}</p><button class="pixelBtn" data-pixel="trace">흔적 남기고 다음 별로</button><button class='lakeLink' data-step='1'>자격증 보기 →</button></div>`
     : ask
       ? lensRig() + (globalThis.CatchChallenge?.intro() ?? fishingBox())
       : `<div class="huntStart"><button data-pixel="shoot" class="pixelBtn">바로 한 판　→</button><button data-pixel="camera" class="tryLine">${cameraIcon}　카메라로 포착</button></div>`
 }
 </div>`
 }
 </div>`;
}
function pixelPage() {
  if (!profile.paid) return huntPage();
  return `<div class="pixelLayout">
 <section id="pixelWindow" aria-label="별빛 호수">${night()}</section>
 <aside class="sidepane">
 <div class="intro"><p class="eyebrow">${spark} STAGE 01　/　비춤 헌터</p><h1>별빛 호수</h1><p>어떤 빛이 숨어 있을까? 하얀 별을 비춰 봐!</p></div>
 ${px.stage === 'find' ? hunterOptions() + stylePicker() : ''}
 ${px.stage !== 'ask' ? '<a href="rhythm.html" class="playBeats"><b>♫　별빛 비트</b><span>리듬 37곡 · 미니게임 3개　›</span></a>' : ''}
 ${shelf()}
 <div class="heading"><h3>나의 자격증</h3><button class="textbtn" data-step="1">등급 바꾸기 →</button></div>
 ${pass(choices[1])}
 <p class="fine">체험용 이용권으로 열려 있어요. 이 브라우저에 별의 성장 기록만 남기고, 카메라로 읽은 문장과 사진은 저장하지 않아요.</p>
 <div class="rowlinks"><a class="textbtn" href="guide.html">쉬운 풀이</a><button class="textbtn" data-act="leaderboard">도감 랭킹</button><a class="textbtn" href="pages.html">그림 사전 3,574개</a><a class="textbtn" href="forms.html">햇살 별 보기</a><button class="textbtn" data-pixel="aurora">${skyLit ? '오로라 끄기' : '오로라 켜기'}</button></div>
 </aside></div>`;
}
function canHunt(r, id = getAward()[0]) {
  if (globalThis.bichumGame) return !!globalThis.HunterGate?.can(id);
  return (
    tier >= r.d[choices[0]] ||
    (choices[0] === 2 && ((r.f && r.f <= progress) || licenses.has(wordId(r))))
  );
}
function nextEncounter() {
  for (let j = 1; j <= awards.length; j++) {
    const candidate = sampleFor((px.index + j) % awards.length);
    if (canHunt(keys.get(candidate[2]),candidate[0])) {
      selectEncounter(candidate, !!globalThis.CatchChallenge);
      enterFight();
      return;
    }
  }
  selectEncounter(sampleFor(0));
  say('자격증에서 등급을 올리면 새 별을 만날 수 있어.');
}
function canPickMode() {
  if(globalThis.HunterGate && !HunterGate.freeChoice())return false;
  return px.stage === 'find' || (px.stage === 'ask' && fishing.phase === 'read' && !fishing.hits);
}
function enterFight() {
  px.stage = canHunt(keys.get(getAward()[2])) ? 'ask' : 'locked';
  if (px.stage === 'ask') {
    globalThis.CatchChallenge?.prepare();
    readyToFish();
  }
  globalThis.CatchChallenge?.discover();
}
function completeHunt() {
  const [id, , key] = getAward(), r = keys.get(key);
  if (px.stage !== 'ask' || !canHunt(r, id) || !profile.paid || profile.blocked || step !== 4) return;
  if(globalThis.HunterVoice && effect.sound && !inLibrary()) {
    if(globalThis.CatchChallenge) CatchChallenge.read();
    else StarMap.speak(id);
  }
  if (choices[0] === 2 && r.f && r.f <= progress) licenses.add(key);
  found.add(key);
  traces.delete(key);
  px.stage = 'caught';
  saveCatch(id);
  if (px.live && !px.hunt) px.live[4] = px.live[5] = '';
  return landStar();
}
function pixelEvent(act, value, cursor) {
  if (step !== 4 || !profile.paid || profile.blocked) return;
  if (globalThis.CatchChallenge) {
    if (act === 'challenge') return CatchChallenge.start();
    if (act === 'cast' || act === 'answer') return;
  }
  if (globalThis.StarMap?.handle(act,value))return;
  if (act === 'hunter' && portraits.includes(value)) {
    lakeHunter = value;
    store('lakeHunter', value);
    if (actor !== 'photo') actor = value;
    $('#sky').classList.toggle('withBomi', value === 'bomi');
    $$('[data-pixel="hunter"]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.value === value)),
    );
    if (!$('#pop').open) render();
    return;
  }
  if (albumControl(act, value)) return;
  const [id, , ,] = getAward(),
    key = getAward()[2],
    r = keys.get(key);
  if (act === 'clues' && px.stage === 'ask' && fishing.phase !== 'landed') return openClues();
  if (act === 'chooseMode' && canPickMode())
    return showModal(
      '어떤 별이랑 겨뤄 볼까?',
      hunterOptions() +
        stylePicker() +
        (globalThis.CatchChallenge ? '<p>한 글자에 한 판! 뜻과 음을 일반 5회, 희귀 6회, 초희귀 7회 맞히면 잡을 수 있어.</p>' : '<p>초록 칸에서 알맞은 뜻을 눌러. 모두 한가운데에 맞히면 성장 보너스 +1점!</p>'),
    );
  if (act === 'comets' && px.stage === 'caught') return playComets(id);
  if (act === 'aurora') {
    if (bestRun < 3) return say('별을 잡고 유성 낚시에서 다섯 번 중 세 번 성공하면 열려!');
    skyLit = !skyLit;
    if(globalThis.StarMap) StarMap.curtain(skyLit);else store('aurora', skyLit);
    render();
    return;
  }
  if (act === 'library') {
    try {
      localStorage.setItem('bichum.beat.silent', String(!inLibrary()));
      if (inLibrary()) globalThis.HunterVoice?.stop();
    } catch {
      return say('이 기기에 설정을 저장할 수 없어.');
    }
    return battleOptions();
  }
  if (act === 'settings') return battleOptions();
  if (act === 'fx' && Object.hasOwn(effect, value)) {
    effect[value] = !effect[value];
    store(value, effect[value]);
    $('#sky').classList.toggle('quiet', !motionOn());
    if (value === 'sound' && effect[value]) chime('cast');
    if (value === 'haptic' && effect[value]) vibrate(25);
    return battleOptions();
  }
  if (act === 'pass') {
    showModal(
      '내 헌터 자격증',
      `${pass(choices[1])}<button class="primary" data-step="1">사진과 등급 바꾸기</button>`,
    );
    return bindCards();
  }
  if (act === 'camera' && px.stage === 'find') return cameraHunt();
  if (act === 'cast' && px.stage === 'ask' && fishing.phase === 'read' && fishingActive()) {
    fishing.idle = 0;
    if(globalThis.HunterVoice && effect.sound && !inLibrary())HunterVoice.warm([D.symbols[id][0],id[0]]);
    return cast();
  }
  if (act === 'turn' && px.stage === 'caught') {
    if(globalThis.HunterVoice&&effect.sound&&!inLibrary())StarMap.speak(id);
    px.flip = !px.flip;
    const el = $('.reward');
    el.classList.toggle('up', px.flip);
    el.setAttribute('aria-pressed', String(px.flip));
    $('.bigroot').textContent = id.slice(1);
    return;
  }
  if (act === 'seek') {
    const target = D.symbols[value]?.[3];
    const shown = $('#pop [data-pixel="seek"]');
    if (!target || !shown) return;
    const goTo = () => {
      if (!shown.isConnected || !$('#pop').open || step !== 4 || !profile.paid || profile.blocked)
        return;
      $('#pop').close();
      chooseStar(value);
      enterFight();
      render();
      centerLake();
    };
    if (awards.some((a) => a[0] === value) || keys.has(target)) goTo();
    else ensureGrades(goTo);
    return;
  }
  if (act === 'exit' || act === 'lake') {
    $('#pop').close();
    selectEncounter(sampleFor(Math.max(px.index, 0)));
  } else if (act === 'style' && fishingModes[+value] && canPickMode()) {
    $('#pop').close();
    fishing.mode = +value;
    px.manual = true;
    if (px.stage === 'ask') readyToFish();
  } else if (act === 'shoot' && px.stage === 'find') {
    enterFight();
  } else if (act === 'answer' && px.stage === 'ask') {
    if (!canHunt(r,id)) {
      cancelBite();
      px.stage='locked';
      render();
      return;
    }
    if (!reel(+value, cursor)) return;
    return completeHunt();
  } else if (act === 'again' && px.stage === 'caught') {
    if (globalThis.CatchChallenge) selectEncounter(getAward(), px.wordCatch);
    else chooseStar(id);
    enterFight();
  } else if (act === 'trace' || act === 'next') {
    if (act === 'trace') {
      traces.add(key);
      say('이 별의 흔적을 남겼어.');
    }
    nextEncounter();
  } else return;
  render();
  centerLake();
}

const otherMeanings = {
  수水: ['손', '받다', '나무'],
  수受: ['셈', '손', '나무'],
  상上: ['서로', '모양', '생각'],
  상賞: ['생각', '서로', '모양'],
  수數: ['손', '받다', '나무'],
  중中: ['무겁다', '여럿', '가볍다'],
  영泳: ['꽃', '그림자', '빛나다'],
};

const fishingModes = [
  { title: '일반', goal: 2, size: 2, pass: 2040, width: 0.38, bonus: 1 },
  { title: '희귀', goal: 3, size: 3, pass: 1770, width: 0.32, bonus: 3 },
  { title: '초희귀', goal: 4, size: 4, pass: 1550, width: 0.26, bonus: 5 },
];
const fishing = {
  mode: 0,
  hits: 0,
  round: 0,
  combo: 0,
  idle: 0,
  phase: 'read',
  timer: 0,
  frame: 0,
  cursor: 0,
  stop: null,
  message: '',
  options: [],
  offset: 0,
};
const rule = () => fishingModes[fishing.mode];
// Rank is an encounter modifier. A syllable's canonical colour never changes.
function rollStar(rank, roll = Math.random()) {
  const level = Math.max(1, Math.min(10, Number(rank) || 1)) - 1;
  const rare = .17 + level * .012;
  const ultra = .03 + level * .008;
  return roll < 1 - rare - ultra ? 0 : roll < 1 - ultra ? 1 : 2;
}
function rarityFor(id) {
  const gate=globalThis.HunterGate;
  if (!gate || gate.freeChoice()) return [0,1,0,1,2][stats(id).count%5];
  // Leaving a battle or reopening a card must not reroll the same sighting.
  const token='ch.roll.'+gate.suffix()+id;
  const n=stats(id).count;
  try {
    const saved=JSON.parse(sessionStorage.getItem(token)||'null');
    if(saved?.[0]===n && fishingModes[saved[1]]) return saved[1];
    const mode=rollStar(gate.need(id));
    sessionStorage.setItem(token,JSON.stringify([n,mode]));
    return mode;
  } catch {return rollStar(gate.need(id))}
}
function prepareOptions() {
  const [id, , , , , , answers, , correct] = getAward();
  const target = answers[correct];
  const base = (s) => s.split('·')[0].replace(/(다|을|할)$/, '');
  const used = new Set([base(target), base(D.symbols[id][0])]);
  const others = [
    answers[1 - correct],
    ...(otherMeanings[id] || []),
    ...catalog
      .get(id[0])
      .filter((k) => !needsReview.has(k))
      .map((k) => D.symbols[k][0]),
    '물',
    '하늘',
    '불',
    '별',
    '땅',
    '바람',
    '길',
    '꽃',
  ];
  const possible = others
    .filter((s) => {
      if (!s || s.length > 5 || s.includes('·') || used.has(base(s))) return false;
      used.add(base(s));
      return true;
    })
    .slice(0, 8);
  const offset = (fishing.offset + fishing.round) % possible.length;
  const choices = Array.from(
    { length: rule().size - 1 },
    (_, i) => possible[(i + offset) % possible.length],
  );
  choices.splice(Math.floor(Math.random() * rule().size), 0, target);
  fishing.options = choices;
}

function cancelBite() {
  clearTimeout(fishing.timer);
  if (fishing.frame) cancelAnimationFrame(fishing.frame);
  fishing.frame = 0;
}
function readyToFish() {
  cancelBite();
  Object.assign(fishing, {
    hits: 0,
    challengePerfect: false,
    perfect: 0,
    round: 0,
    idle: 0,
    combo: 0,
    offset: stats(getAward()[0]).count,
    message: '',
    stop: null,
    phase: 'read',
  });
  px.miss = false;
  prepareOptions();
}
function pauseBite() {
  if (px.stage !== 'ask' || fishing.phase === 'read') return;
  cancelBite();
  fishing.phase = 'read';
  fishing.stop = null;
  fishing.message = '준비되면 이어서 해 봐.';
  fishing.idle = 0;
  if ($('#sky') && step === 4 && !profile.blocked && profile.paid) paintFishing();
}
function fishingActive() {
  return (
    step === 4 &&
    px.stage === 'ask' &&
    profile.paid &&
    !profile.blocked &&
    !document.hidden &&
    !$('#pop').open
  );
}
function paintFishing() {
  const box = $('.fishing');
  if (!box) return;
  if (!fishing.message && fishing.phase === 'wait') chime('cast');

  const field = $('#sky');
  field.dataset.phase = fishing.phase;
  field.classList.remove('onTarget','approach');
  field.classList.toggle('goodHit', fishing.stop === 'hit');
  const mode = field.querySelector('.difficultyMark');
  mode.disabled = !canPickMode();
  mode.textContent = rule().title + ' · 성장 +' + rule().bonus + (mode.disabled ? '' : ' ⌄');
  const focus = box.contains(document.activeElement);
  box.outerHTML = fishingBox();
  if (focus) ($('.fishing button:enabled') || $('.fishing')).focus({ preventScroll: true });
}
// The gold dial and the judgement share one coordinate system. A dropped
// frame slows the sweep instead of consuming a child's chance to answer.
function perfectCatch() {
  if (globalThis.CatchChallenge) return fishing.challengePerfect;
  return fishing.perfect === rule().goal && fishing.round === rule().goal - 1;
}
function aimAt(x, width) {
  const distance = Math.abs(x - 0.5);
  return { inside: distance <= width / 2 + 1e-9, perfect: distance <= width / 6 };
}
function cursorPosition(elapsed, pass) {
  return 1 - Math.abs(((elapsed / pass) % 2) - 1);
}
function startSweep() {
  const sky = $('#sky'),
    meter = sky.querySelector('.timingGauge');
  const knob = meter.querySelector('.dial');
  const label = sky.querySelector('.aimLabel');
  const { pass, width } = rule();
  let previous,
    elapsed = 0,
    lastInside = false;
  function tick(now) {
    if (!meter.isConnected || fishing.phase !== 'bite') return;
    if (!fishingActive()) return pauseBite();
    if (previous !== undefined) elapsed += Math.min(60, Math.max(0, now - previous));
    previous = now;
    if (elapsed >= pass * 4) return recast('late');
    const x = cursorPosition(elapsed, pass);
    fishing.cursor = x;
    knob.style.left = 100 * x + '%';
    sky.classList.toggle('approach',Math.abs(x-.5)<width/2+.11);
    const { inside } = aimAt(x, width);
    if (inside !== lastInside) {
      lastInside = inside;
      sky.classList.toggle('onTarget', inside);
      label.textContent = inside ? '지금!' : '기다려…';
      if (inside) chime('bite');
    }
    fishing.frame = requestAnimationFrame(tick);
  }
  fishing.frame = requestAnimationFrame(tick);
}
function cast(message = '', stop = null) {
  cancelBite();
  fishing.stop = stop;
  if (!stop) fishing.cursor = 0;
  fishing.message = message;
  fishing.phase = 'wait';
  paintFishing();
  fishing.timer = setTimeout(
    () => {
      if (!fishingActive()) return pauseBite();
      if (stop) prepareOptions();
      fishing.stop = null;
      fishing.cursor = 0;
      fishing.phase = 'bite';
      paintFishing();
      startSweep();
    },
    stop ? (stop === 'hit' ? 1460 : 1280) : 500,
  );
}
function recast(reason) {
  cancelBite();
  const late = reason === 'late';
  if (late) {
    fishing.idle++;
    fishing.combo = 0;
  } else fishing.idle = 0;
  if (reason === 'timing') fishing.combo = 0;
  if (reason === 'wrong') {
    px.miss = true;
    fishing.combo = 0;
  }
  fishing.round++;
  if (fishing.idle >= 2 || !fishingActive()) {
    prepareOptions();
    return pauseBite();
  }
  const [id, , , , , , , hint] = getAward();
  const feedback = late
    ? '다시 해 보자! 초록빛에 맞춰 봐.'
    : reason === 'timing'
      ? '아깝다! 초록 칸에서 눌러 봐.'
      : reason === 'wrong'
        ? hint
        : `맞아! ${D.symbols[id][0]} ${id[0]} · 한 번 더!`;
  cast(feedback, reason);
}
function reel(value, cursor = fishing.cursor) {
  if (
    fishing.phase !== 'bite' ||
    !fishingActive() ||
    !Number.isInteger(value) ||
    !fishing.options[value]
  )
    return false;
  fishing.pressed = value;
  const timing = aimAt(cursor, rule().width);
  fishing.cursor = cursor;
  if (!timing.inside) {
    recast('timing');
    return false;
  }
  const [, , , , , , answers, , correct] = getAward();
  if (fishing.options[value] !== answers[correct]) {
    recast('wrong');
    return false;
  }
  const swift = timing.perfect;
  cancelBite();
  fishing.hits++;
  if (swift) fishing.perfect++;
  fishing.combo++;
  charge($('#sky'), fishing.hits, swift);
  if (fishing.hits < rule().goal) {
    recast('hit');
    return false;
  }

  fishing.phase = 'landed';
  return true;
}
function fishingBox() {
  const { phase, hits, message, options } = fishing;
  const { goal, width } = rule();
  const [id, , , , , , , hint] = getAward();
  const ready = phase === 'read',
    bite = phase === 'bite';
  const label = ready
    ? '준비됐어?'
    : bite
      ? '기다려…'
      : fishing.stop === 'hit'
        ? '명중!'
        : fishing.stop === 'wrong'
          ? '다시 도전'
          : fishing.stop
            ? '아깝다!'
            : '출발!';
  const help = ready
    ? message || '구슬이 초록 칸에 오면 알맞은 뜻을 눌러!'
    : bite
      ? px.miss
        ? hint
        : '여기서 ‘' + id[0] + '’는 어떤 뜻일까?'
      : message || '구슬이 초록 칸에 오면 눌러!';
  const explanation =
    phase === 'wait' && help.startsWith('맞아!')
      ? `<b class="combo">${fishing.combo > 1 ? fishing.combo + '연속!' : '명중!'}</b>　${titleFor(id)}`
      : esc(help);
  const buttons = options
    .map(
      (text, i) =>
        `<button class="pixelBtn ${fishing.stop && fishing.stop !== 'late' && i === fishing.pressed ? 'tapped' : ''} ${text.length > 4 ? 'wideText' : ''}" data-pixel="answer" data-value="${i}" ${bite ? '' : 'disabled'}>${esc(text)}</button>`,
    )
    .join('');
  return `<div class="fishing ${phase}" tabindex="-1">
  <div class="timingGauge" aria-hidden="true" style="--target:${width * 100}%">
    <div class="aimTrack"><i class="strikeZone"></i><span class="dial" style="left:${(ready ? 0 : fishing.cursor) * 100}%"><i></i></span></div>
  </div>
  <div class="pxbox">
  <div class="lineStatus"><b class="aimLabel">${label}</b><button type="button" class="clueButton" data-pixel="clues" aria-haspopup="dialog">쉬운 뜻</button><span aria-label="${goal}번 중 ${hits}번 성공">${Array.from({ length: goal }, (_, i) => `<i class="${i < hits ? 'full' : ''}">${i < hits ? '★' : '☆'}</i>`).join('')} ${hits}/${goal}</span></div>

  <p role="status"><span>${explanation}</span></p>
  ${ready ? `<button class="pixelBtn cast" data-pixel="cast">${hits || message ? '다시 도전하기' : '돋보기 비추기'}　→</button>` : `<div class="pxans size${options.length}">${buttons}</div>`}
  </div></div>`;
}
function stylePicker() {
  return `<div class="castModes" role="group" aria-label="만날 별 고르기">${fishingModes.map((mode, i) => `<button data-pixel="style" data-value="${i}" aria-pressed="${i === fishing.mode}"><b>${mode.title}</b><small>${globalThis.CatchChallenge ? CatchChallenge.target(i)+"번" : `보기 ${mode.size}개 · ${mode.goal}번`}</small><em>성장 +${mode.bonus}</em></button>`).join('')}</div>`;
}
function closeHuntCamera() {
  const frame = $('#huntLens');
  if (frame) {
    frame.contentDocument?.querySelector('#stop')?.click();
    frame.remove();
  }
}
function cameraHunt() {
  if (location.protocol === 'file:')
    return say('온라인 시안에서 카메라를 켤 수 있어. 여기서는 예문으로 해 봐.');
  showModal(
    '한 문장 포착',
    `<iframe id="huntLens" title="비춤 렌즈" allow="camera"></iframe><p class="lensHelp">한 문장만 가운데에 맞춰 줘. 빛나는 낱말을 포착하면 카메라가 꺼져.</p>`,
  );
  const frame = $('#huntLens');
  const valid = () =>
    frame.isConnected && $('#pop').open && profile.paid && !profile.blocked && step === 4;
  frame.onload = () => {
    if (!valid() || frame.contentWindow.location.href === 'about:blank') return;
    const doc = frame.contentDocument;
    const view = doc?.querySelector('#view');
    if (!view) return showModal('렌즈를 열지 못했어', '<p>창을 닫고 예문으로 연습할 수 있어.</p>');
    view.addEventListener(
      'bichum:capture',
      ({ detail }) => {
        if (!valid()) return;
        const text = doc.querySelector('#phrase').textContent;
        doc.querySelector('#stop').click();
        frame.hidden = true;
        $('.lensHelp').textContent = '어떤 별이 숨어 있을까?';
        const enter = () => {
          if (!valid()) return;
          closeHuntCamera();
          $('#pop').close();
          const mode = px.manual ? fishing.mode : null;
          if (!loadSighting(text, detail))
            return say('아직 별이 숨어 있는 낱말이야. 다른 문장을 찾아봐!');
          if (mode !== null) fishing.mode = mode;
          pixelEvent('shoot');
        };
        if (
          keys.has(detail.entry.id) &&
          detail.entry.parts.some((p) => awards.some((a) => a[0] === p.sound + p.hanja))
        )
          enter();
        else ensureGrades(enter);
      },
      { once: true },
    );
    doc.querySelector('#start').click();
  };
  frame.src = '../lens/index.html#hunter';
}
// Keep the printed context only while playing. The browser supplies a word
// identifier, but all ranks and answer keys come from the review dictionary.
function loadSighting(text, { entry, at, length }) {
  const r = keys.get(entry.id);
  if (!r || text.slice(at, at + length).replaceAll(' ', '') !== r.w) return false;
  const ids = [...r.w].map((c, i) => c + r.h[i]);
  const priority = (id) => (globalThis.HunterGate && !globalThis.HunterGate.can(id) ? 1000000 : 0) + stats(id).count * 2 + (awards.some((a) => a[0] === id) ? 0 : 1);
  const index = ids.map((_, i) => i).sort((a, b) => priority(ids[a]) - priority(ids[b]))[0];
  const item = fromWord(r, index, text.slice(0, at), text.slice(at + length));
  selectEncounter(item, true);
  return true;
}
function fromWord(r, i, start, end) {
  const id = r.w[i] + r.h[i],
    meaning = D.symbols[id][0];
  const featured = awards.find((a) => a[0] === id);
  const scene = featured?.[2] === wordId(r) ? featured : null;
  const hint = r.g && r.g.length <= 22 ? r.g : '‘' + r.w + '’의 앞뒤를 봐!';
  return [
    id,
    featured?.[1] ?? null,
    wordId(r),
    i,
    start,
    end,
    scene?.[6] ?? [meaning, '하늘'],
    hint,
    scene?.[8] ?? 0,
  ];
}

// Both orientations use the same play state. Illustration coordinates are in
// percent of the field, keeping the tether on the lens and the pack in reach.
const effect = { motion: get('motion', true), haptic: get('haptic', true), sound: get('sound', true) };

let sounds;
// The same quiet switch covers the rhythm room and any hunt entered from it.
function inLibrary() {
  try {
    return localStorage.getItem('bichum.beat.silent') === 'true';
  } catch {
    return false;
  }
}

const motionOn = () => effect.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function chime(kind) {
  if (inLibrary() || !effect.sound || !window.AudioContext) return;
  try {
    sounds ??= new AudioContext();
    if (sounds.state === 'suspended') void sounds.resume().catch(() => {});
    const notes = {
      cast: [330, 494, 659],
      bite: [988, 1319],
      hit: [523, 784, 1047, 1319],
      win: [523, 659, 784, 1047, 1319, 1568, 2093],
      bag: [1047, 1568, 2093],
    }[kind];
    notes.forEach((hz, i) => {
      const osc = sounds.createOscillator(),
        gain = sounds.createGain(),
        t = sounds.currentTime + i * 0.065;
      osc.type = i % 2 ? 'sine' : 'triangle';
      osc.frequency.value = hz * (kind === 'hit' ? Math.pow(2, (fishing.combo - 1) / 6) : 1);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.052, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(gain).connect(sounds.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  } catch {
    /* No audio support is required for gameplay. */
  }
}
function vibrate(pattern) {
  if (!inLibrary() && effect.haptic && !document.hidden) navigator.vibrate?.(pattern);
}
const fieldKit = (item) => `<span class="fieldKit ${item}" aria-hidden="true"></span>`;
const packIcon = fieldKit('satchel');
function battleUI() {
  return `<div class="battleHud"><button class="pack" data-pixel="bag" aria-label="별 가방 열기">${packIcon}<b>${bag.size}</b></button>
    <button class="difficultyMark" data-pixel="chooseMode" ${canPickMode()?"":"disabled"}>${rule().title} · 성장 +${rule().bonus}${canPickMode()?" ⌄":""}</button><button class="battleSettings" data-pixel="settings" aria-label="전투 설정과 나가기">Ⅱ</button></div>`;
}
function battleOptions() {
  showModal(
    '비춤 설정',
    `<p>준비가 되면 이어서 해 봐.</p>${hunterOptions()}
  <div class="effectOptions"><button data-pixel="library" aria-pressed="${inLibrary()}">도서관 모드 <b>${inLibrary() ? '켜짐' : '꺼짐'}</b></button>${Object.entries(
    { motion: '화면 효과', sound: '효과음', haptic: '진동' },
  )
    .map(
      ([key, title]) =>
        `<button data-pixel="fx" data-value="${key}" ${key !== 'motion' && inLibrary() ? 'disabled' : ''} aria-pressed="${effect[key]}">${title} <b>${(key==='motion'||!inLibrary()) && effect[key] ? '켜짐' : '꺼짐'}</b></button>`,
    )
    .join('')}</div>
  <p>${inLibrary() ? '도서관 모드에서는 소리와 진동이 꺼져 있어. ' : ''}${!navigator.vibrate ? '이 브라우저는 진동을 지원하지 않아. ' : ''}${matchMedia('(prefers-reduced-motion: reduce)').matches ? '기기의 동작 줄이기 설정을 따르고 있어.' : ''}</p>
  <button data-act="close" class="primary">계속하기</button>
  <button data-pixel="exit" class="textbtn">호수로 돌아가기</button>`,
  );
}
function impact(final, swift) {
  const field = $('#sky');
  if (!field) return;
  vibrate(final ? [48, 38, 80] : swift ? [20, 24, 24] : 32);
  chime(final ? 'win' : 'hit');
  if (!motionOn()) return;
  const atom = document.createElement('div');
  atom.className = 'impact' + (final ? ' finish' : '');
  atom.setAttribute('aria-hidden', 'true');
  const [id] = getAward();
  const color = D.palette[D.symbols[id][1] - 1];
  atom.style.setProperty('--skill', color);
  atom.innerHTML =
    `<div class="bloom"></div><div class="wave"></div><div class="wave echo"></div><div class="slice"></div>` +
    Array.from(
      { length: final ? 32 : 20 },
      (_, i) =>
        `<i style="--angle:${i * 137.5}deg;--ray:${13 + (i % 5) * 4}em;--wait:${(i % 4) * 38}ms;--spark:${['#fff7ba', '#71fff8', color, '#fff'][i % 4]}"></i>`,
    ).join('');
  if (swift || fishing.combo > 1) {
    const callout = document.createElement('span');
    callout.className = 'timingCall';
    callout.textContent =
      (swift ? '퍼펙트!' : '명중!') + (fishing.combo > 1 ? ' ×' + fishing.combo : '');
    field.append(callout);
    setTimeout(() => callout.remove(), 890);
  }
  field.append(atom);
  field.animate(
    [
      { transform: 'translate(0)' },
      { transform: 'translate(-3px,3px)' },
      { transform: 'translate(4px,-2px)' },
      { transform: 'translate(-2px,1px)' },
      { transform: 'none' },
    ],
    { duration: 210, easing: 'steps(7,end)' },
  );
  if (!final) {
    // Keep the glyph anchored until the beam has finished striking it.
    field
      .querySelector('.pixelSun')
      .animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(.91) rotate(3deg)' },
          { transform: 'scale(1.1) rotate(-3deg)' },
          { transform: 'scale(1)' },
        ],
        { delay: 340, duration: 320 },
      );
  }
  setTimeout(() => atom.remove(), 980);
}
function centerLake() {
  const sky = $('#sky');
  if (!sky) return;
  sky.scrollIntoView({ block: 'center', behavior: 'instant' });
  const line = $('.lineGame.long');
  const focus = line?.querySelector('strong');
  if (focus)
    line.scrollTop = Math.max(0, focus.offsetTop - (line.clientHeight - focus.offsetHeight) / 2);
}

function skyCard(id, mode) {
  return artFace(id, stats(id).level, fishingModes[mode].title);
}
function orbitBits() {
  if (!fishing.mode) return '';
  return (
    '<span class="stardust" aria-hidden="true">' +
    Array.from(
      { length: fishing.mode === 2 ? 8 : 4 },
      (_, i) => '<i style="--a:' + i * 45 * (3 - fishing.mode) + 'deg;--delay:-' + i * 0.3 + 's"></i>',
    ).join('') +
    '</span>'
  );
}
function lensRig() {
  const sparks = Array.from(
    { length: 10 },
    (_, i) =>
      `<b style="--start:${(i % 5) * 67}ms;--lane:${(i % 2 === 0 ? 1 : -1) * (38 + ((i * 13) % 27))}%;--glow:${['#fffbc6', '#8effff', '#ffa1f6'][i % 3]}"></b>`,
  ).join('');
  return `<div class="projector" aria-hidden="true"><div class="glass"><i></i></div>
    <div class="ray"><i class="spectrum"></i><i class="glints"></i><i class="wavefront"></i><i class="prismFlash"></i>${sparks}</div></div>`;
}
function pointAt(el) {
  const b = el.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
}
// Each portrait holds its letter at a different point. Resolve both anchors
// in screen coordinates, including SVG scaling and landscape cropping.
function focusBeam(field) {
  const lens = field.querySelector('.projector');
  const targets = field.querySelectorAll('.pixelSun .glyphPoint');
  if (!lens || !targets.length) return;
  const [x, y] = pointAt(lens), rays=lens.querySelectorAll('.ray');
  targets.forEach((target,i)=>{
    const [u,v]=pointAt(target);
    const ray=rays[i] || lens.appendChild(rays[0].cloneNode(true));
    const map=i===0 ? field.style : ray.style;
    map.setProperty('--length', Math.hypot(u - x, v - y) + 'px');
    map.setProperty('--angle', Math.atan2(v - y, u - x) + 'rad');
    map.setProperty('--dx', u - x + 'px');
    map.setProperty('--dy', v - y + 'px');
  });
}
function charge(field, hits, swift) {
  const stars = field.querySelectorAll('.pixelSun .spirit');
  const final = hits === rule().goal;
  const amount = (hits / rule().goal) * 100;
  const animate = motionOn();
  field.classList.remove('onTarget');
  field.classList.add('firing');
  focusBeam(field);
  function strike() {
    if (!field.isConnected) return;
    stars.forEach(star=>star.style.setProperty('--fill', amount + '%'));
    if (final) {
      field.classList.add('saturated');
      const label = field.querySelector('.finalName');
      if (label) label.innerHTML = px.receipts?.length>1 ? word(keys.get(getAward()[2])) : titleFor(getAward()[0]);
    }
    impact(final, swift);
  }
  // Land at the leading edge of the rainbow. Leave the final beam in
  // place until the star has been drawn down to its card.
  setTimeout(strike, animate ? 335 : 0);
  if (!final) setTimeout(() => field.classList.remove('firing'), animate ? 1000 : 380);
}
function landStar() {
  const id = getAward()[0],
    sky = $('#sky');
  const pack = sky.querySelector('.pack');
  setTimeout(
    () => {
      if (sky.isConnected) pack.classList.add('receiving');
    },
    motionOn() ? 2530 : 40,
  );
  sky.inert = true;
  sky.classList.add('sealing');
  const box = $('.fishing');
  box.innerHTML = `<div class="skillText" role="status"><b>${perfectCatch() ? '올 퍼펙트!' : '빛이 가득 찼어!'}</b><span class="finalName">✦</span></div>`;
  const active = () =>
    sky.isConnected && px.stage === 'caught' && step === 4 && profile.paid && !profile.blocked;
  const finish = () => {
    if (!active()) return;
    globalThis.CatchChallenge?.afterLanding();
    render();
    centerLake();
    if (px.stage === 'caught' && motionOn()) $('#sky').insertAdjacentHTML('beforeend', pulse());
  };
  if (!motionOn()) return setTimeout(finish, 400);
  const target = sky.querySelector('.pixelSun');
  const [x, y] = pointAt(target),
    [lx, ly] = pointAt($('.projector')),
    [bx, by] = pointAt($('.pack'));
  const dx = (lx - x) * 0.39,
    dy = (ly - y) * 0.39;
  // The star comes down the beam, turns edge-on and unfolds into a card.
  target.animate(
    [
      { transform: 'scale(1)' },
      { offset: 0.52, transform: `translate(${dx * 0.62}px,${dy * 0.62}px) rotate(7deg) scale(.85)` },
      { transform: `translate(${dx}px,${dy}px) rotateY(90deg) scale(.75)` },
    ],
    { delay: 1070, duration: 610, easing: 'ease-in-out', fill: 'forwards' },
  );
  sky.querySelectorAll('.ray').forEach(ray=>ray.animate(
    [
      { scale: '1 1', opacity: 1 },
      { scale: '.61 1.5', opacity: 1 },
      { scale: '.6 0', opacity: 0 },
    ],
    { delay: 1070, duration: 740, fill: 'forwards' },
  ));
  const won=px.receipts?.map(r=>r.id)??[id];
  const width=sky.getBoundingClientRect().width;
  won.forEach((root,i)=>{
    const phase=i-(won.length-1)/2;
    const spread=phase*width*(width>sky.clientHeight ? .22 : .58)/won.length;
    const tilt=phase*10,zoom=won.length===1?1:Math.min(.86,2/won.length);
    const card = document.createElement('div');
    card.className = 'risingCard';
    card.innerHTML = skyCard(root, fishing.mode);
    sky.append(card);
    const move = (x, y, twist, scale, angle = 0) =>
      `translate(${x}px,${y}px) rotate(${twist}deg) rotateY(${angle}deg) scale(${scale})`;
    const poses = [
      { transform: move(dx, dy, -7, 0.68, -90), opacity: 0 },
      { offset: 0.06, transform: move(dx, dy, -6, 0.72, -67), opacity: 1 },
      { offset: 0.28, transform: move(dx * 0.64+spread, dy * 0.64, tilt+3, zoom*1.06) },
      { offset: 0.59, transform: move(dx * 0.64+spread, dy * 0.62, tilt-3, zoom) },
      { offset: 0.78, transform: move((bx - x) * 0.4, (by - y) * 0.65, -22, 0.65) },
      { offset: 0.945, transform: move(bx - x, by - y, 10, 0.18), opacity: 1 },
      { transform: move(bx - x, by - y, 0, 0.04), opacity: 0 },
    ];
    card.animate(poses, { delay: 1650 + i*26, duration: 1550, easing: 'ease-in-out', fill: 'both' });
  });
  setTimeout(() => {
    if (active()) {
      $('.skillText b').textContent = '카드 완성!';
      chime('hit');
    }
  }, 1780);
  setTimeout(() => {
    if (!active()) return;
    pack.querySelector('b').textContent = bag.size;
    pack.classList.remove('receiving');
    pack.classList.add('stowed');
    $('.skillText b').textContent = `가방에 쏙! 성장 +${rule().bonus + Number(px.earned.bonus) + px.earned.extra}`;
    chime('bag');
    vibrate(22);
  }, 3100);
  setTimeout(finish, 3570);
}

// Index a scene by the written word, characters, and the syllable being explored.
// 평화 and 화음 share a collectible, while 수상 has two different readings.
const tales = [
  [
    '평화:平和',
    1,
    'peace',
    '교실에서 봄이와 하루가 웃으며 새끼손가락을 거는 모습',
    '두 친구가 화해하니 교실이 평화로워졌어.',
  ],
  [
    '화음:和音',
    0,
    'harmony',
    '봄이와 하루의 노래가 어우러지는 모습',
    '두 친구가 함께 노래하니 고운 화음이 들려.',
    '소리가 잘 어울려.',
  ],
  [
    '변화:變化',
    1,
    'change',
    '나뭇가지에 애벌레, 번데기, 나비가 차례로 보이는 모습',
    '애벌레가 나비가 되다니, 정말 멋진 변화야!',
  ],
  [
    '수집:收集',
    0,
    'collection',
    '하루가 반짝이는 구슬을 나무 상자에 모으는 모습',
    '하루는 반짝이는 구슬을 하나씩 수집했어.',
  ],
  [
    '수비:守備',
    0,
    'defense',
    '봄이가 골대 앞에서 공을 잡는 모습',
    '봄이가 수비를 잘해서 공이 골대 안으로 못 들어갔어.',
    '들어오지 못하게 막아.',
  ],
  ['수상:水上', 0, 'ski', '호수 위에서 수상 스키를 타는 봄이', '봄이가 호수에서 수상 스키를 탔어.'],
  ['수상:受賞', 0, 'award', '봄이가 그림 대회에서 상을 받는 모습', '봄이가 그림 대회에서 수상했어.'],
  ['수상:水上', 1, 'ski', '봄이가 물 위를 미끄러지듯 달리는 모습', '봄이가 호수에서 수상 스키를 탔어.'],
  [
    '수상:受賞',
    1,
    'award',
    '봄이가 그린 그림 옆에서 반짝이는 상을 받는 모습',
    '봄이가 그림 대회에서 수상했어.',
  ],
  [
    '수온:水溫',
    0,
    'temperature',
    '봄이가 시냇물에 손을 담그고 온도계를 보는 모습',
    '수온이 낮아서 손끝이 차가워.',
  ],
  [
    '수영:水泳',
    1,
    'swim',
    '하루가 물속에서 팔을 저으며 앞으로 나아가는 모습',
    '하루가 수영을 하며 물살을 갈랐어.',
  ],
  [
    '수건:手巾',
    0,
    'towel',
    '하루가 물에 젖은 손을 노란 수건으로 닦는 모습',
    '하루가 손을 씻고 수건으로 닦았어.',
  ],
  ['수학:數學', 0, 7, '봄이가 주판알을 하나씩 세는 모습', '수학 시간에 주판알을 하나씩 셌어.'],
  ['수송:輸送', 0, 5, '기차가 짐을 싣고 다리를 건너는 모습', '기차가 짐을 멀리 수송해.'],
  ['수리:修理', 0, 31, '봄이가 톱니바퀴를 고치는 모습', '시계를 수리했더니 다시 째깍째깍!'],
  ['수사:搜査', 0, 40, '하루가 돋보기로 발자국을 살피는 모습', '하루가 발자국을 따라 수사에 나섰어.'],
  ['가로수:街路樹', 2, 46, '하루가 어린 나무에 물을 주는 모습', '길가에 심은 가로수에 물을 줬어.'],
  ['수중:水中', 1, 34, '물속에서 가오리와 헤엄치는 하루', '수중 탐험을 떠난 하루가 가오리를 만났어!'],
  [
    '수업:授業',
    0,
    'read',
    '봄이와 하루, 반디가 함께 그림책을 읽는 모습',
    '오늘은 수업 시간에 그림책을 읽었어.',
  ],
  [
    '수도:首都',
    0,
    'capital',
    '하루가 한강과 서울의 남산 타워를 바라보는 모습',
    '우리나라의 수도는 서울이야.',
  ],
].map(([key, at, art, alt, line, brief]) => {
  const [word, roots] = key.split(':');
  return { key, at, word, roots, id: word[at] + roots[at], art, alt, line, brief };
});

const fallbackCases = {
  화火: ['화재', '화재가 나서 소방관이 불을 껐어.'],
  화花: ['화분', '화분에 예쁜 꽃이 피었어.'],
  화話: ['대화', '봄이와 반디가 서로 웃으며 대화를 나눠.'],
  교橋: ['교량', '강 위에 놓인 교량을 건넜어.'],
  각脚: ['각력', '다리 힘이 센 하루는 각력이 좋아서 높이 뛰어.'],
  수睡: ['수면', '잠을 자는 시간을 수면 시간이라고 해.'],
  월月: ['만월', '보름밤에 둥근 만월이 떴어.'],
  우雨: ['우산', '비가 와서 빨간 우산을 폈어.'],
  설雪: ['설경', '눈이 소복이 쌓인 설경이 참 예뻐.'],
  조鳥: ['조류', '앵무새도 참새도 새라서 조류라고 해.'],
  중重: ['중량', '이 바위는 중량이 많이 나가서 혼자 못 들어.'],
  공空: ['공병', '다 마시고 남은 빈 병을 공병이라고 해.'],
  화畵: ['회화', '회화 시간에 봄이가 무지개를 그렸어.'],
  화畫: ['묵화', '하루가 까만 먹으로 나무를 그린 묵화를 봤어.'],
  충衝: ['충돌', '장난감 자동차 두 대가 쿵 하고 충돌했어.'],
  실失: ['실패', '첫 도전은 실패로 끝났지만 다시 해 봤어.'],
  패敗: ['실패', '첫 도전은 실패로 끝났지만 다시 해 봤어.'],
};

function scenePath(art) {
  return typeof art === 'number' ? `assets/growth/${art}.webp` : `assets/picturebook/${art}.webp`;
}

// The trial switch selects a visual family, never a card level.
// All families meet as the same junior star before diverging in rare fights.
const lightPortraits = [
  [378, 390, 191, 285],
  [398, 400, 200, 293],
  [442, 410, 221, 300],
  [398, 392, 200, 286],
  [442, 392, 221, 286],
  [398, 412, 200, 291],
  [442, 434, 221, 295],
];
let lightTrial = 0,
  textureIndex = 0;
function guardian(id, percent, kind = fishing.mode) {
  const file = kind ? lightTrial * 2 + kind : 0;
  const [width, height, x, y] = lightPortraits[file];
  const name = 'guardian' + ++textureIndex;
  const channel = (t) => [0.16 * t, 0.91 * t, 1 - t, 0, 0].join(' ');
  const rgb = toneOf(id)
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16) / 255);
  const filter = (suffix, channels) =>
    `<filter id="${name + suffix}" color-interpolation-filters="sRGB"><feColorMatrix values="${channels.map(channel).join(' ')} 0 0 0 1 0"/></filter>`;
  const change =
    id[0] === '수'
      ? ''
      : `<rect x="${x - 27}" y="${y - 30}" width="54" height="60" rx="5" fill="url(#${name}gold)"/>
  <text x="${x}" y="${y + 17}" text-anchor="middle" font-size="56" font-weight="1000" fill="#130839" stroke="#130839" stroke-width="2">${id[0]}</text>`;
  return `<span class="guardian spirit beast${kind}" style="--fill:${percent}%;aspect-ratio:${width}/${height}">
 <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${['기본 별', '성장기 별', '성체 별'][kind]} · ${id[0]}">
 <defs>
 <linearGradient id="${name}gold" x2="0" y2="1"><stop stop-color="#ffea23"/><stop offset="1" stop-color="#ffbf00"/></linearGradient>
 <clipPath id="${name}gem"><path transform="translate(${x} ${y})" d="M-58 -11 Q-35 -8 -34 -34 L-22 -35 Q-5 -63 0 -55 Q6 -62 24 -36 L35 -34 Q35 -8 58 -11 L41 10 L42 45 Q39 56 26 52 L0 43 L-26 52 Q-41 57 -43 42 L-41 10Z"/></clipPath>
 <clipPath id="${name}fill"><rect class="lightFront" x="${x - 64}" y="${y - 60}" width="128" height="120"/></clipPath>
 ${filter('pale', [1, 1, 1])}${filter('dye', rgb)}
 <image id="${name}portrait" href="assets/forms/${file}.webp" x="0" y="0" width="${width}" height="${height}"/>
 </defs>
 <use href="#${name}portrait"/>
 <circle class="glyphPoint" cx="${x}" cy="${y}" r="1" fill="none"/>
 <g clip-path="url(#${name}gem)">
 <use href="#${name}portrait" filter="url(#${name}pale)"/>
 <g clip-path="url(#${name}fill)"><use href="#${name}portrait" filter="url(#${name}dye)"/></g>
 </g>
 ${change ? `<g filter="url(#${name}pale)">${change}</g><g clip-path="url(#${name}fill)"><g filter="url(#${name}dye)">${change}</g></g>` : ''}
 </svg>
 </span>`;
}

// Each choice carries its own dictionary key. A repeated Korean gloss (재화, 달)
// must not silently take another root's explanation.
const extraChoices = {
  물: '수水',
  하늘: '천天',
  불: '화火',
  별: '성星',
  땅: '지地',
  바람: '풍風',
  길: '로路',
  꽃: '화花',
  아래: '하下',
  밖: '외外',
  손: '수手',
  나무: '수樹',
  셈: '수數',
  여럿: '중衆',
  헤엄치다: '영泳',
  달리다: '주走',
  받다: '수受',
  빛나다: '휘輝',
  그림자: '영影',
  생각: '상想',
  무겁다: '중重',
  가볍다: '경輕',
};
function describeChoice(text) {
  const [id, , , , , , answers, , correct] = getAward();
  const isTarget = answers[correct] === text;
  const key = isTarget
    ? id
    : catalog.get(id[0]).find((k) => !needsReview.has(k) && D.symbols[k][0] === text) ||
      extraChoices[text];
  if (!key || !easy[key]) throw new Error('Missing clue for ' + text);
  const gloss = D.symbols[key][0];
  const title = key[0] === id[0] && text === gloss ? titleFor(key) : esc(text);
  return { key, title, meaning: easy[key] };
}
function openClues() {
  const lines = fishing.options
    .map((text) => {
      const { title, meaning } = describeChoice(text);
      return '<li><b>' + title + '</b><span>' + esc(meaning) + '</span></li>';
    })
    .join('');
  showModal(
    '무슨 뜻일까?',
    '<ul class="meaningList">' +
      lines +
      '</ul><p class="stopped">시간은 잠깐 멈췄어. 천천히 읽어 봐.</p><button class="primary" data-act="close">다 읽었어</button>',
  );
}

// One entry for each sound + root. Keep local progress independent of
// the printed context, of reward weights and of the approved colour index.
const catalog = new Map();
let localBookKey = 'prism-stars-v1';
const playableIds = [];
for (const [id, [, , , key]] of Object.entries(D.symbols)) {
  if (!catalog.has(id[0])) catalog.set(id[0], []);
  catalog.get(id[0]).push(id);
  if (key) playableIds.push(id);
}
function readBag(storage = globalThis.HunterGate?.dataStore()) {
  let records;
  try {
    records=storage ? JSON.parse(storage.getItem('hunt.review.1.'+localBookKey)||'{}') : get(localBookKey,{});
  } catch {records={}}
  return new Map(
    Object.entries(records || {}).filter(
      ([id, v]) =>
        D.symbols[id]?.[3] &&
        v &&
        Array.isArray(v.counts) &&
        v.counts.length === 3 &&
        v.counts.every((n) => Number.isSafeInteger(n) && n >= 0) &&
        v.counts.some(Boolean) &&
        fishingModes[v.last],
    ),
  );
}
const bag = globalThis.bichumGame ? new Map() : readBag();
function rhythmBonus(id) {
  const gate = globalThis.HunterGate;
  const key = 'beats-gift-' + (gate?.suffix() ?? '') + id;
  let value;
  try { value=gate?Number(gate.dataStore().getItem('hunt.review.1.'+key)):get(key,0) } catch {return 0}
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}
function linksFor(id) {
  const saved=bag.get(id)?.links;
  return Array.isArray(saved)?[...new Set(saved.filter(k=>typeof k==='string' && k.length<=60))]:[];
}
function stats(id) {
  const { counts, last } = bag.get(id) ?? { counts: [0, 0, 0], last: 0 };
  const count = counts.reduce((a, n) => a + n, 0);
  const score = bag.get(id)?.perfect;
  const perfect = Number.isSafeInteger(score) && score > 0 ? Math.min(score, count) : 0;
  const rhythm = count ? rhythmBonus(id) : 0;
  const linkBonus = Math.max(0,linksFor(id).length-1)*2;
  const points = linkBonus + rhythm + perfect + counts.reduce((a, n, i) => a + n * fishingModes[i].bonus, 0);
  const level = starsAt(points);
  return { count, linkBonus, points, level, last, counts, perfect, rhythm, next: milestones[level] };
}
function gain(id, mode, bonus = false, key = null) {
  const links=linksFor(id);
  const r=keys.get(key);
  const fresh=!!r && (r.w.length>1 || globalThis.StarMap?.isSample(id,key)) && [...r.w].some((ch,i)=>ch+r.h[i]===id) && !links.includes(key);
  if(fresh)links.push(key);
  const before = stats(id);
  const counts = before.counts.slice();
  counts[mode]++;
  bag.delete(id);
  bag.set(id, { counts, links, last: mode, perfect: before.perfect + Number(bonus) });
  const now = stats(id);
  return { ...now, fresh, extra:now.linkBonus-before.linkBonus, bonus, first: !before.count, raised: before.count > 0 && now.level > before.level };
}
function saveCatch(id) {
  // Commit only the letter whose game was completed, before its animation.
  px.earned = {id, ...gain(id, fishing.mode, perfectCatch(), getAward()[2])};
  px.receipts = [px.earned];
  try {
    (globalThis.HunterGate?.dataStore() ?? localStorage).setItem('hunt.review.1.' + localBookKey, JSON.stringify(Object.fromEntries(bag)));
  } catch {
    say('이 기기에 저장할 수 없어. 이번 화면에서만 모을 수 있어.');
  }
}
const toneOf = (id) => D.palette[D.symbols[id][1] - 1];
const numberOf = (id) => D.symbols[id][2];
const toneLabel = (id) => colors[D.symbols[id][1] - 1] + ' ' + numberOf(id);
const titleFor = (id) =>
  esc(D.symbols[id][0]) + ' <strong style="color:' + toneOf(id) + '">' + id[0] + '</strong>';
const growthMeter = (value, total) =>
  `<span class="growTrack"><i style="width:${100 * Math.min(1, value / total)}%"></i></span>`;
function growthPanel(id) {
  const { count, points, level, next } = stats(id);
  return `<div class="growth">
 <div><b>★ ${level}성</b><span>포획 ${nf(count)}회</span><strong>성장 ${nf(points)}${next ? ' / ' + next : ''}</strong></div>
 ${growthMeter(points, next || 50)}<small>${next ? `${level + 1}성까지 성장 점수 ${next - points}점` : '3성 완성!'}</small></div>`;
}
function shelf() {
  const sound = getAward()[0][0],
    ids = catalog.get(sound);
  return `<section class="panel stash prismShelf">
 <div class="heading"><h3>${fieldKit('journal')} 별 도감</h3><button class="textbtn" data-pixel="bag">모두 보기 →</button></div>
 <div class="shelfCount"><b>${nf(bag.size)}</b> / ${nf(playableIds.length)} <span>‘${sound}’ ${ids.filter((i) => bag.has(i)).length}/${ids.filter((i) => D.symbols[i][3]).length}</span></div>
 ${growthMeter(bag.size, playableIds.length)}
 <div class="miniShelf">${ids
   .filter((i) => D.symbols[i][3])
   .slice(0, 10)
   .map((id) => slotFor(id, true))
   .join('')}</div>
 <p>빈칸을 눌러 그 뜻을 가진 낱말을 찾아봐.</p>
 </section>`;
}
function mysteryStar() {
  return '<span class="mysteryStar" aria-hidden="true"><i>?</i></span>';
}
function slotFor(id, small = false) {
  const got = bag.has(id);
  const [hun, grade, n, key] = D.symbols[id];
  const label = got ? hun + ' ' + id[0] : key ? (globalThis.HunterGate?.roster[id][1] ?? key.split(':')[0]) : '준비 중';
  const { level, points } = stats(id);
  const icon = got ? picture(id, level) : mysteryStar();
  const details = got
    ? `<span class="slotLabel">${titleFor(id)}</span><small><b>★ ${level}성</b> · ${nf(points)}점</small>`
    : `<span class="slotLabel">${esc(label)}</span><small>${globalThis.HunterGate && !globalThis.HunterGate.can(id) ? rank(globalThis.HunterGate.need(id)) + ' 🔒' : key ? '찾으러 가기' : '낱말 대기'}</small>`;
  return `<button class="starSlot ${got ? 'owned' : ''} ${small ? 'tiny' : ''}" data-pixel="slot" data-value="${id}" style="--tone:${toneOf(id)}" aria-label="${esc(label)} · ${toneLabel(id)}${got ? ' · ' + level + '성 · ' + nf(points) + '점' : ''}" ${key ? '' : 'disabled'}>
    <span class="slotScene">${icon}</span>
    <span class="no">${grade === 10 ? '금 ' : ''}${n}</span>
    ${small ? '' : details}</button>`;
}
const book = { ch: '수', tab: 'sound', page: 0 };
function openPack() {
  book.ch = getAward()[0][0];
  book.tab = 'sound';
  book.page = 0;
  drawBook();
}
function drawBook() {
  const ids = catalog.get(book.ch);
  const here = ids.filter((id) => !!D.symbols[id][3]);
  const got = here.filter((id) => bag.has(id)).length;
  const pool =
    book.tab === 'bag'
      ? [...bag.keys()].reverse()
      : book.tab === 'empty'
        ? here.filter((id) => !bag.has(id))
        : ids;
  const offset = book.page * 24;
  const allSounds = [...catalog.keys()];
  const position = allSounds.indexOf(book.ch);
  const group = (id, label) =>
    `<button class="chip" aria-pressed="${book.tab === id}" data-pixel="tab" data-value="${id}">${id === 'bag' ? fieldKit('satchel') : id === 'sound' ? fieldKit('journal') : ''}${label}</button>`;
  const jump = (n) => allSounds[(position + n + allSounds.length) % allSounds.length];
  const count = pool.length;
  showModal(
    book.tab === 'bag' ? '내 가방' : '별 도감',
    `<div class="album">
 <div class="albumVista">
 ${fieldKit(book.tab === 'bag' ? (bag.size ? 'loaded' : 'satchel') : 'spread')}
 <div class="albumProgress">
 <strong>${book.tab === 'bag' ? '모은 카드' : '발견한 뜻별'}</strong>
 <div class="shelfCount"><b>${nf(bag.size)}</b> / ${nf(playableIds.length)}</div>
 ${growthMeter(bag.size, playableIds.length)}
 </div></div>
 ${globalThis.StarMap ? StarMap.entry():''}
 <div class="tabBar">${group('sound', '글자별') + group('empty', '빈칸') + group('bag', '내 가방')}</div>
 ${
   book.tab === 'bag'
     ? '<p>최근에 만난 순서야. 카드를 눌러 성장을 확인해 봐.</p>'
     : `<div class="bookNav"><button data-pixel="sound" data-value="${jump(-1)}">‹ ${jump(-1)}</button><b>${book.ch} <small>${got}/${here.length}</small></b><button data-pixel="sound" data-value="${jump(1)}">${jump(1)} ›</button></div>
 <form class="searchSound"><input id="findSound" autocomplete="off" placeholder="한 글자 찾기 · 수, 상, 중…" maxlength="4" aria-label="도감에서 한 글자 찾기"><button>찾기</button></form>
 <div class="legend">${D.palette.map((c, i) => `<i style="--color:${c}">${i + 1}</i>`).join('')}</div>
 <p>열 번째부터 금빛이야. 20점에 2성, 50점에 3성!</p>`
 }
 <div class="starGrid">${pool
   .slice(offset, offset + 24)
   .map((id) => slotFor(id))
   .join('')}</div>
 ${!pool.length ? `<p>${book.tab === 'bag' ? '첫 별을 만나면 여기에 카드가 생겨.' : !here.length ? '이 글자는 아직 낱말을 준비하고 있어.' : '이 글자의 별을 다 모았어!'}</p>` : ''}
 ${count > 24 ? `<div class="bookNav"><button data-pixel="leaf" data-value="-1" ${offset ? '' : 'disabled'}>‹ 이전</button>${book.page + 1} / ${Math.ceil(count / 24)}<button data-pixel="leaf" data-value="1" ${offset + 24 < count ? '' : 'disabled'}>다음 ›</button></div>` : ''}
 <p class="fine">${globalThis.HunterGate ? globalThis.HunterGate.temporary() ? '체험 중에 모은 별은 연습용이야.' : '선택한 우주에서 이 기기로 모은 별이야.' : '준비 중인 뜻은 완성률에 들어가지 않아. 이 브라우저의 체험 기록만 보여.'}</p></div>`,
  );
  const search = $('.searchSound');
  if (search)
    search.onsubmit = (e) => {
      e.preventDefault();
      const input = $('#findSound'),
        ch = input.value.trim();
      if (!catalog.has(ch)) {
        input.setCustomValidity('사전에 있는 한글 한 글자를 써 줘.');
        input.reportValidity();
        input.oninput = () => input.setCustomValidity('');
        return;
      }
      book.ch = ch;
      book.page = 0;
      drawBook();
    };
}
function albumExamples(id) {
  const examples = tales.filter((t) => t.id === id);
  if (!examples.length) return '';
  const scenes = examples
    .map(
      (t) =>
        `<figure><img loading="lazy" src="${scenePath(t.art)}" alt="${esc(t.alt)}"><figcaption>${esc(t.line).replace(t.word, word(keys.get(t.key)))}</figcaption></figure>`,
    )
    .join('');
  return `<details class="albumExamples"><summary>어떻게 쓸까?</summary>${scenes}</details>`;
}
function albumControl(act, value) {
  if (act === 'bag') {
    openPack();
    return true;
  }
  if (act === 'tab' || act === 'sound' || act === 'leaf') {
    if (act === 'tab') book.tab = value;
    if (act === 'sound') book.ch = value;
    book.page = act === 'leaf' ? Math.max(0, book.page + Number(value)) : 0;
    drawBook();
    return true;
  }
  if (act === 'form') {
    const el = $('#pop .forms button'),
      level = +value;
    if (el && level >= 1 && level <= stats(el.dataset.id).level) {
      $('#pop .albumPainting').innerHTML = artFace(el.dataset.id, level);
      $$('#pop .forms button').forEach((b) =>
        b.setAttribute('aria-pressed', String(+b.dataset.value === level)),
      );
    }
    return true;
  }
  if (act === 'slot') {
    const id = value;
    const target = D.symbols[id]?.[3];
    if (!target) return true;
    const won = bag.has(id);
    showModal(
      won ? '내 별 카드' : '아직 만나지 못한 별',
      `<div class="specimen">
   ${
     won
       ? `<div class="albumPainting ${linksFor(id).length>=5?"linked":""}">${artFace(id, stats(id).level)}</div>
   <div class="forms">${milestones.map((n, i) => `<button data-pixel="form" data-id="${id}" data-value="${i + 1}" aria-pressed="${stats(id).level === i + 1}" ${stats(id).level < i + 1 ? 'disabled' : ''}>${i + 1}성${stats(id).level < i + 1 ? ' · ' + n + '점' : ''}</button>`).join('')}</div><small>${toneLabel(id)}</small>${growthPanel(id)}
   ${needsReview.has(id) ? '<small>원래 뜻 표기 검토 중</small>' : ''}
   <div class="catchTotals">${stats(id)
     .counts.map((n, i) => `<span>${fishingModes[i].title} ${n}회</span>`)
     .join('')}</div>
   ${stats(id).perfect || stats(id).rhythm ? `<small>보너스 포함 · 포획 +${stats(id).perfect}점　리듬 +${stats(id).rhythm}점</small>` : ''}
   ${globalThis.StarMap ? StarMap.card(id):''}
   ${albumExamples(id)}
   <details><summary>궁금하면 한자 보기</summary><b class="rootDetail">${id.slice(1)}</b></details>`
       : `<div class="missing" style="--tone:${toneOf(id)}">${mysteryStar()}</div><h2>‘${globalThis.HunterGate?.roster[id][1] ?? target.split(':')[0]}’에서 ‘${id[0]}’ 찾기</h2><p>${rhythmBonus(id) ? '첫 포획 때 리듬 보너스 +' + rhythmBonus(id) + '점!' : globalThis.CatchChallenge ? '별의 뜻을 보고 미니게임 한 판으로 잡아 봐.' : '문장을 보고 알맞은 뜻을 찾아봐.'}</p>`
   }
   <button class="primary" data-pixel="seek" data-value="${id}">${won ? '다시 만나기' : '이 별 만나기'} →</button>
   <button class="textbtn" data-pixel="backBook">도감으로 돌아가기</button></div>`,
    );
    return true;
  }
  if (act === 'backBook') {
    drawBook();
    return true;
  }
  return false;
}

// Three distinct illustrations per meaning, grouped in reading order.
const extraStories = { 화和: 'peace', 화化: 'change' };
const storyRows = [
  ['수水', '봄이', '수상', '잎 끝의 물방울', '파도를 타는 종이배', '잠에서 깨어난 수룡'],
  ['수輸', '하루', '수송', '첫 배달', '은하 화물열차', '하늘을 나는 화물선'],
  ['수數', '봄이', '수학', '주판알 하나', '무지개 주판', '행성을 세는 밤'],
  ['수收', '하루', '수집', '초록 구슬 모으기', '별을 모으는 상자', '은하를 담은 보물'],
  ['수手', '봄이', '수건', '손바닥을 활짝', '빛나는 손바닥', '사자와 하이파이브'],
  ['수首', '하루', '수도', '나만의 종이 왕관', '왕관을 쓴 하루', '태양의 왕'],
  ['수受', '봄이', '수상', '반디의 선물', '두 손 가득 선물', '하늘에서 온 선물'],
  ['상賞', '하루', '수상', '첫 메달', '별빛 우승컵', '날개가 펼쳐진 우승컵'],
  ['수授', '봄이', '수업', '반디에게 준 열쇠', '마법사의 열쇠', '빛의 문을 여는 열쇠'],
  ['중中', '하루', '수중', '동그라미 한가운데', '정중앙에 명중', '빛을 가르는 화살'],
  ['수修', '봄이', '수리', '톱니바퀴 고치기', '별시계 수리공', '거인의 심장을 고쳐라'],
  ['영泳', '하루', '수영', '빛나는 바닷속', '돌고래와 나란히', '고래와 바다 끝까지'],
  ['상上', '봄이', '수상', '머리 위 사과', '구름 위로 한 걸음', '세상에서 가장 높은 곳'],
  ['수搜', '하루', '수사', '숲속의 발자국', '발자국을 따라 달려', '별빛 여우를 찾았다'],
  ['수守', '봄이', '수비', '반디를 지켜라', '황금빛 수호 방패', '왕국을 지키는 방패'],
  ['수樹', '하루', '가로수', '작은 별나무', '별이 자라는 나무', '하늘을 품은 나무'],
  ['화和', '봄이', '평화', '새끼손가락 약속', '꽃밭의 두 목소리', '하늘에 울리는 화음'],
  ['화化', '하루', '변화', '잎사귀 위 작은 친구', '번데기의 빛', '날개를 펴는 순간'],
];
const scenesByRoot = Object.fromEntries(storyRows.map(([id, , , ...titles]) => [id, titles]));
const deck = storyRows.flatMap(([id, hero, word]) =>
  [1, 2, 3].map((level) => [
    id,
    level,
    hero,
    id === '수水' ? ['수상', '수온', '수영'][level - 1] : id === '화和' && level > 1 ? '화음' : word,
  ]),
);
const artIndex = (id, stage) => deck.findIndex(([code, level]) => code === id && level === stage);
// Local word variety is an approximation of availability, not a population frequency.
function special(id) {
  const [, tone, , , count] = D.symbols[id];
  return tone === 10 || (count > 0 && count <= 10);
}
function picture(id, stage = 1) {
  const index = artIndex(id, stage);
  const story = extraStories[id];
  if (story)
    return `<span class="storyArt actionArt" style="background-image:url('assets/picturebook/${story}-${stage}.webp')"></span>`;
  if (index < 0) {
    return `<span class="storyArt actionArt meaningArt">${storyScene(id, stage, 'mini', special(id))}</span>`;
  }
  return `<span class="storyArt ${id === '수水' && stage > 1 ? 'waterTale' : 'actionArt'}" style="background-image:url('assets/growth/${index + 1}.webp')"></span>`;
}
function artFace(id, stage, rarity = '', showMeaning = typeof easy !== 'undefined') {
  const index = numberOf(id),
    tone = toneOf(id),
    art = picture(id, stage);
  const label =
    scenesByRoot[id]?.[stage - 1] ||
    scenesByRoot[id]?.[0] ||
    ['새로운 만남', '빛을 따라서', '별의 수호자'][stage - 1];
  const glyph = D.symbols[id][0];
  return `<span class="inkCard stage${stage - 1} ${special(id) ? 'special' : 'regular'} ${art ? 'hasPainting' : 'noPainting'}" style="--tone:${tone}">
 <span class="matte">${art}<span class="fadeInk"></span></span>
 <span class="rim"></span>
 <span class="filigree">${['nw', 'ne', 'sw', 'se'].map((pos) => '<i class="' + pos + '"></i>').join('')}</span>
 <span class="inkNumber">${index > 9 ? '금 ' : ''}${String(index).padStart(2, '0')}</span>
 <span class="inscription">
 <span class="rankGem"><i></i>${stage ? '★'.repeat(stage) : '✦'}<i></i></span>
 <span class="inkTitle" style="--inkSize:${Math.min(14, 73 / (glyph.length + 1.5))}cqw">${titleFor(id)}</span>
 <span style="--hintSize:${showMeaning && easy[id].length > 19 ? 6.6 : showMeaning && easy[id].length > 12 ? 7.8 : 8.6}cqw" class="inkName${showMeaning ? ' plainMeaning' : ''}">${esc(showMeaning ? easy[id] : label)}</span>
 </span><span class="lacquer"></span></span>`;
}

// A short, optional arcade round with the star just caught. The lake skin
// is cosmetic. These five passes never count towards the hunter's album.
let bestRun = Math.max(0, Math.min(5, Number(get('comets', 0)) || 0));
let skyLit = bestRun >= 3 && get('aurora', true);
const aurora = () => '<div class="curtain" aria-hidden="true"><i></i><i></i></div>';
function playComets(id) {
  if (!bag.has(id)) return;
  const moving = motionOn();
  showModal(
    '유성 낚시',
    `<div class="comets ${moving ? '' : 'quiet'}">
   <div class="resultsDots" aria-label="다섯 번의 기회">${'<i>★</i>'.repeat(5)}</div>
   <div class="arcade" aria-hidden="true">
   ${aurora()}<div class="sparkfield">${stars(50)}</div>
   <div class="orbitLine"></div><div class="aim"></div>
   <div class="meteor">${guardian(id, 100)}</div>
   <strong></strong></div>
   <div class="runInfo">
   <b class="hits" role="status">별이 렌즈에 들어오면 톡!</b>
   <p class="runTip">${bestRun >= 3 ? '최고 기록 ' + bestRun + ' / 5' : '5번 중 3번 잡으면 호수에 오로라가 떠!'}</p>
   <button class="pixelBtn playRun">시작하기　→</button>
   <button class="textbtn leaveRun" data-act="close">돌아가기</button></div>
 </div>`,
  );
  const area = $('.comets'),
    action = $('.playRun'),
    shot = $('.meteor'),
    status = $('.hits'),
    banner = $('.arcade strong');
  const dots = $$('.resultsDots i');
  let state = 'ready',
    attempt = 0,
    hits = 0,
    elapsed = 0,
    x = 0,
    prev = 0;
  const valid = () =>
    area.isConnected && $('#pop').open && !profile.blocked && profile.paid && step === 4;
  function finish() {
    state = 'over';
    const unlock = bestRun < 3 && hits >= 3;
    if (hits > bestRun) {
      bestRun = hits;
      if(globalThis.StarMap)StarMap.fish(bestRun);else store('comets', bestRun);
      if (unlock) {
        skyLit = true;
        if(globalThis.StarMap) StarMap.curtain(true);else store('aurora', true);
        $('#sky').insertAdjacentHTML('afterbegin', aurora());
        const toggle = $('[data-pixel="aurora"]');
        if (toggle) toggle.textContent = '오로라 끄기';
      }
    }
    if (hits >= 3) chime('win');
    status.textContent = hits === 5 ? '전부 잡았어!' : hits + '개 잡았어!';
    $('.runTip').textContent = unlock
      ? '오로라가 열렸어! 호수로 돌아가 봐.'
      : bestRun >= 3
        ? '최고 기록 ' + bestRun + ' / 5'
        : '3개를 잡으면 오로라가 열려!';
    action.textContent = '한 판 더';
    $('.leaveRun').textContent = '돌아가기';
    area.classList.toggle('bright', hits >= 3);
  }
  function judge(tap) {
    if (!valid() || state !== 'go') return;
    state = 'wait';
    // Judge the point that was displayed on the last frame, even on a slow phone.
    const d = Math.abs(x - 0.5),
      hit = tap && d <= 0.143;
    if (hit) {
      hits++;
      dots[attempt].classList.add('lit');
      vibrate(24);
      chime('bag');
    }
    banner.textContent = hit ? (d < 0.06 ? '한가운데!' : '잡았다!') : '슝~';
    area.classList.add(hit ? 'gotOne' : 'flewBy');
    status.textContent = hits + '개 잡았어!';
    attempt++;
    setTimeout(() => {
      if (!valid()) return;
      area.classList.remove('gotOne', 'flewBy', 'inRange');
      if (attempt === 5) return finish();
      launch();
    }, 650);
  }
  function fly(now) {
    if (!valid() || state !== 'go') return;
    // Time is frozen if a frame is dropped or the tab goes into the background.
    if (prev && !document.hidden) elapsed += Math.min(50, now - prev);
    prev = now;
    const t = elapsed / [2350, 2000, 1790, 2180, 1610][attempt];
    const value = moving ? t : Math.floor(t * 12) / 12;
    x = attempt % 2 ? 1.1 - value * 1.2 : value * 1.2 - 0.1;
    shot.style.left = x * 100 + '%';
    area.classList.toggle('inRange', Math.abs(x - 0.5) <= 0.143);
    if (t >= 1) return judge(false);
    requestAnimationFrame(fly);
  }
  function launch() {
    state = 'go';
    elapsed = prev = 0;
    banner.textContent = '';
    dots[attempt].classList.add('tried');
    shot.style.setProperty('--face', attempt % 2 ? -1 : 1);
    action.textContent = '낚아채기!';
    chime('cast');
    requestAnimationFrame(fly);
  }
  function tap() {
    if (!valid()) return;
    if (state === 'over') return playComets(id);
    if (state === 'ready') return launch();
    judge(true);
  }
  action.onclick = tap;
  $('.arcade').onclick = tap;
  action.focus({ preventScroll: true });
}

const demoMembers = ['노을구름', '별토끼', '은하수', '파란바다'];
const defaultProfile = { name: '별빛하루', paid: true, blocked: false, banned: [] };
let profile = get('member', defaultProfile);
const nameIssue = (n) =>
  nicknameIssue(n, profile.banned) ||
  (demoMembers.includes(n) ? '이미 누군가 쓰고 있는 닉네임이에요.' : '');
function saveMember() {
  store('member', profile);
}
function profileDialog() {
  showModal(
    '내 헌터 정보',
    `<form id="memberForm">
 <label class="fieldname" for="nick">공개 닉네임</label><input id="nick" value="${esc(profile.name)}" placeholder="한글 2~10자" autocomplete="off" autocapitalize="off">
 <p class="err" id="nickIssue" role="status"></p>
 <p>랭킹에는 닉네임만 보여요. 실명과 학교 이름은 피하고, 한글 2~10자로 지어 주세요.</p>
 <label class="fieldname" for="membertype">이용권 체험</label>
 <select id="membertype"><option value="paid" ${profile.paid ? 'selected' : ''}>비춤 어휘 유료회원</option><option value="free" ${!profile.paid ? 'selected' : ''}>무료 학습자</option></select>
 <p>비회원도 어휘 99일 차까지 무료예요. 렌즈는 첫 사용부터 유료회원 전용이에요.</p><button type="submit" class="primary">적용하기</button></form>
 <button data-act="leaderboard" class="textbtn">도감 랭킹 미리보기 →</button>`,
  );
  bindNickname($('#memberForm'), false);
}
function bindNickname(form, forced) {
  const input = form.querySelector('input'),
    msg = form.querySelector('.err');
  input.addEventListener('input', (e) => {
    if (!e.isComposing) msg.textContent = nameIssue(input.value);
  });
  input.addEventListener('compositionend', () => (msg.textContent = nameIssue(input.value)));
  form.onsubmit = (e) => {
    e.preventDefault();
    const latest = get('member', profile);
    if (latest.blocked && !forced) {
      profile = latest;
      blockWarning();
      return;
    }
    const n = input.value;
    profile = latest;
    const why = nameIssue(n);
    if (why) {
      msg.textContent = why;
      input.focus();
      return;
    }
    profile.name = n;
    profile.blocked = false;
    if (!forced) profile.paid = $('#membertype').value === 'paid';
    if (!profile.paid) {
      tier = Math.min(7, tier);
      progress = Math.min(progress, 99);
      licenses.clear();
    }
    saveMember();
    $('#block').close();
    $('#pop').close();
    resetGame();
    render();
    say(forced ? '닉네임을 바꿨어요. 다시 활동할 수 있어요.' : '변경했어요.');
  };
}
function masterDialog() {
  showModal(
    '마스터 체험',
    `<p>이 브라우저의 가상 회원으로 닉네임 경고를 시험해 보세요. 실제 회원에게 전달되지 않아요.</p>
 <div class="memberRow"><b>${esc(profile.name)}</b><span>체험 계정</span></div>
 <label class="fieldname" for="reason">변경 요청 사유</label><select id="reason"><option>다른 사람을 불편하게 할 수 있는 표현</option><option>개인 정보 노출 우려</option><option>운영자 사칭 우려</option></select>
 <p>경고하면 랭킹에서 즉시 숨기고, 다른 닉네임으로 변경할 때까지 활동을 제한해요.</p>
 <button class="primary warn" data-act="warn">체험 계정에 경고하기</button>`,
  );
}
function blockWarning() {
  cancelBite();
  closeHuntCamera();
  stopVideo();
  $('#pop').close();
  profile.blocked = true;
  photo = '';
  actor = 'haru';
  $('#app').replaceChildren();
  $('#me').textContent = '변경 필요';
  const b = $('#block');
  b.innerHTML = `<form id="changeName"><div class="bandicenter">${bandi}</div><h2 id="blockTitle">닉네임을 바꿔 주세요</h2><p>마스터가 닉네임 변경을 요청했어요.</p>
 <p class="reason">${esc(profile.reason)}</p><p>새 닉네임을 정하면 다시 활동할 수 있어요. 지금까지 모은 별은 그대로예요.</p><label class="fieldname" for="newName">새 닉네임</label><input id="newName" placeholder="한글 2~10자" autocomplete="off">
 <p class="err" role="status"></p><button class="primary" type="submit">새 닉네임으로 시작하기</button></form>`;
  if (!b.open) b.showModal();
  bindNickname($('#changeName'), true);
}
function leaderboard() {
  if (!profile.paid)
    return showModal(
      '도감 랭킹',
      '<p>렌즈와 도감 랭킹은 비춤 어휘 유료회원 전용이에요.</p><button class="primary" data-act="profile">체험 회원 바꾸기</button>',
    );
  const entries = demoMembers.map((name, i) => ({ name, count: [153, 128, 99, 47][i] }));
  if (!profile.blocked && profile.paid) entries.push({ name: profile.name, count: bag.size });
  showModal(
    '도감 랭킹',
    `<p>서로 다른 뜻별을 많이 모은 순서예요. 예시 기록이며 공개 프로필에는 닉네임만 나와요.</p>
 <div class="ranks">${entries
   .sort((a, b) => b.count - a.count)
   .map(
     (u, i) =>
       `<div class="memberRow ${u.name === profile.name ? 'mine' : ''}"><small>${i + 1}위</small><b>${esc(u.name)}</b><span>${u.count}개</span></div>`,
   )
   .join('')}</div>
 <button class="textbtn" data-act="profile">닉네임 설정　→</button>`,
  );
}
const description = () =>
  sections
    .slice(0, 3)
    .map((s, i) => s + ' ' + abc[choices[i]] + '안 · ' + plans[i][choices[i]])
    .join('\n');
function summary() {
  return `${guidance(3, '내가 고른 비춤 헌터', '선택은 이 기기에서만 기억해요. 비교할 부분을 누르면 해당 단계로 돌아가요.')}
 <div class="panel rowlinks"><button class="primary" data-step="4">도트 게임 체험하기 →</button><button class="minor" data-board="game">화풍 3안</button><button class="minor" data-board="license">첫 자격증 3안</button><button class="minor" data-board="prism">프리즘 3안</button><button class="minor" data-board="water">포획 카드 3안</button></div>
 <div class="summary panel"><div>${pass(choices[1])}</div><div>
 ${sections
   .slice(0, 3)
   .map(
     (s, i) =>
       `<button class="summaryline" data-step="${i}"><small>0${i + 1}　${s}</small><b>${abc[choices[i]]}안 · ${plans[i][choices[i]]}</b> ↗</button>`,
   )
   .join('')}
 <button class="primary" data-act="copy">선택한 세 안 복사</button></div></div>
 <div class="panel"><h3>출시 전 확인할 점</h3>
 <p>수업 목표 낱말 중 ${D.courseOnly}개는 수업 사전에는 있지만 현재 렌즈 사전에 같은 한글·한자 조합이 없어요. 먼저 실제 문장에서 쓰인 뜻을 확인한 뒤 렌즈에 추가해요.</p>
 <p>비회원도 어휘 99일 차까지 무료예요. 100일 차부터 이용권이 필요해요. 유료회원은 첫날부터 렌즈를 열 수 있어요. 게임에서 포획할 수 있는 낱말은 자격시험과 선택한 등급 규칙을 따라요.</p>
 <div class="rowlinks"><button data-act="leaderboard" class="minor">도감 랭킹</button><button data-act="manage" class="minor">마스터 체험</button><button data-act="csv" class="minor">낱말 검토표 받기</button><a class="minor" href="assets/haru.png" download="Bichum-Haru.png">남자 주인공 원화 ↓</a><a class="minor" href="Bichum-Hunter.zip" download>시안 묶음 받기 ↓</a></div></div>`;
}
function handle(e) {
  const btn = e.target.closest('button');
  if (!btn || profile.blocked) return;
  const d = btn.dataset;
  if (d.board) return board(d.board);
  if (d.pixel) return pixelEvent(d.pixel, d.value, e.detail ? btn.pressedAt : undefined);
  if (d.step !== undefined) return go(+d.step);
  if (d.option !== undefined) return pick(step, +d.option);
  if (d.person) {
    actor = d.person;
    if (arcade) {
      lakeHunter = d.person;
      store('lakeHunter', lakeHunter);
    }
    photo = '';
    render();
    return;
  }
  if (d.rank) {
    if (!profile.paid && +d.rank > 7) return say('100일 차부터는 어휘 이용권이 필요해요.');
    tier = +d.rank;
    licenses.clear();
    progress = D.days[tier - 1];
    render();
    return;
  }
  if (d.flip !== undefined) {
    const s = btn.classList.toggle('flipped');
    btn.setAttribute('aria-pressed', s);
    return;
  }
  if (d.word) {
    current = keys.get(d.word);
    $('#pop').close();
    $('#comparisons').innerHTML = gradeCards();
    return;
  }
  switch (d.act) {
    case 'profile':
      return profileDialog();
    case 'manage':
      return masterDialog();
    case 'warn':
      profile.blocked = true;
      profile.reason = $('#reason').value;
      profile.banned.push(profile.name);
      saveMember();
      return blockWarning();
    case 'leaderboard':
      return leaderboard();
    case 'snap':
      return cameraShot();
    case 'take': {
      const v = $('.camlive video');
      return capturePhoto(v, v.videoWidth, v.videoHeight, true);
    }
    case 'forget':
      photo = '';
      actor = 'haru';
      return render();
    case 'exam':
      return exam();
    case 'formula':
      return formula();
    case 'csv':
      return csv();
    case 'search': {
      showModal(
        '낱말 찾기',
        '<div class="query"><input type="search" id="q" placeholder="한글 또는 한자" aria-label="낱말 찾기" autocomplete="off"><select id="scope" aria-label="찾을 범위"><option value="all">전체</option><option value="class">수업 목표</option><option value="review">개별 검토</option><option value="gap">렌즈 보강</option></select></div><div id="hits"></div>',
      );
      $('#q').oninput = filterWords;
      $('#scope').onchange = filterWords;
      filterWords();
      $('#q').focus();
      return;
    }
    case 'close':
      return $('#pop').close();
    case 'sources':
      return showModal(
        '자료와 기준',
        `<p>비춤 표준 사전 1판의 십색 ${nf(D.syllables)}개 항목, 비춤 어휘 365일 수업, 교과 어휘 자료 및 한국어기초사전 2019년판의 학습 등급을 대조했어요.</p><p>수업에서 같은 뜻이 반복되면 한 번만 계산했어요. 사전의 한글과 한자 조합이 같으면 하나로 묶고 혼합 표기는 보류했어요. 적용 전 검토가 필요한 제안이에요.</p><div class="rowlinks"><button class="minor" data-act="formula">산정표</button><a href="NOTICE.txt" target="_blank" rel="noopener">출처 및 이용 조건 ↗</a><a href="Bichum-Hunter.zip" download>시안 묶음 받기 ↓</a></div>`,
      );
    case 'copy':
      return (
        navigator.clipboard
          ?.writeText(description())
          .then(() => say('선택한 세 안을 복사했어요.'))
          .catch(() => showModal('내 선택', '<pre>' + esc(description()) + '</pre>')) ??
        showModal('내 선택', '<pre>' + esc(description()) + '</pre>')
      );
    default:
      if (step === 2 && btn.closest('#app')) playAction(btn);
  }
}
function init() {
  const settings = new URLSearchParams(location.search);
  if (arcade) actor = lakeHunter;
  if (!arcade) {
    if (settings.has('monster') && monsterNames[+settings.get('monster')])
      monster = +settings.get('monster');
    spell = Math.max(0, abc.indexOf(settings.get('scene')));
    if (settings.get('view') === 'sheet') return showcase();
  } else {
    lightTrial = Math.max(0, abc.indexOf(settings.get('light')));
    const entry = Object.keys(folioRows)[Number(settings.get('page')) - 1];
    if (entry && D.symbols[entry][3]) chooseStar(entry);
    else selectEncounter(encounterForStory(settings) ?? sampleFor(0));
    if (settings.has('light')) fishing.mode = 2;
    window.addEventListener('resize', () => {
      const battle = $('.battle:not(.sealing)');
      if (battle) focusBeam(battle);
    });
  }
  if (!Array.isArray(choices) || choices.length !== 3 || choices.some((v) => ![0, 1, 2].includes(v)))
    choices = [2, 1, 0];
  $('#block').oncancel = (e) => e.preventDefault();
  $('#pop').addEventListener('close', () => {
    if (!$('#pop').open) {
      stopVideo();
      closeHuntCamera();
      $('#pop').replaceChildren();
    }
  });
  // Keep native click cancellation and keyboard support. On touch, use
  // the visible frame at contact rather than the later finger release.
  if (arcade)
    document.addEventListener('pointerdown', (e) => {
      const answer = e.target.closest('button[data-pixel="answer"]:enabled');
      if (answer && e.isPrimary && e.button === 0) answer.pressedAt = fishing.cursor;
    });
  document.addEventListener('click', handle);
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'tier') {
      tier = +t.value;
      licenses.clear();
      progress = D.days[tier - 1];
      render();
    }
    if (t.matches('.photoFile')) {
      const file = t.files[0];
      t.value = '';
      selectPhoto(file);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseBite();
    if (document.hidden && ($('.camlive') || $('#huntLens'))) {
      closeHuntCamera();
      stopVideo();
      $('#pop').close();
    }
  });
  window.addEventListener('pagehide', () => {
    stopVideo();
    pauseBite();
    closeHuntCamera();
  });
  function sync() {
    pauseBite();
    closeHuntCamera();
    $('#pop').close();
    profile = get('member', profile);
    if (profile.blocked) blockWarning();
    else {
      $('#block').close();
      resetGame();
      render();
    }
  }
  window.addEventListener('storage', (e) => {
    if (e.key === 'hunt.review.1.member') sync();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) sync();
  });
  const hash = () =>
    Math.max(0, ['#grades', '#license', '#hunt', '#review', '#play'].indexOf(location.hash));
  window.addEventListener('hashchange', () => {
    if (step !== hash()) go(hash());
  });
  matchMedia('(orientation: landscape)').addEventListener('change', () => {
    if (step === 4) {
      pauseBite();
      requestAnimationFrame(centerLake);
    }
  });
  step = hash();
  resetGame();
  if (profile.blocked) blockWarning();
  else {
    render();
    // Deep-link to the extra practice section, without changing the selected license.
    const practice = D.tiers.indexOf(settings.get('exam')) + 1;
    if (step === 1 && profile.paid && practice >= 8) colorExam(practice);
    if (!globalThis.bichumGame && step === 4 && profile.paid && settings.has('album')) {
      openPack();
      const entry = settings.get('root');
      if (arcade && playableIds.includes(entry)) {
        book.ch = entry[0];
        albumControl('slot', entry);
      }
    }
    if (!arcade && step === 4 && profile.paid && settings.has('scene')) pixelEvent('shoot');
  }
}

init();
