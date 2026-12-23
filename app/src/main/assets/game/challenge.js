// One draw per letter. Retrying, rotating or pausing preserves that draw.
window.CatchChallenge = (() => {
  const names = { beat: '리듬 맞히기', grid: '아홉 칸', match: '같은 소리' };
  let deck = [],
    mode,
    active;
  function roots() {
    const [id, , key] = getAward(),
      row = keys.get(key);
    if (!px.wordCatch || !row || row.w.length !== row.h.length) return [id];
    return [...new Set([...row.w].map((ch, i) => ch + row.h[i]))];
  }
  const members = () => roots().filter((id) => HunterGate.can(id));
  const repetitions = (rarity) => 5 + rarity;
  const target = (rarity) => repetitions(rarity) * (mode === 'match' ? 1 : 2);

  // Keep the word as context. Each unlocked position has its own draw,
  // difficulty, animation and save. A homophone can occur twice in a word.
  function prepare() {
    if (px.hunt) return;
    const item = getAward();
    const row = keys.get(item[2]);
    const positions = px.wordCatch && row && row.w.length === row.h.length
      ? [...row.w].map((ch, i) => ({id: ch + row.h[i], at: i}))
      : [{id: item[0], at: item[3]}];
    const queue = positions.filter(({id}) => HunterGate.can(id));
    if (!queue.length) queue.push({id: item[0], at: item[3]});
    px.hunt = { queue, done: [], owner: HunterGate.suffix() };
    focus();
  }

  function focus() {
    const {queue, done} = px.hunt;
    const next = queue[done.length];
    const [id, , key, at, before, after] = getAward();
    if (next.id !== id || next.at !== at) {
      px.live = fromWord(keys.get(key), next.at, before, after);
      fishing.mode = rarityFor(next.id);
    }
    if (done.length) {
      px.earned = null;
      px.receipts = null;
      px.manual = false;
    }
  }

  function afterLanding() {
    const run = px.hunt;
    if (!run || run.owner !== HunterGate.suffix()) return;
    if (run.done.includes(px.earned) || !px.earned) return;
    run.done.push(px.earned);
    const next = run.queue[run.done.length];
    if (next && HunterGate.can(next.id)) {
      focus();
      enterFight();
    } else {
      // Show the collected cards together without granting them a second time.
      px.receipts = run.done.slice();
      if (px.live) px.live[4] = px.live[5] = '';
    }
  }

  function trail() {
    const {queue, done} = px.hunt;
    if (queue.length < 2) return '';
    // Keep a long word's active position visible even on a narrow phone.
    const start = Math.min(Math.max(0, done.length - 1), Math.max(0, queue.length - 4));
    const chips = queue.slice(start, start + 4).map(({id}, j) => {
      const i = start + j;
      const state = i < done.length ? 'trailDone' : i === done.length ? 'trailNow' : 'trailLater';
      return `<span class="${state}">${i < done.length ? '✓ ' : ''}${esc(id[0])}</span>`;
    });
    return `<div class="letterTrail" aria-label="낱말 포획 순서"><b>${done.length + 1} / ${queue.length}</b>${chips.join('<i>›</i>')}</div>`;
  }
  function read() {
    const ids = px.stage === 'locked' ? roots() : [getAward()[0]];
    HunterVoice.read(ids.flatMap((id) => [D.symbols[id][0], id[0]]));
  }
  function stars(display) {
    const ids = px.stage === 'locked' ? roots() : [getAward()[0]];
    if (ids.length === 1) return guardian(ids[0], display);
    return `<div class="twinStars" style="--n:${ids.length}">${ids.map((id) => guardian(id, display)).join('')}</div>`;
  }
  function prizeCard(r) {
    const gain = fishingModes[r.last].bonus + Number(r.bonus) + r.extra;
    const label = r.raised ? r.level + '성 달성!' : r.first ? '첫 포획' : r.extra ? '새 연결' : r.count + '번째';
    const cap = r.next || milestones.at(-1);
    const ratio = n => Math.min(100, 100 * n / cap) + '%';
    return `<div class="lootItem">
      <button class="wonStar" data-pixel="slot" data-value="${esc(r.id)}">
        <span class="lootArt ${linksFor(r.id).length >= 5 ? 'linked' : ''}">${skyCard(r.id, r.last)}</span>
        <span class="lootGain">${label} · 성장 +${gain}</span>
        <span class="lootMeter" style="--from:${ratio(r.points - gain)};--to:${ratio(r.points)}"><i></i></span>
        <span class="lootGoal">${r.next ? (r.level + 1) + '성까지 ' + (r.next - r.points) + '점' : '3성 완성!'}</span>
      </button>
      <button class="orbitLink" data-pixel="orbit" data-value="${esc(r.id)}" aria-label="${esc(D.symbols[r.id][0])} ${r.id[0]} 별자리">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 7 6 10 8-11"/><circle cx="5" cy="7" r="3"/><circle cx="11" cy="17" r="3"/><circle cx="19" cy="6" r="3"/></svg>
        ${esc(r.id[0])} 별자리 ›
      </button>
    </div>`;
  }

  function reward() {
    const row = keys.get(getAward()[2]);
    const pages = [], tabs = [];
    for (let i = 0; i < px.receipts.length; i += 2) {
      const pair = px.receipts.slice(i, i + 2);
      const caption = pair.map(r => r.id[0]).join(' · ');
      tabs.push(`<button data-loot-page="${pages.length}" aria-pressed="${!i}">${esc(caption)}</button>`);
      pages.push(`<div class="lootPage">${pair.map(prizeCard).join('')}</div>`);
    }
    const trial = HunterGate.practiceOnly();
    const perfect = px.receipts.filter(r => r.bonus).length;
    return `<div class="wordLoot prizeBox">
      <div class="lootTitle">${word(row)} <b>별 ${px.receipts.length}개 포획!</b></div>
      ${pages.length > 1 ? '<div class="lootTabs" role="group" aria-label="포획한 카드 넘기기">' + tabs.join('') + '</div>' : ''}
      <div class="lootCards">${pages.join('')}</div>
      <small>${perfect ? '퍼펙트 ' + perfect + '회 · 보너스 +' + perfect : '카드를 누르면 내 별을 볼 수 있어.'}</small>
      <div class="again"><button data-pixel="again">한 판 더</button><button class="pixelBtn" data-pixel="${trial ? 'next' : 'camera'}">${trial ? '다음 별' : '다시 비추기'} ›</button></div>
      <div class="lootLinks"><button data-pixel="bag">별 도감</button><button data-pixel="comets">유성 낚시</button><button data-pixel="lake">호수로</button></div>
    </div>`;
  }

  // Native snap keeps touch, keyboard focus and the word tabs in sync.
  document.addEventListener('click', event => {
    const tab = event.target.closest('[data-loot-page]');
    if (!tab) return;
    const rail = tab.closest('.wordLoot').querySelector('.lootCards');
    rail.scrollTo({left: Number(tab.dataset.lootPage) * rail.clientWidth, behavior: motionOn() ? 'smooth' : 'auto'});
  });
  document.addEventListener('scroll', event => {
    const rail = event.target;
    if (!rail.matches?.('.lootCards') || !rail.clientWidth) return;
    const page = Math.round(rail.scrollLeft / rail.clientWidth);
    rail.closest('.wordLoot').querySelectorAll('[data-loot-page]').forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(i === page));
    });
  }, true);

  function discover() {
    close();
    if (effect.sound && !inLibrary()) read();
    if (px.stage !== 'ask') return;
    if (!deck.length) deck = Object.keys(names);
    const options = deck.filter((key) => key !== mode);
    mode = options[Math.floor(Math.random() * options.length)];
    deck.splice(deck.indexOf(mode), 1);
  }

  function intro() {
    const [id, , key] = getAward(),
      row = keys.get(key);
    const gloss =
      row.g && row.g !== easy[id] && !StarMap.isSample(id, key)
        ? `<div class="huntGloss">${word(row)} <span>· ${esc(row.g)}</span></div>`
        : '';
    const closed = px.stage === 'locked';
    const ids = closed ? roots() : [id],
      locked = closed ? [] : roots().filter((root) => !HunterGate.can(root));
    const companion = locked.length
      ? `<div class="huntLock">${locked.map((root) => titleFor(root) + ' · ' + BichumPassport.rankName(HunterGate.need(root))).join('　')}에서 열려</div>`
      : '';
    const clues = ids
      .map(
        (root) => `<div class="rootClue">
       <button data-pixel="readPair" data-value="${esc(root)}" aria-label="${esc(D.symbols[root][0])} ${root[0]} 다시 듣기">
       ${titleFor(root)}<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
       <path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 5q7 7 0 14"/></svg></button>
       <p>${esc(easy[root])}</p>
       ${closed ? '<p class="needGrade">' + BichumPassport.rankName(HunterGate.need(root)) + '부터 포획</p>' : ''}</div>`,
      )
      .join('');
    if (closed)
      return `<section class="huntIntro lockedWord">
      <div class="huntClue"><div class="rootClues ${ids.length > 1 ? 'many' : ''}">${clues}</div>${gloss}</div>
      <div class="lockedActions"><button data-pixel="lake">다음에 만날래</button>
      <button class="pixelBtn" data-passport>헌터 자격증 보기</button></div>
    </section>`;
    const tip = {beat:'원이 겹칠 때 톡',grid:'뜻 → 음',match:'넷째 박에 뜻 선택'}[mode];
    return `<div class="fishing read">
      <section class="huntIntro">
        ${trail()}
        <div class="huntClue">
          <div class="rootClues ${ids.length > 1 ? 'many' : ''}">${clues}</div>${gloss}${companion}
        </div>
        <button class="pixelBtn" data-pixel="challenge" data-game="${mode}">
          <span>${names[mode]} <b>›</b></span><small>${tip} · ${repetitions(fishing.mode)}회</small>
        </button>
      </section></div>`;
  }

  function close() {
    if (!active) return false;
    // A Back tap during the short victory cue must keep the earned card.
    if (active.accept) {
      active.accept();
      return true;
    }
    const { dialog } = active;
    active = null;
    dialog.close();
    dialog.remove();
    return true;
  }

  function start() {
    const encounter = getAward(),
      [id] = encounter;
    if (active || px.stage !== 'ask' || !HunterGate.can(id) || !mode) return;
    HunterVoice.stop();
    const dialog = document.createElement('dialog');
    dialog.id = 'catchRound';
    dialog.setAttribute('aria-label', names[mode]);
    const frame = document.createElement('iframe');
    frame.title = names[mode];
    const goal = target(fishing.mode);
    const run = px.hunt;
    if (!run || run.owner !== HunterGate.suffix() || run.queue[run.done.length]?.id !== id) return;
    const params = new URLSearchParams({
      catch: '1',
      pair: id,
      turn: run.done.length + 1,
      turns: run.queue.length,
      game: mode,
      goal,
      hunter: lakeHunter,
    });
    frame.src = 'rhythm.html?' + params;
    active = { dialog, frame, encounter, goal, run, owner: HunterGate.suffix() };
    dialog.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    frame.onload = () => {
      if (active?.frame === frame && !frame.contentDocument?.body?.classList.contains('catching')) {
        close();
        say('게임이 열리지 않았어. 다시 눌러 줘.');
      }
    };
    dialog.append(frame);
    document.body.append(dialog);
    dialog.showModal();
  }

  function leave(source) {
    if (active && active.frame.contentWindow === source) close();
  }

  function finish(source, result, hold) {
    if (!active || active.accept || active.frame.contentWindow !== source) return;
    const round = active;
    round.accept = () => {
      if (active !== round) return;
      round.accept = null;
      settle(result);
    };
    setTimeout(round.accept, Math.min(2200, Math.max(0, hold)));
  }

  function settle(result) {
    const { encounter, goal, owner, run } = active;
    close();
    // No storage-based pending reward. Only the still-open, completed round
    // can seal this exact encounter, and never in another child's album.
    if (
      owner !== HunterGate.suffix() ||
      encounter !== getAward() ||
      px.stage !== 'ask' ||
      result.id !== encounter[0] ||
      run !== px.hunt ||
      result.pairs !== repetitions(fishing.mode) ||
      px.hunt?.owner !== owner ||
      px.hunt.queue[px.hunt.done.length]?.id !== encounter[0] ||
      goal !== target(fishing.mode) ||
      result.mode !== mode ||
      result.score !== goal ||
      step !== 4 ||
      !profile.paid ||
      profile.blocked ||
      !HunterGate.can(encounter[0])
    )
      return;
    const perfect = !result.errors && (mode !== 'beat' || result.perfect === goal);
    Object.assign(fishing, { hits: rule().goal, phase: 'landed', challengePerfect: perfect });
    charge($('#sky'), fishing.hits, perfect);
    completeHunt();
  }
  return { prepare, afterLanding, discover, intro, start, close, leave, finish, target, members, stars, read, reward };
})();
