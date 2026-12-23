// Original two-bar hooks. Each digit is one pentatonic melody step.
// The dashes are intentional rests: the player alternates meaning and sound
// across the rests, never on them. Timing, sound and graphics share this score.
const tracks = [
  ['달빛 드리블', 108, '피아노', 66, '0-1-3-2-0-1-4-3-', 0, 0],
  ['반디 오락실', 132, '칩튠', 67, '2--1--3-4--3--1-', 1, 1],
  ['도깨비 장단', 120, '피치카토', 62, '0-1--3--4-3--2--', 3, 2],
  ['별빛 바운스', 108, '마림바', 60, '0-2-0-3-0-2-3-2-', 0],
  ['달빛 건반', 88, '피아노', 62, '2-1-0-1-2-2-3-4-', 1],
  ['구름 산책', 90, '피치카토', 65, '0-1-2---4-3-2---', 2],
  ['유리 구슬', 92, '오르골', 67, '0-3---2-0-4---3-', 3],
  ['톡톡 빗방울', 94, '칼림바', 60, '2-1-0-2-3---1---', 4],
  ['반디의 신호', 96, '칩튠', 59, '3---2-0-4---3-0-', 5],
  ['초록 휘파람', 98, '플루트', 65, '0-2-4-2-3-1-2-0-', 2],
  ['해변 우체국', 100, '스틸 드럼', 60, '0-2---3-4---2-1-', 1],
  ['두근두근', 96, '피아노', 63, '0-22--3-4-33--1-', 4],
  ['젤리 점프', 100, '마림바', 62, '02--3-2-04--3-2-', 0],
  ['고양이 걸음', 102, '피치카토', 59, '0--12-3-2--10-2-', 2],
  ['밤하늘 종소리', 104, '오르골', 64, '4-3-2-10--1-2-3-', 3],
  ['거북선 뱃노래', 106, '칼림바', 60, '0-0--23-2-1--20-', 1],
  ['전파를 타고', 108, '칩튠', 57, '0-2-34--4-3-21--', 5],
  ['숲속 메아리', 110, '플루트', 62, '0--23--20--14--3', 3],
  ['산호섬 축제', 112, '스틸 드럼', 64, '2-0--24-3-1--23-', 4],
  ['옆걸음 로봇', 112, '칩튠', 59, '02-3--2-04-2--1-', 5],
  ['반짝이는 발끝', 114, '피아노', 60, '0-12--4-3--21-2-', 2],
  ['한밤의 소풍', 116, '칼림바', 65, '02--4-3-2-31--0-', 1],
  ['춤추는 물결', 118, '스틸 드럼', 62, '0-21-3-24-32-1-0', 4],
  ['별가루 회오리', 120, '오르골', 64, '0-123--24-321--0', 3],
  ['숲을 달려', 122, '피치카토', 60, '01-2-3-42-42-1-0', 0],
  ['하늘을 넘어', 126, '플루트', 63, '0-23-4--3-20-1--', 2],
  ['은하수 급행', 132, '마림바', 57, '02-3-4-23-24-3-0', 5],
].map(([name, bpm, instrument, root, score, groove, single]) => ({
  name,
  bpm,
  instrument,
  root,
  score,
  groove,
  single,
}));

// Four bars each. Sixteenth positions are local to a bar. The chords are
// deliberately voiced above the bass, leaving the centre for the child's cue.
// bass = [step, MIDI, duration, slideTo], answers = [step, MIDI, duration, bendFrom].
const singles = [
  {
    // F#m9 - Dmaj9 - Amaj9 - E6/9. The first three notes answer the dribble.
    swing: .19,
    scale: [0, 3, 5, 7, 10],
    chords: [[57,61,64,68], [54,57,61,64], [56,59,61,64], [54,56,59,61]],
    keys: [[0,6,11], [2,7,10,15], [0,6,11], [2,6,10]],
    bass: [
      [[0,30,5],[6,37,1.6],[9,42,2.5],[12,40,2],[15,37,1,38]],
      [[0,38,4],[5,33,1.4],[7,38,3],[11,37,2],[14,35,1.8,33]],
      [[0,33,5],[6,40,1.5],[9,45,2],[12,40,2],[15,39,1,40]],
      [[0,40,3],[3,35,1.5],[6,40,3],[10,35,2],[13,32,3,30]],
    ],
    answers: [
      [[2,73,2],[5,76,1.5],[7,78,3,76],[11,73,1.6],[14,69,2]],
      [[2,73,2],[5,76,1.5],[7,78,3],[11,81,2],[14,76,1.8]],
      [[2,73,2],[5,76,1.5],[7,78,3,76],[11,73,1.5],[14,71,2]],
      [[1,68,2],[4,71,1.5],[6,73,3],[10,71,2],[13,68,2],[15,69,1]],
    ],
    kick: [[0,6,9,12],[0,7,10,15],[0,6,9,12,15],[0,3,6,10]],
    clap: [4,12],
  },
  {
    // A two-step skip. Gmaj9 - D/F# - Em9 - Cmaj9 with a short arcade reply.
    swing: .11,
    scale: [0, 2, 4, 7, 9],
    chords: [[54,57,59,62],[54,57,62,64],[55,59,62,66],[52,55,59,62]],
    keys: [[2,5,10,14],[2,6,9,14],[2,5,10,14],[2,6,9,11]],
    bass: [
      [[0,31,3.4],[5,43,2],[7,38,2.6],[10,43,2],[14,33,2,30]],
      [[0,30,4],[6,38,2],[9,42,2],[11,38,3],[15,39,1,40]],
      [[0,40,4],[5,35,2],[7,40,3],[10,43,2],[14,35,2]],
      [[0,36,3],[3,43,2],[6,36,3],[9,40,2],[12,38,2],[15,33,1,31]],
    ],
    answers: [
      [[1,83,1],[3,81,1],[6,78,2.5],[10,74,1.4],[13,71,1],[14,74,1]],
      [[1,81,1],[3,78,1],[6,76,2.5],[10,74,1.3],[12,76,1],[14,78,1]],
      [[1,83,1],[3,81,1],[6,78,2.5],[10,79,1.4],[13,76,1],[14,74,1]],
      [[1,72,1],[3,74,1],[6,76,2],[9,79,1.5],[11,83,1],[13,86,2]],
    ],
    kick: [[0,7,10],[0,6,11,15],[0,7,10,13],[0,3,9,11]],
    clap: [4,12],
  },
  {
    // A 3+3+2 drum call, then a bent pluck over a D drone.
    swing: .025,
    scale: [0, 3, 5, 7, 10],
    chords: [[50,57,60,65],[48,55,60,64],[46,53,57,62],[48,55,57,64]],
    keys: [[0,6,12],[0,3,10],[0,6,12],[0,6,10]],
    bass: [
      [[0,38,5],[6,38,2],[9,33,2],[12,38,3],[15,41,1,43]],
      [[0,36,5],[6,36,2],[9,43,2],[12,36,2],[14,33,2,34]],
      [[0,34,5],[6,41,2],[9,34,3],[12,41,2],[15,38,1]],
      [[0,36,4],[6,43,2],[9,36,2],[12,33,3,38]],
    ],
    answers: [
      [[0,74,2],[3,77,1.8,75],[6,81,4,79],[10,79,1.5],[12,77,2],[15,74,1]],
      [[0,72,2],[3,74,1.8],[6,79,3.5,77],[10,77,1.5],[12,74,2],[14,72,1.5]],
      [[0,74,2],[3,77,2,75],[6,81,3,79],[9,84,2],[12,81,2.5],[15,79,1]],
      [[0,79,3,77],[4,77,1],[6,74,3],[9,72,1.5],[12,69,2],[14,72,2,69]],
    ],
    kick: [[0,6,9,12],[0,3,6,10,14],[0,6,9,12,15],[0,6,9,12]],
    clap: [8],
  },
];

tracks.unshift(...moodSongs);

// Offsets are from the course MP3s, leaving each initial consonant intact.
const phrases = globalThis.bichumGame
  ? ['수數', ...Object.keys(D.symbols).filter(id=>id!=='수數')].map(id=>({id,words:[D.symbols[id][0],id[0]]}))
  : [
  ['수數', '셈-수', 0.015, 0.45, 0.504, 1.01],
  ['수水', '물-수', 0.012, 0.51, 0.56, 1.1],
  ['수手', '손-수', 0.005, 0.33, 0.33, 0.665],
  ['화火', '불-화', 0.022, 0.36, 0.58, 0.94],
  ['화花', '꽃-화', 0.025, 0.34, 0.56, 0.97],
  ['우雨', '비-우', 0.015, 0.3, 0.38, 0.68],
  ['설雪', '눈-설', 0.01, 0.42, 0.42, 0.89],
  ['상上', '위-상', 0.012, 0.39, 0.44, 0.99],
].map(([id, name, a, b, c, d]) => ({
  id,
  name,
  words: name.split('-'),
  clips: [
    [a, b],
    [c, d],
  ],
}));
const parts = {
  마림바: [
    'sine',
    0.22,
    [
      [1, 1],
      [4, 0.24],
      [9.7, 0.06],
    ],
  ],
  피아노: [
    'sine',
    0.39,
    [
      [1, 1],
      [2, 0.46],
      [3.01, 0.27],
      [5, 0.07],
    ],
  ],
  피치카토: [
    'triangle',
    0.12,
    [
      [1, 0.78],
      [1.008, 0.44],
      [2, 0.32],
    ],
  ],
  오르골: [
    'sine',
    0.52,
    [
      [2, 0.7],
      [4, 0.19],
      [5.99, 0.13],
      [10.2, 0.08],
    ],
  ],
  칼림바: [
    'sine',
    0.26,
    [
      [1, 0.9],
      [2.99, 0.41],
      [6.8, 0.09],
    ],
  ],
  칩튠: [
    'square',
    0.135,
    [
      [1, 0.38],
      [2, 0.1],
    ],
  ],
  플루트: [
    'sine',
    0.31,
    [
      [2, 0.8],
      [2.012, 0.25],
      [4, 0.11],
    ],
  ],
  '스틸 드럼': [
    'sine',
    0.24,
    [
      [1, 0.86],
      [1.98, 0.38],
      [3.04, 0.24],
      [4.01, 0.19],
    ],
  ],
};
// A song has an eight-beat pocket. The backbone stays on the clock and
// the quieter notes on the offbeats sit just behind it.
const beats = [
  ['K.SKK.S.K.S.KKS.', '0--20-3-0--34--2'],
  ['K.S..KS.KKS..KS.', '0--2-1--32--0-1-'],
  ['K.S.K.SKK.S.K.S.', '0--10-2-3---0-2-'],
  ['K..KS.K.K..KS.K.', '0--2--340--2--1-'],
  ['K.S.KKS.K.SKK.S.', '0--230--0-2--4-2'],
  ['KKS.K.S.K.S.KKS.', '0-0-2-0-3-3-4-2-'],
];
// Each code is a half-second, independently playable hit in the MP3.
const kit = ['buk', 'tom', 'wood', 'pan', 'rim', 'kick', 'clap', 'hat', 'open', 'slam', 'top', 'wind'];
const pockets = [
  // swing, two-bar stick hits, offbeat chord stabs
  [0.043, '...r...t.r...w.r', [3, 7, 12, 15]],
  [0.069, '.w...r....r....t', [1, 5, 11, 13]],
  [0.018, '...t.r...w.r...p', [1, 3, 5, 9, 13]],
  [0.051, '..r..t.w..r....t', [2, 7, 10, 15]],
  [0.026, '...p.r...r..w..t', [3, 6, 9, 14]],
  [0.011, '.r...w.r...t.r..', [3, 5, 8, 11, 15]],
];
const sticks = { r: 'rim', w: 'wood', p: 'pan', t: 'tom' };
const pitch = (root, degree) => 440 * 2 ** ((root + [0, 2, 4, 7, 9][degree] - 69) / 12);
const band = (() => {
  let ac, master, group, noise, cueBus, audioOrigin;
  function cutCues() {
    if (cueBus) {
      const old = cueBus;
      old.gain.cancelScheduledValues(ac.currentTime);
      old.gain.setTargetAtTime(0.0001, ac.currentTime, 0.006);
      setTimeout(() => old.disconnect(), 55);
      cueBus = null;
    }
  }
  const voices = new Map();
  function stop() {
    globalThis.HunterVoice?.stop();
    cutCues();
    if (group) {
      group.disconnect();
      group = null;
    }
  }
  async function open() {
    try {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) return false;
      if (!ac) {
        ac = new Engine({ latencyHint: 'interactive' });
        const compressor = ac.createDynamicsCompressor();
        compressor.threshold.value = -11;
        compressor.ratio.value = 6;
        master = ac.createGain();
        master.gain.value = 0.84;
        master.connect(compressor).connect(ac.destination);
        noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.2), ac.sampleRate);
        const channel = noise.getChannelData(0);
        for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') await ac.resume();
      if (ac.state !== 'running') return false;
      stop();
      audioOrigin = null;
      group = ac.createGain();
      group.connect(master);
      for (const [name, data] of Object.entries(chants)) {
        if (!voices.has(name)) {
          const bytes = Uint8Array.from(atob(data), (s) => s.charCodeAt(0));
          voices.set(name, null);
          ac.decodeAudioData(bytes.buffer)
            .then((buffer) => voices.set(name, buffer))
            .catch(() => voices.delete(name));
        }
      }
      return true;
    } catch {
      return false;
    }
  }
  function envelope(source, time, peak, duration, attack = 0.004) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(gain).connect(group);
  }
  function tone(hz, time, length, volume, shape = 'sine', to = 0) {
    const wave = ac.createOscillator();
    wave.type = shape;
    wave.frequency.setValueAtTime(hz, time);
    if (to) wave.frequency.exponentialRampToValueAtTime(to, time + length * 0.5);
    envelope(wave, time, volume, length);
    wave.start(time);
    wave.stop(time + length + 0.01);
  }
  function drum(symbol, t) {
    if (symbol === 'K') return tone(160, t, 0.27, 0.34, 'sine', 44);
    if (symbol !== 'h' && symbol !== 'S') return;
    const hiss = ac.createBufferSource(),
      eq = ac.createBiquadFilter();
    const snare = symbol === 'S';
    eq.type = 'highpass';
    eq.frequency.value = snare ? 1450 : 6400;
    hiss.buffer = noise;
    hiss.connect(eq);
    envelope(eq, t, snare ? 0.145 : 0.061, snare ? 0.145 : 0.066);
    hiss.start(t);
    if (snare) tone(214, t, 0.116, 0.1, 'triangle', 136);
  }
  function playHit(name, time, level, rate = 1, bus = group) {
    if (!bus) return;
    const sample = voices.get('percussion');
    if (!sample) {
      // Preserve a playable pulse while the device decodes the sample bank.
      if (level > 0.27) drum(['kick', 'buk', 'slam'].includes(name) ? 'K' : 'S', time);
      return;
    }
    const v = ac.createBufferSource(),
      g = ac.createGain();
    v.buffer = sample;
    v.playbackRate.value = rate;
    g.gain.value = level;
    v.connect(g).connect(bus);
    v.start(time, kit.indexOf(name) * 0.5, 0.49);
  }
  const at = (delay) =>
    ac.currentTime +
    Math.max(0, delay - Math.min(0.16, (ac.outputLatency || 0) + (ac.baseLatency || 0)));
  function sub(hz, t, span, to) {
    // Quick attack with the bass ducked just after the kick. A quieter
    // octave translates the bass line to a phone speaker.
    const wave = ac.createOscillator(),
      volume = ac.createGain();
    wave.frequency.setValueAtTime(hz, t);
    if (to) wave.frequency.exponentialRampToValueAtTime(to, t + span * 0.76);
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.linearRampToValueAtTime(0.162, t + 0.041);
    volume.gain.exponentialRampToValueAtTime(0.076, t + span * 0.69);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + span);
    wave.connect(volume).connect(group);
    wave.start(t);
    wave.stop(t + span + 0.01);
    tone(hz * 2, t, span * 1.8, 0.089, 'triangle', to ? to * 2 : 0);
    tone(hz * 3, t, span, 0.049, 'sine');
  }
  function sing(phrase, side, when, interval, accent = 1) {
    if(globalThis.HunterVoice){
      HunterVoice.read([phrase.words[side]],interval,Math.max(0,when-ac.currentTime));
      return;
    }
    const sample = voices.get(phrase.name);
    if (!sample) return;
    const [a, b] = phrase.clips[side];
    const voice = ac.createBufferSource(),
      gain = ac.createGain();
    const speed = Math.min(1.32, Math.max(accent, (b - a) / interval));
    const duration = Math.min((b - a) / speed, interval + 0.025);
    voice.buffer = sample;
    voice.playbackRate.value = speed;
    gain.gain.setValueAtTime(0.001, when);
    gain.gain.linearRampToValueAtTime(1.07, when + 0.008);
    gain.gain.setValueAtTime(1.07, when + duration - 0.035);
    gain.gain.linearRampToValueAtTime(0.001, when + duration);
    voice.connect(gain).connect(group);
    voice.start(when, a);
    voice.stop(when + duration);
  }
  // The short hooks and the tap melody share one clock. Only schedule the next
  // two sixteenths, so tempo changes never leave a backing loop running ahead.
  const hzOf = midi => 440 * 2 ** ((midi - 69) / 12);
  const waves = new Map();
  const timbres = {
    clav: [1,.22,.64,.26,.25,0,.15,.14],
    pluck: [1,.34,.43,.16,.13,.09],
    panBell: [1,.45,.07,.27,.02,.02,.14],
    organ: [1,.72,.045,.48,0,.1,.04,.08],
    reed: [1,.1,.48,.13,.43,.11,.18,.05,.1],
    laser: [1,.48,.36,.28,.18,.14,.11,.085,.08,.04,.06,.04,.02],
    glass: [1,.17,.05,.12,.02,.1,.025,.05],
    haze: [1,.49,.19,.10,.04],
    bamboo: [1,.17,.13,.02,.036],
    mallet: [1,.07,.52,0,.02,.034,.08],
    banjo: [1,.75,.41,.2,.52,.27,.25,.16,.1],
    box: [1,.62,.165,.31,.156,.12,.07,.1],
    brass: [1,.73,.45,.42,.28,.22,.09],
    low: [1,.54,.33,.12,.09],
    keys: [1,.25,.095,0,.025],
    velvet: [1,.32,.08,.09,.02],
    pixel: [1,.12,.24,.03,.09,0,.03],
    string: [1,.54,.25,.28,.08,.1,.06,.04],
  };
  function voice(kind, midi, t, length, level, pan, from, slide) {
    if (!waves.has(kind)) {
      const harmonics = new Float32Array([0,...timbres[kind]]);
      waves.set(kind, ac.createPeriodicWave(new Float32Array(harmonics.length), harmonics));
    }
    const osc = ac.createOscillator(), amp = ac.createGain();
    const low = kind === 'low';
    osc.setPeriodicWave(waves.get(kind));
    osc.frequency.setValueAtTime(hzOf(from ?? midi), t);
    if (from) osc.frequency.exponentialRampToValueAtTime(hzOf(midi),t + Math.min(.074,length*.28));
    if (slide) {
      osc.frequency.setValueAtTime(hzOf(midi),t+length*.4);
      osc.frequency.exponentialRampToValueAtTime(hzOf(slide),t+length*.95);
    }
    const soft = ['haze','brass','bamboo','box'].includes(kind);
    const tail = soft ? .17 : kind === 'glass' ? .23 : low ? .033 : kind === 'keys' ? .14 : .065;
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.linearRampToValueAtTime(level,t + (soft ? Math.min(.062,length*.33) : low ? .028 : .006));
    amp.gain.exponentialRampToValueAtTime(level * (soft ? .64 : low ? .71 : ['string','pluck','clav','banjo'].includes(kind) ? .13 : .30),t+length);
    amp.gain.exponentialRampToValueAtTime(.0001,t+length+tail);
    osc.connect(amp);
    if (pan && ac.createStereoPanner) {
      const stereo = ac.createStereoPanner();
      stereo.pan.value = pan;
      amp.connect(stereo).connect(group);
    } else amp.connect(group);
    osc.start(t);
    osc.stop(t+length+tail+.01);
  }
  function arrange(track, note, t, beat, hits) {
    const part = singles[track.single];
    const bar = note.bar % 4, tick = beat / 4;
    const garage = track.single === 1, festival = track.single === 2;
    for (let substep = 0; substep < 2; substep++) {
      const i = (note.index % 8) * 2 + substep;
      const now = t + tick * (substep ? 1 + part.swing : 0);
      const strong = i % 4 === 0;
      if (part.kick[bar].includes(i)) {
        playHit('kick', now, strong ? .72 : .6, garage ? 1.07 : .95);
        if (festival || i === 0) playHit('buk', now, festival ? .55 : .23, .87);
      }
      if (part.clap.includes(i)) {
        playHit('clap', now + (garage ? .002 : .012), .56, garage ? 1.1 : .92);
        playHit(festival ? 'slam' : 'wood', now, festival ? .47 : .31, .96);
        if (hits >= 4) playHit('rim', now + .019, .23, 1.4);
      }
      if (i % 2 === 0) {
        const open = garage ? i % 4 === 2 : i === 10;
        playHit(open ? 'open' : 'hat', now, open ? .22 : strong ? .14 : .26, strong ? .96 : 1.08);
      } else if ((i % 4 === 3 && hits >= 4) || i === 5 || garage && i === 9) {
        playHit('hat', now, i === 15 ? .22 : .14, 1.25);
      }
      if (festival && [0,3,6,9,12,14].includes(i)) {
        playHit(i % 6 ? 'wood' : 'tom',now, i === 14 ? .28 : .44, i < 8 ? 1 : 1.21);
        if (i === 6 && bar % 2) playHit('pan',now,.17,1.27);
      } else if (!festival && i === (bar % 2 ? 3 : 11)) {
        playHit(garage ? 'rim' : 'top',now,.26,garage ? 1.18 : .78);
      }
      // A quiet pickup keeps the slow count moving without adding tap cues.
      if (beat > .68 && (i === 3 || i === 11))
        playHit(festival ? 'rim' : 'hat', now + .42*tick, .16, 1.33);
      if (hits >= 12 && i % 4 === 2) {
        playHit(festival ? 'top' : 'rim',now + .48*tick,.19,i < 8 ? 1.18 : .94);
        if (bar === 3 && i === 14) playHit('wind',now,.17,.38/(tick*2));
      }
      if (i >= 13 && bar % 2 && hits >= 4) {
        playHit(festival ? 'tom' : 'hat', now + tick * .47, festival ? .31 : .17, 1.45 - (i-13) * .18);
      }
      const bass = part.bass[bar].find(n=>n[0]===i);
      if (bass) voice('low',bass[1],now+.009,bass[2]*tick,festival ? .37 : .34,0,null,bass[3]);
      if (part.keys[bar].includes(i)) {
        // Alternating voicings keep the middle clear for the spoken syllables.
        const width = garage ? 1.05 : festival ? 2.6 : i === 0 ? 4.4 : 1.7;
        part.chords[bar].forEach((m,k)=>{
          voice('keys',m,now + .005*k,width*tick,.067,(k-1.5)*.31);
        });
      }
      const answer = part.answers[bar].find(n=>n[0]===i);
      if (answer && (substep || note.side === null)) {
        const [,m,duration,bend] = answer;
        const kind = garage ? 'pixel' : festival ? 'string' : 'velvet';
        const gain = !substep && note.side !== null ? .085 : .142;
        voice(kind,m,now,duration*tick,gain,-.14,bend);
        voice(kind,m,now+tick*1.5,duration*tick*.88,gain*.24,.58);
        if (hits >= 8 && duration > 1.5) voice('keys',m+12,now+.014,tick*1.3,.034,.32);
        if (hits >= 12 && duration >= 2) voice('velvet',m-12,now+.02,tick*1.8,.082,-.38);
      }
    }
  }
  const kitMix = {
    kick:[.69,.97], clap:[.48,1.04], buk:[.38,.94], wood:[.26,1.11],
    rim:[.24,1.25], open:[.20,.98], hat:[.17,1.18], tom:[.34,1.12],
    top:[.18,1.09], slam:[.26,.96], pan:[.17,1.26], wind:[.11,1],
  };
  // Each room schedules the backing in half-beat chunks. Swung sixteenths
  // and echoes never move tap targets. The centre stays clear for speech.
  function playMood(track, note, t, beat, hits) {
    const bar = note.bar % 4;
    const [chord, entries, bass, hook] = track.bars[bar];
    const tick = beat / 4;
    for (let substep = 0; substep < 2; substep++) {
      const i = note.index % 8 * 2 + substep;
      const slot = i.toString(16);
      const now = t + (substep ? (1 + track.swing)*tick : 0);
      for (const [sound, pattern] of Object.entries(track.drums)) {
        const line = Array.isArray(pattern) ? pattern[bar % pattern.length] : pattern;
        if (!line.includes(slot)) continue;
        const [gain, speed] = kitMix[sound];
        const accent = i % 4 === 0 ? 1 : i % 2 ? .76 : .91;
        playHit(sound, now + (sound === 'clap' ? .007 : 0), gain*accent, speed*(i%2 ? 1.09 : 1));
      }
      if (track.lead === 'laser') {
        if (i === 4 || i === 12) drum('S',now);
        if (i % 2) playHit('hat',now,.15,1.34);
      }
      if (track.lead === 'bamboo' && (i === 3 || i === 11))
        playHit('buk',now+.016,.32,1.2);
      const low = bass.find(n => n[0] === i);
      if (low) voice('low',low[1],now+.009,low[2]*tick,.345,0,null,low[3]);
      if (entries.includes(slot)) {
        chord.forEach((m,k) => {
          voice(track.comp,m,now+k*.006,tick*track.gate,track.comp === 'haze' ? .053 : .068,(k-1.5)*.34);
        });
      }
      const line = hook.find(n => n[0] === i);
      if (line && (substep || note.side === null)) {
        const [,m,len,from] = line;
        const gain = !substep && note.side !== null ? .089 : .146;
        voice(track.lead,m,now,len*tick,gain,-.13,from);
        voice(track.lead,m,now+track.echo*tick,len*.74*tick,gain*.24,.49);
        if (hits >= 8 && len >= 2) voice('keys',m-12,now+.014,tick*len,.074,.23);
      }
      if (hits >= 4 && i%4 === 3) playHit('hat',now+.31*tick,.148,1.35);
      if (hits >= 8 && bar%2 && i >= 13) playHit(i===14?'tom':'rim',now+.42*tick,.153,1.53-.10*(i-13));
      if (hits >= 12 && i%4 === 2)
        voice('velvet',chord[i>>2]+12,now,tick*1.6,.062,i%8 === 2 ? -.46 : .46);
    }
  }
  function schedule(track, note, delay, beat, hits) {
    if (!group) return;
    // Align the audio timeline once, including output latency. JS jitter
    // on later frames must not modulate the distance between two hits.
    audioOrigin ??= at(delay) - note.time / 1000;
    const t = Math.max(ac.currentTime, audioOrigin + note.time / 1000);
    const i = note.index;
    if (i < 0) {
      if (note.side === null) return;
      const step = (note.step + 8) / 2;
      playHit(['buk', 'wood', 'tom', 'pan'][step], t, step === 0 ? 0.59 : 0.49, 1 + step * 0.042);
      playHit(step % 2 ? 'clap' : 'kick', t, 0.33);
      playHit('hat', t + beat * 0.54, 0.2);
      if (step === 3) playHit('wind', t + beat * 0.08, 0.26, 0.4 / (beat * 0.81));
      return;
    }
    // A four-bar breakdown then a full-band return, entirely on the grid.
    const section = note.bar % 16;
    if (section === 8 || section === 9) {
      const part = track.bars ? track : singles[track.single];
      const chord = track.bars?.[note.bar%4][0] || part?.chords[note.bar%4];
      if (chord && i%8===0) chord.forEach((m,k)=>voice('haze',m,t+.008*k,beat*3.4,.054,(k-1.5)*.31));
      if (i%2) playHit('hat',t,.14,1.16);
      if (i%4===0) playHit('kick',t,.38);
      if (i%4===2) playHit('rim',t,.26);
      if (chord && i%2) voice('glass',chord[(i%8)>>1]+12,t,beat*.52,.089,i%4===1?-.4:.4);
      if (!chord && i%2===0) sub(pitch(track.root-24,0),t+.018,beat*.62);
      return;
    }
    if (section===11 && i===15) playHit('wind',t,.21,.84/beat);
    if (section===12 && i===0) playHit('open',t,.34,.64);
    if (track.bars) return playMood(track, note, t, beat, hits);
    if (track.single !== undefined) return arrange(track, note, t, beat, hits);
    const [drums, bass] = beats[track.groove];
    const [swing, accents, stabs] = pockets[track.groove];
    const off = t + (i % 2 ? swing * beat : 0);
    const fill = i >= 14 && hits >= 4;
    const half = beat * 0.25;
    if (drums[i] === 'K') {
      playHit('kick', t, 0.54, i % 8 === 0 ? 1 : 0.95);
      if (i % 4 === 0) playHit('buk', t, 0.28, 0.94);
    }
    if (drums[i] === 'S') {
      playHit('clap', t + 0.008, 0.53);
      playHit('wood', t, 0.26, i % 8 > 4 ? 1.2 : 1);
    }
    const open = i % 8 === 5;
    playHit(open ? 'open' : 'hat', off, open ? 0.16 : i % 2 ? 0.32 : 0.21, i % 2 ? 1.05 : 0.94);
    if (accents[i] !== '.')
      playHit(sticks[accents[i]], off, i % 4 === 3 ? 0.32 : 0.19, i % 8 < 4 ? 1 : 1.16);
    if (bass[i] !== '-') {
      const freq = pitch(track.root - 24, Number(bass[i]));
      const slide = i === 15 || i === 7;
      sub(
        freq,
        t + 0.012,
        beat * (bass[(i + 1) % 16] === '-' ? 0.8 : 0.45),
        slide ? pitch(track.root - 24, 0) : 0,
      );
    }
    if (stabs.includes(i)) {
      const root = pitch(track.root - 12, [0, 3, 0, 4][note.bar % 4]);
      // A short electric-key answer in the gaps between vocal hits.
      for (const semis of [0, 7, 14]) {
        const hz = root * 2 ** (semis / 12);
        tone(hz, off, beat * 0.86, 0.056, 'triangle');
        tone(2 * hz, off + 0.006, beat * 0.52, 0.037);
      }
    }
    // Extra parts follow the player's progress without moving tap windows.
    if (hits >= 4 && (i % 4 === 1 || i % 8 === 6)) playHit('hat', off + half, 0.21, 1.33);
    if (hits >= 8 && i % 4 === 3) {
      playHit('rim', off + half, 0.24, 1.18);
      playHit('pan', off, 0.14, i < 8 ? 1 : 1.12);
    }
    if (hits >= 12 && i % 4 === 1) {
      playHit('top', off, 0.25, 1.13);
      playHit('wood', off + half * 0.88, 0.18, 1.29);
    }
    if (fill) {
      playHit(i === 14 ? 'tom' : 'wood', off + half * 0.9, 0.36, i === 14 ? 0.9 : 1.09);
      if (i === 15) playHit('rim', off + half * 1.38, 0.29, 1.42);
    }
  }
  // The lead is a real input instrument. Never play a syllable from the backing track.
  function strike(track, note, phrase, chain, beat, early = 0, read = true) {
    if (!group) return;
    // Give early taps an immediate attack and resolve their pitch on the beat.
    const t = at(Math.min(.070, Math.max(0,early)));
    const [shape, length, harmonics] = parts[track.instrument];
    const part = track.bars ? track : singles[track.single];
    const bar = note.bar % 4;
    const [chord,,,hook] = track.bars?.[bar] || [part?.chords[bar],,,part?.answers[bar]];
    const line = hook?.find(n=>n[0]===(note.index%8)*2);
    const degree = track.root + (part?.scale ?? [0,2,4,7,9])[note.pitch];
    // Take the exact lead note if this is a melody cue. Otherwise answer
    // with a note from the current voicing in the nearest playable octave.
    let key = degree;
    if (line) key = line[1];
    else if (chord) key = chord.map(m=>m+12*Math.round((degree-m)/12))
      .reduce((a,b)=>Math.abs(a-degree)<=Math.abs(b-degree)?a:b);
    const hz = hzOf(key);
    for (const [harmonic, level] of harmonics)
      tone(hz * harmonic, t, length * 1.4, (line ? .119 : .185) * level, shape);
    if (line) voice(track.lead || ['velvet','pixel','string'][track.single],key,t,
      line[2]*beat/4,.174,-.06,line[3]);
    if (chain%4===0 && chord) {
      chord.forEach((m,i)=>voice('velvet',m+12,t+beat*i/16,beat*.55,.06,.12*i-.18));
    }
    if (track.lead === 'glass') playHit('hat',t,.16,note.side ? 1.45 : 1.2);
    else if (track.lead === 'banjo' || track.lead === 'box') playHit('wood',t,.26,note.side ? 1.42 : .92);
    else if (track.lead === 'bamboo') playHit(note.side ? 'pan' : 'buk',t,note.side ? .21 : .37,1.1);
    else playHit(note.side ? 'rim' : 'tom', t, note.side ? 0.48 : 0.32, note.side ? 1.05 : 0.92);
    if (!chord && chain % 4 === 0) {
      for (let i = 0; i < 3; i++) tone(hz * [1.5, 2, 3][i], t + beat * 0.075 * i, 0.29, 0.074);
    }
    const accent = note.side ? (note.ordinal % 4 === 3 ? 1.08 : 1.15) : 1.01;
    if (read) sing(phrase, note.side, t, Math.max(.19, beat * note.gap - .016), accent);
  }
  // A three-stroke call. All grace notes end before the fourth beat.
  // Only the player's answer can sound the final ensemble hit.
  function count(i, period, round, delay) {
    if (!group || i < 0 || i > 2) return;
    if (!cueBus) {
      cueBus = ac.createGain();
      cueBus.connect(group);
    }
    const t = at(delay);
    const play = (name, fraction, amount, rate = 1) =>
      playHit(name, t + period * fraction, amount, rate, cueBus);
    const style = round % 4;
    if (i === 0) {
      play('kick', 0, 0.54);
      play('buk', 0, 0.74, 1 - 0.03 * style);
      play('rim', 0.015, 0.36, 0.86);
      play('hat', 0.54, 0.24);
      if (style === 1 || style === 3) play('tom', 0.73, 0.25, 1.12);
    } else if (i === 1) {
      play('clap', 0, 0.58);
      play('tom', 0, 0.67, 1.03 + style * 0.052);
      play('top', 0.016, 0.31, 1.1);
      play('wood', 0.5, 0.31, 1.26);
      if (style !== 0) play('rim', 0.69, 0.21, 1.3);
    } else {
      play('kick', 0, 0.44);
      play('wood', 0, 0.72, 0.98);
      play('pan', 0.003, 0.54, 1.04 + style * 0.05);
      play('top', 0.018, 0.38, 1.25);
      // Lift the sticks together, then leave a clean gap before the downbeat.
      if (style === 2 || style === 3) play('rim', 0.2, 0.19, 1.28);
      play('wind', 0.04, 0.22, 0.4 / (period * 0.59));
    }
  }
  function feedback(ok, chain, spoken = null, side = 0, fourth = false, fullPair = false) {
    if (!group) return;
    const t = ac.currentTime;
    if (!ok) return tone(168, t, 0.115, 0.07, 'triangle', 86);
    if (fourth && spoken) {
      playHit('slam', t, 0.83);
      playHit('kick', t, 0.5);
      playHit('open', t, 0.23);
      if (fullPair && globalThis.HunterVoice) HunterVoice.read(spoken.words, .46, .075);
      else sing(spoken, 0, t + 0.075, 0.405, 1.04);
    } else {
      tone(950 + (chain % 8) * 50, t, 0.07, 0.089, 'sine', 1380);
      drum('h', t);
      if (spoken) sing(spoken, side, t, 0.59);
    }
  }
  function finish(track) {
    if (group && track) {
      const minor = (track.scale || singles[track.single]?.scale)?.[1] === 3;
      const root = track.bars ? track.bars[0][2][0][1] : track.root-24;
      const chord = track.bars?.[0][0] || singles[track.single]?.chords[0] ||
        [0,minor?3:4,7,12].map(s=>s+track.root-12);
      const t = ac.currentTime + .036;
      playHit('kick',t,.48);
      sub(hzOf(root),t,.48);
      chord.forEach((m,i)=>voice('keys',m+12,t+i*.043,.60,.102,i*.22-.33));
      return;
    }
    if (group)
      [523, 659, 784, 1047, 1319, 1568].forEach((hz, i) =>
        tone(hz, ac.currentTime + i * 0.072, 0.52, 0.115),
      );
  }
  return { open, stop, schedule, strike, count, cutCues, feedback, finish };
})();
