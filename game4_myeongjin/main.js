'use strict';
/* =========================================================
   도난: 사라진 별 — main.js (엔진 · 입력 · UI · 저장)
   ========================================================= */
const VW = 960, VH = 540, TS = 32, SPEED = 150, RUN_MULT = 1.5; // 달리기 = 걷기 × 1.5 (스태미나 없음)
const WALK_RATE = SPEED * 4 / 52 / SPEED * SPEED; // v10: 걷기 한 주기(4프레임) = 52px 이동 → 걸음 수가 이동 거리와 맞음(달리면 그만큼 빨라짐)
const $ = s => document.querySelector(s);
// v11: 선명한 픽셀 렌더링 — 게임은 화면 픽셀 기준 정수배(RK) 캔버스(off)에 nearest로 그리고,
//      실제 기기 픽셀 크기의 표시 캔버스(#cv)에 한 번만 옮긴다(배율이 정수가 아니면 고품질 보간 1회).
//      v10까지는 960×540 그림 전체를 CSS로 0.72·1.33배 등 비정수 배율로 nearest 확대해, 위치마다 도트 행이 빠지거나
//      두 번 그려져 캐릭터가 움직일 때 몸이 눌리고 흘러내리는 것처럼 보였다.
const cv = $('#cv'), dctx = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = 960; off.height = 540;
const ctx = off.getContext('2d');
ctx.imageSmoothingEnabled = false;
let RK = 1;
function present() {
  if (!cv.width) return;
  const exact = cv.width === off.width && cv.height === off.height;
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.imageSmoothingEnabled = !exact && cv.width < off.width; dctx.imageSmoothingQuality = 'high';
  dctx.drawImage(off, 0, 0, cv.width, cv.height);
}
const SAVE_KEY = 'fmr_save_v1', SET_KEY = 'fmr_settings_v1'; // v11: 점수 기능과 그 저장 키(fmr_best_v1) 제거
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SOLID = 'TwWBKXh';

const G = {
  state: null, mode: 'loading', map: null, player: null, B: null, npcs: [], cam: { x: 0, y: 0 }, camFocus: null,
  t: 0, scale: 1, modals: [], dialogOpen: false, trans: false, target: null, particles: [],
  settings: { sound: true, speed: 1, joy: 1, bgm: true, bgmVol: 2 }, sprites: {}, aFrames: null, aPortrait: null, rotBlocked: false,
  input: { keys: new Set(), jx: 0, jy: 0, joyId: null, runBtn: false, runId: null },
};

/* ---------------- 저장 ---------------- */
function freshState() {
  return { v: 1, mapv: 13, map: 'hallway', px: 9.4 * TS, py: 8.4 * TS, dir: 2, clues: {}, visited: [], flags: { prologueDone: false, introDone: false, eve: 0 }, inv: {}, tests: {}, says: {}, memo: {}, dedA: { order: [], evs: [] }, met: { A: true, B: true }, time: 0, dedu: [false, false, false] };
}
function save() {
  if (!G.state || G.mode === 'title' || G.mode === 'result') return;
  if (G.player) { G.state.px = G.player.x; G.state.py = G.player.y; G.state.dir = G.player.dir; }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.state)); } catch (e) { }
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || s.v !== 1 || typeof s !== 'object') return null;
    const d = freshState(), out = Object.assign(d, s);
    for (const k of ['clues', 'flags', 'inv', 'tests', 'met', 'says', 'memo']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) out[k] = k === 'flags' ? { prologueDone: false, introDone: false } : d[k] || {}; // 예전 저장에는 eve(새 도입부 진행)를 만들지 않는다
    if (!Array.isArray(out.visited)) out.visited = [];
    for (const k of Object.keys(out.clues)) if (!STORY.CLUE[k]) delete out.clues[k];
    // v13: 예전 저장의 증언(tests)·단서를 새 진술 기록으로 옮긴다(진행이 뒤로 밀리지 않게). 기존 tests는 그대로 둔다.
    if ((s.mapv || 0) < 13 || !s.says) {
      const sv = out.says, put = id => { if (!sv[id]) sv[id] = { ph: 2, o: Object.keys(sv).length + 1 }; };
      const T = out.tests || {};
      if ((T.SY || []).length || out.flags.syMet) { put('SY_alibi'); put('SY_key'); }
      if (out.clues.c3) put('MJ_cue'); if (out.clues.c4) put('JH_saw'); if ((T.NR || []).length || out.flags.nrMet) put('NR_cloth');
      if (out.clues.c8) { put('SY_admit'); out.flags.syShownKey = out.flags.syShownCue = true; }
    }
    if (!out.dedA || typeof out.dedA !== 'object') out.dedA = { order: [], evs: [] };
    if (!Array.isArray(out.dedu) || out.dedu.length !== 3) out.dedu = [false, false, false];
    if (!STORY.MAPS[out.map]) { out.map = 'playground'; out.px = 36 * TS; out.py = 9.6 * TS; }
    if (!s.mapv) { const q = STORY.pos(out.map, out.px / TS, out.py / TS); out.px = q[0] * TS; out.py = q[1] * TS; out.mapv = 11; } // v11: 맵 확장 전 저장 위치를 새 맵 좌표로
    delete out.hints; delete out.wrong; if (out.flags && out.flags.boardHint) { out.flags.boardTip = true; delete out.flags.boardHint; } // v11: 점수·힌트 데이터 제거(진행·단서·만난 인물·위치·플래그는 유지)
    for (const k of ['px', 'py', 'time']) if (typeof out[k] !== 'number' || !isFinite(out[k])) out[k] = freshState()[k];
    if (![0, 1, 2, 3].includes(out.dir)) out.dir = 0;
    if (!s.map) { out.map = 'playground'; out.px = 36 * TS; out.py = 9.6 * TS; } // 위치가 없는 아주 오래된 저장
    if ('eve' in out.flags && ![0, 1, 2, 3, 4, 5, 6, 9].includes(out.flags.eve)) out.flags.eve = out.flags.introDone ? 9 : 0;
    if (!out.walk || typeof out.walk !== 'object') out.walk = {};
    out.met = Object.assign({ A: true, B: true }, out.met);
    if (out.flags.introDone && !out.flags.prologueDone) out.flags.prologueDone = true; // v5 이전 저장: 이미 사건에 들어간 저장은 프롤로그를 다시 보지 않음
    if (out.flags.prologueDone && !out.flags.starIntro) out.flags.starIntro = true;
    if (!('sq_food' in out.flags)) out.flags.sq_food = false;
    if (out.map === 'playground' && (s.mapv || 0) < 13) { out.px = 36 * TS; out.py = 9.6 * TS; out.dir = 0; } // v13: 운동장이 새로 설계됨 → 본관 현관 앞에서 이어서
    if (out.map === 'booth_food' || out.map === 'booth_craft') { /* 부스 내부는 그대로 */ }
    out.mapv = 13; // v12: 새 부가 활동(분식 부스 주문) — 예전 저장은 '안 함'으로 시작, 나머지 진행은 그대로   // v10 이전 저장: 별의 상징 도입부를 다시 재생하지 않음
    return out;
  } catch (e) { return null; }
}
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(G.settings)); } catch (e) { } }
// fmr_settings_v1 형식 유지: { sound:boolean(효과음), speed:0|1|2, joy:0|1|2 } + v10 { bgm:boolean, bgmVol:1|2|3 }
// 예전 설정(bgm 키 없음)은 그대로 읽히고 새 키만 기본값으로 채운다. 손상된 값만 기본값으로 복구
function sanitizeSettings(s) {
  const d = { sound: true, speed: 1, joy: 1, bgm: true, bgmVol: 2, sfxVol: 2 };
  if (!s || typeof s !== 'object') return d;
  return { sound: typeof s.sound === 'boolean' ? s.sound : d.sound, speed: [0, 1, 2].includes(s.speed) ? s.speed : d.speed, joy: [0, 1, 2].includes(s.joy) ? s.joy : d.joy,
    bgm: typeof s.bgm === 'boolean' ? s.bgm : d.bgm, bgmVol: [1, 2, 3].includes(s.bgmVol) ? s.bgmVol : d.bgmVol, sfxVol: [1, 2, 3].includes(s.sfxVol) ? s.sfxVol : d.sfxVol };
}

/* ---------------- 효과음 (WebAudio 합성) ---------------- */
const AU = { ctx: null, sfx: null, amb: null };
function sfxBus() { const a = AU.ctx; if (!AU.sfx) { AU.sfx = a.createGain(); AU.sfx.connect(a.destination); } AU.sfx.gain.value = [0.45, 0.75, 1.0][(G.settings.sfxVol || 2) - 1]; return AU.sfx; }
// v12: 축제 주변 환경음(운동장) — 걸러 낸 잡음으로 만든 멀리서 웅성이는 소리, 효과음 볼륨을 따름
function ambienceTick() {
  const a = AU.ctx; if (!a) return;
  const want = G.settings.sound && (G.mode === 'play' || G.mode === 'cutscene') && G.map && G.map.id === 'playground' && !G.modals.includes('pause') && !G.halted ? 0.022 : G.map && /^booth_/.test(G.map.id) && G.settings.sound && G.mode === 'play' ? 0.01 : 0;
  if (!AU.amb && want > 0) {
    try {
      const len = a.sampleRate * 2, b = a.createBuffer(1, len, a.sampleRate), ch = b.getChannelData(0); let v = 0;
      for (let i = 0; i < len; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.03; ch[i] = v * (0.6 + 0.4 * Math.sin(i / a.sampleRate * 2.3 * Math.PI)); }
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); src.buffer = b; src.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.7; g.gain.value = 0;
      src.connect(f).connect(g).connect(sfxBus()); src.start(); AU.amb = { src, g };
    } catch (e) { }
  }
  if (AU.amb) { AU.amb.g.gain.setTargetAtTime(want * 6, a.currentTime, 0.4); AU.amb.level = want; }
}
function sfx(type) {
  if (!G.settings.sound) return;
  try {
    if (!AU.ctx) AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const a = AU.ctx; if (a.state === 'suspended') a.resume();
    const t = a.currentTime;
    const bus = sfxBus(); // v12: 효과음 전용 볼륨(배경음악과 따로)
    const tone = (f, d, wave = 'square', v = .05, dt = 0, f2) => { const o = a.createOscillator(), g = a.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t + dt); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dt + d); g.gain.setValueAtTime(v, t + dt); g.gain.exponentialRampToValueAtTime(.0001, t + dt + d); o.connect(g).connect(bus); o.start(t + dt); o.stop(t + dt + d + .02); };
    const noise = (d, v = .03, dt = 0, freq = 2000) => { const b = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(bus); s.start(t + dt); };
    switch (type) {
      case 'blip': tone(620 + Math.random() * 90, .035, 'square', .018); break;
      case 'select': tone(880, .06, 'square', .04); tone(1320, .08, 'square', .03, .05); break;
      case 'clue': [784, 988, 1175, 1568].forEach((f, i) => tone(f, .14, 'triangle', .07, i * .07)); break;
      case 'door': tone(220, .12, 'triangle', .07, 0, 140); tone(330, .1, 'square', .02, .08); break;
      case 'open': tone(520, .07, 'square', .035); tone(780, .09, 'square', .03, .05); break;
      case 'close': tone(780, .06, 'square', .03); tone(520, .08, 'square', .03, .05); break;
      case 'wrong': tone(300, .16, 'square', .05, 0, 180); tone(200, .22, 'square', .04, .12); break;
      case 'ok': [659, 880, 1319].forEach((f, i) => tone(f, .12, 'triangle', .07, i * .08)); break;
      case 'fanfare': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .22, 'triangle', .07, i * .13)); break;
      case 'nope': tone(160, .06, 'square', .03); break;
      case 'chime': [784, 988, 1175].forEach((f, i) => tone(f, .35, 'sine', .05, i * .22)); break; // 안내 방송 차임
      case 'pa': [659, 523, 587, 392].forEach((f, i) => { tone(f, .55, 'sine', .06, i * .3); tone(f * 2, .3, 'sine', .015, i * .3); }); break; // 교내 방송 시작 차임
      case 'lock': noise(.03, .05, 0, 3200); tone(1400, .03, 'square', .03); tone(700, .05, 'square', .035, .07); noise(.03, .04, .07, 2200); break; // 자물쇠 찰칵
      case 'paper': tone(1800, .03, 'triangle', .02); tone(1200, .05, 'triangle', .02, .04); tone(900, .04, 'triangle', .015, .1); break;
      case 'alert': [880, 660, 880, 660].forEach((f, i) => tone(f, .12, 'square', .04, i * .14)); break;
      case 'page': tone(2200, .025, 'triangle', .015); tone(1500, .05, 'triangle', .02, .03); tone(1000, .06, 'triangle', .012, .08); break; // v10 수첩 넘김
      case 'twinkle': [1568, 2093].forEach((f, i) => tone(f, .09, 'sine', .025, i * .06)); break;              // v10 단서 집중
      // v12 부스·미니게임·조사 효과음
      case 'boothIn': noise(.18, .05, 0, 1400); [523, 659, 784].forEach((f, i) => tone(f, .1, 'triangle', .05, .05 + i * .06)); break;   // 천막 걷고 들어가기
      case 'boothOut': noise(.16, .04, 0, 1100); [784, 659, 523].forEach((f, i) => tone(f, .09, 'triangle', .04, .04 + i * .06)); break;
      case 'pick': tone(1046, .05, 'triangle', .04); tone(1568, .05, 'sine', .02, .03); break;                 // 재료 집기
      case 'place': tone(392, .06, 'triangle', .06); tone(784, .08, 'triangle', .03, .03); noise(.04, .02, 0, 3000); break; // 재료 놓기
      case 'keyring': [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, .18, 'sine', .045, i * .07)); tone(2637, .4, 'sine', .02, .38); break; // 키링 완성 반짝
      case 'order': tone(1319, .25, 'sine', .05); tone(1760, .3, 'sine', .03, .02); break;                        // 주문 종
      case 'serve': noise(.22, .04, 0, 900); [659, 784, 1047].forEach((f, i) => tone(f, .14, 'triangle', .06, .12 + i * .08)); break; // 음식 전달
      case 'inspect': tone(1200, .03, 'triangle', .02); tone(900, .04, 'triangle', .02, .03); break;            // 구조물 조사
      case 'pickup': tone(988, .05, 'triangle', .04); tone(1319, .07, 'triangle', .03, .04); break;
      case 'soft': tone(440, .1, 'triangle', .035); tone(392, .12, 'triangle', .03, .07); break;                 // 미니게임 틀림(부드럽게)
      case 'throw': noise(.2, .035, 0, 1800); tone(600, .18, 'triangle', .02, 0, 900); break;                      // v13 고리 던지기
      case 'clink': tone(1760, .12, 'triangle', .05); tone(2349, .16, 'sine', .03, .04); break;
      case 'shutter': noise(.06, .08, 0, 4000); noise(.05, .06, .09, 3000); tone(1400, .05, 'square', .02, .02); break; // 포토 부스
    }
  } catch (e) { }
}

G.sfx = sfx;
/* ---------------- 맵 생성 ---------------- */
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function buildMap(id, opts = {}) {
  const def = STORY.MAPS[id], ev = !!opts.evening || (id === 'playground' && !!G.state && !!G.state.flags && !!G.state.flags.introDone && STORY.phaseN() >= 5), W = def.w, H = def.h, th = Object.assign({}, def.theme || {}, { mapId: id });
  const grid = def.build();
  const bg = ART.mk(W * 16, H * 16), r = ART.rng(hashStr(id));
  // v5: 운동장은 전체 배경판 PNG(576×352)를 (0,0)에 한 번 그림. 실패했을 때만 v4 타일맵으로 대체
  // v13: 맵마다 바닥판(plateKey)을 둘 수 있음 — 크기가 맵과 정확히 같을 때만 (0,0)에 1:1로 그림(아니면 타일로 대체)
  const plate = def.plateKey ? ART.IMG[def.plateKey] : null;
  const pl = def.plate || [0, 0];
  const usePlate = !!(plate && plate.naturalWidth === W * 16 && plate.naturalHeight === H * 16);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ART.paintTile(bg.g, grid[y][x], x * 16, y * 16, x, y, r, th, y > 0 ? grid[y - 1][x] : null);
  if (usePlate) { bg.g.imageSmoothingEnabled = false; bg.g.drawImage(plate, pl[0] * 16, pl[1] * 16); }
  // 배경판에 이미 그려진 요소(본관·나무·덤불·화단)는 화면에만 그리지 않음(충돌·상호작용·라벨 데이터는 그대로)
  const IN_PLATE = usePlate ? new Set(['facade', 'tree', 'bush', 'planter']) : null;
  const props = [], inters = [], labels = [], rects = [], fxp = []; // fxp: v10 환경 효과(창문·가로등·부스·무대·나무) 위치
  (def.blocks || []).forEach(b => rects.push(b.map(v => v * TS)));
  def.props(ev).forEach((p, i) => {
    const layer = p.layer || 'obj';
    fxp.push(p);
    let img = null;
    const hidden = IN_PLATE && IN_PLATE.has(p.p) && p.inPlate; // v11: 배경판 안의 원래 소품만 숨김(새 구역 나무·덤불은 그림)
    if (p.p && !hidden) img = ART.prop(p.p, Math.round(p.w * 16), Math.round(p.h * 16), p.o || {}, i + 1);
    if (hidden && p.p === 'facade' && p.label) drawPlateBanner(bg.g, p.label);
    const pad = img ? (img.pad || 0) : 0;
    if (img && layer !== 'obj') bg.g.drawImage(img, Math.round(p.x * 16) - pad, Math.round(p.y * 16) - pad);
    // 깊이: 기본은 그림 아래 가장자리(바닥에 닿는 곳). sortAt 이 있으면 그 y(예: 무대 바닥은 윗면 — 무대 위에 선 인물이 앞에 그려짐)
    const obj = { def: p, img, x: Math.round(p.x * 16 - pad) * 2, y: Math.round(p.y * 16 - pad) * 2, w: (p.w || 0) * TS, h: (p.h || 0) * TS, layer, sortY: (p.sortAt !== undefined ? p.sortAt : p.y + (p.h || 0)) * TS };
    if (img && p.p === 'photoGallery' && G.state && (G.state.photos || []).length && G.renderPhoto) { // v13: 찍은 사진을 전시 벽 액자에 걸기
      const tg = img.getContext('2d'); tg.imageSmoothingEnabled = false;
      G.state.photos.slice(0, 4).forEach((cfg, i) => { const ph = G.renderPhoto(cfg); tg.drawImage(ph, 24, 8, 80, 84, (4 + i * 19 + 1) * (img.width / 80), 6 * (img.height / 36), 14 * (img.width / 80), 20 * (img.height / 36)); });
    }
    if (img && layer === 'obj') props.push(obj);
    if (p.col) { const c = p.col === true ? [p.x, p.y, p.w, p.h] : p.col; rects.push(c.map(v => v * TS)); }
    if (p.inter) { const rr = p.inter.rect || (Array.isArray(p.col) ? p.col : [p.x, p.y + p.h - 0.6, p.w, 0.6]); inters.push(Object.assign({}, p.inter, { rect: rr.map(v => v * TS), prop: img ? obj : null })); }
    if (p.label) labels.push(p.label);
  });
  const L = opts.lights ? opts.lights : def.lights ? (def.lights.day ? (ev ? def.lights.eve : def.lights.day) : def.lights) : { amb: '#ffffff', list: [] };
  const light = ART.mk(W * 16, H * 16), glow = ART.mk(W * 16, H * 16);
  light.g.fillStyle = L.amb; light.g.fillRect(0, 0, W * 16, H * 16);
  light.g.globalCompositeOperation = 'lighter'; glow.g.globalCompositeOperation = 'lighter';
  for (const [lx, ly, lr, lc] of L.list) {
    const cx = lx * 16, cy = ly * 16, rad = lr / 2 * 1.6;
    const gr = light.g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, lc); gr.addColorStop(1, 'rgba(0,0,0,0)');
    light.g.fillStyle = gr; light.g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    const g2 = glow.g.createRadialGradient(cx, cy, 0, cx, cy, rad * .7); g2.addColorStop(0, hexA(lc, .16)); g2.addColorStop(1, 'rgba(0,0,0,0)');
    glow.g.fillStyle = g2; glow.g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // v12 성능: 조명 점이 없는 맵(낮의 운동장)은 균일한 색조를 배경에 한 번만 곱해 두고, 매 프레임 화면 전체 합성(곱하기·더하기 2번)을 생략
  let hasLight = L.amb.toLowerCase() !== '#ffffff';
  if (hasLight && !L.list.length) { bg.g.globalCompositeOperation = 'multiply'; bg.g.fillStyle = L.amb; bg.g.fillRect(0, 0, W * 16, H * 16); bg.g.globalCompositeOperation = 'source-over'; hasLight = false; }
  return { id, def, W, H, grid, bg: bg.c, bgSrc: usePlate ? def.plateKey : 'tiles', props, inters, labels, rects, fxp, light: light.c, glow: glow.c, hasLight, evening: ev, name: def.name };
}
// 본관 '학교 축제' 라벨(story.js labels)이 배경판 위에 걸리도록 현수막 바탕만 그림(글자는 기존 labels 렌더링)
function drawPlateBanner(g, l) {
  const cx = Math.round(l.x * 16), cy = Math.round(l.y * 16), w = 140, h = 20;
  g.fillStyle = '#8a6a5a'; g.fillRect(cx - w / 2 - 4, cy - h / 2 - 3, 2, h + 14); g.fillRect(cx + w / 2 + 2, cy - h / 2 - 3, 2, h + 14);
  g.fillStyle = '#2a1e2c'; g.fillRect(cx - w / 2 - 2, cy - h / 2 - 2, w + 4, h + 4);
  g.fillStyle = '#c75a7a'; g.fillRect(cx - w / 2 - 1, cy - h / 2 - 1, w + 2, h + 2);
  g.fillStyle = '#f6e6ea'; g.fillRect(cx - w / 2, cy - h / 2, w, h); g.fillStyle = '#fff8fa'; g.fillRect(cx - w / 2, cy - h / 2, w, 2);
}
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

/* ---------------- 액터 ---------------- */
function actor(id, x, y, dir) { return { id, x, y, dir: dir || 0, frame: 0, at: 0, moving: false, visible: true, emote: null, emoteT: 0, phase: Math.random() * 2, target: null }; }
G.spriteSrc = {};
function spriteFor(id) {
  if (!G.sprites[id]) {
    const png = ART.charFrames(id); // v4: assets/characters/{id}_spritesheet.png (없거나 실패하면 null)
    if (png) { G.sprites[id] = png; G.spriteSrc[id] = 'png-direct'; }
    else { const p = STORY.PEOPLE[id]; G.sprites[id] = ART.chibiSet(p ? p.look : crowdLook(id)); G.spriteSrc[id] = 'procedural'; }
  }
  return G.sprites[id];
}
function crowdLook(id) {
  const r = ART.rng(hashStr(id)); const pk = a => a[Math.floor(r() * a.length)];
  const girl = r() < .5;
  const casual = r() < .3 ? pk(['hoodie', 'sweater']) : undefined;
  return { hair: pk(['#2a2020', '#4a2c22', '#6a4a2a', '#1d1b26', '#8a5a3a']), style: girl ? pk(['long', 'pony', 'bob']) : pk(['short']), skirt: girl, ribbon: girl, tie: pk(['#c8323c', '#2c5a8a', '#e8c547']), spiky: !girl && r() < .5, glasses: r() < .2,
    top: casual ? pk(['#c86a4a', '#4a7a5a', '#6a5a8a', '#c8a040']) : pk(['#26324c', '#26324c', '#2e3a5a']), casual, scrunchie: pk(['#e8434f', '#f3c23b', '#5aa0e8']), socks: pk(['white', 'black']), shoes: casual ? 'sneaker' : 'loafer', strap: r() < .35, eye: pk(['#4a2c24', '#2a2228', '#3a2a20']) };
}
function dirFrom(dx, dy) { if (Math.abs(dx) >= Math.abs(dy) * 0.95) return dx < 0 ? 1 : 2; return dy < 0 ? 3 : 0; }
function face(a, b) { a.dir = dirFrom(b.x - a.x, b.y - a.y); }

/* ---------------- 충돌 ---------------- */
function blocked(x, y, self) {
  const m = G.map, hw = 10, hh = 7, x0 = x - hw, x1 = x + hw, y0 = y - hh, y1 = y;
  for (let ty = Math.floor(y0 / TS); ty <= Math.floor(y1 / TS); ty++) for (let tx = Math.floor(x0 / TS); tx <= Math.floor(x1 / TS); tx++) {
    if (ty < 0 || tx < 0 || ty >= m.H || tx >= m.W) return true;
    if (SOLID.includes(m.grid[ty][tx])) return true;
  }
  for (const r of m.rects) if (x1 > r[0] && x0 < r[0] + r[2] && y1 > r[1] && y0 < r[1] + r[3]) return true;
  for (const n of G.npcs) {
    if (n === self || !n.visible || n.alpha < 0.5) continue;
    if (x1 > n.x - 11 && x0 < n.x + 11 && y1 > n.y - 9 && y0 < n.y + 1 && !(self && self.x + hw > n.x - 11 && self.x - hw < n.x + 11 && self.y > n.y - 9 && self.y - hh < n.y + 1)) return true; // 이미 겹쳐 있으면(장면 직후·예전 저장 위치) 막지 않아 빠져나올 수 있음
  }
  return false;
}
function distRect(px, py, r) { const dx = Math.max(r[0] - px, 0, px - (r[0] + r[2])), dy = Math.max(r[1] - py, 0, py - (r[1] + r[3])); return Math.hypot(dx, dy); }

/* ---------------- 맵 이동 ---------------- */
function placeB() { // 결말·후일담·타이틀처럼 대본이 자리를 정하는 장면에서만: 이안 옆에 세워 둠
  const p = G.player, B = G.B; if (!B) return;
  const back = [[0, -28], [28, 0], [-28, 0], [0, 28]][p.dir];
  B.x = p.x + back[0]; B.y = p.y + back[1]; if (blocked(B.x, B.y, B)) { B.x = p.x + 26; B.y = p.y; if (blocked(B.x, B.y, B)) { B.x = p.x - 26; } }
  B.dir = p.dir;
}
function loadMap(id, spawn, opts = {}) {
  const sc = !opts.npcs && G.mode !== 'title' ? STORY.scene(id) : null; if (sc && sc.lights) opts = Object.assign({}, opts, { lights: sc.lights }); // 전날·소집 장면의 인물 배치와 조명
  G.map = buildMap(id, opts); G.state.map = id;
  G.npcs = []; const p = G.player; p.x = spawn[0] * TS; p.y = spawn[1] * TS; p.dir = spawn[2] ?? 0; p.moving = false; p.frame = 0;
  if (blocked(p.x, p.y, p)) { // v11: 예전 저장 위치가 물건과 겹치면 가장 가까운 빈자리로
    const ANG = [4, 3, 5, 2, 6, 0, 8, 1, 7, 9, 15, 10, 14, 11, 13, 12]; // 아래쪽(구조물 앞)부터 찾음 — 지붕 뒤에 숨지 않게
    outer: for (const pass of [[4, 3, 5], ANG]) for (let r = 8; r < (pass.length === 3 ? 130 : 200); r += 8) for (const k of pass) { const a = k / 16 * Math.PI * 2, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!blocked(x, y, p)) { p.x = x; p.y = y; break outer; } }
  }
  // v13: when(flags) 이 있는 인물은 시간·사건 단계에 맞을 때만 나옴. mute 는 대화하지 않는 관객.
  G.npcs = (opts.npcs || (sc && sc.npcs) || G.map.def.npcs.filter(n => !n.when || n.when(G.state.flags))).map(n => { const a = actor(n.id, n.x * TS, n.y * TS, n.dir); a.sprite = spriteFor(n.id); a.homeDir = a.dir; a.mute = !!n.mute; a.turns = n.turns; return a; });
  // v11: 맵에 정해진 이동 지점이 있는 인물은 그 지점들을 돌며 머무름(결말 군중처럼 opts.npcs로 배치한 장면은 제외)
  if (!opts.npcs) for (const a of G.npcs) { const pts = ((sc ? sc.routes : G.map.def.routes) || {})[a.id]; if (pts && pts.length > 1) a.route = { pts, i: 0, wait: rnd(1, pts[0][2]), go: false }; }
  G.map.walk = null; walkGrid(); // v11: 이동 격자는 맵을 불러올 때 한 번 계산
  G.npcs.push(G.B); harinLoad(id, opts);
  if (!G.state.visited.includes(id)) G.state.visited.push(id);
  G.particles = []; G.barks = []; G.camFocus = null; updateCam(0, true); updateHUD();
  if (G.mode === 'play') { bgmPlay(bgmTrackFor(id)); G.enterT = 0.9; }
  save();
}
async function changeMap(to, spawn) {
  if (G.trans) return; G.trans = true; releaseRun(); sfx(G._doorSfx || 'door'); G._doorSfx = null;
  await wipe(true); if (G.halted) { G.trans = false; return; } loadMap(to, spawn); await sleep(90); await wipe(false); // v10: 픽셀 마름모 전환
  G.trans = false; if (!G.halted) { locToast(G.map.name); if (!await sceneCheck()) enterReaction(); }
}
async function fade(on) { $('#fade').classList.toggle('on', on); await sleep(370); }

/* ---------------- 일시 알림(단서 · 장소 · 목표 · 부가 활동) ----------------
   모든 알림이 여기를 거쳐 한 번에 하나씩만 보인다. 타이머는 항상 하나뿐이라 지난 알림이 새 알림을 끄지 않는다.
   ms = 등장부터 완전히 사라질 때까지. 끝나면 투명하게만 두지 않고 hidden 으로 치운다. */
const TOAST = { clue: 1500, goal: 1400, side: 1400, tip: 1500, place: 1100 }, STAR_AT = 600, STAR_MS = 880, TOAST_CUT = 120;
const TQ = { cur: null, wait: [], timer: 0, star: 0 };
const toastEl = t => $(t.kind === 'clue' ? '#clueToast' : '#locToast');
function toast(kind, text, label = '', key = kind + label + text) {
  const c = TQ.cur, same = kind === 'place' || kind === 'goal'; // 장소·목표는 가장 새로운 것만 의미가 있음
  if ((c && !c.out && c.key === key) || TQ.wait.some(w => w.key === key)) return; // 같은 알림이 이미 보이거나 기다리는 중
  if (same) TQ.wait = TQ.wait.filter(w => w.kind !== kind);
  const t = { kind, text, label, key, at: performance.now() }, i = kind === 'clue' ? TQ.wait.findIndex(w => w.kind !== 'clue') : -1;
  if (i < 0) TQ.wait.push(t); else TQ.wait.splice(i, 0, t); // 단서는 다른 알림보다 앞에
  if (!c) toastNext();
  else if (!c.out && ((kind === 'clue' && c.kind !== 'clue') || (same && c.kind === kind))) toastEnd(true);
}
function toastNext() {
  clearTimeout(TQ.timer); const now = performance.now();
  TQ.wait = TQ.wait.filter(w => w.kind !== 'place' || now - w.at < 2500); // 오래 기다린 장소 이름은 뒤늦게 띄우지 않음
  const t = TQ.cur = TQ.wait.shift() || null; if (!t) return;
  capOff();
  const e = toastEl(t); t.t0 = now;
  if (t.kind === 'clue') { $('#clueToastTitle').textContent = t.text; starStop(); TQ.star = setTimeout(starFly, STAR_AT); }
  else { e.textContent = ''; if (t.label) { const s = document.createElement('small'); s.textContent = t.label; e.append(s); } e.append(t.text); e.dataset.kind = t.kind; }
  e.style.setProperty('--life', TOAST[t.kind] + 'ms'); e.classList.remove('cut'); e.classList.add('hidden'); void e.offsetWidth; e.classList.remove('hidden');
  TQ.timer = setTimeout(toastEnd, TOAST[t.kind]);
}
function toastEnd(cut) { // cut: 다음 알림에 자리를 내주려고 빨리 끝냄
  const t = TQ.cur; if (!t || t.out) return; clearTimeout(TQ.timer); const e = toastEl(t);
  const close = () => { e.classList.add('hidden'); e.classList.remove('cut'); TQ.cur = null; toastNext(); };
  if (cut !== true) return close();
  t.out = true; e.classList.add('cut'); TQ.timer = setTimeout(close, TOAST_CUT);
  const newer = t.kind === 'goal' && TQ.wait.some(w => w.kind === 'goal');
  if (t.kind !== 'place' && !newer && performance.now() - t.t0 < 700) TQ.wait.push({ ...t, out: false }); // 단서에 밀려 거의 못 본 목표·활동 알림은 단서 뒤에 다시
}
function toastClear() { clearTimeout(TQ.timer); TQ.cur = null; TQ.wait = []; starStop(); ['#clueToast', '#locToast'].forEach(q => $(q).classList.add('hidden')); }
// 별이 단서 알림에서 수첩 버튼으로 날아감(단서 알림이 끝나기 전에 끝남)
function starStop() { clearTimeout(TQ.star); $('#flyStar').classList.add('hidden'); }
function starFly() {
  const f = $('#flyStar'), t = $('#clueToast'), n = $('#btnNote'), b = $('#topBtns'), x = t.offsetLeft + t.offsetWidth / 2 + 2, y = t.offsetTop + t.offsetHeight / 2 - 16;
  const nx = n.offsetWidth ? b.offsetLeft + n.offsetLeft + n.offsetWidth / 2 : 767, ny = n.offsetWidth ? b.offsetTop + n.offsetTop + n.offsetHeight / 2 : 45;
  for (const [k, v] of [['left', x], ['top', y]]) f.style[k] = v + 'px';
  f.style.setProperty('--dx', nx - 16 - x + 'px'); f.style.setProperty('--dy', ny - 16 - y + 'px'); f.style.setProperty('--life', STAR_MS + 'ms');
  f.classList.add('hidden'); void f.offsetWidth; f.classList.remove('hidden'); TQ.star = setTimeout(starStop, STAR_MS);
}
function capOff() { const c = $('#festCaption'); if (G.opOn || !c.classList.contains('place') || c.classList.contains('hidden')) return; G.capK = (G.capK || 0) + 1; c.classList.remove('on'); c.classList.add('hidden'); } // 장면 자막이 남아 있으면 자리를 비움
function locToast(t, kind = 'place', label, key) { toast(kind, t, label, key); }

/* ---------------- 업데이트 ---------------- */
function canMove() { return G.mode === 'play' && !G.dialogOpen && !G.modals.length && !G.trans && !G.rotBlocked; }
function update(dt) {
  G.t += dt;
  const st = G.state;
  if (st && st.flags.introDone && (G.mode === 'play' || G.mode === 'cutscene') && !G.modals.some(m => m === 'pause' || m === 'settings' || m === 'confirm') && !G.rotBlocked && !document.hidden) st.time += dt * 1000;
  const p = G.player;
  if (G.mode === 'play' && p) {
    let vx = 0, vy = 0;
    if (canMove()) {
      const k = G.input.keys;
      if (k.has('ArrowLeft') || k.has('KeyA')) vx -= 1; if (k.has('ArrowRight') || k.has('KeyD')) vx += 1;
      if (k.has('ArrowUp') || k.has('KeyW')) vy -= 1; if (k.has('ArrowDown') || k.has('KeyS')) vy += 1;
      if (G.input.jx || G.input.jy) { vx = G.input.jx; vy = G.input.jy; }
    }
    const len = Math.hypot(vx, vy);
    const wantRun = canMove() && len > 0.01 && (G.input.runBtn || G.input.keys.has('ShiftLeft') || G.input.keys.has('ShiftRight'));
    const running = wantRun && !STORY.carrying(); // 별의 트로피를 들고 있는 동안만 걷기(전날 복도→전시실)
    if (wantRun && !running && !(G.noRunT > G.t)) { G.noRunT = G.t + 6; bBark('뛰면 안 돼! 천천히, 천천히.', 2.4); }
    p.running = running; G.running = running;
    if (len > 0.01) {
      // 정규화 후 속도 → 대각선도 같은 속도. 프레임당 이동량 최대 225×0.05=11px < 충돌 상자 폭 20px → 벽 통과 없음
      const mag = Math.min(1, len); vx /= len; vy /= len; const sp = SPEED * (mag < .55 ? .6 : 1) * (running ? RUN_MULT : 1) * dt;
      const ox = p.x, oy = p.y;
      if (!blocked(p.x + vx * sp, p.y, p)) p.x += vx * sp;
      if (!blocked(p.x, p.y + vy * sp, p)) p.y += vy * sp;
      p.dir = dirFrom(vx, vy); p.moving = Math.hypot(p.x - ox, p.y - oy) > 0.05; // v11: 벽·물건에 막혀 못 움직이면 정지 프레임(v10의 '|| true' 제거)
    } else p.moving = false;
    G.target = canMove() || G.dialogOpen ? findTarget() : null;
  }
  // 컷신 이동
  for (const a of [p, ...G.npcs]) {
    if (!a || !a.target) continue;
    const dx = a.target.x - a.x, dy = a.target.y - a.y, d = Math.hypot(dx, dy), s = a.target.speed * dt;
    if (d <= s) { a.x = a.target.x; a.y = a.target.y; a.moving = false; const r = a.target.res; a.target = null; if (a.target === null && a.finalDir !== undefined) { a.dir = a.finalDir; a.finalDir = undefined; } r(); }
    else { a.x += dx / d * s; a.y += dy / d * s; a.dir = dirFrom(dx, dy); a.moving = true; }
  }
  // 애니메이션 — v10: 걷기 프레임 진행을 실제 이동 거리에 맞춤(달리기·느린 걸음·컷신 속도 모두 발이 미끄러지지 않음)
  for (const a of [p, ...G.npcs]) {
    if (!a) continue;
    const moved = a._lx === undefined ? 0 : Math.hypot(a.x - a._lx, a.y - a._ly); a._lx = a.x; a._ly = a.y;
    if (a.moving) {
      // v11: 걷기 4프레임(왼발→지나감→오른발→지나감)을 실제 이동 거리로 진행. 한 주기 걷기 56px / 달리기 66px → 달리면 발놀림도 빨라짐
      const step = Math.min(moved, SPEED * RUN_MULT * dt * 1.2); a.dist = (a.dist || 0) + step;
      const cyc = a.running ? 66 : 56; a.wf = Math.floor(a.dist / (cyc / 4)) % 4;
      a.at += step / SPEED; a.frame = [1, 0, 2, 0][Math.floor(a.at * WALK_RATE) % 4]; a.lookBase = undefined; a.lookLeft = 0; a.wasMoving = true; a.stopT = 0;
    } else {
      if (a.wasMoving) { a.wasMoving = false; a.idleT = 0; if (a.wf === 0 || a.wf === 2) { const q = (a.running ? 66 : 56) / 4; a.wf = a.wf + 1; a.dist = a.wf * q + Math.floor((a.dist || 0) / (q * 4)) * q * 4; a.stopT = 0.09; } } // 보폭 자세에서 멈추면 지나가는 자세를 한 박자 거쳐 정지
      a.idleT = (a.idleT || 0) + dt;
      if (a.stopT > 0) a.stopT -= dt; else if (a.idleT > 0.15) { a.dist = 0; a.wf = 0; } // 방향키를 바꾸는 짧은 순간엔 걸음 위상을 유지(재시작 시 튀지 않음)
      a.at = 0; a.frame = 0; a.running = false;
    }
    talkTick(a, dt);
    idleTick(a, dt);
    if (a !== p) { approachTick(a); if (a !== G.B) { personaTick(a, dt); routeTick(a, dt); postTick(a, dt); } }
    if (a.hold > 0) { a.hold -= dt; if (a.hold <= 0 && a.homeDir !== undefined && !a.noticed) a.dir = a.homeDir; }
    if (a.emoteT > 0) { a.emoteT -= dt; if (a.emoteT <= 0) { a.emote = null; a.emoteAmb = false; } }
  }
  harinTick(dt); guideTick(dt); laterTick(dt); barkTick(dt); bgmTick(dt); wipeTick(dt);
  if (G.focusFx) { G.focusFx.t += dt; if (G.focusFx.t > 1.1) G.focusFx = null; }
  if (G.enterT > 0) { G.enterT -= dt; }
  if (G.map) { updateCam(dt); updateParticles(dt); }
  updateTypewriter(dt); openingBarks(); walkTalk(dt);
  if (G.mode === 'play') { updateActButton(); updateRunButton(); const sx = p.x - G.cam.x, sy = p.y - G.cam.y; questTick(dt, sx, sy); $('#topBtns').classList.toggle('dim', sx > 640 && sy < 250); }
  G.saveT = (G.saveT || 0) + dt; if (G.saveT > 4 && G.mode === 'play') { G.saveT = 0; save(); }
}
G.teacherCome = async () => {
  const t = G.map && G.map.id === 'playground' && G.npcs.find(n => n.id === 'T1'); if (!t) return;
  t.home = [t.x / TS, t.y / TS]; t.hold = 99; const px = G.player.x / TS, py = G.player.y / TS;
  const legs = [[54.0, t.home[1]], [54.0, 9.8], [px + 1.5, py]];
  for (const [x, y] of legs) await moveTo(t, x, y, 170, 1);
  t.dir = 1; G.player.dir = 2;
};
G.teacherGo = () => {
  const t = G.npcs.find(n => n.id === 'T1' && n.home); if (!t) return;
  (async () => { for (const [x, y] of [[54.0, 9.8], [54.0, t.home[1]], t.home]) await moveTo(t, x, y, 150, 1); t.dir = 1; t.hold = 0; t.home = null; })();
};
function moveTo(a, tx, ty, speed = 110, finalDir) { return new Promise(res => { a.target = { x: tx * TS, y: ty * TS, speed, res }; a.finalDir = finalDir; }); }
function updateCam(dt, snap) {
  const m = G.map, mw = m.W * TS, mh = m.H * TS, f = G.camFocus || G.player;
  let tx = f.x - VW / 2, ty = f.y - 44 - VH / 2 + (G.dialogOpen && G.mode === 'play' ? 70 : 0);
  if (G.mode === 'title') { tx = 40 + Math.sin(G.t * 0.15) * 24; ty = 6 + Math.sin(G.t * 0.11) * 6; }
  tx = mw <= VW ? (mw - VW) / 2 : clamp(tx, 0, mw - VW);
  ty = mh <= VH ? (mh - VH) / 2 : clamp(ty, 0, mh - VH);
  const k = snap ? 1 : Math.min(1, dt * 7);
  G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k;
}

/* ---------------- 상호작용 ---------------- */
function npcAlert(id) {
  if (STORY.pre()) return id === 'B' && G.state.flags.eve === 1;
  if (id === 'B') return G.state.flags.introDone && !G.state.flags.bOpinion && STORY.quest().n === 5; // '하린과 의견 나누기'가 남았을 때
  const s = G.state, h = k => !!s.clues[k];
  switch (id) { case 'MJ': return !h('c3'); case 'JH': return !h('c4'); case 'SY': return !s.flags.syMet || (h('c2') && h('c3') && !h('c8')); case 'NR': return !s.flags.nrMet; default: return false; }
}
function findTarget() {
  const p = G.player; let best = null, bs = 1e9;
  for (const it of G.map.inters) { const d = distRect(p.x, p.y - 4, it.rect); if (d < 30 && d < bs) { bs = d; best = { kind: it.kind, it, name: it.name }; } }
  for (const n of G.npcs) {
    if (!n.visible || n.mute || !STORY.T[n.id]) continue;
    const d = Math.hypot(n.x - p.x, (n.y - p.y) * 1.25);
    if (n === G.B) { if (d < 52 && d + 8 < bs) { bs = d + 8; best = { kind: 'talk', npc: n, name: STORY.PEOPLE.B.name }; } }
    else if (d < 52 && d - 18 < bs) { bs = d - 18; best = { kind: 'talk', npc: n, name: (STORY.PEOPLE[n.id] || {}).name || '' }; }
  }
  return best;
}
function interDone(it) { if (STORY.pre()) return false; return it.kind === 'look' && (it.clue ? !!G.state.clues[it.clue] : !!G.state.inv[it.id]); }
async function act() {
  ensureAudio();
  if (G.dialogOpen) { dialogAdvance(); return; }
  if (!canMove()) return;
  const t = G.target; if (!t) { sfx('nope'); return; }
  GD.did.act = true;
  const p = G.player;
  if (t.kind === 'door') {
    const g = STORY.gate(t.it); if (g) { if (g.go) g.go(); else { sfx('nope'); await runDialog(g.say); } return; }
    if (!G.state.flags.introDone && G.map.id === 'playground' && t.it.id === 'pg_door') { await runDialog([['B', '들어가기 전에 축제 안내판부터 보자! 오늘 일정이 다 적혀 있을 거야.', 'smile'], ['SYS', '안내판은 본관 입구 오른쪽 초록 게시판입니다.']]); return; }
    if (/^booth_/.test(t.it.to)) G._doorSfx = 'boothIn'; else if (/^booth_/.test(G.map.id)) G._doorSfx = 'boothOut';
    changeMap(t.it.to, t.it.spawn); return;
  }
  if (t.kind === 'talk') {
    const n = t.npc; face(p, n); face(n, p); if (n === G.B) HB.nt = 3; G.state.met[n.id] = true;
    await runDialog(STORY.talk(n.id)); updateHUD();
    return;
  }
  const r = t.it.rect; face(p, { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 });
  if (t.it.prop || t.it.rect) { const ib = t.it.rect; burst(ib[0] + ib[2] / 2, ib[1], '#cfe8ff', 6); }
  if (!STORY.pre()) G.state.inv[t.it.id] = true; sfx('inspect');
  await runDialog(STORY.look(t.it.id));
}
G.objectiveToast = () => { updateHUD(); const Q = STORY.quest(); locToast(`「${Q.title}」`, 'goal', `목표 · ${Q.n}단계`, 'goal' + Q.n); sfx('select'); };
function boardTip(t) {
  if (G.state.flags.prologueDone && !G.state.flags.introDone && !G.state.flags.boardTip && t && t.it && t.it.id === 'pg_board') {
    G.state.flags.boardTip = true; locToast('조사 버튼으로 안내판을 확인하자', 'tip');
  }
}
function updateActButton() {
  boardTip(G.target);
  const b = $('#btnAct'), h = $('#actHint'), t = G.target;
  const key = t ? t.kind + (t.it ? t.it.id : t.npc.id) : '';
  if (key === G._actKey && !G.dialogOpen === !G._actDlg) return; G._actKey = key; G._actDlg = G.dialogOpen;
  if (G.dialogOpen) { $('#actIco').className = 'ico ico-dots'; $('#actLabel').textContent = '다음'; b.className = 'ready'; h.classList.add('hidden'); return; }
  if (!t) { $('#actIco').className = 'ico ico-search'; $('#actLabel').textContent = '조사'; b.className = 'disabled'; h.classList.add('hidden'); return; }
  const map = { door: ['door', '이동'], talk: ['talk', '대화'], look: ['search', '조사'] }[t.kind];
  $('#actIco').className = 'ico ico-' + map[0]; $('#actLabel').textContent = map[1]; b.className = 'ready';
  h.textContent = map[1] + ': ' + t.name + (t.kind === 'look' && interDone(t.it) ? ' (조사 완료)' : ''); h.classList.remove('hidden');
}

/* ---------------- 대화 ---------------- */
const DLG = { queue: [], resolve: null, typing: false, full: '', shown: 0, choices: null, sel: 0, waiting: false, blipN: 0 };
const portraitCache = {};
function getPortrait(who, face) {
  const png = ART.portraitPNG(who, face || 'normal'); if (png) return png; // assets/portraits/{id}.png (v5: A 포함)
  if (who === 'A') return G.aPortrait;
  const k = who + ':' + (face || 'normal');
  if (!portraitCache[k]) { const p = STORY.PEOPLE[who]; portraitCache[k] = ART.portrait(p && p.look ? p.look : crowdLook(who), face || 'normal'); }
  return portraitCache[k];
}
function runDialog(steps) {
  return new Promise(res => {
    DLG.queue = steps.slice(); DLG.resolve = res; G.dialogOpen = true; releaseRun(); $('#hud').classList.add('talking');
    G.input.jx = G.input.jy = 0; resetJoy();
    $('#dialog').classList.remove('hidden'); nextStep();
  });
}
G.pushSteps = steps => { DLG.queue.unshift(...steps); };
function nextStep() {
  DLG.choices = null; $('#dChoices').innerHTML = '';
  while (DLG.queue.length) {
    const s = DLG.queue.shift();
    if (Array.isArray(s)) { showLine(s[0], s[1], s[2]); return; }
    if (s.c) { showChoices(s.c.filter(o => !o.if || o.if())); return; }
    if (s.clue) { addClue(s.clue); continue; }
    if (s.test) { addTest(s.test[0], s.test[1]); continue; }
    if (s.say) { addSay(s.say); continue; }
    if (s.emote) { const a = s.emote[0] === 'A' ? G.player : G.npcs.find(n => n.id === s.emote[0]); if (a) { a.emote = s.emote[1]; a.emoteT = 1.4; a.emoteAmb = false; } sfx('select'); continue; }
    if (s.fn) {
      const r = s.fn();
      if (r && r.then) { $('#dialog').classList.add('hidden'); DLG.waiting = true; r.then(() => { DLG.waiting = false; if (G.dialogOpen) { $('#dialog').classList.remove('hidden'); nextStep(); } }); return; }
      continue;
    }
  }
  closeDialog();
}
function closeDialog() {
  endTalkMotion(); // v11: 대화가 끝나면 대기 동작으로
  G.dialogOpen = false; G.callOff = false; $('#dialog').classList.add('hidden'); $('#hud').classList.remove('talking'); G._actKey = null;
  const r = DLG.resolve; DLG.resolve = null; save(); updateHUD(); if (r) r();
  setTimeout(npcsLeave, 400);
}
// v13: 시간 단계가 바뀌어 이 맵에 있을 이유가 없어진 인물은 본관 쪽으로 걸어 나간다(다음 맵에서 제자리에 나타남)
function npcsLeave() {
  if (!G.map || !G.map.def || !G.map.def.npcs || G.mode !== 'play' || STORY.pre()) return; // 전날·소집 장면의 인물은 대본대로 움직임
  for (const n of G.npcs.slice()) {
    const ds = G.map.def.npcs.filter(x => x.id === n.id); if (!ds.length || ds.some(d => !d.when || d.when(G.state.flags)) || n.leaving) continue; // 자리만 바뀌는 인물은 다음에 이 맵에 올 때 새 자리에 있음
    n.leaving = true; n.mute = true; if (n.route) n.route = null;
    const door = G.map.id === 'playground' ? STORY.PG13.door : [n.x / TS, n.y / TS + 6];
    const legs = G.map.id === 'playground' && n.y / TS > 10.6 ? [[n.x / TS, 18.2], [door[0], 18.2], door] : [door];
    (async () => { for (const [x, y] of legs) await moveTo(n, x, y, 150, 1); G.npcs = G.npcs.filter(m => m !== n); })();
  }
}
function showLine(who, text, face) {
  const p = STORY.PEOPLE[who];
  lineGaze(who, face); // v10: 말하는 인물과 A가 서로 바라봄, 서윤은 괴로운 대사에서 시선을 피함
  lineMotion(who, face); // v11: 말하는 인물은 대화 몸동작, 듣는 인물은 끄덕임
  const nm = $('#dName'), pc = $('#portrait');
  if (who === 'SYS') { nm.textContent = face === 'pa' ? '교내 방송' : '…'; pc.classList.add('none'); }
  else {
    nm.textContent = (p ? p.name : who) + (who === 'B' && !bNear() && !G.callOff ? ' · 통화' : ''); pc.classList.remove('none');
    const g = pc.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, pc.width, pc.height); const img = getPortrait(who, face); if (img) { const w = img.width, h = img.height, dx = (pc.width - w) >> 1, dy = (pc.height - h) >> 1; g.drawImage(img, 0, 0, w, h, dx, dy, w, h); if (img.srcKey) ART.markDraw(img.srcKey); } // v8: 64×64 원본 → 64×64 대상(같은 크기, CSS 128 = 정수 2배)
  }
  $('#dNext').textContent = !G.state.flags.prologueDone && !(G.state.flags.eve >= 1) ? '대화창을 눌러 계속 ▼' : '▼'; // 게임의 첫 대화에서만 넘기는 방법을 알려 줌
  DLG.full = text; DLG.shown = 0; DLG.typing = true; $('#dText').textContent = ''; $('#dNext').classList.add('hidden');
}
function updateTypewriter(dt) {
  if (!DLG.typing) return;
  const cps = [28, 52, 110][G.settings.speed];
  const before = Math.floor(DLG.shown); DLG.shown += dt * cps; const n = Math.floor(DLG.shown);
  if (n !== before) { $('#dText').textContent = DLG.full.slice(0, n); if (n % 3 === 0) sfx('blip'); }
  if (n >= DLG.full.length) { DLG.typing = false; $('#dText').textContent = DLG.full; $('#dNext').classList.remove('hidden'); }
}
function dialogAdvance() {
  if (!G.dialogOpen || DLG.waiting) return;
  if (DLG.choices) return;
  if (DLG.typing) { DLG.typing = false; $('#dText').textContent = DLG.full; $('#dNext').classList.remove('hidden'); return; }
  nextStep();
}
function showChoices(opts) {
  DLG.choices = opts; DLG.sel = 0; $('#dNext').classList.add('hidden');
  const box = $('#dChoices'); box.innerHTML = ''; box.classList.toggle('many', opts.length > 5); // 선택지가 많으면 두 줄로
  opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'choice' + (i === 0 ? ' sel' : ''); b.textContent = o.t; b.addEventListener('click', e => { e.stopPropagation(); pickChoice(i); }); box.appendChild(b); });
}
function pickChoice(i) {
  const o = DLG.choices && DLG.choices[i]; if (!o) return; sfx('select');
  DLG.choices = null; DLG.queue.unshift(...o.s); nextStep();
}

/* ---------------- 단서 · 증언 ---------------- */
function has(id) { return !!G.state.clues[id]; }
function addClue(id) {
  if (has(id)) return;
  G.state.clues[id] = { n: true, at: Math.round(G.state.time / 1000), t: STORY.clock().t }; // t: 발견한 게임 속 시각(수첩 표시용)
  const c = STORY.CLUE[id];
  sfx('clue');
  toast('clue', c.title);
  burst(G.player.x, G.player.y - 70, '#ffd35a', 18);
  clueReaction(id); // v10: 화면 집중 효과 + A가 주위를 살피고 B가 놀랐다가 생각에 잠김
  if (STORY.ready() && !G.state.flags.readySaid) { G.state.flags.readySaid = true; DLG.queue.push({ emote: ['B', '!'] }, ['B', '이제 모든 조각이 모인 것 같아! 수첩의 [추리] 탭에서 최종 추리를 해 보자.', 'smile']); }
  updateHUD(); save();
}
function addSay(id) { const S = G.state.says || (G.state.says = {}); if (S[id]) return; G.state.sayN = (G.state.sayN || 0) + 1; S[id] = { ph: STORY.phaseN(), o: G.state.sayN }; const w = STORY.STATEMENTS[id] && STORY.STATEMENTS[id].who; if (w) G.state.met[w] = true; }
function addTest(who, text) { const l = G.state.tests[who] || (G.state.tests[who] = []); if (!l.includes(text)) l.push(text); G.state.met[who] = true; }

/* v11: 힌트 시스템 제거됨 — 대신 사건 목표(STORY.quest)가 '무엇을, 왜' 할지만 알려 준다 */
G.goMap = (to, spawn) => changeMap(to, spawn);
G.later = (sec, fn) => later(sec, fn);
G.sideDone = (title) => { later(0.3, () => { locToast(title, 'side', '부가 활동 완료'); sfx('chime'); }); save(); };
G.watchStage = async () => { // 도윤과 무대 공연 보기: 무대 쪽으로 시선 이동 → 짧은 공연 연출 → 복귀
  const q = STORY.OPENING.stage, back = G.camFocus; // v13: 축구장 안 메인 무대
  [G.player, bNear() ? G.B : null].forEach(a => { if (a && a.visible) a.dir = 1; });
  await camPan(q[0] * TS, q[1] * TS, 900); sfx('fanfare');
  for (let i = 0; i < 3; i++) { burst(q[0] * TS + (i - 1) * 60, (q[1] - 1.2) * TS, ['#f3c23b', '#f08bb0', '#5aa0e8'][i], 14); await sleep(420); }
  confetti(24); await sleep(1100);
  G.camFocus = back; updateCam(0, false);
};

/* ---------------- HUD ---------------- */
// 좌측 상단 미션 UI: 챕터와 시각은 작게, 지금 할 일 하나만 크게. 내용이 바뀐 때만 다시 쓰고 잠깐 강조한다
function drawMission() {
  const M = STORY.mission(), a = $('#questStage'), b = $('#questText'), t = $('#progress'), q = $('#quest');
  if (a.textContent !== M.chapter) a.textContent = M.chapter;
  if (t.textContent !== M.time) t.textContent = M.time;
  if (b.textContent === M.goal) return;
  const first = !b.textContent; b.textContent = M.goal;
  if (!first) { q.classList.remove('q-new'); void q.offsetWidth; q.classList.add('q-new'); }
}
// 이안이 미션 UI 뒤에 있을 때만 흐리게(sx, sy: 화면 속 이안의 발 위치) + 목표가 바뀌었는지 0.2초마다 확인
function questTick(dt, sx, sy) {
  const q = $('#quest');
  q.classList.toggle('dim', sx - 34 < q.offsetLeft + q.offsetWidth && sy - 100 < q.offsetTop + q.offsetHeight);
  G.questT = (G.questT || 0) - dt; if (G.questT <= 0) { G.questT = 0.2; drawMission(); }
}
function updateHUD() {
  if (!G.state) return;
  const Q = STORY.quest();
  drawMission();
  if (G.questN && Q.n > G.questN && G.mode === 'play') later(0.6, () => { locToast(`「${Q.title}」`, 'goal', `새 목표 · ${Q.n}단계`, 'goal' + Q.n); sfx('select'); });
  G.questN = Q.n;
  const anyNew = Object.values(G.state.clues).some(c => c.n);
  $('#noteNew').classList.toggle('hidden', !anyNew); $('#tabClueNew').classList.toggle('hidden', !anyNew);
}

/* ---------------- 렌더링 ---------------- */
function render() {
  ctx.setTransform(RK, 0, 0, RK, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#151022'; ctx.fillRect(0, 0, VW, VH);
  const m = G.map; if (!m) return;
  const cx = Math.round(G.cam.x / 2) * 2, cy = Math.round(G.cam.y / 2) * 2;
  ctx.drawImage(m.bg, 0, 0, m.W * 16, m.H * 16, -cx, -cy, m.W * TS, m.H * TS);
  if (m.bgSrc !== 'tiles') ART.markDraw(m.bgSrc);
  // y 정렬 그리기
  const list = [];
  for (const p of m.props) list.push({ y: p.sortY, p });
  for (const a of G.npcs) if (a.visible) list.push({ y: a.y, a });
  if (G.player && G.player.visible) list.push({ y: G.player.y, a: G.player });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) {
    if (d.p) ctx.drawImage(d.p.img, Math.round((d.p.x - cx) / 2) * 2, Math.round((d.p.y - cy) / 2) * 2, d.p.img.width * 2, d.p.img.height * 2);
    else drawActor(d.a, cx, cy);
  }
  drawAmbient(cx, cy); // v10: 깃발·풍선·무대 전구·창문 빛
  // 글자 라벨
  for (const l of m.labels) drawLabel(l, cx, cy);
  // 조명
  if (m.hasLight) {
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(m.light, 0, 0, m.W * 16, m.H * 16, -cx, -cy, m.W * TS, m.H * TS);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(m.glow, 0, 0, m.W * 16, m.H * 16, -cx, -cy, m.W * TS, m.H * TS);
    ctx.globalCompositeOperation = 'source-over';
  }
  drawGlows(cx, cy);   // v10: 가로등·트로피 빛(조명 위에 더함)
  drawParticles(cx, cy);
  if (G.mode === 'play' && !G.dialogOpen) drawInterIcons(cx, cy);
  for (const a of [G.player, ...G.npcs]) if (a && a.visible && a.emote) drawEmote(a, cx, cy);
  drawBarks(cx, cy); drawFocus(cx, cy); drawWipe();

}
function drawActor(a, cx, cy) {
  if (a.alpha !== undefined && a.alpha < 1) { const k = a.alpha; a.alpha = 1; ctx.globalAlpha = Math.max(0, k); drawActor(a, cx, cy); ctx.globalAlpha = 1; a.alpha = k; return; } // 하린이 문을 드나들 때
  const x = Math.round((a.x - cx) / 2) * 2, y = Math.round((a.y - cy) / 2) * 2; // v11: 도트 격자(2px)에 맞춤 → 배경 도트와 어긋나지 않음
  // 발밑 그림자: 발끝(화면 y+2) 바로 아래 납작한 타원 — 전원 같은 기준점이라 그림자도 같은 위치
  ctx.fillStyle = 'rgba(20,10,30,.28)'; ctx.fillRect(x - 10, y - 2, 20, 2); ctx.fillRect(x - 13, y, 26, 2); ctx.fillRect(x - 10, y + 2, 20, 2);
  const carry = a === G.player && G.mode !== 'title' && STORY.carrying(); if (carry && a.dir === 3) drawCarry(x, y, 3);
  const set = a.id === 'A' ? G.aFrames : a.sprite;
  let f = set[a.dir][a.frame];
  if ((a.moving || a.stopT > 0) && set.walk) f = set.walk[a.dir][a.wf || 0];                 // v11 걷기 4프레임
  else if (!a.moving && a.talkK !== null && a.talkK !== undefined && set.talk && !(a.flinchT > 0)) { f = set.talk[a.dir][a.talkK]; }  // v11 대화 몸동작
  else if (!a.moving && a.flinchT > 0 && set.idle) f = set.idle[a.dir][2];                  // 지호 움찔
  // v10 대기: 깜빡임·숨 들이쉼·무게중심 이동은 전용 프레임(assets/characters/{id}_idle.png)으로 — 몸을 잘라 내리지 않음
  if (!a.moving && !(a.stopT > 0) && (a.talkK === null || a.talkK === undefined) && !(a.flinchT > 0) && a.idleK !== null && a.idleK !== undefined && set.idle) f = set.idle[a.dir][a.idleK];
  if (f.image) { // PNG 시트 원본에서 직접 (픽셀 읽기 없음). 발끝 47행 → 화면 y+2
    const dx = x - f.ax * 2, dy = y + 2 - (f.foot + 1) * 2;
    ctx.drawImage(f.image, f.sx, f.sy, f.sw, f.sh, dx, dy, f.sw * 2, f.sh * 2);
    ART.markDraw(f.key); if (carry && a.dir !== 3) drawCarry(x, y, a.dir); return;
  }
  // 대체 그래픽(시트를 못 불러온 경우): 크기 그대로 한 장
  let img, ax, w, h;
  if (f.c) { img = f.c; ax = f.ax; w = f.w; h = f.h; } else { img = f; w = img.width; h = img.height; ax = w >> 1; }
  ctx.drawImage(img, 0, 0, w, h, x - ax * 2, y - h * 2 + 2, w * 2, h * 2);
}
function drawLabel(l, cx, cy) {
  const size = (l.size || 11) >= 16 ? 24 : 12;
  ctx.font = `${size}px ${size >= 24 ? "'Galmuri14','Galmuri11'" : "'Galmuri11'"}, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const x = Math.round(l.x * TS - cx), y = Math.round(l.y * TS - cy);
  if (l.plate) { const w = Math.ceil(ctx.measureText(l.t).width) + 14; ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - w / 2 - 2, y - 10, w + 4, 20); ctx.fillStyle = l.plate; ctx.fillRect(x - w / 2, y - 8, w, 16); ctx.fillStyle = '#fff4dc'; ctx.fillText(l.t, x, y + 1); return; }
  ctx.fillStyle = l.color || '#3a2a2a'; ctx.fillText(l.t, x, y + 1);
}
function icon(name, x, y, s) { const ic = ART.ICONS[name]; if (ic) ctx.drawImage(ic.c, 0, 0, 12, 12, Math.round(x - 6 * s), Math.round(y - 6 * s), 12 * s, 12 * s); }
function drawInterIcons(cx, cy) {
  const p = G.player, t = G.target;
  for (const it of G.map.inters) {
    const r = it.rect; const ix = r[0] + r[2] / 2; const iy = it.prop ? it.prop.y - 10 : r[1] - 26;
    const d = Math.hypot(ix - p.x, (r[1] + r[3] / 2) - p.y);
    const isT = t && t.it === it;
    if (d > 190 && !isT) continue;
    const name = it.kind === 'door' ? 'door' : interDone(it) ? 'check' : 'search';
    const bob = isT ? Math.round(Math.sin(G.t * 6) * 3) : 0;
    if (isT) { ctx.fillStyle = 'rgba(24,20,44,.85)'; ctx.fillRect(ix - cx - 22, iy - cy - 22 + bob, 44, 40); ctx.fillStyle = '#ffd35a'; ctx.fillRect(ix - cx - 22, iy - cy - 22 + bob, 44, 2); ctx.fillRect(ix - cx - 22, iy - cy + 16 + bob, 44, 2); ctx.fillRect(ix - cx - 4, iy - cy + 18 + bob, 8, 4); icon(name, ix - cx, iy - cy - 2 + bob, 3); }
    else { ctx.globalAlpha = .8; icon(name, ix - cx, iy - cy, 2); ctx.globalAlpha = 1; }
  }
  for (const n of G.npcs) {
    if (!n.visible) continue;
    const isT = t && t.npc === n, alert = npcAlert(n.id);
    const d = Math.hypot(n.x - p.x, n.y - p.y); if (d > 220 && !alert) continue;
    const x = n.x - cx, y = n.y - cy - 96 + (isT ? Math.round(Math.sin(G.t * 6) * 3) : 0);
    if (alert) icon('exclaim', x, y - (isT ? 0 : Math.round(Math.abs(Math.sin(G.t * 3)) * 4)), isT ? 3 : 2);
    else if (isT) { ctx.fillStyle = 'rgba(24,20,44,.85)'; ctx.fillRect(x - 20, y - 18, 40, 34); icon('talk', x, y, 3); }
    else { ctx.globalAlpha = .7; icon('dots', x, y + 8, 2); ctx.globalAlpha = 1; }
  }
}
function drawEmote(a, cx, cy) {
  const name = { '!': 'exclaim', '?': 'question', music: 'music', clock: 'clock', search: 'search' }[a.emote] || 'dots';
  if (a.emoteAmb) { // v10: 혼자 하는 행동(작은 말풍선, 살짝 떠오름)
    const x = Math.round(a.x - cx), y = Math.round(a.y - cy - 104 - Math.min(1, (1.6 - a.emoteT) * 4) * 4);
    ctx.globalAlpha = Math.min(1, a.emoteT * 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 13, y - 13, 26, 24); ctx.fillStyle = '#1a1426'; ctx.fillRect(x - 13, y - 13, 26, 2); ctx.fillRect(x - 13, y + 9, 26, 2); ctx.fillRect(x - 13, y - 13, 2, 24); ctx.fillRect(x + 11, y - 13, 2, 24); ctx.fillRect(x - 3, y + 11, 6, 2);
    icon(name, x, y - 1, 1.5); ctx.globalAlpha = 1; return;
  }
  const x = a.x - cx, y = a.y - cy - 100 - Math.round(Math.max(0, a.emoteT - 1.1) * 30);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 18, y - 18, 36, 32); ctx.fillStyle = '#1a1426'; ctx.fillRect(x - 18, y - 18, 36, 2); ctx.fillRect(x - 18, y + 12, 36, 2); ctx.fillRect(x - 18, y - 18, 2, 32); ctx.fillRect(x + 16, y - 18, 2, 32); ctx.fillRect(x - 4, y + 14, 8, 4);
  icon(name, x, y - 2, 2);
}

/* ---------------- 파티클 ---------------- */
function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 120; G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: .7 + Math.random() * .4, col, sz: 4, g: 160, kind: 'spark' }); } }
function confetti(n) { const cols = ['#e8434f', '#f3c23b', '#5aa0e8', '#4bb36b', '#b06ad8', '#f08bb0', '#fff']; for (let i = 0; i < n; i++) G.particles.push({ x: G.cam.x + Math.random() * VW, y: G.cam.y - 10 - Math.random() * 200, vx: (Math.random() - .5) * 40, vy: 60 + Math.random() * 60, life: 6, col: cols[i % cols.length], sz: 4, g: 0, kind: 'conf', ph: Math.random() * 6 }); }
function updateParticles(dt) {
  ambientParticles(dt); // v10
  const kind = G.map.def.particles, ps = G.particles;
  if (kind === 'leaves' && Math.random() < dt * 3 && ps.length < 60) ps.push({ x: G.cam.x + Math.random() * VW, y: G.cam.y - 10, vx: 20 + Math.random() * 30, vy: 30 + Math.random() * 25, life: 14, col: ['#e08a2e', '#c9502e', '#e8b840', '#d86a2a'][Math.floor(Math.random() * 4)], sz: 4, g: 0, kind: 'leaf', ph: Math.random() * 6 });
  if (kind === 'dust' && Math.random() < dt * 4 && ps.length < 40) ps.push({ x: G.cam.x + Math.random() * VW, y: G.cam.y + 80 + Math.random() * (VH - 120), vx: (Math.random() - .5) * 8, vy: -4 - Math.random() * 6, life: 4 + Math.random() * 3, col: '#ffe8b0', sz: 2, g: 0, kind: 'dust', ph: Math.random() * 6 });
  if (kind === 'sparkle' && Math.random() < dt * 2.5 && ps.length < 30) ps.push({ x: 18 * TS + (Math.random() - .5) * 140, y: 11 * TS + (Math.random() - .5) * 100, vx: 0, vy: -6, life: 1.2, col: '#fff4c0', sz: 2, g: 0, kind: 'star' });
  if (G.map.evening && G.state.flags.trophyBack && Math.random() < dt * 4 && ps.length < 120) confetti(1);
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i]; p.life -= dt; if (p.life <= 0) { ps.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'leaf' || p.kind === 'conf') { p.ph += dt * 4; p.x += Math.sin(p.ph) * 0.6; }
    if (p.kind === 'steam') { p.ph += dt * 2; p.x += Math.sin(p.ph) * 0.3; }
  }
}
function drawParticles(cx, cy) {
  for (const p of G.particles) {
    const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
    if (p.kind === 'leaf' || p.kind === 'conf') { const w = Math.abs(Math.sin(p.ph)) > .5 ? 4 : 2; ctx.fillStyle = p.col; ctx.fillRect(x, y, w, 4); }
    else if (p.kind === 'star') { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.fillRect(x - 1, y - 4, 2, 8); ctx.fillRect(x - 4, y - 1, 8, 2); ctx.globalAlpha = 1; }
    else if (p.kind === 'steam') { const k = Math.min(1, p.life / 1.6); ctx.globalAlpha = 0.45 * k; ctx.fillStyle = p.col; const sz = p.life > 1.2 ? 4 : 6; ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, sz, sz); ctx.globalAlpha = 1; }
    else if (p.kind === 'twinkle') { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.fillRect(x - 1, y - 3, 2, 6); ctx.fillRect(x - 3, y - 1, 6, 2); ctx.globalAlpha = 1; }
    else if (p.kind === 'bead') { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = '#2a1e2c'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = p.col; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.globalAlpha = 1; }
    else if (p.kind === 'dust') { ctx.globalAlpha = .4 + .4 * Math.sin(G.t * 3 + p.ph); ctx.fillStyle = p.col; ctx.fillRect(x, y, 2, 2); ctx.globalAlpha = 1; }
    else { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.fillRect(x - 2, y - 2, p.sz, p.sz); ctx.globalAlpha = 1; }
  }
}

/* ---------------- 조작 안내(모바일 터치 기준) ----------------
   새 게임의 첫 조작에서만. 실제 버튼을 강조하고 그 옆에 한 줄로 설명한다. 직접 해 보거나 [다음]을 누르면 넘어간다.
   게임을 멈추지 않으며, 대화·수첩·장면 중에는 숨는다. 다 보면 flags.guide. 다시 보기: 일시정지 → 조작 안내 */
const GD = { on: false, i: -1, move: 0, run: 0, ok: 0, did: {} };
const GUIDE = [
  { el: '#joy', at: 'g-joy', t: '이동', d: '화면 왼쪽을 누른 채 밀면 그쪽으로 걸어요.', done: () => GD.move > 0.8 },
  { el: '#btnRun', at: 'g-run', t: '달리기', d: '움직이면서 [달리기]를 누르고 있어요.', done: () => GD.run > 0.6 },
  { el: '#btnAct', at: 'g-act', t: '조사 · 대화 · 이동', d: '사람·물건·문에 다가가 버튼이 밝아지면 누르세요.', done: () => GD.did.act },
  { el: '#btnNote', at: 'g-note', t: '수첩', d: '할 일과 단서는 여기에. 목록은 위아래로 밀어 보세요.', done: () => GD.did.note },
];
function guideShow(i) {
  document.querySelectorAll('.guide-on').forEach(e => e.classList.remove('guide-on')); GD.i = i; GD.ok = 0;
  const g = GUIDE[i], c = $('#guide'); if (!g) { GD.on = false; c.className = 'hidden'; if (G.state) { G.state.flags.guide = true; save(); } return; }
  $('#guideT').textContent = g.t; $('#guideD').textContent = g.d; $('#guideN').textContent = `${i + 1}/${GUIDE.length}`; $('#guideNext').textContent = i === GUIDE.length - 1 ? '확인' : '다음';
  c.className = g.at; $(g.el).classList.add('guide-on');
}
G.guide = () => { Object.assign(GD, { on: true, move: 0, run: 0, did: {} }); guideShow(0); $('#guide').classList.add('off'); };
function guideStop() { GD.on = false; document.querySelectorAll('.guide-on').forEach(e => e.classList.remove('guide-on')); $('#guide').className = 'hidden'; }
function guideTick(dt) {
  if (!GD.on) return; const f = G.state && G.state.flags;
  if (!f || G.mode !== 'play') { guideStop(); return; }
  if (f.eve >= 3 || f.introDone) { guideShow(GUIDE.length); return; } // 이미 진행했으면 조용히 끝냄
  const show = canMove() && !G.opOn; $('#guide').classList.toggle('off', !show); if (!show) return;
  if (G.player.moving) { GD.move += dt; if (G.running) GD.run += dt; }
  if (GD.ok > 0) { GD.ok -= dt; if (GD.ok <= 0) { let i = GD.i + 1; while (GUIDE[i] && GUIDE[i].done()) i++; guideShow(i); } return; }
  if (GUIDE[GD.i].done()) { GD.ok = 0.8; $('#guideD').textContent = '✔ 좋아요!'; sfx('select'); }
}
$('#guideNext').addEventListener('click', e => { e.stopPropagation(); sfx('select'); let i = GD.i + 1; while (GUIDE[i] && GUIDE[i].done()) i++; guideShow(i); });

/* ---------------- 입력 ---------------- */
function ensureAudio() { try { if (!AU.ctx) AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (AU.ctx.state === 'suspended') AU.ctx.resume(); } catch (e) { } }
const game = $('#game');
function localPt(e) { const r = game.getBoundingClientRect(); return { x: (e.clientX - r.left) / G.scale, y: (e.clientY - r.top) / G.scale }; }
const JOY = { rest: true, cx: 0, cy: 0 };
function joyRadius() { return [56, 64, 74][G.settings.joy]; } // v7: 작게·보통·크게 = 112·128·148px
function applyJoySize() { const s = joyRadius() * 2; const j = $('#joy'); j.style.width = j.style.height = s + 'px'; const k = $('#joyKnob'); const ks = Math.round(s * .41); /* v7: 보통 128 → 노브 52 */ k.style.width = k.style.height = ks + 'px'; k.style.margin = `${-ks / 2}px 0 0 ${-ks / 2}px`; resetJoy(); }
function resetJoy() { const j = $('#joy'); j.style.left = '34px'; j.style.top = (VH - 30 - joyRadius() * 2) + 'px'; $('#joyKnob').style.transform = ''; JOY.rest = true; G.input.jx = G.input.jy = 0; G.input.joyId = null; j.classList.remove('active'); }
function setJoy(pt) {
  const R = joyRadius(); let dx = pt.x - JOY.cx, dy = pt.y - JOY.cy; const d = Math.hypot(dx, dy);
  const kd = Math.min(d, R); const kx = d ? dx / d * kd : 0, ky = d ? dy / d * kd : 0;
  $('#joyKnob').style.transform = `translate(${kx}px,${ky}px)`;
  const mag = d / R;
  if (mag < 0.2) { G.input.jx = G.input.jy = 0; return; }
  const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); // 8방향
  const m = Math.min(1, mag); G.input.jx = Math.cos(ang) * m; G.input.jy = Math.sin(ang) * m;
  if (Math.abs(G.input.jx) < 1e-6) G.input.jx = 0; if (Math.abs(G.input.jy) < 1e-6) G.input.jy = 0;
}
const jz = $('#joyZone');
jz.addEventListener('pointerdown', e => {
  e.preventDefault(); ensureAudio();
  if (G.input.joyId !== null || !canMove()) return;
  G.input.joyId = e.pointerId; try { jz.setPointerCapture(e.pointerId); } catch (_) { }
  const pt = localPt(e), R = joyRadius();
  JOY.cx = clamp(pt.x, R + 6, VW * .46 - R); JOY.cy = clamp(pt.y, VH * .36 + R, VH - R - 6);
  const j = $('#joy'); j.style.left = (JOY.cx - R) + 'px'; j.style.top = (JOY.cy - R) + 'px'; j.classList.add('active'); JOY.rest = false;
  setJoy(pt);
});
jz.addEventListener('pointermove', e => { if (e.pointerId !== G.input.joyId) return; e.preventDefault(); if (!canMove()) { resetJoy(); return; } setJoy(localPt(e)); });
const endJoy = e => { if (e.pointerId !== G.input.joyId) return; try { jz.releasePointerCapture(e.pointerId); } catch (_) { } resetJoy(); };
jz.addEventListener('pointerup', endJoy); jz.addEventListener('pointercancel', endJoy); jz.addEventListener('lostpointercapture', endJoy);

// 달리기 버튼(누르고 있는 동안만) — 조이스틱과 별도 포인터라 동시 터치 가능
const runBtn = $('#btnRun');
function releaseRun() {
  G.input.runBtn = false; G.input.keys.delete('ShiftLeft'); G.input.keys.delete('ShiftRight');
  if (G.input.runId !== null) { try { runBtn.releasePointerCapture(G.input.runId); } catch (_) { } G.input.runId = null; }
  runBtn.classList.remove('running');
}
runBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); ensureAudio();
  if (!canMove()) return;
  G.input.runBtn = true; G.input.runId = e.pointerId; try { runBtn.setPointerCapture(e.pointerId); } catch (_) { }
  runBtn.classList.add('running');
});
const endRun = e => { if (G.input.runId !== null && e.pointerId !== G.input.runId) return; G.input.runBtn = false; G.input.runId = null; runBtn.classList.remove('running'); };
runBtn.addEventListener('pointerup', endRun); runBtn.addEventListener('pointercancel', endRun); runBtn.addEventListener('lostpointercapture', endRun);
runBtn.addEventListener('contextmenu', e => e.preventDefault());
function updateRunButton() {
  const off = !canMove();
  if (off && G.input.runBtn) releaseRun();
  runBtn.classList.toggle('disabled', off);
  runBtn.classList.toggle('running', G.input.runBtn && !off);
}

const actBtn = $('#btnAct');
actBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); act(); });
$('#dialog').addEventListener('pointerdown', e => { if (e.target.closest('.choice')) return; e.preventDefault(); dialogAdvance(); });

window.addEventListener('keydown', e => {
  if (G.halted) return;
  const k = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(k)) e.preventDefault();
  if (e.repeat && ['KeyE', 'Enter', 'Space'].includes(k)) return;
  G.input.keys.add(k);
  if (G.opOn && k === 'Escape') { skipOpening(); return; } // v12 도입부 건너뛰기
  if (G.mode === 'title' && !G.modals.length) return;
  if (DLG.choices && G.dialogOpen) {
    if (k === 'ArrowUp' || k === 'KeyW') { DLG.sel = (DLG.sel + DLG.choices.length - 1) % DLG.choices.length; markSel(); return; }
    if (k === 'ArrowDown' || k === 'KeyS') { DLG.sel = (DLG.sel + 1) % DLG.choices.length; markSel(); return; }
    if (k === 'Enter' || k === 'KeyE' || k === 'Space') { pickChoice(DLG.sel); return; }
    const n = parseInt(e.key); if (n >= 1 && n <= DLG.choices.length) { pickChoice(n - 1); return; }
  }
  if (k === 'Escape') { if (G.modals.length) closeTopModal(); else if (G.mode === 'play' && !G.dialogOpen) openModal('pause'); return; }
  if (G.modals.includes('deduction')) { const n = parseInt(e.key); if (n >= 1 && n <= 4) { const b = document.querySelectorAll('#dedOpts .choice')[n - 1]; if (b && !b.disabled) b.click(); } return; }
  if (G.modals.length) return;
  if (k === 'KeyE' || k === 'Enter' || k === 'Space') act();
  if ((k === 'Tab' || k === 'KeyN') && G.mode === 'play' && !G.dialogOpen) openNotebook();
});
window.addEventListener('keyup', e => G.input.keys.delete(e.code));
window.addEventListener('blur', () => { G.input.keys.clear(); resetJoy(); releaseRun(); });
function markSel() { document.querySelectorAll('#dChoices .choice').forEach((b, i) => b.classList.toggle('sel', i === DLG.sel)); }

// 브라우저 스크롤·확대 방지
/* 터치 규칙: 스크롤되는 UI 는 .scroll-y 하나로 표시한다(style.css 의 같은 이름 규칙과 짝).
   - .scroll-y 안: 브라우저의 기본 세로 스크롤에 맡긴다. 버튼 위에서 밀어도 스크롤되고, 그때는 click 이 생기지 않는다.
   - 그 밖(캔버스·조이스틱·패널 바깥, 스크롤할 내용이 없는 영역): 화면이 끌려 움직이지 않게 막는다. */
const NO_CHAIN = !(window.CSS && CSS.supports && CSS.supports('overscroll-behavior', 'contain')); // 예전 iOS(16 미만)만 끝에서 직접 막음
let touchY = 0;
function scrollAreaOf(t) { for (let e = t && t.closest ? t.closest('.scroll-y') : null; e; e = e.parentElement && e.parentElement.closest('.scroll-y')) if (e.scrollHeight > e.clientHeight + 1) return e; return null; }
document.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchmove', e => {
  if (!e.cancelable) return;
  const a = scrollAreaOf(e.target); if (!a) { e.preventDefault(); return; }
  if (NO_CHAIN) { const dy = e.touches[0].clientY - touchY; if ((dy > 0 && a.scrollTop <= 0) || (dy < 0 && a.scrollTop + a.clientHeight >= a.scrollHeight - 1)) e.preventDefault(); }
}, { passive: false });
['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
// 한 번의 터치가 두 번 먹지 않게: 대화창을 누른 손가락이, 그 순간 같은 자리에 나타난 선택지·[다음]까지 누르던 문제.
// 버튼은 그 버튼 위에서 누르기 시작한 경우에만 반응한다(키보드로 누른 것과 코드에서 부른 click 은 그대로).
let downBtn = null;
document.addEventListener('pointerdown', e => { downBtn = e.target.closest ? e.target.closest('button') : null; }, true);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.isTrusted && e.detail !== 0 && b !== downBtn) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); G.input.keys.clear(); resetJoy(); releaseRun(); } });

/* ---------------- 화면 맞춤 · 회전 ---------------- */
function fit() {
  const vv = window.visualViewport; const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
  if (document.activeElement && document.activeElement.tagName === 'TEXTAREA' && Math.abs(vw - G.fitW) < 2 && vh < G.fitH) return; // 메모 입력 중 키보드로 높이만 줄어든 경우
  G.fitW = vw; G.fitH = vh;
  const s = Math.min(vw / VW, vh / VH); G.scale = s;
  game.classList.toggle('ui-sm', s < 0.85); // 휴대폰처럼 작게 축소되는 화면: UI 글자를 한 단계 키움(style.css)
  game.style.transform = `translate(${Math.round((vw - VW * s) / 2)}px,${Math.round((vh - VH * s) / 2)}px) scale(${s})`;
  // v11: 표시 캔버스 = 실제 기기 픽셀 크기, 그리기 캔버스 = 정수배(1 또는 2). 도트 1개(=게임 2px)가 항상 정수 픽셀로 그려짐
  const dpr = window.devicePixelRatio || 1, t = s * dpr;
  const dw = Math.max(1, Math.round(VW * t)), dh = Math.max(1, Math.round(VH * t));
  RK = Math.max(1, Math.min(2, Math.ceil(t - 0.02)));
  if (cv.width !== dw || cv.height !== dh) { cv.width = dw; cv.height = dh; }
  if (off.width !== VW * RK) { off.width = VW * RK; off.height = VH * RK; ctx.imageSmoothingEnabled = false; }
  G.render = { dpr, t, dw, dh, k: RK };
  const portrait = vh > vw;
  $('#rotate').classList.toggle('show', portrait); G.rotBlocked = portrait;
  if (portrait) { resetJoy(); G.input.keys.clear(); releaseRun(); }
}
window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 200));
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);

/* ---------------- 모달 ---------------- */
function openModal(id) {
  releaseRun(); if (!G.modals.includes(id)) G.modals.push(id);
  const el = $('#' + (id === 'pause' ? 'pauseMenu' : id));
  if (id === 'notebook') { clearTimeout(G.bookT); el.classList.remove('closing'); } // v10: 종이책 펼치기(CSS)
  el.classList.remove('hidden'); resetJoy(); sfx(id === 'notebook' ? 'page' : 'open');
  if (id === 'pause') bgmDuck(true);
}
function closeModal(id) {
  G.modals = G.modals.filter(m => m !== id);
  if (id === 'evPick' && G.evResolve) { const r = G.evResolve; G.evResolve = null; r(); }
  const el = $('#' + (id === 'pause' ? 'pauseMenu' : id));
  if (id === 'notebook' && !el.classList.contains('hidden')) { // v10: 덮는 동작 0.2초 뒤 숨김(상태는 바로 닫힘)
    el.classList.add('closing'); clearTimeout(G.bookT);
    G.bookT = setTimeout(() => { el.classList.remove('closing'); if (!G.modals.includes('notebook')) el.classList.add('hidden'); }, 200);
  } else el.classList.add('hidden');
  sfx(id === 'notebook' ? 'page' : 'close'); if (id === 'notebook') updateHUD();
  if (id === 'pause') bgmDuck(false);
}
function closeTopModal() { const id = G.modals[G.modals.length - 1]; if (!id || id === 'confirm') return; if (id === 'mini') { G.mini.close(false); return; } if (id === 'notice') { $('#noticeOk').click(); return; } closeModal(id); }
function confirmBox(text, o = {}) { return new Promise(res => { $('#confirmText').textContent = text; $('#confirmYes').textContent = o.yes || '예'; $('#confirmNo').textContent = o.no || '아니요'; $('#confirmYes').classList.toggle('danger', !!o.danger); const sb = $('#confirmSub'); sb.textContent = o.sub || ''; sb.classList.toggle('hidden', !o.sub); openModal('confirm'); const y = $('#confirmYes'), n = $('#confirmNo'); const done = v => { y.onclick = n.onclick = null; closeModal('confirm'); res(v); }; y.onclick = () => done(true); n.onclick = () => done(false); }); }
function notice(title, text) { return new Promise(res => { $('#noticeTitle').textContent = title; $('#noticeText').textContent = text; openModal('notice'); $('#noticeOk').onclick = () => { closeModal('notice'); res(); }; }); }

$('#btnNote').addEventListener('click', () => { if (G.mode === 'play' && !G.dialogOpen) openNotebook(); });
$('#btnPause').addEventListener('click', () => { if (G.mode === 'play' && !G.dialogOpen && !G.trans) openModal('pause'); });
$('#btnSettings').addEventListener('click', () => { if (G.mode === 'play' && !G.dialogOpen && !G.trans) openSettings(); });
$('#pmResume').onclick = () => closeModal('pause');
$('#pmNote').onclick = () => { closeModal('pause'); openNotebook(); };
$('#pmSettings').onclick = () => openSettings();
$('#pmHelp').onclick = () => { sfx('select'); openModal('help'); }; $('#helpClose').onclick = () => closeModal('help');
$('#pmTitle').onclick = () => { save(); closeModal('pause'); toTitle(); };
$('#pmQuit').onclick = () => quitGame();

function openSettings() { renderSettings(); clearInterval(previewT); $('#setPreview').textContent = SPEED_SAMPLE; openModal('settings'); }
const SPEED_SAMPLE = '이 속도로 대사가 표시됩니다.';
let previewT = null;
function renderSettings() {
  const cur = { sound: G.settings.sound ? 1 : 0, speed: G.settings.speed, joy: G.settings.joy, bgm: G.settings.bgm ? 1 : 0, bgmVol: G.settings.bgmVol, sfxVol: G.settings.sfxVol || 2 };
  const st = $('#bgmStatus'); if (st) st.textContent = BGM.licensed && !BGM.failed.size ? '' : '배경음악: 게임용 자작 칩튠';
  document.querySelectorAll('#settings .seg').forEach(seg => seg.querySelectorAll('button').forEach(b => { const on = +b.dataset.v === cur[seg.dataset.key]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
}
function playSpeedPreview() {
  clearInterval(previewT); const el = $('#setPreview'); let n = 0; el.textContent = '';
  const cps = [28, 52, 110][G.settings.speed];
  previewT = setInterval(() => { n++; el.textContent = SPEED_SAMPLE.slice(0, n); if (n >= SPEED_SAMPLE.length) clearInterval(previewT); }, 1000 / cps);
}
document.querySelectorAll('#settings .seg').forEach(seg => seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v, k = seg.dataset.key;
  if (k === 'sound') G.settings.sound = v === 1; else if (k === 'bgm') G.settings.bgm = v === 1; else G.settings[k] = v;
  saveSettings(); renderSettings();
  if (k === 'joy') applyJoySize();
  if (k === 'speed') playSpeedPreview();
  sfx('select');
}));
$('#setClose').onclick = () => closeModal('settings');
$('#setReset').onclick = async () => {
  const ok = await confirmBox('저장된 진행 상황을 모두 삭제할까요?\n이 작업은 되돌릴 수 없습니다.', { yes: '초기화', no: '취소', danger: true, sub: '설정은 유지됩니다.' });
  if (!ok) return; // 취소: 아무것도 지우지 않음
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  G.modals.slice().forEach(m => closeModal(m)); toTitle();
  notice('초기화 완료', '저장된 진행 상황을 삭제했습니다.');
};

/* ---------------- 게임 종료 ---------------- */
// 브라우저는 스크립트로 탭을 닫을 수 없으므로(window.close 불가) 게임을 완전히 멈추고 안내 화면을 띄운다.
async function quitGame() {
  const inGame = G.mode === 'play';
  const ok = await confirmBox('정말 게임을 종료하시겠습니까?', { yes: '종료하기', no: '취소', danger: true, sub: inGame ? '진행 상황은 저장됩니다.' : '' });
  if (!ok) return;
  if (inGame) save();
  haltGame(inGame);
}
function haltGame(saved) {
  G.modals.slice().forEach(m => { G.modals = G.modals.filter(x => x !== m); $('#' + (m === 'pause' ? 'pauseMenu' : m)).classList.add('hidden'); });
  G.mode = 'quit'; G.halted = true; cancelAnimationFrame(G.raf); releaseRun(); bgmStop();
  G.input.keys.clear(); resetJoy(); G.target = null;
  G.dialogOpen = false; DLG.queue = []; DLG.typing = false; DLG.choices = null; DLG.resolve = null; DLG.waiting = false;
  ['#dialog', '#hud', '#title', '#inscription'].forEach(q => $(q).classList.add('hidden')); toastClear();
  $('#fade').classList.remove('on');
  ctx.setTransform(RK, 0, 0, RK, 0, 0); ctx.fillStyle = '#0e0b1a'; ctx.fillRect(0, 0, VW, VH);
  try { if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend(); } catch (e) { }
  try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { }); } catch (e) { }
  $('#quitSaved').textContent = saved ? '진행 상황을 저장했습니다. "이어하기"로 계속할 수 있습니다.' : (loadSave() ? '저장된 진행 상황은 그대로 남아 있습니다.' : '');
  $('#quitScreen').classList.remove('hidden');
}
$('#qTitle').onclick = () => {
  $('#quitScreen').classList.add('hidden'); G.halted = false;
  try { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); } catch (e) { }
  toTitle(); sfx('select');
  last = performance.now(); G.raf = requestAnimationFrame(loop);
};
$('#tQuit').onclick = () => { sfx('select'); quitGame(); };

/* ---------------- 수첩 ---------------- */
let noteTab = 'clues', noteSel = null, clueShown = null;
function openNotebook(tab) { GD.did.note = true; if (tab) noteTab = tab; renderNotebook(); openModal('notebook'); showSel(); }
function showSel() { // 선택된 단서(새 단서 포함)가 목록 밖에 있으면 그 자리까지 스크롤
  const l = $('#clueList'), e = l.querySelector('.clue-item.sel'); if (!e || !l.clientHeight) return;
  const y = e.offsetTop - l.offsetTop; if (y < l.scrollTop || y + e.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = Math.max(0, y - l.clientHeight / 2);
}
$('#noteClose').onclick = () => closeModal('notebook');
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { noteTab = t.dataset.tab; sfx('select'); renderNotebook(); showSel(); }));
function renderNotebook() {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === noteTab));
  const before = STORY.pre(); if (before) noteTab = 'case'; // 사건 전(전날·소집)에는 [사건] 탭만 — 관계자·추리 목록이 미리 보이지 않게
  document.querySelectorAll('.tab').forEach(b => { if (b.dataset.tab !== 'case') b.classList.toggle('hidden', before); if (before) b.classList.toggle('on', b.dataset.tab === 'case'); });
  ['case', 'clues', 'people', 'time', 'deduce'].forEach(k => $('#tab-' + k).classList.toggle('hidden', k !== noteTab));
  if (noteTab === 'case') renderCase(); else if (noteTab === 'clues') renderClues(); else if (noteTab === 'people') renderPeople(); else if (noteTab === 'time') renderTime(); else renderDeduceBoard();
  updateHUD();
}
// 수첩 [사건] 탭 — 지금 할 일을 맨 위에, 끝낸 일은 개수만
function renderCase() {
  const box = $('#caseBoard'); box.innerHTML = ''; const Q = STORY.quest(), f = G.state.flags;
  const mk = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t !== undefined) e.textContent = t; return e; };
  const card = (h, cls, ...kids) => { const d = mk('div', 'case-card ' + cls); d.append(mk('h4', '', h), ...kids); box.appendChild(d); };
  const todo = Q.tasks.filter(t => !t[1]), doneN = Q.tasks.length - todo.length;
  const ul = mk('ul'); todo.forEach(([t]) => ul.appendChild(mk('li', 'no', t))); if (doneN) ul.appendChild(mk('li', 'ok', `${doneN}개 완료`));
  card('지금 할 일', 'now', mk('p', 'case-goal', Q.short), ul, ...(f.introDone && !f.trophyBack && G.harinWhere() ? [mk('p', 'case-why', '하린은 지금: ' + G.harinWhere())] : []));
  card(f.introDone ? '사건 개요' : '오늘 할 일', '', mk('p', '', STORY.goalText()), mk('p', 'case-why', Q.why));
  const sl = mk('div', 'stage-list'); // 사건 전에는 뒤 단계 이름을 보이지 않음
  Q.list.filter(s => f.introDone || s.n === 1).forEach(s => sl.appendChild(mk('span', s.done ? 'done' : s.n === Q.n ? 'cur' : 'todo', (s.done ? '✔ ' : s.n === Q.n ? '▶ ' : '') + s.n + '. ' + s.title)));
  card('진행 단계', '', sl);
  const su = mk('ul', 'side'); STORY.SIDE.forEach(q => su.appendChild(mk('li', f[q.id] ? 'ok' : 'no', q.title + (f[q.id] || q.open() ? '' : ' (아직 만나지 못함)'))));
  card(`부가 활동 (선택) ${STORY.SIDE.filter(q => f[q.id]).length}/${STORY.SIDE.length}`, '', su);
}
// v13 수첩 [증거] — 단서 12종 + 정황 기록(관찰한 사실만). 이미지 · 발견 장소 · 사실 · 발견 상황
const EVID = () => STORY.CLUES.concat(STORY.FACTS);
function renderClues() {
  const list = $('#clueList'), keep = list.scrollTop; list.innerHTML = '';
  const all = EVID(), found = all.filter(c => has(c.id));
  if (!noteSel || !has(noteSel)) noteSel = (found.find(c => G.state.clues[c.id].n) || found[0] || {}).id || null;
  const head = t => { const h = document.createElement('div'); h.className = 'clue-head'; h.textContent = t; list.appendChild(h); };
  all.forEach((c, i) => {
    if (i === 0) head('단서'); if (c.fact && !all[i - 1].fact) head('정황 기록');
    const b = document.createElement('button'); const f = has(c.id);
    b.className = 'clue-item' + (f ? '' : ' unknown') + (c.id === noteSel ? ' sel' : '');
    const tag = c.fact ? '정황' : c.key ? '핵심' : '보조';
    b.innerHTML = `<i class="ico ico-${f ? (c.key ? 'star' : 'note') : 'question'}"></i><span></span><span class="tag ${c.key ? 'key' : ''}">${tag}</span>${f && G.state.clues[c.id].n ? '<em class="new">NEW</em>' : ''}`;
    b.querySelector('span').textContent = f ? c.title : '??? 아직 모르는 것';
    if (f) b.onclick = () => { noteSel = c.id; sfx('select'); renderClues(); }; else b.disabled = true;
    list.appendChild(b);
  });
  list.scrollTop = keep; // 다시 그려도 보던 자리 유지
  const d = $('#clueDetail');
  if (!noteSel) { d.innerHTML = '<div class="cd-empty"><i class="ico ico-question"></i><h3>아직 발견한 증거가 없다</h3></div>'; clueShown = null; return; }
  const c = STORY.CLUE[noteSel]; G.state.clues[noteSel].n = false;
  d.innerHTML = `<div class="cd"><figure class="cd-photo"><span class="cd-tape"></span><div class="cd-frame"></div><figcaption></figcaption></figure>`
    + `<div class="cd-text"><div class="cd-kind ${c.key ? 'key' : ''}"></div><h3></h3><div class="meta"><i class="ico ico-search"></i><span></span></div><h5>핵심 내용</h5><p class="cd-fact"></p>${c.found ? '<h5>발견 상황</h5><p class="cd-found"></p>' : ''}</div></div>`;
  d.querySelector('.cd-kind').textContent = c.fact ? '정황 기록' : c.key ? '★ 핵심 단서' : '보조 단서';
  d.querySelector('h3').textContent = c.title;
  d.querySelector('.meta span').textContent = c.place + (G.state.clues[c.id].t ? ' · ' + G.state.clues[c.id].t : '');
  d.querySelector('.cd-fact').textContent = c.desc;
  if (c.found) d.querySelector('.cd-found').textContent = c.found;
  d.querySelector('figcaption').textContent = (c.fact ? '기록 ' : '증거 ') + c.id.toUpperCase();
  const frame = d.querySelector('.cd-frame');
  const noImg = () => { frame.innerHTML = `<div class="cd-noimg"><i class="ico ico-${c.key ? 'star' : 'note'}"></i><span>사진을 불러오지 못했다</span></div>`; };
  if (c.image) { const img = new Image(); img.alt = c.title; img.decoding = 'async'; img.draggable = false; img.onerror = noImg; img.src = c.image; frame.appendChild(img); } else noImg();
  if (clueShown !== noteSel) d.scrollTop = 0;
  clueShown = noteSel;
  save();
}
// v13 수첩 [진술] — 인물별로 들은 말(언제 들었는지) + 주제별 나란히 비교. 참·거짓 표시는 없다.
let peopleView = 'who';
const introOf = p => (p.desc.split(/(?<=\.)\s+/).filter(t => !/^\d+대/.test(t))[0] || ''); // 소개문의 첫 문장(나이 표기는 건너뜀) — 원문은 story.js 에 그대로
function portraitCv(id, met) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  if (met) { const im = getPortrait(id, 'normal'); g.drawImage(im, 0, 0, im.width, im.height, (64 - im.width) >> 1, (64 - im.height) >> 1, im.width, im.height); } else { g.fillStyle = '#5a4a7a'; g.font = '36px sans-serif'; g.textAlign = 'center'; g.fillText('?', 32, 45); }
  return c;
}
function saysOf(id) { const S = STORY.STATEMENTS, got = G.state.says || {}; return Object.keys(S).filter(k => S[k].who === id && got[k]).sort((a, b) => got[a].o - got[b].o); }
function renderPeople() {
  const box = $('#peopleList'); box.innerHTML = '';
  const sw = document.createElement('div'); sw.className = 'pv-switch';
  [['who', '인물별'], ['topic', '주제별 비교']].forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'mbtn' + (peopleView === k ? ' on' : ''); b.textContent = t; b.onclick = () => { peopleView = k; sfx('select'); renderPeople(); }; sw.appendChild(b); });
  if (Object.keys(G.state.says || {}).length) { const n = document.createElement('small'); n.textContent = '시각은 말을 들은 때'; sw.appendChild(n); }
  box.appendChild(sw);
  const S = STORY.STATEMENTS, got = G.state.says || {};
  const line = (k, showWho) => { const li = document.createElement('li'); const ph = STORY.PHASES[got[k].ph] || STORY.PHASES[1];
    const tm = document.createElement('span'); tm.className = 'st-t'; tm.textContent = ph.t; const q = document.createElement('span');
    q.textContent = (showWho ? STORY.PEOPLE[S[k].who].name + ': ' : '') + '“' + S[k].text + '”'; li.append(tm, q); return li; };
  if (peopleView === 'topic') {
    const T = STORY.TOPICS; let any = false;
    for (const tp of Object.keys(T)) {
      const ks = Object.keys(S).filter(k => S[k].topic === tp && got[k]); if (!ks.length) continue; any = true;
      const d = document.createElement('div'); d.className = 'case-card'; const h = document.createElement('h4'); h.textContent = T[tp]; const ul = document.createElement('ul'); ul.className = 'st-list';
      ks.forEach(k => ul.appendChild(line(k, true))); d.append(h, ul); box.appendChild(d);
    }
    if (!any) { const p = document.createElement('p'); p.className = 'pv-empty'; p.textContent = '아직 들은 진술이 없다.'; box.appendChild(p); }
    return;
  }
  const group = (title, ids) => {
    const h = document.createElement('div'); h.className = 'clue-head'; h.textContent = title; box.appendChild(h);
    for (const id of ids) {
      const p = STORY.PEOPLE[id], met = !!G.state.met[id];
      const el = document.createElement('div'); el.className = 'person' + (met ? '' : ' unknown');
      const info = document.createElement('div'); info.innerHTML = '<b></b><span class="role"></span>';
      info.querySelector('b').textContent = met ? p.name : '???';
      info.querySelector('.role').textContent = met ? p.role : '아직 만나지 않았다';
      const ks = saysOf(id), legacy = (G.state.tests[id] || []);
      if (ks.length || legacy.length) { const ul = document.createElement('ul'); ul.className = 'st-list'; ks.forEach(k => ul.appendChild(line(k)));
        legacy.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }); info.appendChild(ul); }
      if (met && p.desc) { const n = document.createElement('div'); n.className = 'd'; n.textContent = introOf(p); info.appendChild(n); } // 진술 다음에 한 문장 소개
      el.append(portraitCv(id, met), info); box.appendChild(el);
    }
  };
  group('사건 당시 근처에 있던 사람', STORY.SUSPECTS);
  group('증인', STORY.WITNESSES);
  group('학생회', ['A', 'B']);
  if (G.state.met.T1 || G.state.met.T2) group('선생님', ['T1', 'T2'].filter(id => G.state.met[id]));
}
// v13 수첩 [시간표] — 확인된 사실만 시각 순으로. 각 줄의 출처(증거·진술)를 함께 적는다.
function renderTime() {
  const box = $('#timeBoard'); box.innerHTML = '';
  const rows = STORY.TIMELINE.filter(r => r.if());
  if (!rows.length) { const p = document.createElement('p'); p.className = 'pv-empty'; p.textContent = '아직 확인한 시간이 없다.'; box.appendChild(p); }
  const ol = document.createElement('ol'); ol.className = 'tl';
  rows.forEach(r => { const li = document.createElement('li'); const t = document.createElement('b'); t.textContent = r.t; const e = document.createElement('span'); e.textContent = r.e;
    const s = document.createElement('em'); const S = STORY.STATEMENTS[r.src]; s.textContent = '출처: ' + (S ? STORY.PEOPLE[S.who].name + '의 말' : STORY.CLUE[r.src] ? STORY.CLUE[r.src].title : { eve: '직접 옮기며 확인', meet: '이정민 선생님의 말', pa: '교내 방송' }[r.src] || '축제 안내 방송'); li.append(t, e, s); ol.appendChild(li); });
  box.appendChild(ol);
}
// v13 수첩 [추리] — 플레이어가 직접 인물과 증거를 이어 두는 메모(자동 평가·강조 없음) + 최종 추리 입구
function renderDeduceBoard() {
  const box = $('#deduceBoard'), keep = box.scrollTop; box.innerHTML = '';
  const memo = G.state.memo || (G.state.memo = {});
  const k = STORY.KEYS.filter(has).length, ready = STORY.ready();
  const a = document.createElement('div'); a.className = 'ded-actions';
  const ap = document.createElement('p'); ap.textContent = ready ? '핵심 단서를 모두 모았다.' : `핵심 단서 ${k}/8 — 모두 모으면 최종 추리를 할 수 있다.`;
  const db = document.createElement('button'); db.className = 'mbtn'; db.textContent = '최종 추리 ▶'; db.disabled = !ready; db.onclick = () => G.openDeduction();
  a.append(ap, db); box.appendChild(a);
  if (!Object.values(memo).some(m => m.ev.length || m.t)) { const intro = document.createElement('p'); intro.className = 'pv-empty'; intro.textContent = '사람마다 관련 있어 보이는 증거와 생각을 적어 두자. 맞고 틀림은 표시되지 않는다.'; box.appendChild(intro); } // 메모를 쓰기 시작하면 다시 보이지 않음
  const owned = EVID().filter(c => has(c.id));
  const grid = document.createElement('div'); grid.className = 'memo-grid'; box.appendChild(grid);
  for (const id of STORY.SUSPECTS.concat(['OUT'])) {
    const m = memo[id] || (memo[id] = { ev: [], t: '' });
    const d = document.createElement('div'); d.className = 'dq memo';
    const h = document.createElement('h4'); h.textContent = id === 'OUT' ? '외부인' : (G.state.met[id] ? STORY.PEOPLE[id].name : '???'); d.appendChild(h);
    const sel = document.createElement('select'); sel.className = 'memo-add'; sel.innerHTML = '<option value="">+ 증거</option>'; h.appendChild(sel);
    owned.filter(c => !m.ev.includes(c.id)).forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = c.title; sel.appendChild(o); });
    sel.onchange = () => { if (sel.value) { m.ev.push(sel.value); sfx('select'); save(); renderDeduceBoard(); } };
    const chips = document.createElement('div'); chips.className = 'chips';
    m.ev.filter(has).forEach(e => { const s = document.createElement('button'); s.className = 'chip'; s.textContent = STORY.CLUE[e].title + ' ✕'; s.onclick = () => { m.ev = m.ev.filter(x => x !== e); save(); renderDeduceBoard(); }; chips.appendChild(s); });
    if (chips.children.length) d.appendChild(chips);
    const ta = document.createElement('textarea'); ta.className = 'memo-t'; ta.maxLength = 200; ta.placeholder = '메모…'; ta.value = m.t; ta.oninput = () => { m.t = ta.value; save(); };
    ta.addEventListener('keydown', e => e.stopPropagation()); ta.addEventListener('blur', () => setTimeout(fit, 60)); d.appendChild(ta);
    grid.appendChild(d);
  }
  box.scrollTop = keep; // 증거를 잇거나 빼도 보던 자리 유지
}

/* ---------------- 최종 추리(v13: 다섯 가지를 모두 정리한 뒤 한 번에 제출) ---------------- */
let dedStep = 0;
const DSTEPS = ['누가', '어떻게', '어긋남', '순서', '이유·근거'];
G.openDeduction = () => {
  if (!STORY.ready()) return;
  if (G.modals.includes('notebook')) closeModal('notebook');
  G.state.dedA = G.state.dedA || { order: [], evs: [] }; dedStep = 0; renderDed(); openModal('deduction');
};
$('#dedClose').onclick = () => closeModal('deduction');
function dedOpt(box, label, on, fn, sub) { const b = document.createElement('button'); b.className = 'choice' + (on ? ' sel' : ''); b.textContent = label; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); } b.onclick = () => { sfx('select'); fn(); renderDed(); }; box.appendChild(b); return b; }
function renderDed() {
  const A = G.state.dedA, D = STORY.DEDUCE13, box = $('#dedOpts');
  const same = G._dedLast === dedStep, keep = [box, ...box.querySelectorAll('.ded-list')].map(e => e.scrollTop); // 지우기 전에 읽어야 보던 자리가 남는다
  const kind = c => { box.className = 'scroll-y' + (c ? ' ' + c : ''); $('#deduction .ded-box').classList.toggle('tall', c === 'two'); }; // two: 왼쪽·오른쪽 목록이 따로 스크롤
  const col = t => { const c = document.createElement('div'); c.className = 'ded-col'; const h = document.createElement('h5'); h.textContent = t; const l = document.createElement('div'); l.className = 'ded-list scroll-y'; c.append(h, l); box.appendChild(c); return l; };
  box.innerHTML = ''; kind('');
  $('#dedFeedback').classList.add('hidden');
  $('#dedStep').textContent = `최종 추리 · ${dedStep + 1} / 6`;
  const nm = id => STORY.PEOPLE[id] ? STORY.PEOPLE[id].name : id;
  if (dedStep === 0) { $('#dedQ').textContent = '별의 상징을 옮긴 사람은?'; D.suspects.forEach(([id, t]) => dedOpt(box, t, A.suspect === id, () => { A.suspect = id; })); }
  else if (dedStep === 1) { $('#dedQ').textContent = '그 사람은 어떻게 움직였나?'; kind('one'); D.actions.forEach(([id, t]) => dedOpt(box, t, A.action === id, () => { A.action = id; })); }
  else if (dedStep === 2) {
    $('#dedQ').textContent = '서로 맞지 않는 진술과 증거를 하나씩 고르자.'; kind('two');
    const L = col('진술'), R = col('증거'), S = STORY.STATEMENTS;
    Object.keys(S).filter(k => STORY.said(k) && STORY.SUSPECTS.includes(S[k].who)).forEach(k => dedOpt(L, nm(S[k].who) + ': “' + S[k].text + '”', A.stmt === k, () => { A.stmt = k; }));
    EVID().filter(c => has(c.id)).forEach(c => dedOpt(R, c.title, A.ev === c.id, () => { A.ev = c.id; }));
  } else if (dedStep === 3) {
    $('#dedQ').textContent = '먼저 일어난 것부터 차례로 누르자.'; kind('two');
    const L = col('사건'), R = col('내가 놓은 순서'), ord = A.order || (A.order = []);
    D.events.forEach(([id, t]) => { const b = dedOpt(L, t, false, () => { if (!ord.includes(id)) ord.push(id); }); if (ord.includes(id)) b.disabled = true; });
    const seq = document.createElement('div'); seq.className = 'ded-seq';
    ord.forEach((id, i) => { const s = document.createElement('span'); s.textContent = (i + 1) + '. ' + D.events.find(e => e[0] === id)[1]; seq.appendChild(s); });
    R.appendChild(seq);
    const r = document.createElement('button'); r.className = 'mbtn'; r.textContent = '다시 놓기'; r.disabled = !ord.length; r.onclick = () => { A.order = []; renderDed(); }; R.appendChild(r);
  } else if (dedStep === 4) {
    $('#dedQ').textContent = '이유 하나와, 그 근거가 되는 증거 세 가지를 고르자.'; kind('two');
    const evs = A.evs || (A.evs = []), L = col('이유'), R = col(`근거 (${evs.length}/3)`);
    D.motives.forEach(([id, t]) => dedOpt(L, t, A.motive === id, () => { A.motive = id; }));
    EVID().filter(c => has(c.id)).forEach(c => dedOpt(R, c.title, evs.includes(c.id), () => { if (evs.includes(c.id)) A.evs = evs.filter(x => x !== c.id); else if (evs.length < 3) evs.push(c.id); }));
  } else {
    $('#dedQ').textContent = '확인하고 제출하자.'; kind('one');
    const S = STORY.STATEMENTS, ev = id => id && STORY.CLUE[id] ? STORY.CLUE[id].title : '—';
    const rows = [['누가', (D.suspects.find(x => x[0] === A.suspect) || [, '—'])[1]], ['어떻게', (D.actions.find(x => x[0] === A.action) || [, '—'])[1]],
      ['어긋남', A.stmt ? nm(S[A.stmt].who) + ': “' + S[A.stmt].text + '” ↔ ' + ev(A.ev) : '—'],
      ['순서', (A.order || []).length ? A.order.map(id => D.events.find(e => e[0] === id)[1]).join(' → ') : '—'],
      ['이유', (D.motives.find(x => x[0] === A.motive) || [, '—'])[1]], ['근거', (A.evs || []).map(ev).join(', ') || '—']];
    const tb = document.createElement('div'); tb.className = 'ded-sum';
    rows.forEach(([k, v]) => { const r = document.createElement('div'); const b = document.createElement('b'); b.textContent = k; const s = document.createElement('span'); s.textContent = v; r.append(b, s); tb.appendChild(r); });
    box.appendChild(tb);
  }
  // 아래: 이전 / 다음 / 제출 (제출 전에는 맞고 틀림을 알리지 않는다)
  const done = [!!A.suspect, !!A.action, !!(A.stmt && A.ev), (A.order || []).length === STORY.DEDUCE13.events.length, !!A.motive && (A.evs || []).length === 3];
  const nav = document.createElement('div'); nav.className = 'ded-nav';
  const st = document.createElement('div'); st.className = 'ded-dots'; DSTEPS.forEach((t, i) => { const s = document.createElement('button'); s.className = (i === dedStep ? 'cur ' : '') + (done[i] ? 'ok' : ''); s.textContent = (i + 1) + ' ' + t; s.onclick = () => { dedStep = i; renderDed(); }; st.appendChild(s); });
  const pv = document.createElement('button'); pv.className = 'mbtn'; pv.textContent = '◀ 이전'; pv.disabled = dedStep === 0; pv.onclick = () => { dedStep--; renderDed(); };
  const nx = document.createElement('button'); nx.className = 'mbtn';
  if (dedStep < 5) { nx.textContent = '다음 ▶'; nx.disabled = !done[dedStep]; nx.onclick = () => { dedStep++; save(); renderDed(); }; }
  else { nx.id = 'dedSubmit'; nx.textContent = '제출하기'; nx.disabled = !done.every(Boolean); nx.onclick = submitDed; }
  nav.append(pv, st, nx); const dn = $('#dedNav'); dn.innerHTML = ''; dn.appendChild(nav);
  if (same) [box, ...box.querySelectorAll('.ded-list')].forEach((e, i) => { e.scrollTop = keep[i] || 0; }); else box.scrollTop = 0;
  G._dedLast = dedStep;
}
function submitDed() {
  const A = G.state.dedA, fb = $('#dedFeedback'); save();
  if (STORY.DEDUCE13.check(A)) { sfx('ok'); G.state.dedu = [true, true, true]; save(); finishDeduction(); return; }
  sfx('paper'); fb.className = ''; fb.classList.remove('hidden');
  G.state.dedTries = (G.state.dedTries || 0) + 1;
  fb.innerHTML = '<b>하린: "이 내용만으로는 모든 상황을 설명하기 어려운 것 같아."</b> <span>고른 내용은 그대로 남아 있다.</span><div class="row2"><button class="mbtn" id="dedRetry">다시 정리하기</button><button class="mbtn" id="dedBack">수첩 다시 보기</button></div>';
  $('#dedRetry').onclick = () => { dedStep = 0; renderDed(); }; $('#dedBack').onclick = () => { closeModal('deduction'); openNotebook('people'); };
}
function finishDeduction() { closeModal('deduction'); ending(); }
// v13 증거 보여 주기 — 가진 증거 중 하나를 골라 그 인물에게 보여 준다. 반응은 인물마다 다르고 판정은 없다.
G.pickEvidence = who => new Promise(res => {
  const grid = $('#evGrid'); grid.innerHTML = ''; G.evResolve = res;
  $('#evWho').textContent = (STORY.PEOPLE[who] ? STORY.PEOPLE[who].name : who) + '에게 보여 줄 증거';
  EVID().filter(c => has(c.id)).forEach(c => { const b = document.createElement('button'); b.className = 'ev-item'; b.dataset.id = c.id;
    const im = new Image(); im.src = c.image; im.alt = ''; const s = document.createElement('span'); s.textContent = c.title; b.append(im, s);
    b.onclick = () => { sfx('paper'); G.evResolve = null; closeModal('evPick'); G.pushSteps(STORY.react(who, c.id)); res(); }; grid.appendChild(b); });
  openModal('evPick'); grid.scrollTop = 0;
});
$('#evClose').onclick = () => closeModal('evPick');

/* ---------------- 연출 함수 ---------------- */
G.cutB = async (mode) => {
  const p = G.player, B = G.B; B.visible = true; B.x = p.x + 300; B.y = p.y + 4; B.dir = 1;
  p.dir = 2; await moveTo(B, (p.x + 46) / TS, (p.y + 4) / TS, 220, 1); B.emote = '!'; B.emoteT = 1.2; sfx('select'); await sleep(350);
};
G.openCabinet = () => {
  G.state.flags.cabOpen = true;
  const pr = G.map.props.find(p => p.def.id === 'cab');
  if (pr) { pr.img = ART.prop('artCabinet', Math.round(pr.def.w * 16), Math.round(pr.def.h * 16), { open: true }, 9); burst(pr.x + pr.w / 2, pr.y + pr.h / 2, '#ffd35a', 26); }
  sfx('clue');
};
G.showInscription = () => new Promise(res => {
  $('#insText').textContent = '"이 별은 혼자 빛나는 것이 아니라,\n함께한 모두의 기억으로 빛난다."';
  $('#insText').style.whiteSpace = 'pre-line';
  const el = $('#inscription'); el.classList.remove('hidden'); sfx('fanfare');
  let done = false; const fin = () => { if (done) return; done = true; el.classList.add('hidden'); el.removeEventListener('pointerdown', fin); res(); };
  setTimeout(() => { el.style.pointerEvents = 'auto'; el.addEventListener('pointerdown', fin); }, 900);
  setTimeout(fin, 5200);
});
G.placeTrophy = async () => {
  G.state.flags.trophyBack = true;
  const keep = G.npcs, p = { x: G.player.x, y: G.player.y };
  G.map = buildMap('playground', { evening: true }); G.npcs = keep;
  { const q = STORY.OPENING.starFx; burst(q[0] * TS, q[1] * TS, '#ffd35a', 40); } confetti(70); sfx('fanfare');
  G.trophyFlare = 1; // v10: 트로피가 크게 빛났다가 은은하게
  G.npcs.forEach((n, i) => { if (n !== G.B && n.id !== 'SY' && i % 2 === 0) later(0.2 + (i % 5) * 0.15, () => { n.emote = '!'; n.emoteT = 1.2; n.emoteAmb = true; }); });
  await sleep(1300);
};

/* ---------------- 결말 ---------------- */
async function ending() {
  G.mode = 'cutscene'; $('#hud').classList.add('hidden'); resetJoy(); G.target = null;
  sfx('ok'); await fade(true);
  loadMap('art', [...STORY.pos('art', 20.4, 10.9), 3]);
  const sy = actor('SY', STORY.pos('art', 24.3, 6.3)[0] * TS, STORY.pos('art', 24.3, 6.3)[1] * TS, 0); sy.sprite = spriteFor('SY'); G.npcs.push(sy);
  const nr = G.npcs.find(n => n.id === 'NR'); { const q = STORY.pos('art', 21.4, 6.4); nr.x = q[0] * TS; nr.y = q[1] * TS; } nr.dir = 0; nr.route = null;
  { const q = STORY.pos('art', 18.9, 10.9); G.B.x = q[0] * TS; G.B.y = q[1] * TS; } G.B.dir = 3; G.B.visible = true;
  { const q = STORY.pos('art', 21.5, 9.5); G.camFocus = { x: q[0] * TS, y: q[1] * TS }; } updateCam(0, true);
  await sleep(150); await fade(false); locToast('미술실');
  await runDialog(STORY.END1);
  await fade(true);
  G.state.flags.evening = true;
  // v13: 축구장 안 무대 앞 관람 공간에 모두 모여 무대(북쪽)를 바라봄
  const crowd = [['SA', 31.2, 35.2], ['DY', 33.0, 34.6], ['MJ', 39.2, 34.4], ['JH', 40.8, 35.2], ['NR', 34.6, 35.4], ['VS', 30.4, 40.4], ['VS2', 32.2, 40.8], ['C1', 39.6, 40.6], ['C2', 41.4, 40.2], ['C3', 35.2, 40.9], ['C4', 37.0, 41.2], ['C5', 43.0, 35.6]].map(([id, x, y]) => ({ id, x, y, dir: 3 }));
  loadMap('playground', [36.8, 42.4, 3], { evening: true, npcs: crowd, withB: true });
  G.npcs.forEach(n => { if (n !== G.B) n.dir = 3; });
  const sy2 = actor('SY', 33.6 * TS, 31.0 * TS, 0); sy2.sprite = spriteFor('SY'); G.npcs.push(sy2); // 무대 바닥 위(v12에서 빠졌던 줄 복구)
  G.B.x = 38.0 * TS; G.B.y = 42.6 * TS;
  bgmPlay('ending');
  // v10: 카메라가 모여든 사람들을 훑은 뒤 무대로 — 인물들은 무대(트로피)를 바라본다
  G.camFocus = { x: 36 * TS, y: 39 * TS }; updateCam(0, true);
  await sleep(200); await fade(false); locToast('폐회식 · 축제 무대');
  crowdMurmur();
  await camPan(36 * TS, 31 * TS, 1600);
  await Promise.all([moveTo(G.player, 35.4, 34.4, 90, 3), moveTo(G.B, 36.8, 34.5, 90, 3)]); // 무대 바로 앞 가운데 통로
  G.npcs.forEach(n => { if (n !== G.B && n.id !== 'SY') n.dir = 3; });
  await runDialog(STORY.END2);
  crowdCheer();
  confetti(60);
  await sleep(2200);
  await fade(true); await sleep(200);
  await epilogue();
  showResult();
  await fade(false);
}

// 후일담: 폐회식이 끝난 뒤, 다 함께 뒷정리를 하는 짧은 장면(END1·END2 는 그대로 두고 뒤에만 덧붙임)
async function epilogue() {
  const at = [['DY', 31.4, 35.4, 2], ['MJ', 33.0, 35.2, 1], ['SA', 40.6, 35.3, 1], ['JH', 34.2, 41.0, 3], ['NR', 38.4, 41.4, 2], ['T1', 32.4, 41.6, 2], ['T2', 42.6, 41.4, 1]].map(([id, x, y, dir]) => ({ id, x, y, dir }));
  loadMap('playground', [35.4, 35.2, 0], { evening: true, npcs: at, withB: true });
  const sy = actor('SY', 40.4 * TS, 41.5 * TS, 1); sy.sprite = spriteFor('SY'); G.npcs.splice(G.npcs.length - 1, 0, sy);
  G.B.x = 36.8 * TS; G.B.y = 35.3 * TS; G.B.dir = 1; G.player.dir = 2;
  G.camFocus = { x: 36.4 * TS, y: 42.2 * TS }; updateCam(0, true); // 대화창 위로 모두 보이게
  await fade(false); locToast('폐회식이 끝난 뒤'); await sleep(900);
  await runDialog(STORY.EPILOGUE);
  await camPan(36 * TS, 29 * TS, 1500); burst(36 * TS, 26.4 * TS, '#ffd35a', 22); sfx('twinkle'); await sleep(1300);
  await fade(true); await sleep(200);
}

/* ---------------- 결과 ---------------- */
function fmtTime(ms) { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
// v11: 점수·등급 대신 사건 보고서(결과 · 시간 · 단서 · 핵심 단서 · 인물들의 반응 · 마무리)
function showResult() {
  const st = G.state; st.flags.ended = true;
  G.mode = 'result';
  const kn = STORY.KEYS.filter(id => st.clues[id]).length;
  $('#rResult').textContent = '별의 트로피를 되찾고, 폐회식에서 진실을 밝혔다';
  $('#rTime').textContent = fmtTime(st.time);
  $('#rClues').textContent = `${STORY.CLUES.filter(c => st.clues[c.id]).length} / ${STORY.CLUES.length}`;
  $('#rKeys').textContent = `${kn} / ${STORY.KEYS.length}`;
  const kl = $('#rKeyList'); kl.innerHTML = '';
  STORY.KEYS.forEach(id => { const s = document.createElement('span'); s.textContent = (st.clues[id] ? '★ ' : '○ ') + STORY.CLUE[id].title; kl.appendChild(s); });
  const f = st.flags, V = [
    ['서윤', '…들어 줘서 고마워. 올해 폐회식은, 처음으로 별을 제대로 보여 줄 수 있었어.'],
    ['하린', '오늘 축제, 평생 기억할 거야. 내년 포스터엔 별 밑에 우리 다 그려 넣을래!'],
    ['이안', '내가 넣은 별이, 제자리에서 빛나는 걸 봤다. …그걸로 충분해.'],
    f.sq_sa ? ['수아', '키링, 잃어버리지 마! 오늘 별 두 개 찾은 기념이야.'] : ['수아', '폐회식 최고였어! 다음엔 부스에도 꼭 들러.'],
    f.sq_dy ? ['도윤', '무대에서 같이 본 별 모양, 진짜가 됐네!'] : ['도윤', '별이 무대에 올라오는 순간 소름 돋았어!'],
    f.sq_mj ? ['민준', '폐회식 방송, 초 단위까지 완벽했어. 구경 온 보람 있지?'] : ['민준', '마지막 교가까지 끊김 0초. 올해는 셀 필요도 없었어.'],
    f.sq_jh ? ['지호', '내년엔 저도 부스 맡을 거예요. 꼭 와 주세요!'] : ['지호', '선배들 덕분에… 축제가 무사히 끝났어요.'],
    f.sq_nr ? ['나리', '오늘 운동장 빛, 그림에 꼭 남길게.'] : ['나리', '서윤이가 먼저 "같이 들어 줘"래. 나 그 말, 1학년 때부터 기다렸거든.'],
    ...(f.sq_food ? [['하늘', `분식 부스 일일 아르바이트상은 너희 거야! (${f.foodOrders || 1}접시)`]] : []),
  ];
  const vb = $('#rVoices'); vb.innerHTML = '';
  V.forEach(([w, t]) => { const d = document.createElement('div'); const b = document.createElement('b'); b.textContent = w; d.append(b, document.createTextNode(t)); vb.appendChild(d); });
  const sd = STORY.SIDE.filter(q => f[q.id]).length;
  $('#rClosing').textContent = '1998년 가을의 약속은 다시 별빛이 되어 무대 위에 섰다.' + (sd ? ` (함께한 부가 활동 ${sd}/${STORY.SIDE.length})` : '');
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  G.modals = []; openModal('result'); $('#result .report').scrollTop = 0;
}
$('#rAgain').onclick = () => { closeModal('result'); newGame(); };
$('#rTitle').onclick = () => { closeModal('result'); toTitle(); };

/* =========================================================
   v10 — 캐릭터 대기·개성 행동 · 말풍선 · 환경 애니메이션 · 단서 연출 · 화면 전환 · 도입부 · BGM
   ========================================================= */
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---- 지연 실행(컷신·연출용, 프레임 루프 안에서 처리) ---- */
G.laters = [];
function later(sec, fn) { G.laters.push({ t: sec, fn }); }
function laterTick(dt) { for (let i = G.laters.length - 1; i >= 0; i--) { const l = G.laters[i]; l.t -= dt; if (l.t <= 0) { G.laters.splice(i, 1); try { l.fn(); } catch (e) { console.error(e); } } } }

/* ---- 캐릭터별 성격 표: look = 주위 둘러보기 간격(초), act = 개성 동작 간격(초) ---- */
const PERSONA = {
  A: { look: [5, 9] }, B: { look: [6, 11] },
  SY: { look: [12, 20], act: [9, 15] },   // 차분함: 거의 두리번거리지 않음
  NR: { look: [8, 13], act: [4, 7] },     // 밝은 손짓·작업 도구
  MJ: { look: [7, 12], act: [5, 9] },     // 시계·방송 장비 확인
  JH: { look: [2.2, 4.5], act: [7, 12] }, // 수줍게 자주 두리번
  SA: { look: [9, 14], act: [4.5, 7] },   // 키링 재료 정리
  DY: { look: [8, 12], act: [4, 7] },     // 공연 구경·손짓
  VS: { look: [3.5, 7], act: [8, 13] }, VS2: { look: [4, 8], act: [9, 14] }, // 방문객: 구경
  C1: { look: [7, 13], act: [9, 14] }, C2: { look: [6, 12] }, C3: { look: [8, 14] }, C4: { look: [6, 11] }, C5: { look: [7, 12] },
};
function sideDir(d) { return d === 1 || d === 2 ? 0 : (Math.random() < 0.5 ? 1 : 2); }

/* 대기: 깜빡임(정면) · 숨 들이쉼(2.8초 주기) · 가끔 무게중심 이동 · 가끔 둘러보기. 전부 전용 프레임이고 몸을 아래로 내리지 않음 */
function idleTick(a, dt) {
  const P = PERSONA[a.id] || { look: [7, 12] };
  if (a.moving || a.target) { a.idleK = null; a.ic = 0; return; }
  a.ic = (a.ic || 0) + dt;
  if (a.blinkLeft > 0) a.blinkLeft -= dt;
  else { a.nextBlink = (a.nextBlink ?? rnd(0.8, 4)) - dt; if (a.nextBlink <= 0) { a.blinkLeft = 0.13; a.nextBlink = rnd(2.2, 5.5); } }
  if (a.shiftLeft > 0) a.shiftLeft -= dt;
  else { a.nextShift = (a.nextShift ?? rnd(5, 11)) - dt; if (a.nextShift <= 0) { a.shiftLeft = rnd(1.2, 2.0); a.nextShift = rnd(7, 13); } }
  const breathIn = ((G.t + a.phase * 1.4) % 2.8) < 1.1;
  a.idleK = a.blinkLeft > 0 ? 0 : a.shiftLeft > 0 ? 2 : breathIn ? 1 : null;
  if (a.lookLeft > 0) { a.lookLeft -= dt; if (a.lookLeft <= 0 && a.lookBase !== undefined) { a.dir = a.lookBase; a.lookBase = undefined; } return; }
  const free = !G.dialogOpen && (G.mode === 'play' || (G.mode === 'cutscene' && /^C\d$/.test(a.id))) && !(a.hold > 0) && !a.noticed && !G.modals.length;
  if (!free || !P.look) return;
  a.nextLook = (a.nextLook ?? rnd(P.look[0], P.look[1])) - dt;
  if (a.nextLook > 0) return;
  a.nextLook = rnd(P.look[0], P.look[1]);
  if (a === G.player && a.ic < 3) return; // A: 잠깐 멈춰 섰을 때만 주변 관찰
  a.lookBase = a.dir; a.dir = sideDir(a.dir); a.lookLeft = rnd(0.7, 1.3);
}

/* NPC에게 다가가면 고개를 돌려 바라보고, 처음 다가갔을 때는 한마디(말풍선) */
function approachTick(a) {
  if (G.mode !== 'play' || G.dialogOpen || !G.player || a.mute || a.leaving || !a.visible || (a === G.B && !G.state.flags.introDone)) return;
  const d = Math.hypot(a.x - G.player.x, a.y - G.player.y);
  if (d < 92 && !a.noticed) {
    a.noticed = true; a.lookBase = undefined; a.lookLeft = 0; face(a, G.player);
    if (!a.barked) { a.barked = true; const t = STORY.BARK && STORY.BARK.near(a.id); if (t) bark(a, t); else if (a.id === 'JH') emoteAmb(a, 'dots'); }
  } else if (d > 150 && a.noticed) { a.noticed = false; later(0.9, () => { if (!a.noticed && !a.moving && !(a.hold > 0) && a.homeDir !== undefined) a.dir = a.homeDir; }); }
}

function emoteAmb(a, e) { if (!e || (a.emote && !a.emoteAmb)) return; a.emote = e; a.emoteT = 1.6; a.emoteAmb = true; }
function busy(a, dir, sec) { a.hold = sec; a.lookBase = undefined; a.lookLeft = 0; a.dir = dir; }
function puff(x, y, cols, n, kind = 'bead') { for (let i = 0; i < n; i++) G.particles.push({ x: x + rnd(-8, 8), y: y + rnd(-6, 4), vx: rnd(-14, 14), vy: rnd(-34, -16), life: rnd(.6, 1.1), col: cols[i % cols.length], sz: 2, g: 40, kind }); }

/* 개성 동작: 그림을 늘리거나 자르지 않고, 방향 전환 + 작은 말풍선·소품 입자로 표현 */
function personaTick(a, dt) {
  const P = PERSONA[a.id];
  if (!P || !P.act || G.dialogOpen || G.mode !== 'play' || a.moving || a.noticed || G.modals.length) return;
  a.nextAct = (a.nextAct ?? rnd(1.5, P.act[1])) - dt;
  if (a.nextAct > 0) return;
  a.nextAct = rnd(P.act[0], P.act[1]);
  if (Math.hypot(a.x - G.player.x, a.y - G.player.y) > 520) return; // 화면 밖이면 생략
  const f = G.state.flags, keys = STORY.KEYS.filter(has).length, hx = a.x, hy = a.y - 46;
  // 캐릭터 설정 업데이트: 가까이 있는 두 사람이 실제로 주고받는 짧은 대화(말풍선 두 개). 대화창은 열지 않는다.
  const near = (STORY.PAIRS || []).filter(p => p.a === a.id && (!p.map || (G.map && G.map.id === p.map)) && (!p.when || p.when(f)) && G.npcs.some(n => n.id === p.b && n.visible && !n.leaving && Math.hypot(n.x - a.x, n.y - a.y) < 6.5 * TS)), pr = near[Math.floor(Math.random() * near.length)];
  if (pr && Math.random() < 0.55) {
    const o = G.npcs.find(n => n.id === pr.b && n.visible && !n.leaving);
    if (o && Math.hypot(o.x - a.x, o.y - a.y) < 6.5 * TS && !o.moving) {
      pr.i = ((pr.i ?? -1) + 1) % pr.lines.length; const [l1, l2] = pr.lines[pr.i];
      const sp = id => id === a.id ? a : o;
      busy(a, Math.abs(o.x - a.x) > Math.abs(o.y - a.y) ? (o.x < a.x ? 1 : 2) : (o.y < a.y ? 3 : 0), 5.5);
      o.hold = 5.5; o.dir = Math.abs(o.x - a.x) > Math.abs(o.y - a.y) ? (a.x < o.x ? 1 : 2) : (a.y < o.y ? 3 : 0);
      bark(sp(l1[0]), l1[1], 2.8); later(2.6, () => { if (!G.dialogOpen && G.npcs.includes(sp(l2[0]))) bark(sp(l2[0]), l2[1], 2.8); }); // 그사이 맵을 옮겼으면 말하지 않음
      a.nextAct = Math.max(a.nextAct, 7); return;
    }
  }
  switch (a.id) {
    case 'MJ': // 방송부장: 시계를 보고, 방송실 쪽을 확인
      if (Math.random() < 0.55) emoteAmb(a, 'clock'); else { busy(a, 2, 1.6); later(0.4, () => puff(hx + 14, hy, ['#9ad0f0', '#ffffff'], 3, 'twinkle')); }
      break;
    case 'NR': // 미술부장: 작업대 쪽을 보며 붓질(물감 방울) 또는 밝은 손짓
      if (Math.random() < 0.6) { busy(a, 3, 2.0); later(0.3, () => puff(hx, hy - 4, ['#e8434f', '#3b6fd8', '#f3c23b', '#4bb36b'], 5)); later(1.1, () => puff(hx, hy - 4, ['#b06ad8', '#f08bb0'], 3)); }
      else emoteAmb(a, 'music');
      break;
    case 'SA': // 체험 부스: 부스 쪽으로 돌아 키링 재료(반짝이 구슬) 정리
      busy(a, G.map.id === 'playground' ? 3 : 1, 2.2); later(0.4, () => puff(hx - 16, hy + 8, ['#f3c23b', '#5aa0e8', '#f08bb0', '#ffffff'], 4)); later(1.3, () => puff(hx - 16, hy + 8, ['#f3c23b', '#fff4c0'], 3, 'twinkle'));
      break;
    case 'DY': // 무대 쪽을 바라보며 구경 · 박수(반짝)
      busy(a, 3, 3.0); if (!f.introDone || Math.random() < 0.5) { emoteAmb(a, 'music'); later(0.8, () => puff(hx - 8, hy + 6, ['#ffffff', '#fff4c0'], 3, 'twinkle')); } else emoteAmb(a, '?');
      break;
    case 'JH': emoteAmb(a, keys >= 4 ? 'music' : 'dots'); break; // 처음엔 머뭇, 단서가 모일수록 편안해짐
    case 'SY': if (keys >= 3) { busy(a, 0, 2.4); emoteAmb(a, 'dots'); } break; // 단서가 모일수록 고개를 숙이고 말없이 생각
    case 'VS': case 'VS2': { // 방문객: 사건 전엔 서로 이야기·구경, 사건 뒤엔 웅성
      const o = G.npcs.find(n => n.id === (a.id === 'VS' ? 'VS2' : 'VS'));
      if (o) { busy(a, a.x < o.x ? 2 : 1, 2.2); }
      emoteAmb(a, f.introDone ? (f.trophyBack ? 'music' : '?') : 'music');
      if (Math.random() < 0.4) { const t = STORY.BARK && STORY.BARK.chat(a.id); if (t) bark(a, t); }
      break;
    }
  }
}

/* ---- 말풍선(대화창을 열지 않는 짧은 한마디) ---- */
G.barks = [];
function bark(a, text, sec = 2.8, tag) { if (!a || !text) return; G.barks = G.barks.filter(b => b.a !== a); G.barks.push({ a, text, t: sec, max: sec, tag }); }
function bNear(px = 300) { const B = G.B, p = G.player; if (!B || !B.visible) return false; if (G.mode !== 'play' || G.opOn || STORY.pre()) return true; return Math.hypot(B.x - p.x, B.y - p.y) < px; } // 하린이 같은 화면에 있는가
G.bNear = () => bNear();
function bBark(t, sec) { // 하린의 혼잣말: 곁에 있으면 하린 머리 위, 아니면 이안 옆에 통화 말풍선으로
  const B = G.B, p = G.player, on = B && B.visible && Math.hypot(B.x - p.x, B.y - p.y) < 380;
  if (on) bark(B, t, sec); else bark(p, t, sec, STORY.pre() ? '하린' : '하린 · 통화');
}
function barkTick(dt) { for (let i = G.barks.length - 1; i >= 0; i--) { G.barks[i].t -= dt; if (G.barks[i].t <= 0 || G.dialogOpen) G.barks.splice(i, 1); } }
function drawBarks(cx, cy) {
  if (!G.barks.length) return;
  ctx.font = "12px 'Galmuri11', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const b of G.barks) {
    if (!b.a.visible) continue;
    const lines = wrapText(b.text, 190); const w = Math.max(b.tag ? ctx.measureText(b.tag).width : 0, ...lines.map(l => ctx.measureText(l).width)) + 18, h = lines.length * 16 + 10 + (b.tag ? 14 : 0);
    const x = Math.round(b.a.x - cx), y = Math.round(b.a.y - cy - 112 - (b.a.emote ? 30 : 0));
    const k = Math.min(1, (b.max - b.t) * 6, b.t * 3); ctx.globalAlpha = k;
    const bx = Math.round(x - w / 2), by = y - h;
    ctx.fillStyle = '#1a1426'; ctx.fillRect(bx - 2, by - 2, w + 4, h + 4); ctx.fillRect(x - 5, y + 2, 10, 4); ctx.fillRect(x - 3, y + 6, 6, 2);
    ctx.fillStyle = b.tag ? '#e6f0ff' : '#fffaf0'; ctx.fillRect(bx, by, w, h); ctx.fillRect(x - 3, y, 6, 4); ctx.fillRect(x - 1, y + 4, 2, 2);
    if (b.tag) { ctx.fillStyle = '#3f63a8'; ctx.fillText(b.tag, x, by + 11); }
    ctx.fillStyle = '#2e2140'; lines.forEach((l, i) => ctx.fillText(l, x, by + 13 + (b.tag ? 14 : 0) + i * 16));
    ctx.globalAlpha = 1;
  }
}
function wrapText(t, maxW) {
  const out = []; let cur = '';
  for (const ch of t) { if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch.trim() ? ch : ''; } else cur += ch; }
  if (cur) out.push(cur); return out.slice(0, 3);
}

/* ---- 새 맵에 들어갔을 때: B가 장소에 맞는 한마디 ---- */
function enterReaction() {
  if (G.mode !== 'play' || !G.B || !(G.state.flags.prologueDone || G.state.flags.introDone)) return;
  if (G.map.id === 'playground' && G.state.flags.foodJust) { // v12: 분식 주문을 처음 완성하고 나오면 반응
    G.state.flags.foodJust = false;
    later(0.5, () => { if (!G.dialogOpen) bBark('떡볶이 배달 대성공! 손님 표정 봤어?', 3); });
    const v = G.npcs.find(n => n.id === 'VS2'); if (v) later(1.6, () => bark(v, '분식 부스 떡볶이가 오늘 제일 맛있대요!', 3)); return;
  }
  if (/^booth_/.test(G.map.id)) { const L = { booth_craft: '우와, 안이 이렇게 생겼구나! 구슬이 반짝반짝해.', booth_food: '냄새 최고… 철판에서 떡볶이 끓는 소리 들려?', booth_ring: '경품 곰 인형 봐! 꼭 하나 걸어 보자.', booth_match: '카드가 전부 미술부 그림이래. 눈 크게 뜨고!', booth_photo: '조명이다! 우리 오늘 기념사진 꼭 찍자.' }; later(0.5, () => { if (!G.dialogOpen) bBark(L[G.map.id] || '여기도 사람 많다!', 3); }); return; }
  const t = STORY.BARK && STORY.BARK.enter(G.map.id);
  if (t) later(0.5, () => { if (!G.dialogOpen) bBark(t, 3.2); });
}

/* ---- 단서 발견: 화면 집중 + A가 주위를 살피고, B는 놀랐다가 생각에 잠김 ---- */
function clueReaction(id) {
  const p = G.player; if (!p) return;
  G.focusFx = { t: 0 }; sfx('twinkle');
  const d0 = p.dir;
  if (G.mode === 'play') { later(0.15, () => { p.dir = d0 === 1 || d0 === 2 ? 0 : 1; }); later(0.42, () => { p.dir = d0 === 1 || d0 === 2 ? 3 - d0 : 2; }); later(0.7, () => { p.dir = d0; }); }
  const B = G.B; if (bNear()) { later(0.25, () => { if (!B.emote) { B.emote = '!'; B.emoteT = 1.0; B.emoteAmb = false; } }); later(1.6, () => emoteAmb(B, '?')); }
}
function drawFocus(cx, cy) {
  const f = G.focusFx; if (!f || !G.player) return;
  const k = f.t < 0.15 ? f.t / 0.15 : Math.max(0, 1 - (f.t - 0.15) / 0.95);
  const x = G.player.x - cx, y = G.player.y - cy - 40;
  const g = ctx.createRadialGradient(x, y, 60, x, y, 520); g.addColorStop(0, 'rgba(10,6,24,0)'); g.addColorStop(1, `rgba(10,6,24,${0.5 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  // 반짝임 4개가 바깥에서 A 쪽으로 모임
  ctx.fillStyle = `rgba(255,236,160,${k})`;
  for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + f.t * 2, r = 90 * (1 - Math.min(1, f.t / 0.8)) + 18; const sx = Math.round(x + Math.cos(an) * r), sy = Math.round(y + Math.sin(an) * r); ctx.fillRect(sx - 1, sy - 5, 2, 10); ctx.fillRect(sx - 5, sy - 1, 10, 2); }
}

/* ---- 대화 중 시선: 말하는 인물 ↔ A. 서윤은 괴로운 대사(sad·worry)에서 시선을 피한다(고개 숙임/옆) ---- */
function lineGaze(who, face_) {
  if (!(G.mode === 'play' || G.mode === 'cutscene') || !G.player || who === 'SYS') return;
  const sp = who === 'A' || (who === 'B' && !bNear()) ? null : G.npcs.find(n => n.id === who && n.visible);
  if (!sp || Math.hypot(sp.x - G.player.x, sp.y - G.player.y) > 320) return;
  sp.lookBase = undefined; sp.lookLeft = 0;
  if (who === 'SY' && (face_ === 'sad' || face_ === 'worry')) {
    const d = dirFrom(G.player.x - sp.x, G.player.y - sp.y);
    sp.dir = d === 0 ? (G.player.x < sp.x ? 2 : 1) : 0; sp.hold = 1.2;
  } else if (G.mode === 'play') face(sp, G.player);
  if (G.mode === 'play') face(G.player, sp);
}

/* ---- 환경 애니메이션 ---- */
let GLOW = null;
function glowSprite() {
  if (GLOW) return GLOW;
  const { c, g } = ART.mk(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(0.4, 'rgba(255,214,120,.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (GLOW = c);
}
const BUNT = ['#e8434f', '#f3c23b', '#5aa0e8', '#4bb36b', '#b06ad8', '#f08bb0'];
function px2(x) { return Math.round(x / 2) * 2; }
function drawAmbient(cx, cy) {
  const m = G.map; if (!m || !m.fxp) return;
  const T = G.t, lamps = m.fxp.filter(p => p.p === 'lamp');
  // 깃발 줄(가로등 꼭대기 사이) — 깃발 끝이 바람에 약하게 흔들림
  if (lamps.length >= 2) {
    const a0 = lamps[0], a1 = lamps[1];
    const x0 = (a0.x + 0.5) * TS - cx, y0 = (a0.y + 0.3) * TS - cy, x1 = (a1.x + 0.5) * TS - cx, y1 = (a1.y + 0.3) * TS - cy;
    const N = 12;
    ctx.fillStyle = '#4a3a3a';
    for (let i = 0; i <= 40; i++) { const t = i / 40, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 22; ctx.fillRect(px2(x), px2(y), 4, 2); }
    for (let i = 1; i < N; i++) {
      const t = i / N, x = px2(x0 + (x1 - x0) * t), y = px2(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 22) + 2;
      const sw = Math.round(Math.sin(T * 2.3 + i * 0.9) * 1) * 2, col = BUNT[i % BUNT.length];
      ctx.fillStyle = '#2a1e2c'; ctx.fillRect(x - 6, y, 12, 2);
      for (let r = 0; r < 5; r++) { const w = 10 - r * 2; ctx.fillStyle = '#2a1e2c'; ctx.fillRect(x - w / 2 - 1 + (r > 2 ? sw : 0), y + 2 + r * 2, w + 2, 2); ctx.fillStyle = col; ctx.fillRect(x - w / 2 + (r > 2 ? sw : 0), y + 2 + r * 2, w, 2); }
    }
  }
  // 풍선(부스 기둥에 묶임) — 천천히 위아래·좌우로
  m.fxp.filter(p => p.p === 'booth').forEach((b, bi) => {
    const ax = (b.x + b.w - 0.3) * TS - cx, ay = (b.y + 1.1) * TS - cy;
    [[-14, -60, '#e8434f'], [2, -74, '#f3c23b'], [16, -56, '#5aa0e8']].forEach(([ox, oy, col], i) => {
      const bob = Math.sin(T * 1.1 + i * 1.7 + bi) * 3, sway = Math.sin(T * 0.7 + i + bi * 2) * 2;
      const bx = px2(ax + ox + sway), by = px2(ay + oy + bob);
      ctx.fillStyle = 'rgba(60,40,50,.7)'; for (let k = 0; k <= 8; k++) { const t = k / 8; ctx.fillRect(px2(ax + (bx - ax) * t), px2(ay + (by + 14 - ay) * t), 2, 2); }
      ctx.fillStyle = '#2a1e2c'; ctx.fillRect(bx - 6, by - 6, 12, 18); ctx.fillRect(bx - 8, by - 2, 16, 10);
      ctx.fillStyle = col; ctx.fillRect(bx - 4, by - 4, 8, 14); ctx.fillRect(bx - 6, by, 12, 6);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(bx - 4, by - 2, 2, 4);
      ctx.fillStyle = '#2a1e2c'; ctx.fillRect(bx - 2, by + 12, 4, 2);
    });
  });
  // 무대 전구: 순서대로 반짝(낮에는 은은하게)
  m.fxp.filter(p => p.p === 'stage').forEach(s => {
    const n = 14, idx = Math.floor(T * 5) % 4, ev = m.evening;
    for (let i = 0; i < n; i++) {
      const x = px2((s.x + 0.45 + (s.w - 0.9) * i / (n - 1)) * TS - cx), y = px2((s.y + 0.32) * TS - cy);
      const on = i % 4 === idx;
      ctx.fillStyle = on ? (ev ? '#fff2a8' : '#ffe08a') : (ev ? '#c8783a' : '#a8784a'); ctx.fillRect(x - 2, y - 2, 4, 4);
      if (on && ev) { ctx.globalAlpha = .35; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.globalAlpha = 1; }
    }
  });
  // 창문으로 들어오는 빛줄기(실내)
  m.fxp.filter(p => p.p === 'windowWall' || p.p === 'windowIn').forEach((w, i) => {
    const a = 0.055 + 0.018 * Math.sin(T * 0.8 + i * 1.3);
    ctx.fillStyle = `rgba(255,238,196,${a})`;
    const top = (w.y + w.h) * TS - cy, x0 = w.x * TS - cx + 6, ww = w.w * TS - 12, len = 3.2 * TS, slant = 1.1 * TS;
    for (let r = 0; r < len; r += 4) { const t = r / len; ctx.fillRect(px2(x0 + slant * t), px2(top + r), px2(ww * (1 + t * 0.25)), 4); }
  });
}
function drawGlows(cx, cy) {
  const m = G.map; if (!m || !m.fxp) return;
  const g = glowSprite(), T = G.t; ctx.globalCompositeOperation = 'lighter';
  if (m.evening) m.fxp.filter(p => p.p === 'lamp').forEach((l, i) => {
    let a = 0.32 + 0.07 * Math.sin(T * 3.1 + i * 2);
    if ((Math.floor(T * 9 + i * 17) % 53) === 0) a *= 0.35; // 아주 가끔 깜빡
    ctx.globalAlpha = a; const x = (l.x + 0.5) * TS - cx, y = (l.y + 0.35) * TS - cy; ctx.drawImage(g, x - 32, y - 32, 64, 64);
  });
  // 별의 상징: 무대 위(폐회식) · 미술실 보관함(열렸을 때) · 결말 반짝임
  const tro = [];
  if (m.id === 'playground' && m.evening && G.state && G.state.flags.trophyBack) { const s = m.fxp.find(p => p.p === 'stageTrophy' || p.p === 'stage'); if (s) tro.push([(s.x + s.w / 2) * TS, (s.y + s.h * 0.42) * TS]); }
  if (m.id === 'art' && G.state && G.state.flags.cabOpen) { const c = m.props.find(p => p.def.id === 'cab'); if (c) tro.push([c.x + c.w / 2, c.y + c.h * 0.4]); }
  if (G.trophyFlare > 0) G.trophyFlare = Math.max(0, G.trophyFlare - 1 / 180);
  for (const [x, y] of tro) {
    const k = 0.4 + 0.14 * Math.sin(T * 2.2) + (G.trophyFlare || 0) * 0.8, r = 70 + (G.trophyFlare || 0) * 60;
    ctx.globalAlpha = Math.min(1, k); ctx.drawImage(g, x - cx - r, y - cy - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
/* 주변 입자: 분식 부스 김, 나무에서 떨어지는 단풍, 창문 빛 속 먼지, 아직 조사하지 않은 물건의 작은 반짝임 */
function ambientParticles(dt) {
  const m = G.map, ps = G.particles; if (!m || !m.fxp || ps.length > 140) return;
  // 분식 부스 김: 운동장(외관 철판·냄비 위) · 부스 안(조리대 위)
  const food = m.fxp.find(p => (p.p === 'booth' && p.o && (p.o.sc || p.o.kind === 'food')) || p.p === 'foodCounter');
  const fx = food && (food.p === 'foodCounter' ? [food.x + 1.6, food.y + 0.6, food.x + 4.4] : food.o.kind === 'food' ? [food.x + 1.6, food.y + 3.8, food.x + 4.2] : [food.x + food.w * 0.5, food.y + 1.5, food.x + food.w * 0.5]);
  if (food && Math.random() < dt * 6) ps.push({ x: ((Math.random() < 0.6 ? fx[0] : fx[2]) + rnd(-0.6, 0.6)) * TS, y: fx[1] * TS, vx: rnd(-4, 4), vy: rnd(-26, -16), life: rnd(1.4, 2.2), col: '#f4f0ea', sz: 4, g: 0, kind: 'steam', ph: rnd(0, 6) });
  if (m.def.particles === 'leaves') { const trees = m.fxp.filter(p => p.p === 'tree'); if (trees.length && Math.random() < dt * 1.6) { const t = trees[Math.floor(Math.random() * trees.length)]; ps.push({ x: (t.x + rnd(0.6, t.w - 0.6)) * TS, y: (t.y + rnd(0.8, 2.2)) * TS, vx: rnd(8, 22), vy: rnd(18, 30), life: rnd(3, 5), col: ['#e08a2e', '#c9502e', '#e8b840', '#d86a2a'][Math.floor(Math.random() * 4)], sz: 4, g: 0, kind: 'leaf', ph: rnd(0, 6) }); } }
  const wins = m.fxp.filter(p => p.p === 'windowWall' || p.p === 'windowIn');
  if (wins.length && Math.random() < dt * 3) { const w = wins[Math.floor(Math.random() * wins.length)], t = Math.random(); ps.push({ x: (w.x + 0.3 + 1.1 * t + rnd(0, w.w - 0.6)) * TS, y: (w.y + w.h) * TS + t * 3.2 * TS, vx: rnd(-3, 3), vy: rnd(-5, 2), life: rnd(2.5, 4.5), col: '#fff0c8', sz: 2, g: 0, kind: 'dust', ph: rnd(0, 6) }); }
  if (G.mode === 'play' && Math.random() < dt * 0.9) {
    const cand = m.inters.filter(it => it.kind === 'look' && !G.state.inv[it.id] && Math.abs(it.rect[0] - G.cam.x - VW / 2) < VW * 0.6);
    if (cand.length) { const it = cand[Math.floor(Math.random() * cand.length)], r = it.rect; const y0 = it.prop ? it.prop.y + rnd(4, 20) : r[1] - rnd(4, 20); ps.push({ x: r[0] + rnd(4, r[2] - 4), y: y0, vx: 0, vy: -4, life: 1.0, col: '#fff4c0', sz: 2, g: 0, kind: 'star' }); }
  }
}

/* ---- 화면 전환: 픽셀 마름모가 왼쪽부터 덮였다가 걷힘 ---- */
G.wipeP = 0; G.wipeTo = 0; G.wipeRes = null;
function wipe(on) { G.wipeTo = on ? 1 : 0; return new Promise(res => { G.wipeRes = res; if (G.wipeP === G.wipeTo) { G.wipeRes = null; res(); } }); }
function wipeTick(dt) {
  if (G.wipeP === G.wipeTo) return;
  const s = dt / 0.32; G.wipeP = G.wipeTo > G.wipeP ? Math.min(1, G.wipeP + s) : Math.max(0, G.wipeP - s);
  if (G.wipeP === G.wipeTo && G.wipeRes) { const r = G.wipeRes; G.wipeRes = null; r(); }
}
function drawWipe() {
  const p = G.wipeP; if (p <= 0) return;
  ctx.fillStyle = '#0c0816';
  if (p >= 1) { ctx.fillRect(0, 0, VW, VH); return; }
  const C = 48, cols = Math.ceil(VW / C) + 1, rows = Math.ceil(VH / C) + 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const q = clamp(p * 1.7 - (i / cols) * 0.7, 0, 1); if (q <= 0) continue;
    const s = Math.round(q * C / 4) * 4, x = i * C, y = j * C;
    for (let dy = -s; dy < s; dy += 4) { const w = s - Math.abs(dy + 2); if (w > 0) ctx.fillRect(x - w, y + dy, w * 2, 4); }
  }
}

/* ---- 카메라 이동(결말) · 군중 반응 ---- */
function camPan(tx, ty, ms) {
  const sx = (G.camFocus || G.player).x, sy = (G.camFocus || G.player).y, t0 = performance.now();
  return new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; G.camFocus = { x: sx + (tx - sx) * e, y: sy + (ty - sy) * e }; if (k < 1 && !G.halted) requestAnimationFrame(step); else res(); }; step(); });
}
function crowdMurmur() { G.npcs.forEach((n, i) => { if (n === G.B || n.id === 'SY') return; later(0.3 + i * 0.12, () => emoteAmb(n, i % 3 ? '?' : 'dots')); }); const vs = G.npcs.find(n => n.id === 'VS'); if (vs) later(0.9, () => bark(vs, '트로피가 돌아왔대요!', 2.4)); }
function crowdCheer() { G.npcs.forEach((n, i) => { if (n === G.B) return; later(0.1 + (i % 6) * 0.1, () => { n.dir = 0; emoteAmb(n, 'music'); }); }); }

/* ---- v12 도입부 연출(새 게임 1회): 축제 전경 → A 도착 → B와 만남 → 부스·무대·포스터 → 조작권
   대사는 STORY.T.opening, 카메라·이동은 여기. 건너뛰기(버튼·Esc)는 남은 연출을 끝 상태로 바로 맞춘다. */
const OPS = () => STORY.OPENING;
function opWait(p) { if (G.opSkip) return Promise.resolve(); return Promise.race([p, new Promise(r => { (G._opW || (G._opW = [])).push(r); })]); }
function opSleep(ms) { return opWait(sleep(ms)); }
function opPan(x, y, ms) { // 건너뛰면 즉시 멈추는 카메라 이동(타일 좌표)
  if (G.opSkip) return Promise.resolve();
  const sx = (G.camFocus || G.player).x, sy = (G.camFocus || G.player).y, tx = x * TS, ty = y * TS, t0 = performance.now();
  const id = G.panId = (G.panId || 0) + 1; // 건너뛴 뒤 남은 카메라 이동이 다시 살아나지 않게 번호로 구분
  return opWait(new Promise(res => { const step = () => { if (G.opSkip || G.panId !== id) return res(); const k = Math.min(1, (performance.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; G.camFocus = { x: sx + (tx - sx) * e, y: sy + (ty - sy) * e }; if (k < 1 && !G.halted) requestAnimationFrame(step); else res(); }; step(); }));
}
function caption(text, sec) { if (!G.opOn || G.opSkip) return; const e = $('#festCaption'); e.classList.remove('place', 'night'); e.textContent = text; e.classList.remove('hidden'); void e.offsetWidth; e.classList.add('on'); later(sec, () => { e.classList.remove('on'); later(1, () => e.classList.add('hidden')); }); }
G.op = {
  async panorama() { // 장면 1: 가을 축제 전경(깃발·풍선·오가는 학생들) + 짧은 자막
    const S = OPS(); G.player.visible = false; G.B.visible = false;
    G.camFocus = { x: S.pan[0][0] * TS, y: S.pan[0][1] * TS }; updateCam(0, true);
    later(0.6, () => caption('가을 축제, 모두가 기다려 온 하루.', 3.4)); sfx('chime'); // 건너뛰면 자막도 나오지 않음
    for (let i = 1; i < S.pan.length; i++) { if (i === 2) confetti(18); await opPan(S.pan[i][0], S.pan[i][1], S.pan[i][2]); await opSleep(S.pan[i][3] || 250); }
    // 장면 2: A가 운동장 입구(정문)로 들어옴
    const p = G.player; p.x = S.gate[0] * TS; p.y = S.gate[1] * TS; p.dir = 3; p.visible = true;
    await opPan(S.aStop[0], S.aStop[1] - 1.5, 900);
    await opWait(moveTo(p, S.aStop[0], S.aStop[1], 72, 3));
  },
  async lookAround() { // 부스와 장식을 둘러보는 짧은 동작
    const p = G.player;
    for (const [d, ms] of [[1, 520], [2, 620], [3, 380]]) { p.dir = d; await opSleep(ms); }
    p.emote = 'music'; p.emoteT = 1.1; p.emoteAmb = true; await opSleep(500);
  },
  async bArrive() { // 장면 3: B가 A를 발견하고 달려옴
    const S = OPS(), B = G.B; B.x = S.bFrom[0] * TS; B.y = S.bFrom[1] * TS; B.visible = true; B.dir = 0;
    B.emote = '!'; B.emoteT = 1; sfx('select'); await opSleep(350);
    B.running = true; await opWait(moveTo(B, S.bStop[0], S.bStop[1], 165, 1)); B.running = false;
    G.player.dir = 2; B.dir = 1;
  },
  async showBooths() { // B가 가리키는 체험 부스·분식 부스
    const S = OPS(); G.B.emote = 'music'; G.B.emoteT = 1; G.B.emoteAmb = true;
    await opPan(S.craft[0], S.craft[1], 1000); await opSleep(700);
    await opPan(S.food[0], S.food[1], 1100); await opSleep(600);
  },
  async showStar() { // 장면 4: 무대의 별 장식 → 축제 포스터
    const S = OPS();
    await opPan(S.stage[0], S.stage[1], 1100);
    if (!G.opSkip) { burst(S.starFx[0] * TS, S.starFx[1] * TS, '#ffd35a', 22); sfx('twinkle'); }
    await opSleep(700); // 별 설명을 듣는 동안 카메라는 무대에 머문다
  },
  async showPoster() { const S = OPS(); await opPan(S.poster[0], S.poster[1], 1000); await opSleep(500); }, // 정문 옆 축제 포스터(별 그림)
  async back() { const p = G.player; await opPan(p.x / TS, p.y / TS, 900); G.camFocus = null; },
  finish() { // 끝 상태로 맞춤(건너뛰기에도 같은 상태) → B가 안내판 쪽으로 몇 걸음 앞장섬
    const S = OPS(), p = G.player, B = G.B;
    (G._opW || []).forEach(r => r()); G._opW = [];
    [p, B].forEach(a => { if (a.target) { const r = a.target.res; a.target = null; if (r) r(); } a.moving = false; });
    p.visible = true; p.x = S.aStop[0] * TS; p.y = S.aStop[1] * TS; p.dir = 3;
    B.visible = true; B.x = S.bStop[0] * TS; B.y = S.bStop[1] * TS; B.dir = 3; B.running = false;
    G.camFocus = null; updateCam(0, true); G.opOn = false; G.opSkip = false; $('#opSkip').classList.add('hidden'); $('#hud').classList.remove('hidden');
    const e = $('#festCaption'); e.classList.remove('on'); e.classList.add('hidden');
    later(0.4, () => { if (!G.state.flags.introDone) moveTo(B, S.bLead[0], S.bLead[1], 120, 3).then(() => { B.emote = '!'; B.emoteT = 0.9; bark(B, '이쪽이야! 안내판은 본관 입구 옆!', 2.6); }); });
  },
};
function skipOpening() {
  if (!G.opOn || G.opSkip) return;
  G.opSkip = true; G.panId = (G.panId || 0) + 1; $('#opSkip').classList.add('hidden'); (G._opW || []).forEach(r => r()); G._opW = [];
  game.classList.add('skip-guard'); clearTimeout(G.guardT); G.guardT = setTimeout(() => game.classList.remove('skip-guard'), 700); // 같은 자리에 곧 나타나는 수첩·설정 버튼이 연달아 눌리지 않게
  DLG.queue = DLG.queue.filter(s => s && s.keep);
  if (G.dialogOpen && !DLG.waiting) { DLG.typing = false; nextStep(); }
}
const cineSteps = steps => G.opSkip ? steps.filter(s => s && s.keep) : steps; // 대사가 시작되기 전에 이미 건너뛰었으면 끝맺음 단계만
const introSkipAll = skipOpening; // 예전 이름(테스트·키 처리) 호환
$('#opSkip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skipOpening(); });
// 도입부 뒤 자유 이동 구간: 축제 곳곳에 다가가면 B가 반응(사건 시작 전, 장소마다 1번)
function openingBarks() {
  if (G.mode !== 'play' || !G.map || G.map.id !== 'playground' || G.dialogOpen || G.opOn || !G.state.flags.prologueDone || G.state.flags.introDone) return;
  const p = G.player; G._ob = G._ob || {};
  for (const [id, x, y, text] of OPS().barks) { if (G._ob[id]) continue; if (Math.hypot(p.x - x * TS, p.y - y * TS) < 90) { G._ob[id] = 1; bBark(text, 2.8); break; } }
}


/* =========================================================
   새 도입부 연출 — 축제 전날 → 다음 날 오전 소집 (대본: story.js EVE, 진행 값: flags.eve / flags.morn)
   기존 복도·학생회실·전시실·운동장 맵을 그대로 쓰고, 인물 배치와 조명만 STORY.scene()으로 바꾼다.
   ========================================================= */
const FICTION = '본 작품은 허구의 이야기입니다.\n\n작품에 등장하는 인물과 학교, 단체 및 사건은 모두 창작된 것이며, 실제 인물이나 학교, 단체 및 사건과는 관련이 없습니다.\n\n실제와 유사한 부분이 있더라도 이는 우연의 일치입니다.';
function fictionNotice() { // 기존 안내 창(#notice)을 그대로 쓰고, 이 안내 동안만 넓은 판형(.fiction)을 더한다
  const el = $('#notice'); el.classList.add('fiction');
  const p = notice('안내', FICTION); $('#noticeOk').focus({ preventScroll: true });
  return p.then(() => { el.classList.remove('fiction'); });
}
const eveNpc = id => G.npcs.find(n => n.id === id);
function removeNpc(n) { G.npcs = G.npcs.filter(m => m !== n); }
function placeAt(a, x, y, dir) { a.x = x * TS; a.y = y * TS; a.dir = dir; a.moving = false; a.target = null; a._lx = undefined; }
function focusTile(x, y) { G.camFocus = { x: x * TS, y: y * TS }; }
// 건너뛰기가 되는 장면: 하교 → 다음 날 전경(플레이 구간에서는 건너뛰기 버튼이 나오지 않음)
function cineOn() { toastClear(); G.opOn = true; G.opSkip = false; $('#opSkip').classList.remove('hidden'); $('#hud').classList.add('hidden'); }
function cineOff() {
  (G._opW || []).forEach(r => r()); G._opW = [];
  [G.player, ...G.npcs].forEach(a => { if (a && a.target) { const r = a.target.res; a.target = null; if (r) r(); } if (a) a.moving = false; });
  G.camFocus = null; G.opOn = false; G.opSkip = false; $('#opSkip').classList.add('hidden'); $('#hud').classList.remove('hidden');
  const c = $('#festCaption'); c.classList.remove('on', 'night'); c.classList.add('hidden');
}
async function nightCaption(text, ms) { // 암전 위에 잠깐 뜨는 글
  if (G.opSkip) return; const c = $('#festCaption'); c.textContent = text; c.classList.remove('hidden', 'place'); c.classList.add('night'); void c.offsetWidth; c.classList.add('on');
  await opSleep(ms); c.classList.remove('on'); await opSleep(500); c.classList.remove('night'); c.classList.add('hidden');
}
G.eve = {
  // 새 게임 첫 장면: 전날 오후 복도. 하린은 오른쪽에서 포스터를 붙이고 있다.
  async begin() {
    G.B.visible = true; placeAt(G.B, 30.2, 5.9, 3);
    cap('축제 하루 전 · 오후 4시 50분', 2.8);
    await fade(false); await sleep(1500);
    await runDialog(STORY.EVE.start()); updateHUD(); save();
  },
  joinB() { }, // 하린은 다음 갈 곳 문 옆까지 먼저 걸어가 기다린다(STORY.bPost)
  async councilIn() { // 학생회실: 문에서 몇 걸음 들어섬
    $('#dialog').classList.add('hidden'); const p = G.player, B = G.B;
    await Promise.all([moveTo(p, 16.6, 17.4, 110, 3), moveTo(B, 18.2, 17.5, 110, 3)]);
    ['SY', 'NR', 'T1'].forEach(id => { const n = eveNpc(id); if (n) n.hold = 0; });
  },
  async lookStar() { await camPan(17 * TS, 12.6 * TS, 700); burst(17 * TS, 10.6 * TS, '#ffd35a', 12); sfx('twinkle'); await sleep(500); G.camFocus = null; },
  async t1Out() { // 이정민 선생님이 문으로 걸어 나감
    const t = eveNpc('T1'); if (!t) return; t.mute = true; t.leaving = true; t.route = null;
    const m = G.map.id, p = G.player; await moveTo(t, m === 'council' ? 20.6 : 13.0, 18.6, 150, 0); await moveTo(t, 18.0, 20.6, 150, 0);
    removeNpc(t); sfx('door'); p.dir = 3;
  },
  pickUp() { sfx('pickup'); this.reload(); burst(G.player.x, G.player.y - 40, '#ffd35a', 12); },
  // 소품만 다시 그림(별을 든 뒤 탁자에서, 놓은 뒤 진열장에서 보이게). 인물과 위치는 그대로 둔다.
  reload() { const sc = STORY.scene(G.map.id); G.map = buildMap(G.map.id, { lights: sc && sc.lights }); },
  async place() {
    const p = G.player; await sleep(250); G.state.flags.eve = 5; sfx('place'); this.reload();
    burst(18 * TS, 10.6 * TS, '#ffd35a', 18); sfx('twinkle'); p.dir = 3; await sleep(700);
  },
  async lock() { const t = eveNpc('T1'); if (t) await moveTo(t, 15.7, 13.9, 100, 3); sfx('lock'); await sleep(450); },
  // 하교: 불이 켜진 저녁 운동장을 잠깐 지나간다
  async home() {
    if (G.trans) return; G.trans = true; releaseRun(); sfx('door'); cineOn(); await fade(true); G.trans = false;
    loadMap('playground', [35.4, 9.7, 0], { evening: true, npcs: [], withB: true });
    placeAt(G.B, 36.8, 9.8, 0); updateCam(0, true);
    await runDialog(cineSteps(STORY.EVE.home()));
  },
  async yard() {
    await fade(false); if (!G.opSkip) cap('하굣길', 1.8);
    await opWait(Promise.all([moveTo(G.player, 35.4, 15.6, 78, 2), moveTo(G.B, 36.9, 15.7, 78, 1)]));
  },
  async yardStage() { G.player.dir = G.B.dir = 0; await opPan(36, 28.6, 1300); if (!G.opSkip) { burst(36 * TS, 26.2 * TS, '#ffd35a', 16); sfx('twinkle'); } await opSleep(500); },
  // 암전 → 다음 날 축제 전경 → 오전 10시 50분 본관 복도
  async night() {
    $('#fade').style.transitionDuration = '1.0s'; await fade(true); await opSleep(700);
    const f = G.state.flags; f.eve = 9; f.prologueDone = true; f.starIntro = true; f.morn = 0;
    if (!G.opSkip) { bgmPlay(null); await nightCaption('그리고, 다음 날.', 1500); }
    if (!G.opSkip) {
      const crowd = [['VS', 26, 18.6, 0], ['VS2', 27.4, 18.8, 1], ['DY', 33.4, 35.0, 3], ['C2', 35.0, 35.4, 3], ['C3', 38.6, 35.2, 3], ['C5', 37.0, 36.0, 3], ['C4', 49.6, 17.8, 3], ['T1', 60.2, 16.5, 1]].map(([id, x, y, dir]) => ({ id, x, y, dir }));
      loadMap('playground', [36, 9.6, 0], { npcs: crowd, withB: true }); G.player.visible = false; G.B.visible = false; bgmPlay('festival');
      focusTile(36, 30); updateCam(0, true); await fade(false); cap('가을 축제 당일 · 개막식이 막 끝난 운동장', 3.2); confetti(24);
      await opPan(27, 17, 2400); await opSleep(500); await opPan(36, 9.4, 1800); await opSleep(300);
      await fade(true);
    }
    $('#fade').style.transitionDuration = '';
    cineOff();
    DLG.queue.length = 0; later(0.05, () => G.eve.morning());
  },
  async morning() { // 축제 당일 오전 10:50, 본관 복도
    if (G.halted || G.mode !== 'play') return;
    if (G.dialogOpen) { later(0.1, () => G.eve.morning()); return; }
    G.trans = true; $('#fade').classList.add('on');
    loadMap('hallway', [24.6, 8.6, 2]); G.player.visible = true; placeAt(G.B, 26.2, 8.6, 1); G.B.visible = true;
    await sleep(250); $('#hud').classList.remove('hidden'); await fade(false); cap('오전 10시 50분 · 본관 복도', 2.6); await sleep(900);
    G.trans = false;
    await runDialog(STORY.EVE.morning()); updateHUD(); save();
  },
  async broadcast() { // 방송 차임: 배경음악이 멎고 모두가 스피커를 올려다봄
    bgmPlay(null); await sleep(350); sfx('pa');
    [G.player, G.B, ...G.npcs].forEach(a => { if (a) { a.dir = 3; a.hold = 2; } }); await sleep(1500);
  },
  toCouncil() { bgmPlay(bgmTrackFor(G.map.id)); G.objectiveToast(); },
  async meetIn() {
    $('#dialog').classList.add('hidden');
    focusTile(17.4, 14.6);
    await Promise.all([moveTo(G.player, 16.0, 15.6, 130, 3), moveTo(G.B, 17.9, 15.7, 130, 3)]);
    G.npcs.forEach(n => { n.hold = 99; });
  },
  shock() { ['NR', 'DY', 'JH', 'SY', 'B'].forEach((id, i) => { const n = id === 'B' ? G.B : eveNpc(id); if (n) later(0.08 * i, () => { n.emote = id === 'SY' ? 'dots' : '!'; n.emoteT = 1.6; n.emoteAmb = false; }); }); sfx('alert'); },
  async mjIn() {
    sfx('door'); const m = actor('MJ', 18.0 * TS, 20.7 * TS, 3); m.sprite = spriteFor('MJ'); m.homeDir = 3; m.running = true; G.npcs.splice(G.npcs.length - 1, 0, m);
    await moveTo(m, 19.8, 17.8, 190, 3); await moveTo(m, 20.2, 15.4, 170, 1); m.running = false; m.hold = 99; G.state.met.MJ = true;
  },
  async meetOut() { // 모두 각자 맡은 자리로 흩어지고 조사가 시작된다(introDone)
    await fade(true); const f = G.state.flags; f.morn = 2; f.introDone = true;
    ['SY', 'NR', 'MJ', 'JH', 'DY', 'T1'].forEach(id => { G.state.met[id] = true; });
    HB.map = 'council'; HB.legs = []; HB.key = null; // 하린은 회의가 끝난 학생회실에서 출발
    G.camFocus = null; loadMap('council', [17.0, 17.2, 3]); placeAt(G.B, 19.4, 17.3, 1); G.B.visible = true; G.player.dir = 2; G.map.name && updateHUD();
    await sleep(150); sfx('chime'); await fade(false);
  },
};
function cap(text, sec) { const e = $('#festCaption'); e.classList.remove('night'); e.classList.add('place'); e.innerHTML = '<span></span>'; e.firstChild.textContent = text; e.classList.remove('hidden'); void e.offsetWidth; e.classList.add('on'); const k = (G.capK = (G.capK || 0) + 1); later(sec, () => { if (G.capK !== k) return; e.classList.remove('on'); later(1, () => { if (G.capK === k) e.classList.add('hidden'); }); }); }
// 맵에 들어섰을 때 시작되는 장면(전날 학생회실 · 소집 회의)
async function sceneCheck() {
  if (G.mode !== 'play' || !STORY.pre() || G.dialogOpen) return false;
  const f = G.state.flags, m = G.map.id;
  if (f.eve === 2 && m === 'council') { await runDialog(STORY.EVE.council()); return true; }
  if (f.eve === 9 && f.morn === 1 && m === 'council') { await runDialog(STORY.EVE.meeting()); G.camFocus = null; updateHUD(); save(); return true; }
  return false;
}
// 저장한 곳에서 이어하기(전날 구간): 장면 도중에 껐어도 멈추지 않는 자리에서 다시 시작
function resumeEve(st) {
  const f = st.flags;
  if (f.eve === 0) { st.map = 'hallway'; st.px = 9.4 * TS; st.py = 8.4 * TS; st.dir = 2; }
  else if (f.eve < 9 && !['hallway', 'council', 'exhibit'].includes(st.map)) { st.map = 'hallway'; st.px = 21 * TS; st.py = 13.6 * TS; st.dir = 0; }
  else if (f.eve === 9 && !['hallway', 'council'].includes(st.map)) { st.map = 'hallway'; st.px = 24.6 * TS; st.py = 8.6 * TS; st.dir = 2; }
}
/* 별을 들고 있는 이안: 몸 앞(옆모습은 나아가는 쪽)에 작은 별을 겹쳐 그린다. 캐릭터 시트는 바꾸지 않는다. */
function drawCarry(x, y, dir) {
  const im = ART.IMG['prop:star_small']; if (!im) return;
  const bob = G.player.moving ? Math.round(Math.sin((G.player.dist || 0) / 9)) * 2 : 0;
  const dx = dir === 1 ? -26 : dir === 2 ? -14 : -20, dy = -58 + bob;
  ctx.drawImage(im, 0, 0, 20, 26, x + dx, y + dy, 40, 52);
}

/* 이안과 하린이 나누는 짧은 말풍선(장소마다 1번, 저장됨). 곁에 있으면 마주 보고, 떨어져 있으면 통화로 */
function walkTalk(dt) {
  if (G.mode !== 'play' || !G.map || G.dialogOpen || G.modals.length || G.trans || G.opOn || !G.state.flags.introDone || G.state.flags.trophyBack) return;
  G.wtT = (G.wtT ?? 3) - dt; if (G.wtT > 0 || G.barks.length || G.enterT > 0) return; G.wtT = 0.5;
  const seen = G.state.walk || (G.state.walk = {}), p = G.player, B = G.B, near = bNear(210) && !B.moving;
  const at = (w, a, pad) => !w.at || Math.hypot(a.x / TS - w.at[0], a.y / TS - w.at[1]) < w.at[2] + pad;
  const w = STORY.WALK.find(w => !seen[w.id] && w.map === G.map.id && (near ? at(w, B, 3) : !w.near && !B.visible && at(w, p, 0)) && w.if());
  if (!w) return; seen[w.id] = 1; G.wtT = 16;
  if (near) { B.hold = Math.max(B.hold || 0, w.L.length * 2.6); }
  w.L.forEach(([who, t], i) => later(0.1 + i * 2.6, () => { if (!G.dialogOpen && G.mode === 'play' && G.map.id === w.map) { if (who === 'A') bark(p, t, 2.7); else bBark(t, 2.7); } }));
}

/* ---- v11 대화 몸동작: 말하는 인물은 대화 시트(기본 자세 ↔ 강조 몸짓), 듣는 인물은 끄덕임 ----
   표정별: smile·surprise·serious 는 강조 몸짓이 자주, normal 은 가끔, sad·worry 는 기본 자세만(서윤은 시선을 피함).
   지호는 놀란 대사에서 잠깐 움찔. SYS 대사는 몸동작 없음. */
G.speaker = null;
function actorOf(id) { return id === 'A' ? G.player : id === 'B' && !bNear() ? null : (G.npcs || []).find(n => n.id === id && n.visible); }
function lineMotion(who, face_) {
  const prev = G.speaker;
  if (prev && prev.id !== who) { prev.talkK = null; }
  if (who === 'SYS') { G.speaker = null; return; }
  const a = actorOf(who); G.speaker = a || null;
  if (!a) return;
  a.talkK = 0; a.talkT = 0; a.talkFace = face_ || 'normal'; a.idleK = null; a.lookLeft = 0; a.lookBase = undefined;
  a.talkEmph = { smile: 1.3, surprise: 0.9, serious: 1.6, normal: 2.4 }[a.talkFace] || 0;   // 강조 간격(초), 0 = 강조 없음
  if (who === 'JH' && (face_ === 'surprise' || face_ === 'worry')) a.flinchT = 0.22;      // 지호 움찔
  // 듣는 인물(가까이 있는 A·B·대화 상대)은 상대를 보고 끄덕임
  for (const o of [G.player, ...(G.npcs || [])]) {
    if (!o || o === a || !o.visible || Math.hypot(o.x - a.x, o.y - a.y) > 260) continue;
    if (o.talkK !== null && o.talkK !== undefined) o.talkK = null;
    if (o === G.player || o === G.B || o.id === (prev && prev.id)) { if (G.mode === 'play' && !(who === 'SY' && (face_ === 'sad' || face_ === 'worry'))) face(o, a); o.nodT = 0.5; }
  }
}
function talkTick(a, dt) {
  if (a.flinchT > 0) a.flinchT -= dt;
  if (a.nodT > 0) { a.nodT -= dt; if (!a.moving && (a.talkK === null || a.talkK === undefined)) { const k = a.nodT; a.idleK = (k > 0.36 || (k < 0.24 && k > 0.12)) ? 1 : null; } }
  if (a.talkK === null || a.talkK === undefined) return;
  if (!G.dialogOpen) { a.talkK = null; return; }
  a.talkT += dt;
  const typing = DLG.typing;
  if (!a.talkEmph || !typing) { a.talkK = typing && a.talkEmph && a.talkT < 0.5 ? 1 : 0; return; }
  // 대사 첫 0.5초는 강조 몸짓, 이후 간격마다 0.45초씩 강조
  const t = a.talkT; a.talkK = t < 0.5 || ((t - 0.5) % a.talkEmph) > a.talkEmph - 0.45 ? 1 : 0;
}
function endTalkMotion() { for (const o of [G.player, ...(G.npcs || [])]) if (o) { o.talkK = null; } G.speaker = null; }


/* ---- v11 NPC 이동: 정해진 지점 순환 + 경로 탐색(A*, 16px 칸, 벽·물건 회피) ---- */
function blockedStatic(x, y) {
  const m = G.map, hw = 10, hh = 7, x0 = x - hw, x1 = x + hw, y0 = y - hh, y1 = y;
  for (let ty = Math.floor(y0 / TS); ty <= Math.floor(y1 / TS); ty++) for (let tx = Math.floor(x0 / TS); tx <= Math.floor(x1 / TS); tx++) {
    if (ty < 0 || tx < 0 || ty >= m.H || tx >= m.W) return true;
    if (SOLID.includes(m.grid[ty][tx])) return true;
  }
  for (const r of m.rects) if (x1 > r[0] && x0 < r[0] + r[2] && y1 > r[1] && y0 < r[1] + r[3]) return true;
  return false;
}
function walkGrid() {
  const m = G.map; if (m.walk) return m.walk;
  const W = m.W * 2, H = m.H * 2, g = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = blockedStatic(i * 16 + 8, j * 16 + 12) ? 0 : 1;
  return (m.walk = { W, H, g });
}
const NB8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
function findPath(x0, y0, x1, y1) {
  const wg = walkGrid(), W = wg.W, H = wg.H, g = wg.g;
  const cell = (x, y) => [clamp(Math.floor(x / 16), 0, W - 1), clamp(Math.floor((y - 4) / 16), 0, H - 1)];
  let [si, sj] = cell(x0, y0), [ti, tj] = cell(x1, y1);
  if (!g[tj * W + ti]) return null;
  const start = sj * W + si, goal = tj * W + ti, N = W * H;
  const gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const h = (k) => { const i = k % W, j = (k / W) | 0, dx = Math.abs(i - ti), dy = Math.abs(j - tj); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  // 이진 힙(우선순위 큐) — 큰 맵에서도 프레임 부담이 적게
  const hk = [], hf = [];
  const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i > 0) { const pi = (i - 1) >> 1; if (hf[pi] <= hf[i]) break; [hk[pi], hk[i]] = [hk[i], hk[pi]]; [hf[pi], hf[i]] = [hf[i], hf[pi]]; i = pi; } };
  const pop = () => { const top = hk[0], lk = hk.pop(), lf = hf.pop(); if (hk.length) { hk[0] = lk; hf[0] = lf; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hk.length && hf[l] < hf[m]) m = l; if (r < hk.length && hf[r] < hf[m]) m = r; if (m === i) break; [hk[m], hk[i]] = [hk[i], hk[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } } return top; };
  gs[start] = 0; push(start, h(start)); let it = 0;
  while (hk.length && it++ < 8000) {
    const k = pop(); if (closed[k]) continue; if (k === goal) break; closed[k] = 1;
    const i = k % W, j = (k / W) | 0;
    for (const [di, dj, c] of NB8) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const nk = nj * W + ni; if (!g[nk] || closed[nk]) continue;
      if (di && dj && (!g[j * W + ni] || !g[nj * W + i])) continue;   // 모서리 끼어 지나가기 금지
      const ng = gs[k] + c; if (ng < gs[nk]) { gs[nk] = ng; from[nk] = k; push(nk, ng + h(nk)); }
    }
  }
  if (from[goal] < 0 && goal !== start) return null;
  const out = []; for (let k = goal; k !== start && k >= 0; k = from[k]) out.push({ x: (k % W) * 16 + 8, y: ((k / W) | 0) * 16 + 12 });
  out.reverse(); if (out.length) out[out.length - 1] = { x: x1, y: y1 };
  return out;
}
// 서 있는 인물을 피하는 길 + 지그재그를 편 길(방향이 자꾸 바뀌지 않게)
function pathFor(a, x, y, all) { return pathWide(a, x, y, all, 46, 30) || pathWide(a, x, y, all, 30, 20); } // 옷자락이 겹치지 않을 만큼 넉넉히, 좁으면 조금 가까이
function pathWide(a, x, y, all, rw, rh) {
  const obs = [G.player, ...G.npcs].filter(o => o && o !== a && o.visible && (all || (o !== G.player && o !== G.B && !o.route)));
  const hit = (px, py) => obs.some(o => Math.abs(o.x - px) < rw && Math.abs(o.y - py) < rh);
  const m = G.map, keep = walkGrid(), g2 = keep.g.slice(); let path = null;
  for (const o of obs) for (let j = Math.max(0, Math.floor((o.y - rh - 4) / 16)); j <= Math.min(keep.H - 1, (o.y + rh + 4) / 16); j++) for (let i = Math.max(0, Math.floor((o.x - rw - 4) / 16)); i <= Math.min(keep.W - 1, (o.x + rw + 4) / 16); i++) if (hit(i * 16 + 8, j * 16 + 12)) g2[j * keep.W + i] = 0;
  m.walk = { W: keep.W, H: keep.H, g: g2 }; try { path = findPath(a.x, a.y, x, y); } finally { m.walk = keep; }
  if (!path) return null;
  const clear = (p0, p1) => { const d = Math.hypot(p1.x - p0.x, p1.y - p0.y), n = Math.ceil(d / 2); for (let i = 1; i <= n; i++) { const X = p0.x + (p1.x - p0.x) * i / n, Y = p0.y + (p1.y - p0.y) * i / n; if (blockedStatic(X, Y) || hit(X, Y)) return false; } return true; };
  const out = []; let cur = { x: a.x, y: a.y }, i = 0;
  while (i < path.length) { let j = Math.min(path.length - 1, i + 60); while (j > i && !clear(cur, path[j])) j = j - i > 8 ? i + ((j - i) >> 1) : j - 1; out.push(path[j]); cur = path[j]; i = j + 1; }
  return out;
}
// (x, y)까지 걸어감. 'done' 도착 · 'wait' 앞이 막혀 기다림 · 'fail' 갈 수 없음 · 'go' 이동 중
function walkTo(a, x, y, dt, speed) {
  let N = a.nav;
  if (!N || N.x !== x || N.y !== y) N = a.nav = { x, y, path: pathFor(a, x, y, false), stall: 0, tries: 0 };
  const retry = lim => { a.moving = false; N.stall += dt; if (N.stall > lim) { N.stall = 0; if (++N.tries > 5) { a.nav = null; return 'fail'; } const q = pathFor(a, x, y, true); if (q) N.path = q; } return 'wait'; };
  if (!N.path) return retry(1.2);
  if (!N.path.length) { a.moving = false; a.nav = null; return 'done'; }
  const n = N.path[0], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), sp = speed * dt;
  const nx = a.x + (d ? dx / d : 0) * Math.min(d, 14), ny = a.y + (d ? dy / d : 0) * Math.min(d, 14);
  const gap = (o, X, Y) => Math.hypot(o.x - X, (o.y - Y) * 1.4);
  if ([G.player, ...G.npcs].some(o => o && o !== a && o.visible && gap(o, nx, ny) < 30 && gap(o, nx, ny) < gap(o, a.x, a.y))) return retry(1.1); // 다가가는 쪽에 누가 있으면 기다렸다가 비켜 감
  N.stall = 0;
  if (d <= sp) { a.x = n.x; a.y = n.y; N.path.shift(); if (!N.path.length) { a.moving = false; a.nav = null; return 'done'; } }
  else { a.x += dx / d * sp; a.y += dy / d * sp; a.dir = dirFrom(dx, dy); a.moving = true; }
  return 'go';
}
function npcPaused(a) { return G.mode !== 'play' || (G.dialogOpen && !DLG.waiting) || G.modals.length || a.hold > 0 || (a.talkK !== null && a.talkK !== undefined); }
function routeTick(a, dt) { // 맡은 일이 있는 인물만(도윤: 운동장 순찰, 지호: 청소)
  const R = a.route; if (!R) return;
  if (npcPaused(a) || a.noticed) { if (a.moving && !a.target) a.moving = false; return; }
  if (!R.go) { if (R.wait > 0) { R.wait -= dt; a.moving = false; return; } R.i = (R.i + 1) % R.pts.length; R.go = true; }
  const t = R.pts[R.i], k = walkTo(a, t[0] * TS, t[1] * TS, dt, SPEED * 0.5);
  if (k === 'done') { R.go = false; a.nextAct = rnd(0.2, 0.6); R.wait = t[2] + rnd(-0.5, 1.2); if (t[3] !== undefined) a.dir = t[3]; a.homeDir = a.dir; }
  else if (k === 'fail') { R.go = false; R.wait = 1.5; }
}
function postTick(a, dt) { // 제자리를 지키는 인물: 부스·동료·손님 쪽을 번갈아 봄(이동 없음)
  if (!a.turns || a.moving || a.target || a.noticed || a.hold > 0 || G.dialogOpen || G.mode !== 'play' || G.modals.length) return;
  if (a.trT === undefined) { a.trI = 0; a.trT = a.turns[0][1] * rnd(0.3, 1.1); }
  a.trT -= dt; if (a.trT > 0 || a.lookLeft > 0) return;
  a.trI = (a.trI + 1) % a.turns.length; const [d, w] = a.turns[a.trI]; a.dir = a.homeDir = d; a.lookBase = undefined; a.trT = w * rnd(0.85, 1.25);
}

/* ---- 하린의 독립 조사 ----
   하린은 이안의 위치와 무관하게 단계별로 정해진 맵의 지점들을 돈다(STORY.harin). 지점마다 멈춰 살펴보고 다음 지점으로 간다.
   맡은 구역이 바뀌면 문까지 걸어 나가 복도를 지나 다음 맵으로 간다. 이안이 보고 있지 않은 맵에서는 걸리는 시간만 센다.
   HB.map 지금 있는 맵 · legs 앞으로 지나갈 맵 · i 순회 지점 · wait 남은 머무는 시간. 위치는 저장하지 않고 단계에서 다시 정한다. */
const HB = { map: null, legs: [], from: null, t: 0, i: -1, wait: 0, it: 0, plan: null, key: null, chk: 0, post: null, nt: 0, said: {}, go: false };
function harinReset() { Object.assign(HB, { map: null, legs: [], from: null, t: 0, i: -1, wait: 0, it: 0, plan: null, key: null, chk: 0, post: null, nt: 0, said: {}, go: false }); }
const HB_WALK = SPEED * 0.55, HB_MOVE = SPEED * 0.8, HB_PASS = { hallway: 9 }; // 순회 걸음 · 구역을 옮길 때 걸음 · 보이지 않는 맵을 지나는 시간(초)
G.harinWhere = () => HB.map && STORY.MAPS[HB.legs.length ? HB.legs[HB.legs.length - 1] : HB.map].name.replace('학교 축제 ', '');
G.harinSpot = () => HB.map && G.map && HB.map === G.map.id && !HB.legs.length && !HB.go && HB.i >= 0 ? HB.i : -1;
function harinPlan() {
  const P = STORY.harin(); if (!P) { HB.plan = null; return; }
  const same = HB.key === P.key; HB.plan = P; if (same) return;
  HB.key = P.key; HB.i = -1; HB.go = false; HB.wait = 0; if (!HB.map) HB.map = P.map;
  HB.legs = HB.map === P.map ? [] : [...(HB.map !== 'hallway' ? ['hallway'] : []), ...(P.map !== 'hallway' ? [P.map] : [])]; if (HB.legs.length) HB.t = 0;
  if (G.B) G.B.nav = null;
}
function doorSpot(to) { // 문 앞에 서는 자리(문 쪽 벽에서 걸을 수 있는 첫 칸)
  const it = G.map.inters.find(i => i.kind === 'door' && i.to === to); if (!it) return null;
  const [x, y, w, h] = it.rect, cx = x + w / 2, down = y > G.map.H * TS / 2;
  for (let k = 0; k < 14; k++) { const Y = down ? y - 4 - k * 8 : y + h + 8 + k * 8; if (!blockedStatic(cx, Y)) return { x: cx, y: Y }; }
  return null;
}
function hbPut(x, y, dir) { const B = G.B; B.x = x; B.y = y; B.dir = B.homeDir = dir; B._lx = undefined; B.nav = null; B.moving = false; }
function harinLoad(id, opts) { // 맵을 불러올 때 하린의 자리
  const B = G.B, f = G.state.flags, p = G.player; Object.assign(B, { route: null, nav: null, noticed: false, hold: 0, alpha: 1, target: null, moving: false, lookBase: undefined, lookLeft: 0 });
  if (G.mode !== 'play' || opts.npcs || opts.withB) { B.visible = !!(f.prologueDone || f.introDone || opts.withB); if (B.visible) placeB(); return; } // 대본이 자리를 정하는 장면
  if (!f.introDone) { const q = STORY.bPost(id); B.visible = !!q; HB.post = null; if (q) { const st = q.start || [q.x, q.y]; hbPut(st[0] * TS, st[1] * TS, q.d); if (!q.start) HB.post = q.key; } return; }
  harinPlan(); B.visible = !!HB.plan && HB.map === id; if (!B.visible) return;
  const far = (x, y) => Math.hypot(x - p.x, y - p.y) > 90;
  if (HB.legs.length || (HB.from && HB.t < 5)) { // 지나가는 중이거나 막 도착함: 들어온 문에서 다음 목적지까지의 길 위
    const s = (HB.from && doorSpot(HB.from)) || p, q = HB.legs.length ? doorSpot(HB.legs[0]) : { x: HB.plan.pts[0].x * TS, y: HB.plan.pts[0].y * TS };
    if (q) {
      hbPut(s.x, s.y, 0); const path = [{ x: s.x, y: s.y }, ...(pathFor(B, q.x, q.y, false) || [])]; let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      let L = Math.min(len * 0.85, HB.t * HB_MOVE); for (; L < len; L += 16) { let k = L, i = 1; for (; i < path.length - 1; i++) { const d = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y); if (k <= d) break; k -= d; } if (i >= path.length) break; const a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = a.x + (b.x - a.x) * Math.min(1, k / d), y = a.y + (b.y - a.y) * Math.min(1, k / d); if (far(x, y)) { hbPut(x, y, dirFrom(b.x - a.x, b.y - a.y)); return; } }
    }
  }
  const n = HB.plan.pts.length; let i = HB.i >= 0 ? HB.i : Math.floor(HB.t / 12) % n; for (let k = 0; k < n && !far(HB.plan.pts[i].x * TS, HB.plan.pts[i].y * TS); k++) i = (i + 1) % n; // 이미 그 구역에서 살펴보던 중
  const q = HB.plan.pts[i]; HB.i = i; HB.go = false; HB.wait = q.w * rnd(0.5, 1); HB.it = 1.5; hbPut(q.x * TS, q.y * TS, q.d);
}
// 살펴보는 동작: 돋보기 → 몸을 기울여 들여다봄 → 옆을 살핌 → 반짝(찾은 것 확인) → 적어 두기
const HB_LOOK = [[0.4, B => emoteAmb(B, 'search')], [1.9, B => { B.shiftLeft = 1.5; }], [3.6, B => { B.lookBase = B.dir; B.dir = sideDir(B.dir); B.lookLeft = 0.8; }], [4.7, B => { const v = [[0, 1], [-1, 0], [1, 0], [0, -1]][B.homeDir]; puff(B.x + v[0] * 26, B.y - 26 + v[1] * 26, ['#ffffff', '#fff4c0'], 3, 'twinkle'); }], [5.2, B => emoteAmb(B, 'dots')]];
function hbArrive(to) { // 다음 맵으로 넘어감
  HB.from = HB.map; HB.map = to; HB.legs.shift(); HB.t = 0; HB.i = -1; HB.go = false; const B = G.B; B.nav = null;
  if (G.map.id !== to) { B.visible = false; return; }
  const s = doorSpot(HB.from); if (!s) return; hbPut(s.x, s.y, s.y > G.map.H * TS / 2 ? 3 : 0); B.alpha = 0; B.visible = true; // 이안이 있는 맵으로 들어옴
}
function harinTick(dt) {
  const B = G.B, f = G.state && G.state.flags; if (!B || !f || G.mode !== 'play' || !G.map || G.opOn || G.trans || B.target) return;
  if (B.visible && B.alpha < 1 && !B.leaving) B.alpha = Math.min(1, B.alpha + dt * 3);
  if (B.noticed) HB.nt += dt; else HB.nt = 0;
  const pause = npcPaused(B);
  if (!f.introDone) { // 사건 전: 다음 갈 곳 앞까지 먼저 걸어가 기다림
    const q = B.visible && f.eve !== 1 ? STORY.bPost(G.map.id) : null; if (!q || HB.post === q.key) return;
    if (pause) { B.moving = false; return; }
    const k = walkTo(B, q.x * TS, q.y * TS, dt, SPEED * 0.86); if (k === 'done') { HB.post = q.key; B.dir = B.homeDir = q.d; } return;
  }
  if (!HB.map && B.visible) HB.map = G.map.id; // 예전 저장: 안내판 앞에서 조사 시작
  HB.chk -= dt; if (HB.chk <= 0 && !G.dialogOpen) { HB.chk = 0.4; harinPlan(); }
  if (!HB.plan || f.trophyBack) return;
  if (HB.map !== G.map.id) { B.visible = false; if (G.modals.length || G.dialogOpen) return; HB.t += dt; if (HB.legs.length && HB.t > (HB_PASS[HB.map] || 5)) hbArrive(HB.legs[0]); return; }
  if (pause || (B.noticed && HB.nt < 4.5)) { if (B.moving) B.moving = false; return; } // 말을 걸 수 있게 잠깐 멈췄다가, 말을 걸지 않으면 하던 조사를 계속함
  HB.t += dt;
  if (HB.legs.length) { // 구역을 옮기는 중: 문까지 걸어가 나감
    if (B.leaving) { B.alpha -= dt * 3.5; if (B.alpha <= 0) { B.leaving = false; B.alpha = 1; hbArrive(HB.legs[0]); } return; }
    const q = doorSpot(HB.legs[0]); if (!q) { hbArrive(HB.legs[0]); return; }
    const k = walkTo(B, q.x, q.y, dt, HB_MOVE); if (k === 'done' || (k !== 'go' && Math.hypot(B.x - q.x, B.y - q.y) < 52)) { B.moving = false; B.leaving = true; B.dir = q.y > G.map.H * TS / 2 ? 0 : 3; if (bNear()) sfx('door'); }
    return;
  }
  const P = HB.plan.pts;
  if (!HB.go && HB.i >= 0) { // 지점에서 살펴보기
    const q = P[HB.i]; HB.wait -= dt; const t0 = HB.it; HB.it += dt; if (B.homeDir !== q.d) B.homeDir = q.d; if (B.dir !== q.d && !(B.lookLeft > 0)) B.dir = q.d;
    for (const [t, fn] of HB_LOOK) if (t0 < t && HB.it >= t) fn(B);
    if (t0 < 1.1 && HB.it >= 1.1 && !HB.said[HB.key + '.' + HB.i] && bNear(420) && !G.barks.length) { HB.said[HB.key + '.' + HB.i] = 1; bark(B, q.bark, 2.8); }
    if (HB.wait > 0) return;
  }
  if (!HB.go) { HB.i = (HB.i + 1) % P.length; HB.go = true; }
  const q = P[HB.i], k = walkTo(B, q.x * TS, q.y * TS, dt, HB_WALK);
  if (k === 'done') { HB.go = false; HB.wait = q.w + rnd(0, 1.5); HB.it = 0; B.dir = B.homeDir = q.d; }
  else if (k === 'fail') { HB.i = (HB.i + 1) % P.length; }
}
// 부스 앞 담당자에게 "부스 안으로 들어갈래": 대화가 끝난 뒤 그 부스로 이동
G.enterBooth = id => { const it = G.map.inters.find(i => i.kind === 'door' && i.to === { SA: 'booth_craft', C1: 'booth_food', C2: 'booth_ring', C5: 'booth_match', C3: 'booth_photo' }[id]); if (it) later(0.08, () => { G._doorSfx = 'boothIn'; changeMap(it.to, it.spawn); }); };

/* ---- v12 부스 미니게임: 별 키링 만들기(체험 부스) · 분식 주문 완성(분식 부스) ----
   시간제한·점수·등급 없음. 틀려도 불이익 없이 다시 시도. 완료 여부는 저장(sq_sa·keyringMade / sq_food·foodOrders).
   조작: 재료를 끌어다 칸(접시)에 놓기, 또는 재료를 눌러 고른 뒤 칸(접시)을 누르기. 칸을 다시 누르면 비움. */
const MINI = (() => {
  const PAL = { red: '#d8434f', blue: '#3b6fd8', purple: '#8a6ac8', yellow: '#f3c23b', green: '#4bb36b', pink: '#f08bb0', sky: '#5aa0e8', white: '#f4f2ec', gold: '#f3c23b', silver: '#c8ccd8', OL: '#2a1e2c' }; PAL.gold = '#d89a20'; // v13: 금색은 노랑과 구분되게
  const sh = (h, d) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, v + d))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c, g }; }
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function disc(g, cx, cy, r, c, ry) { ry = ry || r; g.fillStyle = c; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (((x + .5 - cx) / r) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) g.fillRect(x, y, 1, 1); }
  function star(g, cx, cy, r, c, hi) { const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    g.fillStyle = c; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { let ins = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) ins = !ins; } if (ins) g.fillRect(x, y, 1, 1); }
    if (hi) { g.fillStyle = hi; g.fillRect(Math.round(cx - r * .35), Math.round(cy - r * .3), 1, 1); g.fillRect(Math.round(cx - r * .2), Math.round(cy - r * .5), 1, 1); } }
  function outline(c) { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), o = g.createImageData(c.width, c.height), W = c.width, H = c.height;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d.data[i + 3]) continue; const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < W && Y < H && d.data[(Y * W + X) * 4 + 3] > 0; }); if (n) { o.data[i] = 42; o.data[i + 1] = 30; o.data[i + 2] = 44; o.data[i + 3] = 255; } }
    const t = cv(W, H); t.g.putImageData(o, 0, 0); g.drawImage(t.c, 0, 0); return c; }
  // ── 키링 재료 그림(16×16)
  function icoStrap(col) { const { c, g } = cv(16, 16); for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; R(g, Math.round(8 + Math.cos(t) * 4), Math.round(5 + Math.sin(t) * 3.4), 1, 1, col); } R(g, 7, 8, 1, 6, col); R(g, 8, 8, 1, 6, sh(col, -40)); R(g, 6, 13, 4, 2, sh(col, -20)); R(g, 5, 3, 1, 1, sh(col, 60)); return outline(c); }
  function icoBead(col) { const { c, g } = cv(16, 16); disc(g, 8, 8, 5, col); disc(g, 9, 9, 3.6, sh(col, -18)); disc(g, 8, 8, 3, col); R(g, 6, 5, 2, 2, sh(col, 80)); R(g, 7, 7, 2, 2, sh(col, -60)); return outline(c); }
  function icoPend(col) { const { c, g } = cv(16, 16); star(g, 8, 8.6, 6.6, col, '#ffffff'); star(g, 8.6, 9.4, 3, sh(col, -30)); R(g, 7, 1, 2, 2, '#8c909c'); return outline(c); }
  function keyring(cfg, scale = 1) { const { c, g } = cv(24, 58);
    for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; R(g, Math.round(12 + Math.cos(t) * 5), Math.round(6 + Math.sin(t) * 5), 1, 1, '#8c909c'); }
    if (cfg.strap) { const col = PAL[cfg.strap]; for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; R(g, Math.round(12 + Math.cos(t) * 3.4), Math.round(14 + Math.sin(t) * 3), 1, 1, col); } R(g, 11, 16, 2, 26, col); R(g, 12, 16, 1, 26, sh(col, -40)); }
    (cfg.beads || []).forEach((b, i) => { if (!b) return; const col = PAL[b]; disc(g, 12, 23 + i * 8, 3.6, col); R(g, 10, 21 + i * 8, 2, 2, sh(col, 80)); });
    if (cfg.pend) { const col = PAL[cfg.pend]; star(g, 12, 48, 8, col, '#ffffff'); star(g, 12.8, 49.2, 3.4, sh(col, -30)); }
    return outline(c); }
  // ── 분식 재료 그림(16×16)
  const FOOD = {
    tteok: { n: '떡', d: g => { for (let i = 0; i < 3; i++) { R(g, 3 + i * 4, 4 + (i % 2) * 2, 3, 9, '#f6efe4'); R(g, 3 + i * 4, 4 + (i % 2) * 2, 1, 9, '#ffffff'); R(g, 5 + i * 4, 4 + (i % 2) * 2, 1, 9, '#d8cfc0'); } } },
    eomuk: { n: '어묵', d: g => { R(g, 7, 1, 2, 14, '#c8945a'); for (let i = 0; i < 3; i++) { R(g, 3 + (i % 2) * 2, 3 + i * 4, 10, 3, i % 2 ? '#d8b070' : '#e8c890'); R(g, 3 + (i % 2) * 2, 5 + i * 4, 10, 1, '#b8904a'); } } },
    pa: { n: '파', d: g => { [[5, 6], [10, 5], [7, 11], [12, 11]].forEach(([x, y]) => { disc(g, x, y, 2.6, '#4bb36b'); disc(g, x, y, 1.2, '#c8f0b0'); }); } },
    sauce: { n: '빨간 소스', d: g => { disc(g, 8, 10, 6.4, '#e8e4dc', 3.8); disc(g, 8, 9.6, 5, '#c8361f', 2.8); R(g, 5, 8, 2, 1, '#f0705a'); R(g, 6, 2, 4, 5, '#c8361f'); R(g, 7, 1, 2, 1, '#8a2a1a'); R(g, 6, 3, 1, 3, '#f0705a'); } },
    cheese: { n: '치즈', d: g => { R(g, 2, 4, 12, 9, '#f3c23b'); R(g, 2, 4, 12, 2, '#ffe48a'); R(g, 2, 12, 12, 1, '#c88a1c'); [[5, 8], [10, 7], [8, 10]].forEach(([x, y]) => R(g, x, y, 2, 2, '#d8a020')); } },
    egg: { n: '삶은 달걀', d: g => { disc(g, 8, 8.5, 5, '#fbfaf4', 6); disc(g, 8, 9.5, 2.8, '#f3c23b'); R(g, 5, 4, 2, 2, '#ffffff'); } },
    gim: { n: '김가루', d: g => { R(g, 2, 9, 12, 5, '#e8e0c8'); R(g, 2, 13, 12, 1, '#b8a888'); [[4, 6], [8, 4], [11, 7], [6, 9], [10, 10], [3, 11], [12, 12], [7, 12]].forEach(([x, y]) => R(g, x, y, 2, 1, '#22302a')); } },
    staro: { n: '별 어묵', d: g => { star(g, 8, 8.5, 6.6, '#e8c890', '#fff4dc'); star(g, 8.5, 9, 3, '#d8b070'); } },
  };
  function icoFood(k) { const { c, g } = cv(16, 16); FOOD[k].d(g); return outline(c); }
  const ORDERS = [
    { n: '기본 떡볶이', items: ['tteok', 'sauce'] },
    { n: '어묵 떡볶이', items: ['tteok', 'eomuk', 'sauce', 'pa'] },
    { n: '치즈 떡볶이', items: ['tteok', 'sauce', 'cheese', 'egg'] },
    { n: '축제 특선', items: ['tteok', 'staro', 'sauce', 'gim', 'pa'] },
  ];
  function plateImg(list) { const { c, g } = cv(96, 60);
    disc(g, 48, 32, 44, '#d8d4cc', 25); disc(g, 48, 31, 43, '#fbfaf6', 24); disc(g, 48, 32, 32, '#f0eee8', 17);
    const has = k => list.includes(k);
    if (has('sauce')) { disc(g, 48, 32, 30, '#c8361f', 15); disc(g, 44, 28, 10, '#e0503a', 4); }
    if (has('tteok')) [[30, 26], [38, 34], [46, 24], [54, 33], [62, 26], [42, 40], [58, 40], [34, 32]].forEach(([x, y], i) => { const col = has('sauce') ? '#f6d8cc' : '#f6efe4'; R(g, x - 1, y - 1, 10, 6, has('sauce') ? '#8a2a1a' : '#b8ad9c'); R(g, x, y, 8, 4, col); R(g, x, y, 8, 1, '#ffffff'); R(g, x, y + 3, 8, 1, has('sauce') ? '#e09a84' : '#d8cfc0'); });
    if (has('eomuk')) [[26, 34], [64, 32]].forEach(([x, y]) => { R(g, x, y, 10, 4, '#e8c890'); R(g, x, y + 2, 10, 1, '#b8904a'); R(g, x + 1, y - 6, 1, 14, '#c8945a'); });
    if (has('staro')) [[36, 20], [60, 38]].forEach(([x, y]) => star(g, x, y, 5, '#e8c890', '#fff4dc'));
    if (has('egg')) { disc(g, 66, 22, 5, '#fbfaf4', 6); disc(g, 66, 23, 2.6, '#f3c23b'); }
    if (has('cheese')) { R(g, 40, 27, 16, 10, '#f3c23b'); R(g, 40, 27, 16, 2, '#ffe48a'); R(g, 44, 31, 2, 2, '#d8a020'); }
    if (has('pa')) [[34, 22], [50, 20], [58, 30], [44, 36], [30, 38], [62, 40], [52, 42]].forEach(([x, y]) => { disc(g, x, y, 1.8, '#4bb36b'); R(g, x, y, 1, 1, '#c8f0b0'); });
    if (has('gim')) for (let i = 0; i < 16; i++) R(g, 30 + (i * 37) % 38, 20 + (i * 23) % 22, 2, 1, '#22302a');
    return outline(c); }

  let S = null; // 현재 미니게임 상태
  const $m = id => document.getElementById(id);
  function scaleOf() { return G.scale || 1; }
  function btn(label, fn) { const b = document.createElement('button'); b.className = 'mbtn'; b.textContent = label; b.onclick = fn; return b; }
  function item(canvas, label, data) { const b = document.createElement('div'); b.className = 'mitem'; b.appendChild(canvas); const s = document.createElement('small'); s.textContent = label; b.appendChild(s); b.dataset.k = JSON.stringify(data); bindDrag(b, data); return b; }
  function msg(t) { $m('miniMsg').textContent = t; }
  const tip = (flag, full, short) => { $m('miniTip').textContent = G.state.flags[flag] ? short : full; }; // 한 번 끝낸 놀이는 짧은 안내만
  // ── 끌어다 놓기 + 눌러서 고르기(두 방식 모두)
  function bindDrag(el, data) {
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const sx = e.clientX, sy = e.clientY; let ghost = null, moved = false;
      const mv = ev => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) { moved = true; ghost = el.querySelector('canvas').cloneNode(); ghost.getContext('2d').drawImage(el.querySelector('canvas'), 0, 0); ghost.className = 'mini-ghost'; const sz = 52 * scaleOf(); ghost.style.width = ghost.style.height = sz + 'px'; document.body.appendChild(ghost); G.sfx('pick'); }
        if (ghost) { const sz = 52 * scaleOf(); ghost.style.left = (ev.clientX - sz / 2) + 'px'; ghost.style.top = (ev.clientY - sz / 2) + 'px'; hot(ev.clientX, ev.clientY); }
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        hot(-1, -1);
        if (ghost) { ghost.remove(); const t = dropTarget(ev.clientX, ev.clientY); if (t) S.drop(t, data); return; }
        // 눌러서 고르기
        document.querySelectorAll('#miniBody .mitem.sel').forEach(x => x !== el && x.classList.remove('sel'));
        el.classList.toggle('sel'); S.sel = el.classList.contains('sel') ? data : null; G.sfx('pick');
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  }
  function dropTarget(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest('.slot, .fd-plate'); }
  function hot(x, y) { document.querySelectorAll('#miniBody .hot').forEach(e => e.classList.remove('hot')); if (x < 0) return; const t = dropTarget(x, y); if (t) t.classList.add('hot'); }
  function bindTarget(el) { el.addEventListener('pointerdown', e => { e.preventDefault(); S.tapTarget(el); }); }
  function sparks(host, n = 18) { const r = host.getBoundingClientRect(), s = scaleOf(); for (let i = 0; i < n; i++) { const p = document.createElement('div'); p.className = 'spark'; p.style.left = (r.width / s / 2) + 'px'; p.style.top = (r.height / s / 2) + 'px'; const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70; p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px'); p.style.background = ['#ffe48a', '#f08bb0', '#8fd0ff', '#ffffff'][i % 4]; host.appendChild(p); setTimeout(() => p.remove(), 1100); } }

  // ───────────── 별 키링 만들기
  function keyringGame() {
    const straps = ['red', 'blue', 'purple'], beads = ['red', 'yellow', 'sky', 'green', 'pink', 'white'], pends = ['gold', 'silver', 'pink'];
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const target = { strap: pick(straps), beads: [pick(beads), pick(beads)], pend: pick(pends) };
    const cur = { strap: null, beads: [null, null], pend: null };
    $m('miniTitle').textContent = '별 키링 만들기'; tip('sq_sa', '예시와 똑같이 만들어요. 재료를 손가락으로 끌어 칸에 놓으세요. 재료 → 칸 순서로 눌러도 돼요.', '예시와 똑같이 만들기');
    const body = $m('miniBody'); body.innerHTML = '';
    const ex = document.createElement('div'); ex.className = 'mini-card'; ex.innerHTML = '<h4>완성 예시</h4>'; const exc = keyring(target); exc.style.width = '96px'; exc.style.height = '232px'; ex.appendChild(exc); body.appendChild(ex);
    const board = document.createElement('div'); board.className = 'kr-board'; board.innerHTML = '<div class="ring"></div>';
    const slots = {};
    [['strap', '끈'], ['bead0', '구슬 1'], ['bead1', '구슬 2'], ['pend', '별 장식']].forEach(([k, lab]) => { const s = document.createElement('div'); s.className = 'slot'; s.dataset.slot = k; s.innerHTML = `<small>${lab}</small>`; bindTarget(s); board.appendChild(s); slots[k] = s; });
    body.appendChild(board);
    const tray = document.createElement('div'); tray.className = 'mini-card mini-tray'; tray.style.alignItems = 'stretch'; tray.innerHTML = '<h4 style="align-self:center">재료 바구니</h4>';
    const row = (lab, list) => { const r = document.createElement('div'); r.className = 'tray-row'; r.innerHTML = `<span>${lab}</span>`; list.forEach(x => r.appendChild(x)); tray.appendChild(r); };
    const NM = { red: '빨강', blue: '파랑', purple: '보라', yellow: '노랑', sky: '하늘', green: '초록', pink: '분홍', white: '하양', gold: '금색', silver: '은색' };
    row('끈', straps.map(c => item(icoStrap(PAL[c]), NM[c] + ' 끈', { t: 'strap', c })));
    row('구슬', beads.map(c => item(icoBead(PAL[c]), NM[c], { t: 'bead', c })));
    row('별 장식', pends.map(c => item(icoPend(PAL[c]), NM[c] + ' 별', { t: 'pend', c })));
    body.appendChild(tray);
    const redraw = () => {
      for (const k in slots) { const s = slots[k], val = k === 'strap' ? cur.strap : k === 'pend' ? cur.pend : cur.beads[+k.slice(4)]; const old = s.querySelector('canvas'); if (old) old.remove(); s.classList.toggle('filled', !!val); s.classList.remove('diff');
        if (val) s.appendChild(k === 'strap' ? icoStrap(PAL[val]) : k === 'pend' ? icoPend(PAL[val]) : icoBead(PAL[val])); }
    };
    const accepts = (k, d) => (k === 'strap' && d.t === 'strap') || (k === 'pend' && d.t === 'pend') || (k.startsWith('bead') && d.t === 'bead');
    const put = (k, d) => { if (k === 'strap') cur.strap = d.c; else if (k === 'pend') cur.pend = d.c; else cur.beads[+k.slice(4)] = d.c; };
    S = {
      sel: null, _t: target,
      drop(t, d) { const k = t.dataset.slot; if (!k) return; if (!accepts(k, d)) { bad(t, d); return; } put(k, d); G.sfx('place'); redraw(); check(); },
      tapTarget(t) { const k = t.dataset.slot; if (this.sel) { const d = this.sel; this.sel = null; document.querySelectorAll('#miniBody .mitem.sel').forEach(x => x.classList.remove('sel')); this.drop(t, d); return; }
        if (t.classList.contains('filled')) { put(k, { c: null }); G.sfx('pick'); redraw(); msg('칸을 비웠어요.'); } else msg('먼저 재료를 고르거나 끌어 오세요.'); },
    };
    function bad(t, d) { t.classList.remove('bad'); void t.offsetWidth; t.classList.add('bad'); G.sfx('soft'); msg({ strap: '끈은 맨 위 [끈] 칸에 달아요.', bead: '구슬은 가운데 [구슬] 칸에 꿰어요.', pend: '별 장식은 맨 아래 칸에 달아요.' }[d.t]); }
    function check() {
      const full = cur.strap && cur.pend && cur.beads.every(Boolean);
      if (!full) { msg('수아: "좋아, 그렇게! 남은 칸도 채워 볼까?"'); return; }
      const diff = []; if (cur.strap !== target.strap) diff.push('strap'); cur.beads.forEach((b, i) => { if (b !== target.beads[i]) diff.push('bead' + i); }); if (cur.pend !== target.pend) diff.push('pend');
      if (diff.length) { diff.forEach(k => slots[k].classList.add('diff')); G.sfx('soft'); msg('수아: "음, 예시랑 조금 달라! 빨갛게 표시된 칸만 바꿔 보자. 천천히 해도 돼."'); return; }
      finish();
    }
    function finish() {
      S.locked = true; G.sfx('keyring'); msg('수아: "완성! 정말 예쁘다!"'); board.classList.add('done'); sparks(board, 22);
      const d = document.createElement('div'); d.className = 'mini-done'; d.textContent = '★ 완성! ★'; document.querySelector('#mini .mini-box').appendChild(d); setTimeout(() => d.remove(), 1700);
      setTimeout(() => close(true), 1700);
    }
    $m('miniBtns').innerHTML = ''; $m('miniBtns').appendChild(btn('전부 비우기', () => { cur.strap = cur.pend = null; cur.beads = [null, null]; redraw(); msg('다시 처음부터!'); }));
    redraw(); msg('수아: "예시를 잘 보고, 끈부터 달아 보자!"');
  }

  // ───────────── 분식 주문 완성
  function foodGame() {
    const n = G.state.flags.foodOrders || 0, order = ORDERS[n % ORDERS.length];
    const list = [];
    $m('miniTitle').textContent = '분식 부스 — 주문 완성'; tip('sq_food', '주문서대로 접시에 담고 [전달하기]. 재료를 손가락으로 끌어 놓으세요. 재료 → 접시 순서로 눌러도 돼요.', '주문서대로 담아 [전달하기]');
    const body = $m('miniBody'); body.innerHTML = '';
    const tk = document.createElement('div'); tk.className = 'fd-ticket';
    tk.innerHTML = `<h4>주문서 #${n + 1} · ${order.n}</h4><ul></ul>`; const ul = tk.querySelector('ul');
    order.items.forEach(k => { const li = document.createElement('li'); li.dataset.k = k; li.appendChild(icoFood(k)); li.appendChild(document.createTextNode(FOOD[k].n)); ul.appendChild(li); });
    body.appendChild(tk);
    const mid = document.createElement('div'); mid.className = 'fd-plate-wrap';
    const plate = document.createElement('div'); plate.className = 'fd-plate'; bindTarget(plate); mid.appendChild(plate);
    const chips = document.createElement('div'); chips.className = 'fd-chips'; mid.appendChild(chips);
    const tray = document.createElement('div'); tray.className = 'tray-row'; tray.style.justifyContent = 'center'; tray.style.maxWidth = '340px';
    Object.keys(FOOD).forEach(k => tray.appendChild(item(icoFood(k), FOOD[k].n, { t: 'food', k })));
    mid.appendChild(tray); body.appendChild(mid);
    const guest = document.createElement('div'); guest.className = 'fd-guest';
    const gs = ART.charFrames('C4'); const gc = document.createElement('canvas'); gc.width = 40; gc.height = 48; if (gs) { const f = gs[0][0]; gc.getContext('2d').drawImage(f.image, f.sx, f.sy, 40, 48, 0, 0, 40, 48); }
    guest.appendChild(gc); const gl = document.createElement('div'); gl.textContent = '기다리는 손님'; guest.appendChild(gl); body.appendChild(guest);
    const redraw = () => {
      const old = plate.querySelector('canvas'); if (old) old.remove(); plate.appendChild(plateImg(list));
      chips.innerHTML = ''; list.forEach((k, i) => { const b = document.createElement('button'); b.appendChild(icoFood(k)); b.appendChild(document.createTextNode(FOOD[k].n + ' ×')); b.onclick = () => { list.splice(i, 1); G.sfx('pick'); redraw(); }; chips.appendChild(b); });
      ul.querySelectorAll('li').forEach(li => li.classList.toggle('ok', list.includes(li.dataset.k)));
    };
    S = {
      sel: null, _t: order,
      drop(t, d) { if (!t.classList.contains('fd-plate') || d.t !== 'food') return; if (list.includes(d.k)) { G.sfx('soft'); msg('이미 올린 재료예요.'); return; } if (list.length >= 6) { msg('접시가 가득 찼어요!'); return; } list.push(d.k); G.sfx('place'); redraw(); msg(list.length >= order.items.length ? '다 올렸으면 [전달하기]를 눌러 주세요!' : '좋아요, 계속!'); },
      tapTarget(t) { if (this.sel) { const d = this.sel; this.sel = null; document.querySelectorAll('#miniBody .mitem.sel').forEach(x => x.classList.remove('sel')); this.drop(t, d); } else msg('재료를 고르거나 끌어 오세요.'); },
    };
    function serve() {
      if (S.locked) return;
      const need = order.items, miss = need.filter(k => !list.includes(k)), extra = list.filter(k => !need.includes(k));
      if (!list.length) { msg('접시가 비어 있어요.'); return; }
      if (miss.length || extra.length) { G.sfx('soft'); msg('하늘: "앗, 주문서랑 조금 달라요. ' + (miss.length ? '빠진 재료가 ' + miss.length + '개 있고' : '') + (miss.length && extra.length ? ', ' : '') + (extra.length ? '주문에 없는 재료가 ' + extra.length + '개 있어요' : '요') + '. 다시 볼까요?"'); return; }
      S.locked = true; G.sfx('order'); msg('손님: "와, 맛있겠다!"'); plate.classList.add('serve');
      setTimeout(() => { G.sfx('serve'); for (let i = 0; i < 4; i++) { const h = document.createElement('div'); h.className = 'fd-heart'; h.textContent = '♥'; h.style.left = (20 + i * 18) + 'px'; h.style.top = '10px'; h.style.animationDelay = (i * 0.12) + 's'; guest.style.position = 'relative'; guest.appendChild(h); } gl.textContent = '고마워요!'; }, 700);
      setTimeout(() => close(true), 1900);
    }
    $m('miniBtns').innerHTML = ''; $m('miniBtns').appendChild(btn('접시 비우기', () => { list.length = 0; redraw(); msg('접시를 비웠어요.'); })); $m('miniBtns').appendChild(btn('전달하기 ▶', serve));
    G.sfx('order'); redraw(); msg(`하늘: "주문 들어왔어요! ${order.n} 한 접시 부탁해요."`);
  }

  // ───────────── v13 고리 던지기: 고리를 뒤로 끌었다 놓기(마우스·터치 드래그). 끄는 반대 방향으로, 끈 길이만큼 멀리.
  function ringGame() {
    $m('miniTitle').textContent = '고리 던지기'; tip('sq_ring', '빨간 고리를 손가락으로 아래로 끌었다 놓으세요. 노란 띠 기둥에 걸면 성공!', '노란 띠 기둥에 고리 걸기');
    const body = $m('miniBody'); body.innerHTML = '';
    const VW = 300, VH = 170, SC = 2.05;
    const wrap = document.createElement('div'); wrap.className = 'mini-card'; wrap.style.flex = '1'; wrap.style.padding = '6px'; wrap.style.overflow = 'hidden'; wrap.style.justifyContent = 'center';
    const c = document.createElement('canvas'); c.width = VW; c.height = VH; c.className = 'ring-cv'; c.style.width = VW * SC + 'px'; c.style.height = VH * SC + 'px'; c.style.touchAction = 'none'; c.style.imageRendering = 'pixelated';
    wrap.appendChild(c); body.appendChild(wrap);
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const PEGS = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const sx = 150 + (i - 1) * (44 + j * 10), sy = 46 + j * 24; PEGS.push({ i, j, x: sx, y: sy, s: 0.78 + j * 0.11, rings: [] }); }
    const START = { x: 150, y: 150 };
    let target = PEGS[Math.floor(Math.random() * 9)], drag = null, fly = null, msgT = 0, tries = 0, done = false, fx = [];
    S = { sel: null, _t: { target: () => target, pegs: PEGS, start: START }, drop() { }, tapTarget() { } };
    function ringShape(x, y, s, col, tilt = 0.42) { for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; for (const rr of [9 * s, 9 * s - 1.4]) { g.fillStyle = rr === 9 * s ? '#2a1e2c' : col; g.fillRect(Math.round(x + Math.cos(t) * rr), Math.round(y + Math.sin(t) * rr * tilt), 2, 2); } } }
    function draw() {
      g.fillStyle = '#d8c0a0'; g.fillRect(0, 0, VW, VH);
      for (let y = 0; y < 26; y += 4) { g.fillStyle = y % 8 ? '#cdb290' : '#c4a884'; g.fillRect(0, y, VW, 4); }
      // 판(원근 사다리꼴)
      g.fillStyle = '#2a1e2c'; g.beginPath(); g.moveTo(58, 28); g.lineTo(242, 28); g.lineTo(272, 112); g.lineTo(28, 112); g.closePath(); g.fill();
      g.fillStyle = '#3f7a4c'; g.beginPath(); g.moveTo(60, 30); g.lineTo(240, 30); g.lineTo(269, 110); g.lineTo(31, 110); g.closePath(); g.fill();
      g.fillStyle = '#5a9a64'; g.fillRect(62, 30, 176, 4);
      g.fillStyle = '#a8743f'; g.fillRect(28, 112, 244, 10); g.fillStyle = '#7a4e2c'; g.fillRect(28, 121, 244, 3);
      for (const p of PEGS) {
        g.fillStyle = 'rgba(20,40,24,.6)'; g.fillRect(p.x - 6 * p.s, p.y + 2, 12 * p.s, 3);
        g.fillStyle = '#2a1e2c'; g.fillRect(p.x - 3 * p.s - 1, p.y - 18 * p.s - 1, 6 * p.s + 2, 20 * p.s + 2);
        g.fillStyle = '#c8945a'; g.fillRect(p.x - 3 * p.s, p.y - 18 * p.s, 6 * p.s, 20 * p.s);
        g.fillStyle = '#e8c890'; g.fillRect(p.x - 3 * p.s, p.y - 18 * p.s, 2, 20 * p.s);
        if (p === target) { g.fillStyle = '#2a1e2c'; g.fillRect(p.x - 3 * p.s - 1, p.y - 13 * p.s - 1, 6 * p.s + 2, 6 * p.s + 2); g.fillStyle = '#f6d24a'; g.fillRect(p.x - 3 * p.s, p.y - 13 * p.s, 6 * p.s, 6 * p.s); const by = p.y - 30 * p.s + Math.round(Math.sin(performance.now() / 200) * 2); g.fillStyle = '#2a1e2c'; g.fillRect(p.x - 4, by - 1, 8, 4); g.fillRect(p.x - 2, by + 3, 4, 2); g.fillStyle = '#f6d24a'; g.fillRect(p.x - 3, by, 6, 2); g.fillRect(p.x - 1, by + 2, 2, 2); }
        p.rings.forEach((col, k) => ringShape(p.x, p.y - 2 - k * 3, p.s, col));
      }
      // 던지는 선(분필)
      g.fillStyle = '#f4efe4'; for (let x = 40; x < 260; x += 8) g.fillRect(x, 134, 5, 2);
      // 조준 안내(점선) + 고리
      if (drag) {
        const L = landing(drag.dx, drag.dy);
        g.fillStyle = 'rgba(255,255,255,.85)';
        for (let k = 1; k <= 12; k++) { const t = k / 12, x = START.x + (L.x - START.x) * t, y = START.y + (L.y - START.y) * t - Math.sin(t * Math.PI) * 30 * L.pw; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
        g.strokeStyle = '#2a1e2c'; g.fillStyle = 'rgba(42,30,44,.35)'; g.fillRect(Math.round(L.x) - 5, Math.round(L.y) - 1, 10, 3);
        const pw = Math.round(L.pw * 100); g.fillStyle = '#2a1e2c'; g.fillRect(8, 150, 44, 8); g.fillStyle = pw > 85 ? '#e8434f' : '#f6d24a'; g.fillRect(9, 151, 42 * L.pw, 6);
      }
      if (!fly && !done) ringShape(START.x + (drag ? drag.dx * 0.25 : 0), START.y + (drag ? drag.dy * 0.25 : 0), 1.2, '#e8434f');
      if (fly) ringShape(fly.x, fly.y, fly.s, '#e8434f', fly.tilt);
      fx = fx.filter(p => (p.t -= 1 / 60) > 0); fx.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.08; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); });
    }
    function landing(dx, dy) { // 끈 방향의 반대로, 끈 길이에 비례해서 날아감
      const len = Math.min(90, Math.hypot(dx, dy)), pw = len / 90, ang = Math.atan2(-dy, -dx);
      return { x: START.x + Math.cos(ang) * len * 1.25, y: START.y + Math.sin(ang) * len * 1.55, pw };
    }
    function toV(e) { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * VW, y: (e.clientY - r.top) / r.height * VH }; }
    c.addEventListener('pointerdown', e => { if (fly || done) return; const v = toV(e); if (Math.hypot(v.x - START.x, v.y - START.y) > 34) { msg('아래쪽 빨간 고리를 눌러 끌어 보세요.'); return; } e.preventDefault(); c.setPointerCapture(e.pointerId); drag = { x0: v.x, y0: v.y, dx: 0, dy: 0 }; G.sfx('pick'); });
    c.addEventListener('pointermove', e => { if (!drag) return; const v = toV(e); drag.dx = v.x - drag.x0; drag.dy = v.y - drag.y0; });
    const release = () => {
      if (!drag) return; const d = drag; drag = null;
      if (Math.hypot(d.dx, d.dy) < 8) { msg('더 길게 끌어 보세요.'); return; }
      const L = landing(d.dx, d.dy); tries++; G.sfx('throw');
      fly = { x: START.x, y: START.y, s: 1.2, tilt: 0.42, t: 0, L };
    };
    c.addEventListener('pointerup', release); c.addEventListener('pointercancel', release);
    function step() {
      if (!S || S._t.pegs !== PEGS) return;
      if (fly) {
        fly.t += 1 / 60 / 0.65; const t = Math.min(1, fly.t), L = fly.L;
        fly.x = START.x + (L.x - START.x) * t; fly.y = START.y + (L.y - START.y) * t - Math.sin(t * Math.PI) * 30 * L.pw;
        fly.s = 1.2 - 0.45 * Math.min(1, (START.y - fly.y) / 120); fly.tilt = 0.42 + Math.sin(t * Math.PI * 3) * 0.2;
        if (t >= 1) {
          let best = null, bd = 1e9; for (const p of PEGS) { const dd = Math.hypot(p.x - L.x, (p.y - L.y) * 1.6); if (dd < bd) { bd = dd; best = p; } }
          fly = null;
          if (best && bd < 10) {
            best.rings.push(best === target ? '#f6d24a' : '#e8434f'); G.sfx('clink');
            if (best === target) { for (let i = 0; i < 26; i++) fx.push({ x: best.x, y: best.y - 10, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2.6, t: 1, c: ['#ffe48a', '#f08bb0', '#8fd0ff', '#fff'][i % 4] }); win(); }
            else msg('다른 기둥에 걸렸어요. 노란 띠를 노려 봐요!');
          } else { G.sfx('soft'); msg(L.y < 30 ? '너무 멀어요! 조금 덜 끌어 보세요.' : L.y > 112 ? '판까지 못 갔어요. 조금 더 길게!' : '아깝다, 기둥 사이로 떨어졌어요!'); }
        }
      }
      draw(); requestAnimationFrame(step);
    }
    function win() { done = true; G.sfx('keyring'); msg('준서: "들어갔다! 대단해요!"'); const d = document.createElement('div'); d.className = 'mini-done'; d.textContent = '★ 성공! ★'; document.querySelector('#mini .mini-box').appendChild(d); setTimeout(() => { d.remove(); close(true); }, 1800); }
    $m('miniBtns').innerHTML = ''; $m('miniBtns').appendChild(btn('목표 기둥 바꾸기', () => { if (fly || done) return; target = PEGS.filter(p => p !== target)[Math.floor(Math.random() * 8)]; msg('노란 띠 기둥이 바뀌었어요.'); }));
    msg('준서: "노란 띠가 감긴 기둥이 목표예요. 고리를 뒤로 끌어서 조준!"'); step();
  }

  // ───────────── v13 같은 모양 찾기: 목표 그림과 똑같은 카드 1장을 고르기(3단계)
  function shapeIcon(sp, size = 24) {
    const { c, g } = cv(size, size), m = size / 2;
    const col = PAL[sp.col] || sp.col;
    if (sp.shape === 'star') { star(g, m, m + 1, size * 0.42, col, sp.dot ? null : '#ffffff'); if (sp.points === 6) star(g, m, m + 1, size * 0.3, sh(col, -40)); if (sp.dot) disc(g, m, m + 1, size * 0.09, '#2a1e2c'); }
    if (sp.shape === 'heart') { disc(g, m - size * 0.16, m - 2, size * 0.2, col); disc(g, m + size * 0.16, m - 2, size * 0.2, col); for (let y = 0; y < size * 0.36; y++) R(g, Math.round(m - size * 0.36 + y), Math.round(m - 1 + y), Math.max(1, Math.round(size * 0.72 - y * 2)), 1, col); }
    if (sp.shape === 'moon') { disc(g, m, m, size * 0.38, col); disc(g, m + size * 0.16, m - size * 0.1, size * 0.32, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; disc(g, m + size * 0.18, m - size * 0.1, size * 0.3, '#000'); g.globalCompositeOperation = 'source-over'; }
    if (sp.shape === 'clover') { [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => disc(g, m + dx * size * 0.17, m - 2 + dy * size * 0.17, size * 0.17, col)); R(g, Math.round(m), Math.round(m + size * 0.15), 1, Math.round(size * 0.25), sh(col, -50)); }
    if (sp.ring) { for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; R(g, Math.round(m + Math.cos(t) * size * 0.46), Math.round(m + Math.sin(t) * size * 0.46), 1, 1, '#c88a1c'); } }
    return outline(c);
  }
  function matchGame() {
    $m('miniTitle').textContent = '같은 모양 찾기'; tip('sq_match', '왼쪽 그림과 완전히 똑같은 카드를 누르세요. 색·무늬·점·테두리를 비교해요.', '왼쪽과 똑같은 카드 고르기');
    const body = $m('miniBody'); body.innerHTML = '';
    const key = sp => JSON.stringify([sp.shape, sp.col, sp.points || 5, !!sp.dot, !!sp.ring]);
    const ROUNDS = [
      () => { const shapes = ['star', 'heart', 'moon', 'clover'], cols = ['yellow', 'red', 'sky', 'green', 'pink', 'purple']; const t = { shape: 'star', col: 'yellow' }; const all = []; for (const s of shapes) for (const c of cols) all.push({ shape: s, col: c }); return { t, pool: all }; },
      () => { const cols = ['yellow', 'red', 'sky', 'green', 'pink', 'purple', 'gold', 'silver']; const t = { shape: 'star', col: ['pink', 'sky', 'green'][Math.floor(Math.random() * 3)] }; const all = []; for (const c of cols) for (const ring of [false, true]) all.push({ shape: 'star', col: c, ring }); return { t, pool: all }; },
      () => { const t = { shape: 'star', col: 'gold', points: 6, dot: true, ring: false }; const all = []; for (const c of ['gold', 'yellow']) for (const p of [5, 6]) for (const dot of [false, true]) for (const ring of [false, true]) all.push({ shape: 'star', col: c, points: p, dot, ring }); return { t, pool: all }; },
    ];
    let round = 0;
    const left = document.createElement('div'); left.className = 'mini-card'; left.style.width = '170px'; left.innerHTML = '<h4>찾을 그림</h4>';
    const tbox = document.createElement('div'); tbox.className = 'mt-target'; left.appendChild(tbox);
    const rd = document.createElement('p'); rd.className = 'mt-round'; left.appendChild(rd);
    const grid = document.createElement('div'); grid.className = 'mt-grid';
    body.appendChild(left); body.appendChild(grid);
    function deal() {
      const R0 = ROUNDS[round](), tk = key(R0.t); const others = R0.pool.filter(p => key(p) !== tk).sort(() => Math.random() - .5).slice(0, 11);
      const cards = others.concat([R0.t]).sort(() => Math.random() - .5);
      S._t = { target: R0.t, cards, round };
      tbox.innerHTML = ''; const ti = shapeIcon(R0.t, 32); ti.style.width = ti.style.height = '112px'; tbox.appendChild(ti);
      rd.textContent = `${round + 1} / ${ROUNDS.length} 단계`;
      grid.innerHTML = '';
      cards.forEach((sp, i) => {
        const b = document.createElement('button'); b.className = 'mt-card'; b.dataset.i = i; const ic = shapeIcon(sp, 32); ic.style.width = ic.style.height = '64px'; b.appendChild(ic);
        b.addEventListener('pointerdown', e => { e.preventDefault(); pick(i, b); });
        grid.appendChild(b);
      });
      msg(round === 0 ? '은비: "첫 문제는 쉬워요! 노란 별을 찾아 주세요."' : round === 1 ? '은비: "이번엔 테두리가 있는지도 잘 봐요."' : '은비: "마지막! 안쪽 무늬랑 가운데 점까지 똑같아야 해요."');
    }
    function pick(i, b) {
      if (S.locked) return; const sp = S._t.cards[i];
      if (key(sp) === key(S._t.target)) {
        S.locked = true; b.classList.add('ok'); G.sfx('keyring'); sparks(b, 12);
        setTimeout(() => { S.locked = false; round++; if (round >= ROUNDS.length) { msg('은비: "전부 맞혔어요! 눈썰미 대장!"'); const d = document.createElement('div'); d.className = 'mini-done'; d.textContent = '★ 완료! ★'; document.querySelector('#mini .mini-box').appendChild(d); setTimeout(() => { d.remove(); close(true); }, 1500); } else deal(); }, 700);
      } else { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); G.sfx('soft'); msg('은비: "비슷하지만 조금 달라요. 다시 찾아볼까요?"'); }
    }
    S = { sel: null, _t: null, drop() { }, tapTarget() { } };
    $m('miniBtns').innerHTML = '';
    deal();
  }

  // ───────────── v13 포토 부스: 친구(최대 2명) · 배경 · 포즈 고르기 → 촬영 → 전시 벽에 걸기
  const PHOTO_BG = { stage: '축제 무대', track: '육상 트랙', night: '별빛 밤하늘', booths: '부스 거리' };
  const PHOTO_POSE = { stand: '나란히 서기', wave: '손 흔들기', walk: '걷는 척' };
  function photoFrame(id, pose) { const f = ART.charFrames(id); if (!f) return null; if (pose === 'wave' && f.talk) return f.talk[0][1]; if (pose === 'walk' && f.walk) return f.walk[0][0]; return (f.idle && f.idle[0] && f.idle[0][0]) || f[0][0]; }
  function renderPhoto(cfg) { // 128×96 원화 크기 사진
    const { c, g } = cv(128, 96);
    const bgs = {
      stage: () => { R(g, 0, 0, 128, 96, '#26305a'); for (let x = 0; x < 128; x += 6) { R(g, x, 0, 1, 70, '#3e4a86'); R(g, x + 3, 0, 1, 70, '#1c2146'); } star(g, 64, 26, 15, '#f3c23b', '#ffe48a'); R(g, 0, 70, 128, 26, '#a8743f'); for (let y = 72; y < 96; y += 5) R(g, 0, y, 128, 1, '#7a4e2c'); R(g, 0, 6, 128, 4, '#8a8a9a'); },
      track: () => { R(g, 0, 0, 128, 40, '#8fd0ff'); disc(g, 104, 12, 6, '#fff6c0'); R(g, 0, 40, 128, 18, '#7cae4a'); R(g, 0, 58, 128, 38, '#c8603e'); for (const y of [66, 76, 86]) R(g, 0, y, 128, 1, '#f6efe4'); R(g, 0, 58, 128, 2, '#f6efe4'); },
      night: () => { R(g, 0, 0, 128, 96, '#1c2146'); const r = ART.rng(7); for (let i = 0; i < 46; i++) R(g, Math.floor(r() * 128), Math.floor(r() * 70), 1, 1, i % 4 ? '#ffe48a' : '#ffffff'); star(g, 22, 18, 6, '#f3c23b', '#ffe48a'); R(g, 0, 74, 128, 22, '#3a2a5a'); },
      booths: () => { R(g, 0, 0, 128, 60, '#bfe4f4'); for (let i = 0; i < 4; i++) { const x = 4 + i * 31, cols = [['#3b6fd8', '#f4e6c8'], ['#d8434f', '#fbf8f2'], ['#4bb36b', '#f6d24a'], ['#8a6ac8', '#3e4a86']][i]; for (let k = 0; k < 6; k++) R(g, x + k * 4, 22, 4, 10, cols[0][0] && cols[k % 2]); R(g, x, 32, 24, 26, '#f4e6c8'); R(g, x, 32, 24, 2, '#c9a576'); } R(g, 0, 60, 128, 36, '#e8cfa8'); for (let x = 0; x < 128; x += 8) R(g, x, 60, 1, 36, '#c9a97e'); },
    };
    (bgs[cfg.bg] || bgs.stage)();
    const ids = ['A', ...cfg.friends]; const n = ids.length;
    ids.forEach((id, k) => { const f = photoFrame(id, cfg.pose); if (!f) return; const x = Math.round(64 - n * 18 + k * 36 + (cfg.pose === 'walk' ? (k % 2) * 4 : 0)); g.imageSmoothingEnabled = false; g.drawImage(f.image, f.sx, f.sy, 40, 48, x - 2, 40, 40, 48); });
    R(g, 0, 0, 128, 3, '#fbf8f2'); R(g, 0, 93, 128, 3, '#fbf8f2'); R(g, 0, 0, 3, 96, '#fbf8f2'); R(g, 125, 0, 3, 96, '#fbf8f2');
    g.fillStyle = '#ffffff'; g.font = '8px sans-serif'; g.fillText('가을 축제', 6, 12);
    return c;
  }
  G.renderPhoto = renderPhoto;
  function photoGame() {
    $m('miniTitle').textContent = '포토 부스'; tip('sq_photo', '친구(최대 2명)·배경·포즈를 고르고 [찰칵!]을 누르세요.', '친구·배경·포즈 고르기');
    const body = $m('miniBody'); body.innerHTML = '';
    const met = G.state.met || {};
    const cand = ['B', 'SA', 'DY', 'NR', 'MJ', 'JH', 'SY', 'C3'].filter(id => id === 'B' || id === 'C3' || met[id]);
    const cfg = { friends: ['B'], bg: 'stage', pose: 'stand' };
    S = { sel: null, _t: cfg, drop() { }, tapTarget() { } };
    const left = document.createElement('div'); left.className = 'mini-card mini-tray scroll-y'; left.style.alignItems = 'stretch';
    const prev = document.createElement('div'); prev.className = 'mini-card'; prev.style.width = '400px'; prev.innerHTML = '<h4>미리 보기</h4>';
    const pc = document.createElement('div'); pc.className = 'ph-prev'; prev.appendChild(pc);
    body.appendChild(left); body.appendChild(prev);
    const NAME = id => (STORY.PEOPLE[id] || {}).name || id;
    function row(lab, items, isOn, onPick) {
      const r = document.createElement('div'); r.className = 'tray-row ph-row'; const s = document.createElement('span'); s.textContent = lab; r.appendChild(s);
      items.forEach(([k, t]) => { const b = document.createElement('button'); b.className = 'ph-opt' + (isOn(k) ? ' on' : ''); b.textContent = t; b.dataset.k = k; b.addEventListener('click', () => { onPick(k); G.sfx('pick'); redraw(); }); r.appendChild(b); });
      left.appendChild(r);
    }
    function redraw() {
      const keep = left.scrollTop; left.innerHTML = '<h4 style="align-self:center">사진 설정</h4>';
      row('친구', cand.map(id => [id, NAME(id).replace(/^(학생회장|미술부장|방송부장|1학년|2학년|체험부스|포토 부스) ?/, '')]), k => cfg.friends.includes(k), k => { const i = cfg.friends.indexOf(k); if (i >= 0) cfg.friends.splice(i, 1); else { if (cfg.friends.length >= 2) cfg.friends.shift(); cfg.friends.push(k); } });
      row('배경', Object.entries(PHOTO_BG), k => cfg.bg === k, k => { cfg.bg = k; });
      row('포즈', Object.entries(PHOTO_POSE), k => cfg.pose === k, k => { cfg.pose = k; }); left.scrollTop = keep;
      pc.innerHTML = ''; const ph = renderPhoto(cfg); ph.style.width = '384px'; ph.style.height = '288px'; ph.style.imageRendering = 'pixelated'; pc.appendChild(ph);
    }
    function shoot() {
      if (S.locked) return; S.locked = true; let n = 3; const cd = document.createElement('div'); cd.className = 'mini-done'; document.querySelector('#mini .mini-box').appendChild(cd);
      const tick = () => {
        if (n > 0) { cd.textContent = n; G.sfx('select'); n--; setTimeout(tick, 600); return; }
        cd.remove(); G.sfx('shutter'); const fl = document.createElement('div'); fl.className = 'ph-flash'; document.querySelector('#mini .mini-box').appendChild(fl); setTimeout(() => fl.remove(), 500);
        const arr = G.state.photos = (G.state.photos || []); arr.unshift({ friends: cfg.friends.slice(), bg: cfg.bg, pose: cfg.pose, ph: STORY.phaseN() }); if (arr.length > 8) arr.length = 8;
        S._shot = arr[0]; msg('해솔: "찰칵! 잘 나왔어요. 전시 벽에 걸어 둘게요!"');
        setTimeout(() => close(true), 1500);
      };
      tick();
    }
    $m('miniBtns').innerHTML = ''; $m('miniBtns').appendChild(btn('찰칵! 📷', shoot));
    redraw(); msg('해솔: "누구랑 찍을래요? 배경이랑 포즈도 골라 봐요."');
  }
  function albumView() {
    $m('miniTitle').textContent = '사진 전시 벽'; $m('miniTip').textContent = '최근 8장';
    const body = $m('miniBody'); body.innerHTML = ''; S = { sel: null, _t: null, drop() { }, tapTarget() { } };
    const grid = document.createElement('div'); grid.className = 'ph-album scroll-y'; body.appendChild(grid);
    const arr = G.state.photos || [];
    if (!arr.length) { grid.innerHTML = '<p class="ph-empty">아직 찍은 사진이 없어요.</p>'; }
    arr.forEach(cfg => { const fig = document.createElement('figure'); const ph = renderPhoto(cfg); ph.style.width = '192px'; ph.style.height = '144px'; ph.style.imageRendering = 'pixelated'; fig.appendChild(ph); const cap = document.createElement('figcaption'); cap.textContent = ['A', ...cfg.friends].map(id => (STORY.PEOPLE[id] || {}).name || id).join(' · ') + ' — ' + PHOTO_BG[cfg.bg]; fig.appendChild(cap); grid.appendChild(fig); });
    $m('miniBtns').innerHTML = ''; $m('miniBtns').appendChild(btn('닫기', () => close(false, true)));
    msg('');
  }

  let resolve = null, kind = null;
  function start(k) {
    kind = k; G.modals.includes('mini') || openModal('mini'); bgmDuckMini(true);
    ({ keyring: keyringGame, food: foodGame, ring: ringGame, match: matchGame, photo: photoGame, album: albumView })[k]();
    return new Promise(r => { resolve = r; });
  }
  function close(done, quiet) {
    if (!kind) return;
    const k = kind; kind = null; S = null; bgmDuckMini(false); closeModal('mini');
    document.querySelectorAll('.mini-ghost').forEach(g => g.remove());
    if (done) {
      const f = G.state.flags;
      if (k === 'keyring') { const first = !f.keyringMade; f.keyrings = (f.keyrings || 0) + 1; G.pushSteps(STORY.T.keyringDone(first)); }
      else if (k === 'food') { const first = !f.sq_food; f.foodOrders = (f.foodOrders || 0) + 1; G.pushSteps(STORY.T.foodDone(first, f.foodOrders)); }
      else if (k === 'ring') { const first = !f.sq_ring; f.ringWins = (f.ringWins || 0) + 1; G.pushSteps(STORY.T.ringDone(first)); }
      else if (k === 'match') { const first = !f.sq_match; G.pushSteps(STORY.T.matchDone(first)); }
      else if (k === 'photo') { const first = !f.sq_photo; G.pushSteps(STORY.T.photoDone(first, (G.state.photos || [])[0])); }
      save();
    } else if (!quiet && k !== 'album') G.pushSteps([({ keyring: ['SA', '괜찮아, 언제든 다시 와서 만들어도 돼!', 'smile'], food: ['C1', '괜찮아요, 생각나면 또 도와주세요!', 'smile'], ring: ['C2', '언제든 다시 도전해요!', 'smile'], match: ['C5', '다음에 또 풀러 와요!', 'smile'], photo: ['C3', '찍고 싶을 때 또 와요!', 'smile'] })[k]]);
    const r = resolve; resolve = null; if (r) r();
  }
  $m('miniQuit').addEventListener('click', () => close(false));
  return { start, close, active: () => !!kind, ORDERS, FOOD, peek: () => S && S._t }; // peek: 자동 테스트용(예시·주문 확인)
})();
G.mini = MINI;

/* ---- 배경음악(BGM) v12
   ① 라이선스를 받은 음원 파일(assets/audio/bgm_*.mp3)이 있고 BGM.licensed = true 이면 그 파일을 재생한다.
   ② 그 전까지는 이 게임을 위해 직접 작곡·합성한 칩튠(WebAudio)을 재생한다 — 외부 음원·NCS 곡 아님, 라이선스 문제 없음.
   NCS 곡은 게임 사용에 별도 라이선스(견적)가 필요하므로(ncs.io/licensing) 파일을 넣지 않았다.
   장소별: 운동장 = festival · 체험 부스 = booth · 분식 부스 = festival · 실내 조사 = mystery · 결말 = ending.
   전환은 약 1초 페이드, 일시정지 30%, 미니게임 50%로 낮춤. 게임 시작 버튼을 누른 뒤에만 소리를 낸다(모바일 자동 재생 제한). ---- */
const BGM = {
  licensed: false,
  tracks: { festival: 'assets/audio/bgm_festival.mp3', mystery: 'assets/audio/bgm_mystery.mp3', booth: 'assets/audio/bgm_booth.mp3', ending: 'assets/audio/bgm_ending.mp3' },
  credits: { festival: '자작 칩튠 「가을 축제」', mystery: '자작 칩튠 「사라진 별」', booth: '자작 칩튠 「반짝 공방」', ending: '자작 칩튠 「함께 빛나는 별」' },
  want: null, el: {}, duck: 1, duckMini: 1, failed: new Set(), synth: null, fade: 1.0,
};
G.BGM = BGM;
function bgmTrackFor(mapId) {
  if (!mapId) return null;
  if (G.state && G.mode !== 'title' && STORY.pre()) return STORY.bgm();
  if (mapId === 'playground') return G.state && G.state.flags.trophyBack ? 'ending' : 'festival';
  if (mapId === 'booth_craft' || mapId === 'booth_ring' || mapId === 'booth_match' || mapId === 'booth_photo') return 'booth';
  if (mapId === 'booth_food') return 'festival';
  return 'mystery';
}
function bgmTarget() { return G.settings.bgm ? [0, 0.22, 0.42, 0.65][G.settings.bgmVol] * BGM.duck * BGM.duckMini : 0; }
function useFile(name) { return BGM.licensed && !BGM.failed.has(name); }
function bgmPlay(name) {
  BGM.want = name;
  if (!name) return;
  ensureAudio(); // 게임 시작 버튼을 누른 뒤에만 오디오를 만든다(모바일 자동 재생 제한)
  if (useFile(name)) {
    if (!BGM.el[name]) {
      const a = new Audio(); a.loop = true; a.preload = 'auto'; a.volume = 0;
      a.addEventListener('error', () => { BGM.failed.add(name); console.warn('[BGM] 음원 파일 없음/재생 불가 → 자작 칩튠으로:', BGM.tracks[name]); });
      a.src = BGM.tracks[name]; BGM.el[name] = a;
    }
    const a = BGM.el[name]; if (a.paused) a.play().catch(() => { });
  }
}
function bgmDuck(on) { BGM.duck = on ? 0.3 : 1; }
function bgmDuckMini(on) { BGM.duckMini = on ? 0.5 : 1; }
function bgmStop() { BGM.want = null; for (const k in BGM.el) { try { BGM.el[k].pause(); BGM.el[k].volume = 0; } catch (e) { } } if (BGM.synth) BGM.synth.stopAll(); }
function bgmTick(dt) {
  for (const k in BGM.el) { // 파일 재생: 약 1초 페이드 전환
    const a = BGM.el[k], tgt = k === BGM.want && useFile(k) ? bgmTarget() : 0;
    const v = a.volume + clamp(tgt - a.volume, -dt / BGM.fade, dt / BGM.fade); a.volume = clamp(v, 0, 1);
    if (a.volume === 0 && k !== BGM.want && !a.paused) a.pause();
    if (k === BGM.want && a.paused && tgt > 0) a.play().catch(() => { });
  }
  if (!AU.ctx) return;
  if (!BGM.synth) BGM.synth = makeChip(AU.ctx);
  BGM.synth.tick(BGM.want && !useFile(BGM.want) ? BGM.want : null, bgmTarget());
  ambienceTick();
}
// ── 자작 칩튠 시퀀서: 8분음표 단위, 곡마다 4~8마디 반복. 앞으로 0.2초씩 예약해서 끊김 없이.
function makeChip(ac) {
  const N = n => { if (!n || n === '-') return 0; const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const P = str => str.split(/\s+/).map(N);
  const SONGS = {
    festival: { bpm: 118, lead: 'square', leadV: .022, chords: [['C3', 'C4 E4 G4'], ['G2', 'B3 D4 G4'], ['A2', 'A3 C4 E4'], ['F2', 'A3 C4 F4']], hat: true,
      mel: ['E5 G5 A5 G5 E5 - D5 E5', 'D5 - B4 D5 G5 - D5 -', 'C5 E5 A5 G5 E5 - C5 D5', 'C5 - A4 C5 F5 E5 D5 -', 'E5 G5 A5 G5 E5 - D5 E5', 'D5 - B4 D5 G5 A5 B5 -', 'C6 - A5 G5 E5 - C5 D5', 'E5 D5 C5 - C5 - - -'] },
    booth: { bpm: 104, lead: 'triangle', leadV: .05, chords: [['F2', 'A3 C4 F4'], ['D3', 'A3 D4 F4'], ['Bb2', 'Bb3 D4 F4'], ['C3', 'G3 C4 E4']], bell: true,
      mel: ['A5 - C6 A5 F5 - G5 A5', 'F5 - D5 F5 A5 - G5 -', 'D6 C6 Bb5 A5 G5 - F5 G5', 'E5 - G5 - C6 - - -', 'A5 - C6 A5 F5 - G5 A5', 'F5 - D5 F5 A5 - Bb5 -', 'D6 - C6 Bb5 A5 G5 F5 E5', 'F5 - C5 - F5 - - -'] },
    mystery: { bpm: 76, lead: 'triangle', leadV: .04, chords: [['A2', 'A3 C4 E4'], ['F2', 'F3 A3 C4'], ['D3', 'D4 F4 A4'], ['E2', 'E3 G#3 B3']], arp: true,
      mel: ['A4 - - C5 - E5 - -', 'F4 - - A4 - C5 - B4', 'D5 - - F5 - A4 - -', 'G#4 - B4 - E5 - - -', 'A4 - - E5 - D5 - C5', 'F4 - A4 - C5 - - -', 'D5 - F5 - A5 - G#5 -', 'E5 - - - - - - -'] },
    ending: { bpm: 84, lead: 'sine', leadV: .06, chords: [['G2', 'G3 B3 D4'], ['D3', 'F#3 A3 D4'], ['E3', 'E3 G3 B3'], ['C3', 'C4 E4 G4']], pad: true,
      mel: ['B4 - D5 - G5 - - F#5', 'A5 - - F#5 D5 - - -', 'G5 - E5 - B4 - D5 -', 'E5 - D5 - C5 - - -', 'B4 - D5 - G5 - A5 B5', 'A5 - F#5 - D5 - E5 F#5', 'G5 - E5 - B4 - C5 D5', 'B4 - A4 - G4 - - -'] },
  };
  for (const k in SONGS) { const S = SONGS[k]; S.melN = S.mel.map(P); S.ch = S.chords.map(([b, c]) => [N(b), P(c)]); }
  const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
  const voices = {}; // 곡마다 gain(페이드용) + 다음 예약 시각
  function note(out, wave, f, t, d, v) { const o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.03); }
  function hat(out, t, v) { const len = Math.ceil(ac.sampleRate * 0.04), b = ac.createBuffer(1, len, ac.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = v; s.connect(f).connect(g).connect(out); s.start(t); }
  function schedule(name, V) {
    const S = SONGS[name], step = 60 / S.bpm / 2;
    while (V.next < ac.currentTime + 0.25) {
      const t = V.next, i = V.i, bar = Math.floor(i / 8) % S.melN.length, pos = i % 8, [bass, chord] = S.ch[bar % S.ch.length];
      const m = S.melN[bar][pos]; if (m) note(V.g, S.lead, hz(m), t, step * (S.pad ? 2.6 : 1.7), S.leadV);
      if (pos % 2 === 0) note(V.g, 'triangle', hz(bass + (pos === 4 && !S.pad ? 7 : 0)), t, step * 1.8, 0.07);
      if (S.arp) note(V.g, 'triangle', hz(chord[pos % 3] - 12 + 12), t, step * 0.9, 0.018);
      if (S.pad && pos === 0) chord.forEach(c => note(V.g, 'sine', hz(c), t, step * 7.5, 0.016));
      if (S.bell && pos % 4 === 2) note(V.g, 'sine', hz(chord[(pos / 2) % 3] + 12), t, step * 1.2, 0.02);
      if (!S.pad && !S.arp && !S.bell && (pos === 2 || pos === 6)) chord.forEach(c => note(V.g, 'square', hz(c), t, step * 0.6, 0.007));
      if (S.hat) hat(V.g, t, pos % 2 ? 0.012 : 0.02);
      V.next += step; V.i++;
    }
  }
  return {
    songs: Object.keys(SONGS), master,
    current: null,
    tick(want, level) {
      const now = ac.currentTime;
      master.gain.setTargetAtTime(level, now, 0.15);
      if (want && !voices[want]) { const g = ac.createGain(); g.gain.value = 0; g.connect(master); voices[want] = { g, next: now + 0.06, i: 0, on: true }; }
      for (const k in voices) {
        const V = voices[k], on = k === want;
        if (on !== V.on || V.fresh === undefined) { V.fresh = false; V.on = on; V.g.gain.cancelScheduledValues(now); V.g.gain.setValueAtTime(V.g.gain.value, now); V.g.gain.linearRampToValueAtTime(on ? 1 : 0, now + BGM.fade); V.offAt = on ? 0 : now + BGM.fade + 0.1; }
        if (!on && V.offAt && now > V.offAt) { try { V.g.disconnect(); } catch (e) { } delete voices[k]; continue; }
        if (level > 0.001 || !on) schedule(k, V); else V.next = Math.max(V.next, now); // 꺼져 있으면 예약하지 않음
      }
      this.current = want;
    },
    stopAll() { for (const k in voices) { try { voices[k].g.disconnect(); } catch (e) { } delete voices[k]; } master.gain.value = 0; this.current = null; },
    playing() { return Object.keys(voices).filter(k => voices[k].on); },
  };
}

/* ---------------- 타이틀 · 시작 ---------------- */
function toTitle() {
  { const c = $('#festCaption'); c.classList.remove('on', 'night'); } G.laters = []; toastClear();
  G.mode = 'title'; bgmPlay(null); G.opOn = false; G.opSkip = false; $('#opSkip').classList.add('hidden'); $('#festCaption').classList.add('hidden'); G.dialogOpen = false; $('#dialog').classList.add('hidden'); $('#hud').classList.add('hidden');
  G.modals.slice().forEach(m => closeModal(m));
  G.state = freshState(); G.state.flags.prologueDone = true; G.state.flags.introDone = true;
  loadMap('playground', [35.2, 19.2, 0], { evening: true });
  G.player.visible = true; G.player.dir = 0; G.B.visible = true; G.B.x = 36.6 * TS; G.B.y = 19.3 * TS; G.B.dir = 1;
  G.state.visited = [];
  $('#title').classList.remove('hidden');
  const sv = loadSave(); $('#tContinue').disabled = !sv;
  $('#tSaveInfo').textContent = sv ? `${STORY.MAPS[sv.map].name} · 단서 ${STORY.CLUES.filter(c => sv.clues[c.id]).length}/${STORY.CLUES.length} · ${fmtTime(sv.time)}` : '저장 데이터 없음';
}
function tryFullscreen() {
  const coarse = matchMedia('(pointer:coarse)').matches; if (!coarse) return;
  const el = document.documentElement; const rq = el.requestFullscreen || el.webkitRequestFullscreen;
  try { const p = rq && rq.call(el); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); } catch (e) { }
}
async function startGame(st) {
  $('#title').classList.add('hidden'); toastClear(); G.state = st; G.mode = 'play'; G.questN = 0;
  await fade(true);
  const eve = STORY.pre(); if (eve) resumeEve(st); // 새 도입부 구간(예전 저장은 해당 없음)
  const m = st.map || 'playground';
  harinReset(); // 타이틀 화면의 하린 위치를 이어받지 않게, 맵을 불러오기 직전에
  loadMap(m, [st.px / TS, st.py / TS, st.dir]);
  G.player.visible = true; $('#hud').classList.remove('hidden'); G._actKey = null; updateHUD();
  releaseRun();
  if (eve) {
    const f = st.flags; bgmPlay(bgmTrackFor(G.map.id));
    if (f.eve === 0) { await G.eve.begin(); return; }                      // 새 게임: 축제 전날 복도에서 시작
    if (f.eve === 9 && !f.morn) { await G.eve.morning(); return; }          // 다음 날로 넘어가던 중에 껐던 저장
    await sleep(100); await fade(false); locToast(G.map.name); if (!await sceneCheck()) G.objectiveToast();
    if ((f.eve === 1 || f.eve === 2) && !f.guide && G.mode === 'play') G.guide(); // 안내를 다 보기 전에 껐다면 이어서
  } else if (!st.flags.prologueDone) { // 예전 버전의 도입부 도중 저장만 해당: 그 버전의 축제 전경 도입부를 그대로 이어 줌
    st.flags.starIntro = true; // 예전 검은 화면 도입부 플래그(저장 호환용으로만 유지)
    G.mode = 'play'; bgmPlay(bgmTrackFor(G.map.id)); G.opOn = true; G.opSkip = false; G._ob = {};
    G.player.visible = false; G.B.visible = false; const S = STORY.OPENING; G.camFocus = { x: S.pan[0][0] * TS, y: S.pan[0][1] * TS }; updateCam(0, true);
    $('#opSkip').classList.remove('hidden'); $('#hud').classList.add('hidden'); // 도입부 동안은 영화처럼 HUD 숨김
    $('#fade').style.transitionDuration = '1.0s'; await sleep(120); await fade(false); $('#fade').style.transitionDuration = '';
    await runDialog(cineSteps(STORY.T.opening())); updateHUD(); save();
    G.objectiveToast();
  } else {
    const split = st.flags.introDone && !st.flags.split && !st.flags.trophyBack; // 이전 버전에서 조사 중이던 저장: 하린이 곁에 있다가 짧게 이야기하고 따로 떠남(1회)
    if (split) { HB.map = m; HB.legs = []; HB.key = null; G.B.visible = true; const P = G.player, dx = [60, -60].find(d => !blocked(P.x + d, P.y, G.B)); if (dx) { hbPut(P.x + dx, P.y, 0); face(P, G.B); } else placeB(); }
    bgmPlay(bgmTrackFor(G.map.id)); await sleep(100); await fade(false); locToast(G.map.name);
    if (split) { await sleep(500); if (G.mode === 'play' && !G.dialogOpen) { face(G.B, G.player); await runDialog(STORY.SPLIT()); } }
  }
}
async function newGame() {
  if (loadSave() && G.mode === 'title') { if (!await confirmBox('새 게임을 시작하면 이전 진행 상황이 지워집니다.\n계속할까요?')) return; }
  await fictionNotice(); // 새 게임마다: (기록 삭제 확인 →) 허구 안내 → 확인 → 실제 시작. 확인을 누르기 전에는 저장을 지우지 않음
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  startGame(freshState());
}
$('#tStart').onclick = () => { ensureAudio(); sfx('select'); tryFullscreen(); newGame(); };
$('#tContinue').onclick = () => { const s = loadSave(); if (!s) return; ensureAudio(); sfx('select'); tryFullscreen(); startGame(s); };
$('#tSettings').onclick = () => { sfx('select'); openSettings(); };

/* ---------------- 시작 ---------------- */
let last = performance.now();
function loop(now) {
  if (G.halted) return; // 게임 종료 상태: 다음 프레임을 예약하지 않음
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.frames = (G.frames || 0) + 1;
  try { update(dt); render(); present(); } catch (e) { console.error(e); }
  G.raf = requestAnimationFrame(loop);
}
async function boot() {
  try { G.settings = sanitizeSettings(JSON.parse(localStorage.getItem(SET_KEY))); } catch (e) { G.settings = sanitizeSettings(null); }
  fit(); ART.buildIcons(); applyJoySize();
  const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const loadScript = src => new Promise(res => { const sc = document.createElement('script'); sc.src = src; sc.onload = () => res(true); sc.onerror = () => res(false); document.head.appendChild(sc); });
  await ART.loadAssets(); // 캐릭터(A 포함)·초상화·타일·소품·운동장 배경판 PNG
  const aDirect = ART.charFrames('A');   // v5: A 직접 렌더 시트(픽셀 읽기 없음) — 정상 실행 경로
  if (aDirect) { G.aFrames = aDirect; G.aSrc = 'png-direct'; }
  // v7: A 초상화도 NPC와 같은 assets/portraits/A.png 하나만 사용(processSheet 초상화 예외 제거)
  G.aPortrait = ART.portraitPNG('A', 'normal') || ART.portrait({ hair: '#5a3424', style: 'short', tie: '#c8323c', spiky: true });
  if (!aDirect) { // 대체 경로: A 직접 시트를 못 불러온 경우에만 원본 시트 분석(스프라이트 전용)
    let sheet = null;
    const img = await loadImg('assets/student_A_spritesheet.png');
    if (img) { try { sheet = ART.processSheet(img); } catch (e) { console.warn('픽셀 읽기 차단(file://) → 내장 데이터로 재시도', e); } }
    if (!sheet && await loadScript('assets/student_A_spritesheet.js') && window.STUDENT_A_SPRITESHEET) {
      const im2 = await loadImg(window.STUDENT_A_SPRITESHEET); if (im2) { try { sheet = ART.processSheet(im2); } catch (e) { } }
    }
    if (sheet) { G.aFrames = sheet.frames; G.aSrc = 'processSheet'; }
    else {
      const look = { hair: '#5a3424', style: 'short', tie: '#c8323c', spiky: true };
      const set = ART.chibiSet(look); G.aFrames = set.map(row => row.map(c => ({ c, ax: c.width >> 1, w: c.width, h: c.height }))); G.aSrc = 'procedural';
      console.warn('주인공 A 시트를 불러오지 못해 대체 스프라이트를 사용합니다.');
    }
  }
  try { await Promise.race([Promise.all([document.fonts.load("12px 'Galmuri11'"), document.fonts.load("24px 'Galmuri14'")]), sleep(2500)]); } catch (e) { }
  G.player = actor('A', 0, 0, 0); G.B = actor('B', 0, 0, 0); G.B.sprite = spriteFor('B');
  toTitle();
  $('#loading').classList.add('hidden');
  G.raf = requestAnimationFrame(loop);
}
boot();
