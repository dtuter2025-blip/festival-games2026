'use strict';
/* =========================================================
   art.js — 절차적 16비트 픽셀 아트 (저해상도 16px 타일 → 2배 확대)
   ========================================================= */
const ART = (() => {
  const TL = 16;
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c, g }; }
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(g, x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  function circ(g, cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * 0.6)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
  function hex2rgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function shade(h, a) { const [r, g, b] = hex2rgb(h); const f = v => Math.max(0, Math.min(255, Math.round(v + a))).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function outline(c, col) {
    const w = c.width, h = c.height, g = c.getContext('2d'); const d = g.getImageData(0, 0, w, h); const a = d.data; const src = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) src[i] = a[i * 4 + 3] > 100 ? 1 : 0;
    const [r, gg, b] = hex2rgb(col);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (src[y * w + x]) continue;
      if ((x > 0 && src[y * w + x - 1]) || (x < w - 1 && src[y * w + x + 1]) || (y > 0 && src[(y - 1) * w + x]) || (y < h - 1 && src[(y + 1) * w + x])) { const i = (y * w + x) * 4; a[i] = r; a[i + 1] = gg; a[i + 2] = b; a[i + 3] = 255; }
    }
    g.putImageData(d, 0, 0); return c;
  }
  function mirror(c) { const o = mk(c.width, c.height); o.g.translate(c.width, 0); o.g.scale(-1, 1); o.g.drawImage(c, 0, 0); return o.c; }
  function star(g, cx, cy, s, c, c2) { // 5각 별 (픽셀)
    for (let y = -s; y <= s; y++) for (let x = -s; x <= s; x++) {
      const ang = Math.atan2(y, x), rr = Math.hypot(x, y);
      const k = Math.cos(5 * (ang + Math.PI / 2)) ; const lim = s * (0.55 + 0.45 * (k * 0.5 + 0.5));
      if (rr <= lim) P(g, cx + x, cy + y, (c2 && (x + y) < -s * 0.3) ? c2 : c);
    }
  }

  /* ---------------- PNG 에셋 (v4) ----------------
     assets/ 아래 실제 PNG 를 불러와 타일·소품·캐릭터·초상화에 사용한다.
     로드 실패한 항목만 기존 절차적 그래픽으로 대체되고, 결과는 ART.STATUS 에 기록된다. */
  const CHAR_IDS = ['B', 'SY', 'NR', 'MJ', 'JH', 'SA', 'DY', 'VS', 'VS2', 'T1', 'T2']; // T1·T2 선생님(tools/build_teachers.py)
  const PROP_FILES = ['school_facade', 'tree_green', 'tree_autumn', 'tree_autumn_red', 'tree_autumn_yellow', 'bush', 'flowerbed', 'booth_blue', 'booth_red',
    'stage', 'stage_trophy', 'streetlamp', 'bench', 'signboard', 'lockers', 'bookshelf', 'archive_shelf', 'display_case_main', 'display_case_trophy',
    'display_case_medal', 'display_case_book', 'easel', 'easel_b', 'cabinet_closed', 'cabinet_open_trophy', 'whiteboard', 'meeting_table', 'work_table',
    'desk_clipboard', 'desk_logbook', 'desk_ledger', 'reading_table',
    'star_small', 'display_case_star', // 전날 도입부(tools/build_eve_props.py)
    // v12 구조물·부스 내부·실내 소품(tools/build_structures_v12.py)
    'booth_craft_v12', 'booth_food_v12', 'stage_v12', 'stage_v12_trophy', 'school_gate_v12', 'festival_poster_v12', 'keyring_table_v12', 'bead_shelf_v12', 'keyring_display_v12', 'food_counter_v12', 'ingredient_shelf_v12', 'menu_board_v12', 'mixer_v12', 'speaker_v12', 'mic_stand_v12', 'art_rack_v12', 'brush_jar_v12', 'notice_board_v12', 'spotlight_v12', 'info_panel_v12', 'catalog_v12', 'doc_cabinet_v12',
    // v13 운동장·부스·무대(tools/build_structures_v13.py)
    'booth_ring_v13', 'booth_match_v13', 'booth_photo_v13', 'info_tent_v13', 'queue_rope_v13', 'stage13_back', 'stage13_front', 'stage13_trophy', 'stage_pillar_v13', 'prep_tent_v13', 'seat_row_v13', 'ring_pegs_v13', 'prize_shelf_v13', 'ring_bucket_v13', 'card_table_v13', 'card_wall_v13', 'camera_v13', 'softbox_v13', 'photo_backdrop_v13', 'photo_gallery_v13'];
  const ASSETS = {};
  CHAR_IDS.forEach(id => { ASSETS['char:' + id] = `assets/characters/${id}_spritesheet.png`; ASSETS['portrait:' + id] = `assets/portraits/${id}.png`; });
  // v5: 주인공 A 직접 렌더 시트, A 초상화, 운동장 전체 배경판
  ASSETS['char:A'] = 'assets/characters/A_spritesheet_40x48.png';
  ASSETS['portrait:A'] = 'assets/portraits/A.png';
  ASSETS['bg:playground'] = 'assets/map_backgrounds/playground_background_v12.png'; // v12: 학교 정면 보정본(원본은 그대로 보관)
  ASSETS['bg:playground13'] = 'assets/map_backgrounds/playground_v13.png'; // v13: 트랙·축구장 운동장 바닥판(72×64칸)
  ASSETS['tile:festival'] = 'assets/tiles/festival_tileset.png';
  // v10: 결말 군중 엑스트라 5명(정식 시트) + 전원 대기 전용 프레임 시트(깜빡임·숨쉬기·무게중심, 3열×4행)
  const CROWD_IDS = ['C1', 'C2', 'C3', 'C4', 'C5'];
  CROWD_IDS.forEach(id => { ASSETS['char:' + id] = `assets/characters/${id}_spritesheet.png`; });
  ['A', ...CHAR_IDS, ...CROWD_IDS].forEach(id => { ASSETS['idle:' + id] = `assets/characters/${id}_idle.png`; });
  // v11: 걷기 4프레임(160×192) · 대화 2프레임(80×192) 시트
  ['A', ...CHAR_IDS, ...CROWD_IDS].forEach(id => { ASSETS['walk:' + id] = `assets/characters/${id}_walk.png`; ASSETS['talk:' + id] = `assets/characters/${id}_talk.png`; });
  ASSETS['tile:interior'] = 'assets/tiles/interior_tileset.png';
  PROP_FILES.forEach(n => { ASSETS['prop:' + n] = `assets/props/${n}.png`; });
  const IMG = {}, STATUS = {};
  function loadAssets() {
    return Promise.all(Object.entries(ASSETS).map(([key, path]) => new Promise(res => {
      const im = new Image();
      im.onload = () => { IMG[key] = im; STATUS[key] = { path, ok: true, w: im.naturalWidth, h: im.naturalHeight, used: 0, draws: 0 }; res(); };
      im.onerror = () => { STATUS[key] = { path, ok: false, used: 0, draws: 0 }; console.warn('[에셋] 로드 실패 → 절차적 그래픽으로 대체:', path); res(); };
      im.src = path;
    })));
  }
  const use = key => { if (STATUS[key]) STATUS[key].used++; };
  // 실제 화면 그리기 횟수(캐릭터 프레임·배경판·초상화가 매 프레임 화면에 그려질 때 증가) — 개발자 콘솔 진단용
  const markDraw = key => { const s = STATUS[key]; if (s) s.draws++; };
  function report() { console.table(Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, { path: v.path, ok: v.ok, w: v.w, h: v.h, used: v.used, draws: v.draws }]))); return STATUS; }
  // story.js 소품 이름·옵션 → PNG 파일 (좌표·크기는 story.js 그대로, 그림만 교체)
  function propKey(name, o) {
    switch (name) {
      case 'facade': return 'school_facade';
      case 'tree': return { green: 'tree_green', orange: 'tree_autumn', red: 'tree_autumn_red', yellow: 'tree_autumn_yellow' }[o.leaf || 'orange'];
      case 'bush': return 'bush';
      case 'planter': return 'flowerbed';
      case 'booth': return o.kind === 'craft' ? 'booth_craft_v12' : o.kind === 'food' ? 'booth_food_v12' : o.kind === 'ring' ? 'booth_ring_v13' : o.kind === 'match' ? 'booth_match_v13' : o.kind === 'photo' ? 'booth_photo_v13' : o.awn === '#d8434f' ? 'booth_red' : 'booth_blue';
      case 'stage': return o.v12 === false ? (o.trophy ? 'stage_trophy' : 'stage') : (o.trophy ? 'stage_v12_trophy' : 'stage_v12');
      case 'gate': return 'school_gate_v12';
      case 'infoTent': return 'info_tent_v13';
      case 'queue': return 'queue_rope_v13';
      case 'stageBack': return 'stage13_back';
      case 'stageFront': return 'stage13_front';
      case 'stageTrophy': return 'stage13_trophy';
      case 'stagePillar': return 'stage_pillar_v13';
      case 'prepTent': return 'prep_tent_v13';
      case 'seatRow': return 'seat_row_v13';
      case 'ringPegs': return 'ring_pegs_v13';
      case 'prizeShelf': return 'prize_shelf_v13';
      case 'ringBucket': return 'ring_bucket_v13';
      case 'cardTable': return 'card_table_v13';
      case 'cardWall': return 'card_wall_v13';
      case 'camera': return 'camera_v13';
      case 'softbox': return 'softbox_v13';
      case 'photoBackdrop': return 'photo_backdrop_v13';
      case 'photoGallery': return 'photo_gallery_v13';
      case 'fposter': return 'festival_poster_v12';
      case 'keyringTable': return 'keyring_table_v12';
      case 'beadShelf': return 'bead_shelf_v12';
      case 'keyringDisplay': return 'keyring_display_v12';
      case 'foodCounter': return 'food_counter_v12';
      case 'ingredientShelf': return 'ingredient_shelf_v12';
      case 'menuBoard': return 'menu_board_v12';
      case 'mixer': return 'mixer_v12';
      case 'speaker': return 'speaker_v12';
      case 'micStand': return 'mic_stand_v12';
      case 'artRack': return 'art_rack_v12';
      case 'brushJar': return 'brush_jar_v12';
      case 'noticeBoard': return 'notice_board_v12';
      case 'spotlight': return 'spotlight_v12';
      case 'infoPanel': return 'info_panel_v12';
      case 'catalog': return 'catalog_v12';
      case 'docCabinet': return 'doc_cabinet_v12';
      case 'lamp': return 'streetlamp';
      case 'bench': return 'bench';
      case 'board': return 'signboard';
      case 'lockers': return 'lockers';
      case 'bookshelf': return 'bookshelf';
      case 'archive': return 'archive_shelf';
      case 'glassCase': return o.star ? 'display_case_star' : 'display_case_main';
      case 'starSmall': return 'star_small';
      case 'displayCase': return 'display_case_' + (o.kind || 'trophy');
      case 'easel': return o.cols && o.cols[0] === '#e8a03a' ? 'easel_b' : 'easel';
      case 'artCabinet': return o.open ? 'cabinet_open_trophy' : 'cabinet_closed';
      case 'whiteboard': return 'whiteboard';
      case 'table': return 'meeting_table';
      case 'workTable': return 'work_table';
      case 'desk': return o.clip ? 'desk_clipboard' : o.book ? 'desk_logbook' : o.ledger ? 'desk_ledger' : null;
      case 'readTable': return 'reading_table';
    }
    return null;
  }
  // 타일셋 인덱스: festival_tileset(1행) g=0~3, p=4~7, h=8~9 / interior_tileset(행=방) 열: 바닥0~2, T3, w4, W5, B6, K7, X8, 러너9~11
  const FEST_IDX = { g: [0, 1, 2, 3], p: [4, 5, 6, 7], h: [8, 9] };
  const INT_ROW = { hallway: 0, exhibit: 1, council: 2, art: 3, library: 4 };
  const INT_COL = { T: 3, w: 4, W: 5, B: 6, K: 7, X: 8 };
  function tileFromSheet(g, code, x, y, tx, ty, r, th) {
    if (!th || !th.mapId) return false;
    if (th.mapId === 'playground') {
      const im = IMG['tile:festival'], opts = FEST_IDX[code]; if (!im || !opts) return false;
      const i = opts[Math.floor(r() * opts.length)]; g.drawImage(im, i * 16, 0, 16, 16, x, y, 16, 16); use('tile:festival'); return true;
    }
    const im = IMG['tile:interior'], row = INT_ROW[th.mapId]; if (!im || row === undefined) return false;
    let col;
    if (code === 'f') {
      if (th.runner && tx >= th.runner[0] && tx <= th.runner[1]) col = tx === th.runner[0] ? 9 : tx === th.runner[1] ? 11 : 10;
      else col = [0, 1, 0, 2, 0, 1][Math.floor(r() * 6)];
    } else col = INT_COL[code];
    if (col === undefined) return false;
    g.drawImage(im, col * 16, row * 16, 16, 16, x, y, 16, 16); use('tile:interior'); return true;
  }
  // v5: 캐릭터 PNG 시트를 픽셀 분석 없이 원본 이미지에서 프레임 단위로 직접 참조
  //   시트 120×192, 3열(대기·걷기A·걷기B)×4행(정면·왼쪽·오른쪽·뒤), 셀 40×48
  //   v10: 전원 기준점 통일 — 머리 중심 x=20, 발끝 47행(NPC 시트를 1px 내려 맞춤, tools/fix_sprite_baseline.py)
  //   대기 전용 시트 {id}_idle.png: 열 0 깜빡임, 열 1 숨 들이쉼(상체 위로 1px), 열 2 무게중심 이동 → frames.idle[dir][k]
  const CELL_W = 40, CELL_H = 48, FOOT = 47;
  const charCache = {};
  function sheetFrames(im, key) {
    return [0, 1, 2, 3].map(d => [0, 1, 2].map(f => ({ image: im, sx: f * CELL_W, sy: d * CELL_H, sw: CELL_W, sh: CELL_H, ax: 20, foot: FOOT, key })));
  }
  function charFrames(id) {
    if (charCache[id] !== undefined) return charCache[id];
    const key = 'char:' + id, im = IMG[key]; let res = null;
    if (im && im.naturalWidth === CELL_W * 3 && im.naturalHeight === CELL_H * 4) {
      res = sheetFrames(im, key);
      const ik = 'idle:' + id, iim = IMG[ik];
      if (iim && iim.naturalWidth === CELL_W * 3 && iim.naturalHeight === CELL_H * 4) { res.idle = sheetFrames(iim, ik); use(ik); }
      const sub = (k, cols) => { const im2 = IMG[k + ':' + id]; if (im2 && im2.naturalWidth === CELL_W * cols && im2.naturalHeight === CELL_H * 4) { use(k + ':' + id); return [0, 1, 2, 3].map(d => Array.from({ length: cols }, (_, f) => ({ image: im2, sx: f * CELL_W, sy: d * CELL_H, sw: CELL_W, sh: CELL_H, ax: 20, foot: FOOT, key: k + ':' + id }))); } return null; };
      res.walk = sub('walk', 4); res.talk = sub('talk', 2); // v11
      use(key);
    } else if (im) console.warn('[에셋] 캐릭터 시트 크기가 120×192가 아님 → 대체 그래픽:', id, im.naturalWidth, im.naturalHeight);
    return (charCache[id] = res);
  }
  // 초상화 PNG + 표정 6종 오버레이(얼굴 그림은 PNG 그대로, 표정은 만화 기호로 표시)
  // v8: 64×64(대화창 128×128 = 정수 2배). 10명 공통 구도: 얼굴 중심 x32, 턱 y44, 머리 꼭대기 y5
  //     오버레이는 캐릭터별 얼굴 앵커(tools/build_portraits.py 가 측정)에 맞춰 놓는다 — 화면 구석 고정 장식 없음
  const POR = 64;
  const PMETA = {"T1":{"x0":21,"x1":44,"ey":39,"top":5},"T2":{"x0":22,"x1":43,"ey":39,"top":5},"A":{"x0":20,"x1":44,"ey":40,"top":5},"B":{"x0":22,"x1":44,"ey":39,"top":5},"SY":{"x0":21,"x1":44,"ey":39,"top":5},"NR":{"x0":23,"x1":42,"ey":39,"top":5},"MJ":{"x0":22,"x1":43,"ey":39,"top":5},"JH":{"x0":22,"x1":40,"ey":39,"top":5},"SA":{"x0":23,"x1":41,"ey":40,"top":5},"DY":{"x0":22,"x1":43,"ey":39,"top":5},"VS":{"x0":22,"x1":43,"ey":39,"top":5},"VS2":{"x0":21,"x1":44,"ey":39,"top":5}}; // x0·x1 얼굴 좌우, ey 눈 기준선, top 머리 꼭대기
  const porCache = {};
  function portraitPNG(id, face) {
    const im = IMG['portrait:' + id]; if (!im) return null;
    const k = id + ':' + face; if (porCache[k]) return porCache[k];
    const { c, g } = mk(POR, POR); g.drawImage(im, 0, 0, POR, POR, 0, 0, POR, POR); use('portrait:' + id); c.srcKey = 'portrait:' + id;
    const m = PMETA[id] || { x0: 21, x1: 43, ey: 39, top: 5 };
    const lx = m.x0 + 3, rx = m.x1 - 7, cy = m.ey + 2;        // 볼(눈 아래 바깥쪽)
    const tx = Math.min(POR - 6, m.x1 + 2), ty = Math.max(1, m.ey - 14); // 오른쪽 관자놀이 위(머리카락 위)
    if (face === 'smile') { R(g, lx, cy, 4, 1, '#f49aa0'); R(g, rx, cy, 4, 1, '#f49aa0'); P(g, tx + 2, ty, '#ffe39a'); R(g, tx + 1, ty + 1, 3, 1, '#ffe39a'); P(g, tx + 2, ty + 2, '#ffe39a'); }
    else if (face === 'surprise') { R(g, tx + 1, ty - 2, 1, 5, '#fff4c0'); R(g, tx + 3, ty + 2, 3, 1, '#fff4c0'); P(g, tx + 2, ty + 1, '#fff4c0'); P(g, tx + 3, ty, '#fff4c0'); }
    else if (face === 'worry') { const wx = m.x1 - 3, wy = m.ey - 9; R(g, wx + 1, wy, 2, 1, '#bfe6ff'); R(g, wx, wy + 1, 4, 4, '#8ccaf0'); R(g, wx + 1, wy + 5, 2, 1, '#5aa0d8'); P(g, wx + 1, wy + 1, '#ffffff'); }
    else if (face === 'serious') { g.fillStyle = 'rgba(40,24,80,.45)'; for (const d of [2, 7, 12]) g.fillRect(m.x0 + d, m.top + 7, 1, 12); }
    else if (face === 'sad') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(80,110,200,.22)'; g.fillRect(0, 0, POR, m.ey - 8); g.globalCompositeOperation = 'source-over'; R(g, m.x0 + 6, m.ey + 1, 1, 4, '#9ad0f0'); P(g, m.x0 + 6, m.ey + 5, '#5aa0d8'); }
    return (porCache[k] = c);
  }

  /* ---------------- 타일 ---------------- */
  const FLOORS = {
    paver(g, x, y, tx, ty, r) {
      R(g, x, y, 16, 16, '#b8968c');
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const tone = pick(r, ['#d6b6a8', '#d0aea0', '#dbbdb0', '#ccaa9c']);
        const bx = x + i * 8, by = y + j * 8;
        R(g, bx, by, 7, 7, tone); R(g, bx, by, 7, 1, shade(tone, 12)); R(g, bx, by, 1, 7, shade(tone, 6)); R(g, bx + 6, by + 1, 1, 6, shade(tone, -10)); R(g, bx + 1, by + 6, 6, 1, shade(tone, -14));
      }
      if (r() < 0.16) P(g, x + 1 + r() * 14, y + 1 + r() * 14, pick(r, ['#e98fa6', '#f3c25b', '#e5793a']));
      if (r() < 0.12) { const lx = x + 3 + r() * 9, ly = y + 3 + r() * 9; R(g, lx, ly, 2, 1, '#d77a2e'); P(g, lx + 1, ly + 1, '#b35a22'); P(g, lx - 1, ly + 1, '#e8a040'); }
    },
    grass(g, x, y, tx, ty, r) {
      R(g, x, y, 16, 16, '#5f8c45');
      for (let i = 0; i < 12; i++) P(g, x + r() * 16, y + r() * 16, pick(r, ['#527c3a', '#6e9c50', '#4a7034', '#68964c']));
      for (let k = 0; k < 2; k++) if (r() < 0.55) { const gx = x + 2 + r() * 11, gy = y + 3 + r() * 10; P(g, gx, gy, '#86b85e'); P(g, gx + 2, gy, '#86b85e'); P(g, gx + 1, gy - 1, '#9ccc6a'); P(g, gx + 1, gy + 1, '#3f6430'); }
      if (r() < 0.3) { const lx = x + r() * 13, ly = y + r() * 13, lc = pick(r, ['#e08a2e', '#c9502e', '#e8b840']); R(g, lx, ly, 2, 2, lc); P(g, lx + 2, ly + 1, shade(lc, -30)); }
      if (r() < 0.06) { const fx = x + 4 + r() * 8, fy = y + 4 + r() * 8; const c = pick(r, ['#fff4f4', '#f7d64a', '#f08bb0']); P(g, fx, fy - 1, c); P(g, fx - 1, fy, c); P(g, fx + 1, fy, c); P(g, fx, fy + 1, c); P(g, fx, fy, '#f2c94c'); }
    },
    hall(g, x, y, tx, ty, r) {
      const base = (tx + ty) % 2 ? '#c8ccd6' : '#d2d6df';
      R(g, x, y, 16, 16, base); R(g, x, y, 16, 1, '#b3b8c6'); R(g, x, y, 1, 16, '#b3b8c6');
      if ((tx * 7 + ty * 3) % 5 === 0) { R(g, x + 3, y + 4, 6, 1, '#e8ebf1'); R(g, x + 4, y + 5, 4, 1, '#e2e6ee'); }
      if (r() < 0.07) P(g, x + r() * 15, y + r() * 15, '#a8aebd');
    },
    carpet(g, x, y, tx, ty, r, th) {
      R(g, x, y, 16, 16, '#6e2230');
      for (let i = 0; i < 4; i++) P(g, x + r() * 16, y + r() * 16, '#5e1c28');
      if ((tx + ty) % 2 === 0) { P(g, x + 7, y + 7, '#9a4250'); P(g, x + 8, y + 8, '#9a4250'); P(g, x + 7, y + 8, '#8a3442'); P(g, x + 8, y + 7, '#8a3442'); }
      if (th && th.runner && tx >= th.runner[0] && tx <= th.runner[1]) {
        R(g, x, y, 16, 16, '#8a2c3a'); if (tx === th.runner[0]) R(g, x, y, 2, 16, '#c9a24a'); if (tx === th.runner[1]) R(g, x + 14, y, 2, 16, '#c9a24a');
        if (ty % 2 === 0) { P(g, x + 8, y + 6, '#c9a24a'); P(g, x + 7, y + 7, '#c9a24a'); P(g, x + 9, y + 7, '#c9a24a'); P(g, x + 8, y + 8, '#c9a24a'); }
      }
    },
    wood(g, x, y, tx, ty, r, th) {
      const pal = th && th.woodPal || ['#b47c4e', '#a8724a', '#bd8656', '#a06a42'];
      for (let i = 0; i < 4; i++) { const c = pal[(tx * 3 + ty * 5 + i * 7 + ((r() * 2) | 0)) % pal.length]; R(g, x, y + i * 4, 16, 4, c); R(g, x, y + i * 4 + 3, 16, 1, shade(c, -22)); const seam = ((tx * 5 + i * 11 + ty * 3) % 16); R(g, x + seam, y + i * 4, 1, 3, shade(c, -26)); }
      if (r() < 0.2) R(g, x + r() * 12, y + 1 + ((r() * 4) | 0) * 4, 3, 1, shade(pal[0], 16));
    },
    concrete(g, x, y, tx, ty, r) {
      R(g, x, y, 16, 16, '#aeaca6');
      for (let i = 0; i < 9; i++) P(g, x + r() * 16, y + r() * 16, pick(r, ['#a19f99', '#bab8b2', '#9c9a94']));
      if (tx % 3 === 0) R(g, x, y, 1, 16, '#9a9892'); if (ty % 3 === 0) R(g, x, y, 16, 1, '#9a9892');
      if (r() < 0.16) { const c = pick(r, ['#e8434f', '#3b6fd8', '#f3c23b', '#4bb36b', '#b05ad8']); const px = x + 2 + r() * 10, py = y + 2 + r() * 10; R(g, px, py, 3, 2, c); P(g, px + 3, py + 1, c); P(g, px + 1, py + 2, c); }
    },
  };

  function paintTile(g, code, x, y, tx, ty, r, th, above) {
    if (!tileFromSheet(g, code, x, y, tx, ty, r, th)) switch (code) {
      case 'g': FLOORS.grass(g, x, y, tx, ty, r); break;
      case 'p': FLOORS.paver(g, x, y, tx, ty, r); break;
      case 'f': FLOORS[th.floor](g, x, y, tx, ty, r, th); break;
      case 'h': {
        FLOORS.grass(g, x, y, tx, ty, r);
        circ(g, x + 8, y + 9, 8, '#24361e'); circ(g, x + 8, y + 9, 7, '#3a6028'); circ(g, x + 7, y + 7, 5, '#4f7f36'); circ(g, x + 6, y + 5, 2, '#72a24c');
        for (let i = 0; i < 4; i++) P(g, x + 3 + r() * 10, y + 4 + r() * 9, '#2f4e22');
        if (r() < 0.4) P(g, x + 4 + r() * 8, y + 4 + r() * 8, '#e08a2e');
        break;
      }
      case 'X': R(g, x, y, 16, 16, '#151022'); break;
      case 'T': R(g, x, y, 16, 16, th.wallDark); R(g, x, y + 11, 16, 1, shade(th.wallDark, 18)); R(g, x, y + 12, 16, 3, shade(th.wallDark, 32)); R(g, x, y + 12, 16, 1, shade(th.wallDark, 50)); R(g, x, y + 15, 16, 1, shade(th.wallDark, -18)); if (tx % 2 === 0) P(g, x + 8, y + 13, shade(th.wallDark, 10)); break;
      case 'w': {
        R(g, x, y, 16, 16, th.wall);
        if (th.wallStripe) { R(g, x, y + 2, 16, 1, shade(th.wall, -10)); }
        for (let i = 0; i < 3; i++) P(g, x + r() * 16, y + r() * 16, shade(th.wall, -8));
        if (th.wainscot && above === 'w2') { }
        break;
      }
      case 'W': { // 하단부 벽(징두리 판벽)
        R(g, x, y, 16, 16, th.wains || shade(th.wall, -20));
        R(g, x, y, 16, 2, shade(th.wains || th.wall, 28)); R(g, x + 7, y + 3, 1, 13, shade(th.wains || th.wall, -18)); R(g, x + 15, y + 3, 1, 13, shade(th.wains || th.wall, -18));
        break;
      }
      case 'B': R(g, x, y, 16, 16, th.wains || shade(th.wall, -20)); R(g, x, y + 10, 16, 6, th.base || '#3a2a2a'); R(g, x, y + 10, 16, 1, shade(th.base || '#3a2a2a', 30)); R(g, x, y, 16, 2, shade(th.wains || th.wall, 28)); break;
      case 'K': R(g, x, y, 16, 16, '#151022'); R(g, x, y, 16, 5, th.wallDark); R(g, x, y, 16, 1, shade(th.wallDark, 40)); break;
      default: R(g, x, y, 16, 16, '#ff00ff');
    }
    // 벽 아래 그림자
    if ((code === 'f' || code === 'p' || code === 'g') && above && 'TwWBK'.includes(above)) { g.fillStyle = 'rgba(20,12,30,.28)'; g.fillRect(x, y, 16, 4); g.fillStyle = 'rgba(20,12,30,.14)'; g.fillRect(x, y + 4, 16, 2); }
  }

  /* ---------------- 소품 ---------------- */
  const LEAF = {
    orange: ['#d9822b', '#a85a1f', '#f2b05a'], red: ['#c4452d', '#8e2e22', '#e87a52'],
    yellow: ['#e0b83a', '#a8862a', '#f5dc7a'], green: ['#5e8f3e', '#3f6a2c', '#86b85a'],
  };
  const PR = {
    tree(g, w, h, r, o) {
      const L = LEAF[o.leaf || 'orange'], cx = w / 2;
      g.fillStyle = 'rgba(20,12,30,.28)'; g.fillRect(8, h - 6, w - 16, 4); g.fillRect(12, h - 7, w - 24, 6);
      R(g, cx - 4, h - 26, 8, 22, '#6b4a32'); R(g, cx + 1, h - 26, 3, 22, '#54382a'); R(g, cx - 3, h - 24, 1, 16, '#86603e');
      R(g, cx - 7, h - 6, 14, 2, '#54382a'); R(g, cx - 6, h - 7, 3, 1, '#6b4a32'); R(g, cx + 3, h - 7, 3, 1, '#6b4a32');
      const blobs = [[cx, 27, 15], [cx - 11, 31, 9], [cx + 11, 31, 9], [cx - 6, 17, 10], [cx + 7, 16, 10], [cx, 9, 8]];
      for (const [bx, by, br] of blobs) circ(g, bx, by + 1, br, L[1]);
      for (const [bx, by, br] of blobs) circ(g, bx - 1, by - 1, br - 1, L[0]);
      for (const [bx, by, br] of blobs) { circ(g, bx - 3, by - 4, Math.max(2, br / 3 | 0), L[2]); P(g, bx - 4, by - 6, shade(L[2], 25)); }
      for (let i = 0; i < 30; i++) { const px = cx - 18 + r() * 36, py = 6 + r() * 36; if (r() < .5) P(g, px, py, L[1]); else P(g, px, py, L[2]); }
      for (let i = 0; i < 10; i++) P(g, cx - 14 + r() * 28, 36 + r() * 6, shade(L[1], -20));
    },
    facade(g, w, h, r) {
      const cx = w / 2;
      R(g, 0, 0, w, h, '#ecdcbf'); R(g, 0, 0, w, 5, '#8c5a4a'); R(g, 0, 5, w, 2, '#6e4438');
      for (let x = 0; x < w; x += 8) R(g, x, 40, 1, 1, '#d9c7a8');
      R(g, 0, 40, w, 2, '#d9c7a8');
      const win = (wx, wy) => { R(g, wx - 1, wy - 1, 24, 20, '#7a6a5a'); R(g, wx, wy, 22, 18, '#6fa3c8'); R(g, wx, wy, 22, 6, '#8cbbd9'); for (let i = 0; i < 6; i++) P(g, wx + 3 + i, wy + 10 - i, '#cfe8f6'); R(g, wx + 10, wy, 2, 18, '#7a6a5a'); R(g, wx, wy + 8, 22, 2, '#7a6a5a'); R(g, wx - 2, wy + 18, 26, 2, '#cbb898'); };
      for (let x = 10; x < w - 20; x += 34) { if (Math.abs(x + 11 - cx) < 60) continue; win(x, 12); win(x, 48); }
      // 기둥과 현관
      R(g, cx - 50, 14, 10, h - 22, '#d6c3a2'); R(g, cx + 40, 14, 10, h - 22, '#d6c3a2'); R(g, cx - 50, 14, 2, h - 22, '#e8d8bc'); R(g, cx + 40, 14, 2, h - 22, '#e8d8bc');
      R(g, cx - 34, 50, 68, 6, '#a5654f'); R(g, cx - 34, 55, 68, 2, '#7a4638');
      R(g, cx - 28, 57, 56, h - 65, '#5a4a3e');
      R(g, cx - 25, 60, 24, h - 68, '#3e5a78'); R(g, cx + 1, 60, 24, h - 68, '#3e5a78');
      R(g, cx - 23, 62, 6, h - 72, '#5a7a98'); R(g, cx + 3, 62, 6, h - 72, '#5a7a98'); R(g, cx - 4, 74, 2, 8, '#d9b34a'); R(g, cx + 2, 74, 2, 8, '#d9b34a');
      R(g, cx - 40, h - 8, 80, 8, '#cdb99a'); R(g, cx - 40, h - 8, 80, 1, '#e2d2b6'); R(g, cx - 40, h - 4, 80, 1, '#b8a282');
      // 포스터
      R(g, cx - 66, 62, 12, 16, '#f08bb0'); R(g, cx - 64, 64, 8, 3, '#fff'); star(g, cx - 60, 72, 3, '#ffd35a');
      R(g, cx + 54, 62, 12, 16, '#5ab0e0'); R(g, cx + 56, 64, 8, 2, '#fff'); R(g, cx + 56, 68, 8, 1, '#fff'); R(g, cx + 56, 71, 6, 1, '#fff');
      // 현수막
      R(g, cx - 72, 20, 144, 22, '#c75a7a'); R(g, cx - 70, 21, 140, 20, '#f6e6ea'); R(g, cx - 70, 21, 140, 2, '#fff8fa');
      R(g, cx - 74, 18, 2, 34, '#8a6a5a'); R(g, cx + 72, 18, 2, 34, '#8a6a5a');
      const bal = (bx, by, c) => { circ(g, bx, by, 4, c); P(g, bx - 2, by - 2, '#fff'); R(g, bx, by + 4, 1, 6, '#e8e0d0'); };
      [['#e8434f', -82, 16], ['#5aa0e8', -88, 24], ['#b06ad8', -78, 28], ['#f3c23b', -86, 34], ['#e8434f', 84, 16], ['#5aa0e8', 90, 24], ['#f08bb0', 80, 28], ['#f3c23b', 88, 34]].forEach(([c, dx, dy]) => bal(cx + dx, dy, c));
      // 만국기
      const cols = ['#e8434f', '#f3c23b', '#5aa0e8', '#4bb36b', '#b06ad8', '#f08bb0'];
      for (let x = 6, i = 0; x < w - 8; x += 9, i++) { const sag = Math.round(Math.sin((x / w) * Math.PI * 3) * 2); P(g, x, 8 + sag, '#6e4438'); g.fillStyle = cols[i % cols.length]; for (let k = 0; k < 4; k++) g.fillRect(x + k, 9 + sag + k, 8 - k * 2, 1); }
    },
    booth(g, w, h, r, o) {
      const a1 = o.awn || '#3b6fd8', a2 = '#f4f0ea';
      g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(2, h - 4, w - 4, 4);
      R(g, 4, 14, 3, h - 16, '#7a5a3e'); R(g, w - 7, 14, 3, h - 16, '#7a5a3e'); R(g, 4, 14, 1, h - 16, '#9a7650'); R(g, w - 7, 14, 1, h - 16, '#9a7650');
      R(g, 8, 20, w - 16, 20, '#f4e9d6'); R(g, 8, 20, w - 16, 3, '#ddcfb4'); for (let x = 12; x < w - 10; x += 10) R(g, x, 26, 6, 1, '#e4d6bc');
      for (let x = 0; x < w; x += 8) { const c = (x / 8) % 2 ? a2 : a1; R(g, x, 2, 8, 15, c); R(g, x, 2, 8, 2, shade(c, 28)); R(g, x, 13, 8, 2, shade(c, -24)); }
      R(g, 0, 1, w, 1, shade(a1, -40));
      for (let x = 0; x < w; x += 8) { const c = (x / 8) % 2 ? a2 : a1; circ(g, x + 4, 17, 3, c); R(g, x + 1, 19, 6, 1, shade(c, -30)); }
      for (let x = 6; x < w - 4; x += 9) { P(g, x, 21, '#3a3030'); P(g, x, 22, pick(r, ['#fff2a0', '#ffd35a', '#ffb0c0'])); }
      R(g, 14, 25, w - 28, 11, '#fff8ea'); R(g, 14, 24, w - 28, 1, o.sc || '#c75a7a'); R(g, 14, 36, w - 28, 1, o.sc || '#c75a7a');
      const ct = o.counter || '#5b8fc9';
      R(g, 4, 41, w - 8, 3, '#e8dcc4'); R(g, 4, 41, w - 8, 1, '#fff8ea'); R(g, 4, 44, w - 8, h - 48, ct);
      for (let x = 4; x < w - 4; x += 8) R(g, x, 44, 1, h - 48, shade(ct, -20)); R(g, 4, 44, w - 8, 1, shade(ct, 30)); R(g, 4, h - 5, w - 8, 1, shade(ct, -30));
      for (let i = 0; i < 7; i++) { const bx = 8 + i * ((w - 20) / 7), c = pick(r, ['#f3c23b', '#e8434f', '#4bb36b', '#b06ad8', '#f08bb0', '#5ab0e0']); R(g, bx, 36, 7, 5, c); R(g, bx, 36, 7, 1, shade(c, 40)); R(g, bx + 6, 37, 1, 4, shade(c, -30)); }
      star(g, w / 2, 52, 3, '#ffd35a');
    },
    board(g, w, h) {
      R(g, 10, h - 16, 5, 16, '#6b4a32'); R(g, w - 15, h - 16, 5, 16, '#6b4a32');
      R(g, 0, 0, w, 4, '#6b4a32'); R(g, 2, 4, w - 4, h - 18, '#8a6442'); R(g, 5, 7, w - 10, h - 24, '#3f6a4a');
      R(g, 9, 10, 12, 15, '#f4f0ea'); for (let i = 0; i < 5; i++) R(g, 11, 13 + i * 2, 8, 1, '#9a9a9a');
      R(g, 25, 9, 22, 22, '#5a8ae0'); R(g, 26, 10, 20, 20, '#7aa6f0'); star(g, 36, 19, 6, '#ffd35a', '#f5e08a'); R(g, 28, 27, 16, 2, '#fff');
      R(g, 51, 9, 18, 22, '#e85a5a'); R(g, 53, 11, 14, 5, '#ffd35a'); R(g, 53, 19, 14, 1, '#fff'); R(g, 53, 22, 10, 1, '#fff'); R(g, 53, 25, 12, 1, '#fff');
      P(g, 15, 10, '#e8434f'); P(g, 36, 9, '#f3c23b'); P(g, 60, 9, '#4bb36b');
    },
    stage(g, w, h, r, o) {
      g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(2, h - 4, w - 2, 4);
      const tr = '#7a7a8e', trD = '#4a4a5c';
      R(g, 8, 8, w - 16, 26, '#2a1f4a'); // 스크린
      for (let y = 9; y < 33; y++) for (let x = 9; x < w - 9; x++) { const d = Math.hypot((x - w / 2) / 1.6, y - 20); if (d < 16) P(g, x, y, d < 6 ? '#8a6ad8' : d < 11 ? '#5a3ea0' : '#3e2c72'); }
      for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; for (let d = 3; d < 9; d++) P(g, w / 2 + Math.cos(an) * d * 1.5, 20 + Math.sin(an) * d, d > 6 ? '#e8d8ff' : '#b89aff'); } P(g, w / 2, 20, '#fff'); // 불꽃놀이 무늬(트로피와 혼동 방지)
      for (let i = 0; i < 14; i++) P(g, 12 + r() * (w - 24), 10 + r() * 22, pick(r, ['#c8b0ff', '#fff4c0', '#8fe3ff']));
      for (const px of [1, w - 7]) { R(g, px, 0, 6, 36, trD); R(g, px + 1, 0, 4, 36, tr); for (let y = 2; y < 34; y += 6) { P(g, px + 1, y, trD); P(g, px + 2, y + 1, trD); P(g, px + 3, y + 2, trD); P(g, px + 4, y + 3, trD); } }
      R(g, 0, 0, w, 8, trD); R(g, 1, 1, w - 2, 6, '#2a2236'); R(g, 1, 1, w - 2, 1, '#c9a24a'); R(g, 1, 6, w - 2, 1, '#8a6a2a');
      for (let x = 12; x < w - 10; x += 8) P(g, x, 8, pick(r, ['#fff4b0', '#ffd35a', '#f08bb0', '#8fe3ff']));
      R(g, 9, 24, 8, 10, '#22222c'); circ(g, 13, 28, 2, '#4a4a58'); R(g, w - 17, 24, 8, 10, '#22222c'); circ(g, w - 13, 28, 2, '#4a4a58');
      R(g, 0, 34, w, 26, '#a8764e'); for (let y = 36; y < 60; y += 5) R(g, 0, y, w, 1, '#8e6040'); for (let x = 10; x < w; x += 24) R(g, x, 34, 1, 26, '#966848');
      R(g, 0, 34, w, 2, '#c8966a'); R(g, 0, 58, w, h - 58, '#6e4630');
      const cols = ['#e8434f', '#f3c23b', '#5aa0e8', '#4bb36b'];
      for (let x = 0, i = 0; x < w; x += 8, i++) { g.fillStyle = cols[i % 4]; for (let k = 0; k < 4; k++) g.fillRect(x + k, 60 + k, 8 - k * 2, 1); }
      const cx = w / 2; R(g, cx - 8, 26, 16, 3, '#f4f0ea'); R(g, cx - 6, 29, 12, 14, '#e2dccc'); R(g, cx - 6, 29, 2, 14, '#fff'); R(g, cx + 4, 29, 2, 14, '#c8c0b0'); R(g, cx - 8, 42, 16, 3, '#cfc6b2');
      if (o.trophy) { R(g, cx - 4, 21, 8, 5, '#c8ccd4'); R(g, cx - 3, 21, 6, 1, '#eef0f4'); star(g, cx, 14, 7, '#f3c23b', '#fff0a0'); P(g, cx - 2, 12, '#fff'); }
    },
    lamp(g, w, h) {
      R(g, 7, 13, 2, h - 17, '#2e3044'); R(g, 7, 13, 1, h - 17, '#4a4e66'); R(g, 5, h - 6, 6, 2, '#2e3044'); R(g, 4, h - 4, 8, 3, '#22243a');
      R(g, 6, 20, 4, 2, '#2e3044'); R(g, 7, 0, 2, 2, '#2e3044'); R(g, 4, 2, 8, 2, '#2e3044'); R(g, 3, 4, 10, 1, '#4a4e66');
      R(g, 4, 5, 8, 7, '#fff0a8'); R(g, 5, 6, 3, 5, '#fffbe0'); R(g, 4, 5, 1, 7, '#2e3044'); R(g, 11, 5, 1, 7, '#2e3044'); R(g, 7, 5, 1, 7, '#e8c870');
      R(g, 3, 12, 10, 2, '#2e3044');
    },
    bench(g, w, h) { g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(2, h - 3, w - 4, 3); R(g, 2, 1, w - 4, 4, '#9a6a3e'); R(g, 2, 1, w - 4, 1, '#b8844e'); R(g, 2, 8, w - 4, 5, '#a8744a'); R(g, 2, 8, w - 4, 1, '#c08a56'); R(g, 4, 13, 3, h - 15, '#4a3a2e'); R(g, w - 7, 13, 3, h - 15, '#4a3a2e'); R(g, 4, 5, 2, 3, '#4a3a2e'); R(g, w - 6, 5, 2, 3, '#4a3a2e'); },
    planter(g, w, h, r) {
      R(g, 2, 10, w - 4, h - 12, '#a0604a'); R(g, 2, 10, w - 4, 2, '#c07a5e');
      for (let y = 13; y < h - 2; y += 3) { R(g, 2, y, w - 4, 1, '#84483a'); for (let x = 2 + ((y / 3) % 2) * 3; x < w - 2; x += 6) P(g, x, y + 1, '#84483a'); }
      R(g, 3, 3, w - 6, 8, '#3f6a2c'); circ(g, 8, 6, 3, '#4f7f36'); circ(g, w - 9, 6, 3, '#4f7f36'); circ(g, w / 2, 5, 3, '#5e8f3e');
      for (let i = 0; i < 14; i++) { const x = 4 + r() * (w - 9), y = 2 + r() * 7; const c = pick(r, ['#f08bb0', '#f3c23b', '#fff', '#e8434f', '#b06ad8']); P(g, x, y, c); P(g, x + 1, y, c); P(g, x, y + 1, shade(c, -30)); }
    },
    chalk(g, w, h) { R(g, 3, 4, 2, h - 4, '#6b4a32'); R(g, w - 5, 4, 2, h - 4, '#6b4a32'); R(g, 2, 2, w - 4, h - 10, '#6b4a32'); R(g, 4, 4, w - 8, h - 14, '#2e3b34'); star(g, w / 2, 11, 5, '#ffd35a'); R(g, 6, 18, w - 12, 1, '#e8e8e0'); R(g, 7, 20, w - 14, 1, '#e8e8e0'); },
    bush(g, w, h, r, o) { const L = LEAF[o.leaf || 'green']; for (let i = 0; i < 6; i++) P(g, 4 + r() * (w - 8), h - 4, shade(L[1], -25)); circ(g, w / 2, h - 10, 9, L[1]); circ(g, w / 2 - 6, h - 9, 7, L[1]); circ(g, w / 2 + 6, h - 9, 7, L[1]); circ(g, w / 2 - 1, h - 12, 7, L[0]); circ(g, w / 2 + 5, h - 11, 5, L[0]); circ(g, w / 2 - 3, h - 15, 3, L[2]); },
    balloons(g, w, h) { R(g, w / 2, 14, 1, h - 14, '#e8e0d0'); [['#e8434f', 4, 6], ['#5aa0e8', 11, 4], ['#f3c23b', 8, 11], ['#b06ad8', 3, 13]].forEach(([c, x, y]) => { circ(g, x + 1, y, 3, c); P(g, x, y - 2, '#fff'); }); R(g, w / 2 - 2, h - 3, 5, 3, '#8a6a4a'); },
    // 실내
    door(g, w, h, r, o) {
      const c = o.col || '#9a6a48';
      R(g, 0, 0, w, h, '#5a4234'); R(g, 1, 1, w - 2, h - 1, '#6e5040');
      R(g, 3, 3, w - 6, h - 3, c); R(g, 3, 3, w - 6, 1, shade(c, 25)); R(g, w / 2 - 1, 3, 2, h - 3, shade(c, -25));
      R(g, 6, 7, w / 2 - 9, 12, '#a9cfe6'); R(g, w / 2 + 3, 7, w / 2 - 9, 12, '#a9cfe6'); P(g, 7, 8, '#e6f4fb'); P(g, w / 2 + 4, 8, '#e6f4fb');
      R(g, w / 2 - 4, h / 2 + 4, 2, 3, '#e3c46a'); R(g, w / 2 + 2, h / 2 + 4, 2, 3, '#e3c46a');
      if (o.onair) { R(g, w / 2 - 9, 1, 18, 6, '#2a1a1a'); R(g, w / 2 - 8, 2, 16, 4, '#e8434f'); R(g, w / 2 - 8, 2, 16, 1, '#ff9a9a'); }
    },
    exitDoor(g, w, h) { R(g, 0, 0, w, h, '#5a4234'); R(g, 3, 2, w / 2 - 4, h - 2, '#fff0c8'); R(g, w / 2 + 1, 2, w / 2 - 4, h - 2, '#fff0c8'); R(g, 3, 2, w / 2 - 4, 3, '#ffe39a'); R(g, w / 2 + 1, 2, w / 2 - 4, 3, '#ffe39a'); R(g, w / 2 - 1, 0, 2, h, '#3e2e24'); R(g, 6, 8, 6, 10, '#9ac77a'); R(g, w - 14, 9, 8, 9, '#e0a040'); },
    windowWall(g, w, h, r) {
      R(g, 0, 0, w, h, '#e8e4dc'); R(g, 2, 2, w - 4, h - 6, '#8fc3e8'); R(g, 2, 2, w - 4, (h - 6) / 2, '#a8d2ee');
      for (let x = 2; x < w - 2; x += 1) { const t = 8 + Math.round(Math.sin(x * 0.4 + 1) * 3 + Math.sin(x * 0.13) * 2); R(g, x, h - 4 - t, 1, t, x % 7 < 3 ? '#e09040' : '#d06a30'); }
      R(g, w / 2 - 1, 2, 2, h - 6, '#e8e4dc'); R(g, 2, (h - 6) / 2, w - 4, 2, '#e8e4dc'); R(g, 0, h - 4, w, 4, '#cfc8bc'); P(g, 6, 5, '#fff'); P(g, 7, 6, '#fff');
    },
    lockers(g, w, h, r) { for (let x = 0; x < w; x += 12) { const c = '#5a7a9a'; R(g, x, 0, 12, h, '#3e566e'); R(g, x + 1, 1, 10, h - 2, c); R(g, x + 1, 1, 10, 1, '#7a9aba'); for (let y = 4; y < 10; y += 2) R(g, x + 3, y, 6, 1, '#3e566e'); R(g, x + 8, h / 2, 2, 4, '#c8ccd4'); R(g, x + 3, h - 8, 5, 3, '#e8e4dc'); } },
    schedule(g, w, h) {
      R(g, 0, 0, w, h, '#7a5a3a'); R(g, 2, 2, w - 4, h - 4, '#c49a6a'); for (let i = 0; i < 12; i++) P(g, 4 + (i * 13) % (w - 8), 4 + (i * 7) % (h - 8), '#a8804e');
      R(g, 8, 5, 30, h - 10, '#fffdf4'); R(g, 10, 7, 26, 4, '#e8434f'); for (let i = 0; i < 6; i++) { R(g, 10, 14 + i * 3, 4, 1, '#3b6fd8'); R(g, 16, 14 + i * 3, 18, 1, '#8a8a8a'); }
      R(g, 42, 6, 16, 12, '#ffe39a'); R(g, 44, 9, 12, 1, '#8a6a3a'); R(g, 44, 12, 9, 1, '#8a6a3a'); R(g, 43, 21, 15, 10, '#b8e0f8'); star(g, 50, 26, 3, '#f3c23b');
      P(g, 23, 5, '#e8434f'); P(g, 50, 6, '#4bb36b');
    },
    plant(g, w, h, r) { R(g, 3, h - 11, w - 6, 10, '#b0623e'); R(g, 2, h - 12, w - 4, 2, '#c87a50'); R(g, 4, h - 9, 2, 6, '#c87a50'); circ(g, w / 2, h - 18, 6, '#3f6a2c'); circ(g, w / 2 - 3, h - 22, 4, '#5e8f3e'); circ(g, w / 2 + 3, h - 24, 4, '#5e8f3e'); circ(g, w / 2, h - 27, 3, '#86b85a'); },
    extinguisher(g, w, h) { R(g, 1, 4, 6, h - 4, '#d8343e'); R(g, 1, 4, 2, h - 4, '#ff6a70'); R(g, 2, 0, 4, 4, '#2a2a2a'); R(g, 6, 2, 2, 6, '#2a2a2a'); R(g, 2, 8, 4, 3, '#f4f0ea'); },
    bins(g, w, h) { const b = (x, c) => { R(g, x, 4, 10, h - 4, c); R(g, x, 4, 10, 2, shade(c, 30)); R(g, x - 1, 2, 12, 3, shade(c, -20)); R(g, x + 3, 9, 4, 4, '#f4f0ea'); }; b(1, '#3b8fd8'); b(13, '#4bb36b'); },
    thread(g, w, h) { const c = '#2c3566', c2 = '#4a5aa8'; [[3, 9], [4, 8], [5, 8], [6, 9], [7, 10], [8, 10], [9, 9], [10, 8], [11, 8], [12, 7]].forEach(([x, y], i) => P(g, x, y, i % 3 ? c : c2)); P(g, 7, 11, c); },
    poster(g, w, h, r, o) { const c = o.col || pick(r, ['#f08bb0', '#5ab0e0', '#f3c23b', '#4bb36b']); R(g, 0, 0, w, h, shade(c, -30)); R(g, 1, 1, w - 2, h - 2, c); R(g, 3, 3, w - 6, 5, '#fff'); R(g, 3, 11, w - 6, 1, '#fff'); R(g, 3, 14, w - 8, 1, '#fff'); if (o.star) star(g, w / 2, h - 7, 3, '#ffd35a'); },
    // 전시실
    glassCase(g, w, h, r, o) {
      g.fillStyle = 'rgba(10,6,20,.35)'; g.fillRect(2, h - 4, w - 4, 4);
      R(g, 4, 30, w - 8, h - 34, '#3a2a3e'); R(g, 4, 30, w - 8, 2, '#c9a24a'); R(g, 4, h - 6, w - 8, 2, '#c9a24a'); R(g, 6, 34, w - 12, h - 42, '#4a3650');
      R(g, w / 2 - 3, 38, 6, 7, '#c9a24a'); R(g, w / 2 - 1, 40, 2, 3, '#2a1a1a');
      R(g, 8, 4, w - 16, 26, 'rgba(190,225,255,.30)'); R(g, 8, 4, w - 16, 1, '#e6f2ff'); R(g, 8, 4, 1, 26, '#e6f2ff'); R(g, w - 9, 4, 1, 26, '#bcd0e6'); R(g, 8, 29, w - 16, 1, '#bcd0e6');
      R(g, 9, 16, w - 18, 13, 'rgba(120,40,80,.55)');
      if (o.empty) { R(g, w / 2 - 7, 23, 14, 1, '#b89aa8'); R(g, w / 2 - 7, 27, 14, 1, '#b89aa8'); R(g, w / 2 - 7, 23, 1, 5, '#b89aa8'); R(g, w / 2 + 6, 23, 1, 5, '#b89aa8'); }
      else { R(g, w / 2 - 6, 22, 12, 6, '#7a5a3a'); star(g, w / 2, 14, 6, '#f3c23b', '#fff0a0'); }
      for (let i = 0; i < 10; i++) { P(g, 12 + i, 8 + i, 'rgba(255,255,255,.55)'); P(g, 15 + i, 8 + i, 'rgba(255,255,255,.35)'); }
    },
    displayCase(g, w, h, r, o) {
      R(g, 2, 20, w - 4, h - 22, '#3a2a3e'); R(g, 2, 20, w - 4, 2, '#c9a24a'); R(g, 4, 2, w - 8, 18, 'rgba(190,225,255,.25)'); R(g, 4, 2, w - 8, 1, '#e6f2ff'); R(g, 5, 12, w - 10, 8, 'rgba(60,30,60,.6)');
      if (o.kind === 'medal') { for (let i = 0; i < 3; i++) { const x = 10 + i * 12; R(g, x, 6, 2, 6, '#e8434f'); circ(g, x + 1, 14, 3, i === 1 ? '#c8ccd4' : '#e0b040'); } }
      else if (o.kind === 'book') { R(g, 10, 10, 26, 8, '#e8dcc0'); R(g, 22, 10, 2, 8, '#a88a60'); for (let i = 0; i < 3; i++) R(g, 12, 12 + i * 2, 8, 1, '#8a7a6a'); }
      else { for (let i = 0; i < 2; i++) { const x = 12 + i * 18; R(g, x, 10, 8, 6, '#e0b040'); R(g, x + 1, 10, 6, 1, '#fff0a0'); R(g, x + 3, 16, 2, 2, '#c09030'); R(g, x + 1, 18, 6, 2, '#5a3a2a'); P(g, x - 1, 11, '#e0b040'); P(g, x + 8, 11, '#e0b040'); } }
      for (let i = 0; i < 6; i++) P(g, 7 + i, 4 + i, 'rgba(255,255,255,.5)');
    },
    post(g, w, h) { R(g, 2, 2, 4, h - 4, '#c9a24a'); R(g, 2, 2, 1, h - 4, '#f0d080'); circ(g, 4, 2, 2, '#e0b85a'); R(g, 0, h - 3, 8, 3, '#8a6a2a'); },
    frame(g, w, h, r, o) { R(g, 0, 0, w, h, '#a8822e'); R(g, 1, 1, w - 2, h - 2, '#e0b85a'); R(g, 3, 3, w - 6, h - 6, o.col || '#c8b08a'); for (let i = 0; i < 6; i++) P(g, 5 + r() * (w - 10), 5 + r() * (h - 10), shade(o.col || '#c8b08a', -30)); if (o.people) { for (let i = 0; i < 4; i++) { const x = 6 + i * ((w - 12) / 4); circ(g, x + 2, h - 11, 2, '#6a5040'); R(g, x, h - 9, 5, 5, '#5a4a3a'); } } },
    infoStand(g, w, h) { R(g, w / 2 - 1, 10, 2, h - 12, '#3a2a2a'); R(g, w / 2 - 5, h - 3, 10, 3, '#2a1a1a'); R(g, 1, 1, w - 2, 11, '#c9a24a'); R(g, 2, 2, w - 4, 9, '#f4ecd8'); R(g, 4, 4, w - 8, 1, '#5a4a3a'); R(g, 4, 7, w - 10, 1, '#8a7a6a'); },
    spot(g, w, h) { R(g, 1, 0, w - 2, 2, '#2a2a36'); R(g, 0, 2, w, 4, '#3a3a48'); R(g, 2, 5, w - 4, 1, '#fff8c0'); },
    // 학생회실
    whiteboard(g, w, h) {
      R(g, 0, 0, w, h, '#a8acb6'); R(g, 2, 2, w - 4, h - 7, '#f8f8f4'); R(g, 0, h - 5, w, 3, '#8a8e98'); R(g, 10, h - 4, 6, 2, '#3b6fd8'); R(g, 18, h - 4, 6, 2, '#e8434f');
      R(g, 6, 5, 30, 2, '#3b6fd8'); for (let i = 0; i < 5; i++) { R(g, 6, 10 + i * 4, 4, 1, '#3b6fd8'); R(g, 12, 10 + i * 4, 22 + (i * 7) % 12, 1, '#555'); }
      R(g, 48, 5, 40, 24, '#fff6c8'); R(g, 50, 8, 26, 1, '#8a6a3a'); R(g, 50, 12, 32, 1, '#8a6a3a'); R(g, 50, 16, 20, 1, '#8a6a3a'); R(g, 50, 22, 34, 1, '#e8434f'); R(g, 50, 25, 24, 1, '#888');
      circ(g, 47, 5, 1, '#e8434f'); circ(g, 87, 5, 1, '#3b6fd8');
    },
    windowIn(g, w, h) { R(g, 0, 0, w, h, '#e8e4dc'); R(g, 4, 3, w - 8, h - 8, '#9ccbea'); R(g, 4, 3, w - 8, 8, '#b8dcf2'); R(g, w / 2 - 1, 3, 2, h - 8, '#e8e4dc'); R(g, 0, 0, 8, h - 2, '#d86a6a'); R(g, w - 8, 0, 8, h - 2, '#d86a6a'); R(g, 2, 0, 1, h - 2, '#b04a4a'); R(g, w - 4, 0, 1, h - 2, '#b04a4a'); R(g, 0, h - 4, w, 4, '#cfc8bc'); for (let x = 9; x < w - 9; x += 3) R(g, x, h - 10 - (x % 5), 2, 4 + (x % 5), '#e09040'); },
    flag(g, w, h) { R(g, 2, 0, 2, h, '#8a6a4a'); R(g, 4, 2, w - 5, 16, '#2c3566'); R(g, 4, 2, w - 5, 2, '#4a5aa8'); star(g, 10, 10, 4, '#f3c23b'); R(g, 0, h - 3, 6, 3, '#5a4a3a'); },
    table(g, w, h, r, o) {
      g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(3, h - 4, w - 6, 4);
      const c = o.col || '#8a5a3a'; R(g, 0, 0, w, h - 10, c); R(g, 0, 0, w, 2, shade(c, 25)); R(g, 0, h - 12, w, 3, shade(c, -30)); R(g, 3, h - 10, 4, 8, shade(c, -40)); R(g, w - 7, h - 10, 4, 8, shade(c, -40));
      if (o.papers) for (let i = 0; i < o.papers; i++) { const x = 6 + r() * (w - 22), y = 3 + r() * (h - 24); R(g, x, y, 10, 8, '#fbf8ee'); R(g, x + 2, y + 2, 6, 1, '#9a9a9a'); R(g, x + 2, y + 4, 5, 1, '#9a9a9a'); }
    },
    chair(g, w, h, r, o) { const c = o.col || '#6a4a34'; if (o.back) { R(g, 2, 0, w - 4, 10, c); R(g, 2, 0, w - 4, 2, shade(c, 25)); } R(g, 1, 9, w - 2, 5, shade(c, 15)); R(g, 2, 14, 2, h - 14, shade(c, -30)); R(g, w - 4, 14, 2, h - 14, shade(c, -30)); },
    desk(g, w, h, r, o) {
      g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(2, h - 3, w - 4, 3);
      R(g, 0, 8, w, h - 16, '#7a5236'); R(g, 0, 8, w, 2, '#9a6a46'); R(g, 0, h - 10, w, 2, '#5a3a26'); R(g, 2, h - 8, w - 4, 6, '#6a4630'); R(g, w - 18, h - 7, 6, 1, '#c9a24a');
      if (o.clip) { R(g, 8, 2, 16, 16, '#c9a46a'); R(g, 10, 4, 12, 12, '#fbf8ee'); R(g, 13, 1, 6, 3, '#8a8e98'); for (let i = 0; i < 4; i++) R(g, 11, 7 + i * 2, 9, 1, '#7a7a7a'); R(g, 28, 8, 8, 1, '#3b6fd8'); }
      if (o.book) { R(g, 8, 3, 22, 12, '#f4ecd8'); R(g, 18, 3, 2, 12, '#c8b898'); for (let i = 0; i < 4; i++) { R(g, 10, 5 + i * 2, 6, 1, '#7a7a7a'); R(g, 21, 5 + i * 2, 6, 1, '#7a7a7a'); } R(g, 32, 6, 1, 8, '#2c3566'); }
      if (o.lamp) { R(g, w - 14, 0, 2, 10, '#3a3a48'); R(g, w - 18, 0, 10, 4, '#3a7a4a'); }
      if (o.ledger) { R(g, 10, 3, 24, 12, '#6e2230'); R(g, 12, 4, 20, 10, '#f4ecd8'); R(g, 21, 4, 2, 10, '#c8b898'); R(g, 40, 6, 6, 6, '#c9a24a'); R(g, 42, 3, 2, 3, '#3a3a3a'); }
    },
    keyBox(g, w, h) { R(g, 0, 0, w, h, '#5a5a66'); R(g, 1, 1, w - 2, h - 2, '#76767f'); for (let i = 0; i < 6; i++) { const x = 4 + (i % 3) * 6, y = 5 + Math.floor(i / 3) * 10; P(g, x + 1, y, '#2a2a2a'); R(g, x, y + 1, 3, 3, i === 4 ? '#e0b040' : '#c8ccd4'); R(g, x + 1, y + 4, 1, 3, i === 4 ? '#e0b040' : '#c8ccd4'); } },
    cabinet(g, w, h) { R(g, 0, 0, w, h, '#8a8e98'); for (let i = 0; i < 3; i++) { const y = 2 + i * ((h - 4) / 3); R(g, 2, y, w - 4, (h - 4) / 3 - 2, '#a8acb6'); R(g, w / 2 - 4, y + 4, 8, 2, '#5a5e68'); R(g, w / 2 - 3, y + 8, 6, 3, '#fff'); } },
    sofa(g, w, h, r, o) { const c = o.col || '#3e7a7a'; g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(2, h - 3, w - 4, 3); R(g, 0, 0, w, 12, shade(c, -15)); R(g, 0, 10, w, h - 14, c); R(g, 0, 0, 6, h - 4, shade(c, -25)); R(g, w - 6, 0, 6, h - 4, shade(c, -25)); R(g, w / 2, 12, 1, h - 18, shade(c, -30)); R(g, 6, 12, w - 12, 2, shade(c, 25)); },
    trophyShelf(g, w, h) { R(g, 0, 0, w, h, '#6a4630'); R(g, 2, 2, w - 4, h - 4, '#4a3020'); R(g, 2, h / 2, w - 4, 2, '#8a5a3a'); for (let i = 0; i < 3; i++) { const x = 6 + i * 14; R(g, x, h / 2 - 9, 6, 5, '#e0b040'); R(g, x + 2, h / 2 - 4, 2, 2, '#c09030'); R(g, x + 1, h / 2 - 2, 4, 2, '#5a3a2a'); R(g, x, h - 13, 8, 9, pick(rng(i), ['#c75a5a', '#5a8ac7', '#5ac78a'])); } },
    // 미술실
    easel(g, w, h, r, o) { R(g, 6, 6, 2, h - 6, '#a07a52'); R(g, w - 8, 6, 2, h - 6, '#a07a52'); R(g, w / 2 - 1, 2, 2, h - 8, '#8a6442'); R(g, 3, 4, w - 6, 26, '#f8f4ea'); const cols = o.cols || ['#5aa0e8', '#f3c23b', '#e8434f']; R(g, 5, 6, w - 10, 10, cols[0]); circ(g, w / 2 + 3, 18, 5, cols[1]); R(g, 5, 22, w - 10, 6, cols[2]); R(g, 3, 30, w - 6, 3, '#8a6442'); },
    workTable(g, w, h, r, o) {
      g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(3, h - 4, w - 6, 4);
      R(g, 0, 0, w, h - 12, '#c8a27a'); R(g, 0, 0, w, 2, '#dcb890'); R(g, 0, h - 14, w, 3, '#9a7650'); R(g, 4, h - 12, 4, 10, '#7a5a3a'); R(g, w - 8, h - 12, 4, 10, '#7a5a3a');
      for (let i = 0; i < 10; i++) { const c = pick(r, ['#e8434f', '#3b6fd8', '#f3c23b', '#4bb36b']); P(g, 4 + r() * (w - 8), 4 + r() * (h - 22), c); }
      R(g, 10, 6, 28, 16, '#2c3566'); R(g, 10, 6, 28, 2, '#4a5aa8'); for (let i = 0; i < 4; i++) R(g, 14 + i * 6, 8, 1, 13, '#1e254a'); R(g, 36, 18, 6, 4, '#2c3566');
      R(g, 50, 10, 12, 4, '#c8ccd4'); R(g, 50, 10, 12, 1, '#eef0f4'); R(g, 62, 11, 3, 2, '#5a5a66'); R(g, 68, 8, 8, 8, '#a8acb6'); R(g, 69, 9, 6, 2, '#e0e4ea'); P(g, 66, 16, '#d8dce4'); P(g, 70, 18, '#d8dce4');
      R(g, 84, 6, 2, 14, '#8a6442'); R(g, 84, 4, 2, 3, '#2a2a2a'); R(g, 90, 6, 2, 12, '#8a6442'); R(g, 90, 4, 2, 3, '#e8434f'); R(g, 96, 10, 8, 8, '#f4f0ea'); R(g, 97, 11, 6, 3, '#3b6fd8');
    },
    fabricShelf(g, w, h) {
      R(g, 0, 0, w, h, '#7a5a3e'); R(g, 2, 2, w - 4, h - 4, '#5a3e2a'); R(g, 2, h / 2 - 1, w - 4, 2, '#8a6a4a');
      const roll = (x, y, len, c) => { R(g, x, y, len, 8, c); R(g, x, y, len, 2, shade(c, 30)); R(g, x, y + 6, len, 2, shade(c, -30)); circ(g, x + len, y + 4, 3, shade(c, 15)); P(g, x + len, y + 4, shade(c, -40)); };
      roll(4, 6, 22, '#c75a5a'); roll(30, 6, 26, '#e8c547'); roll(4, h / 2 + 4, 12, '#2c3566'); roll(22, h / 2 + 4, 30, '#4bb36b');
      R(g, 17, h / 2 + 9, 3, 1, '#1e254a');
    },
    artCabinet(g, w, h, r, o) {
      g.fillStyle = 'rgba(20,12,30,.25)'; g.fillRect(2, h - 3, w - 4, 3);
      R(g, 0, 0, w, h - 2, '#6e4c34'); R(g, 0, 0, w, 3, '#8a6446');
      if (o.open) {
        R(g, 3, 4, w - 6, h - 9, '#3a2618'); R(g, 3, h / 2, w - 6, 2, '#6e4c34');
        R(g, w / 2 - 12, h / 2 - 4, 24, 4, '#2c3566'); R(g, w / 2 - 6, h / 2 - 9, 12, 6, '#c8ccd4'); star(g, w / 2, h / 2 - 17, 7, '#f3c23b', '#fff0a0');
        R(g, 6, h / 2 + 6, 10, 10, '#a8acb6'); R(g, w - 18, h / 2 + 8, 12, 8, '#c75a5a');
      } else {
        R(g, 3, 4, w / 2 - 4, h - 9, '#8a6446'); R(g, w / 2 + 1, 4, w / 2 - 4, h - 9, '#8a6446'); R(g, 5, 6, w / 2 - 8, h - 13, '#7a5a3e'); R(g, w / 2 + 3, 6, w / 2 - 8, h - 13, '#7a5a3e');
        R(g, w / 2 - 3, h / 2 - 2, 6, 7, '#c9a24a'); R(g, w / 2 - 2, h / 2 - 5, 4, 3, '#a8acb6'); P(g, w / 2, h / 2 + 2, '#2a1a1a');
        R(g, w / 2 - 1, h - 16, 2, 9, '#2c3566'); P(g, w / 2 + 1, h - 9, '#4a5aa8');
      }
    },
    sink(g, w, h) { R(g, 0, 8, w, h - 8, '#8a8e98'); R(g, 2, 10, w - 4, 10, '#c8ccd4'); R(g, 4, 12, w - 8, 6, '#9aa0aa'); R(g, w / 2 - 1, 0, 2, 10, '#a8acb6'); R(g, w / 2 - 4, 0, 8, 2, '#a8acb6'); for (let i = 0; i < 4; i++) P(g, 6 + i * 9, 14, pick(rng(i + 3), ['#e8434f', '#3b6fd8', '#f3c23b'])); },
    statue(g, w, h) { R(g, 3, h - 16, w - 6, 16, '#8a7a6a'); R(g, 2, h - 18, w - 4, 3, '#a89a8a'); circ(g, w / 2, 9, 7, '#eeeae2'); R(g, w / 2 - 7, 15, 14, 9, '#e2ded6'); P(g, w / 2 - 3, 8, '#b8b2a8'); P(g, w / 2 + 2, 8, '#b8b2a8'); R(g, w / 2 + 3, 3, 3, 10, '#d6d2ca'); },
    paints(g, w, h, r) { for (let i = 0; i < 4; i++) { const c = ['#e8434f', '#3b6fd8', '#f3c23b', '#4bb36b'][i]; const x = 1 + i * 8; R(g, x, 6, 6, 8, '#d8dce4'); R(g, x, 4, 6, 3, c); R(g, x + 1, 9, 4, 3, c); } },
    // 도서관
    bookshelf(g, w, h, r) {
      R(g, 0, 0, w, h, '#4a2e1e'); R(g, 0, 0, w, 3, '#6a4630');
      const rows = 4, rh = (h - 4) / rows;
      for (let i = 0; i < rows; i++) {
        const y = 3 + i * rh; R(g, 2, y, w - 4, rh - 2, '#2e1c12'); R(g, 0, y + rh - 2, w, 2, '#6a4630');
        let x = 3; while (x < w - 5) { const bw = 2 + ((r() * 3) | 0), bh = rh - 4 - ((r() * 3) | 0); const c = pick(r, ['#8e2e22', '#2c5a8a', '#3e7a4a', '#c9a24a', '#6a3a7a', '#a8603a', '#d8c8a8', '#2c3566']); R(g, x, y + rh - 2 - bh, bw, bh, c); R(g, x, y + rh - 2 - bh, 1, bh, shade(c, 30)); if (bh > 6) P(g, x + (bw > 2 ? 1 : 0), y + rh - bh + 1, '#f0d890'); x += bw + (r() < 0.1 ? 3 : 0); }
      }
    },
    archive(g, w, h, r) {
      PR.bookshelf(g, w, h, rng(77)); g.fillStyle = 'rgba(200,225,255,.18)'; g.fillRect(2, 3, w - 4, h - 6);
      R(g, w / 2 - 1, 3, 2, h - 6, '#6a4630'); for (let i = 0; i < 8; i++) P(g, 5 + i, 6 + i, 'rgba(255,255,255,.5)');
      R(g, 6, h - 15, 16, 11, '#d8c8a0'); R(g, 6, h - 15, 16, 2, '#b8a880'); R(g, 10, h - 11, 8, 3, '#8a2e22');
    },
    photoWall(g, w, h, r) {
      R(g, 0, 0, w, h, '#5a3a28');
      const ph = (x, y, pw, ph2, people) => { R(g, x, y, pw, ph2, '#e0b85a'); R(g, x + 1, y + 1, pw - 2, ph2 - 2, '#c8a878'); R(g, x + 2, y + 2, pw - 4, ph2 - 4, '#a88a60'); for (let i = 0; i < people; i++) { const px = x + 4 + i * ((pw - 8) / people); circ(g, px + 1, y + ph2 - 9, 1, '#5a4030'); R(g, px, y + ph2 - 7, 3, 4, '#4a3a2a'); } };
      ph(3, 3, 22, 16, 4); ph(28, 2, 16, 14, 2); ph(47, 4, 14, 12, 2); ph(10, 21, 18, 13, 3); ph(32, 19, 26, 15, 5);
      star(g, 44, 26, 2, '#f3c23b');
    },
    readTable(g, w, h, r) {
      g.fillStyle = 'rgba(20,12,30,.28)'; g.fillRect(3, h - 4, w - 6, 4);
      R(g, 0, 6, w, h - 16, '#7a4a2e'); R(g, 0, 6, w, 2, '#9a6a46'); R(g, 0, h - 12, w, 3, '#5a3420'); R(g, 4, h - 10, 4, 8, '#4a2a18'); R(g, w - 8, h - 10, 4, 8, '#4a2a18');
      R(g, w / 2 - 1, 0, 2, 10, '#c9a24a'); R(g, w / 2 - 8, 0, 16, 5, '#2e6a44'); R(g, w / 2 - 8, 0, 16, 1, '#4e9a6a'); R(g, w / 2 - 5, 10, 10, 2, '#c9a24a');
      R(g, 8, 12, 14, 9, '#f4ecd8'); R(g, 14, 12, 2, 9, '#c8b898'); R(g, w - 24, 13, 12, 8, '#8e2e22'); R(g, w - 22, 12, 12, 8, '#2c5a8a');
    },
    cart(g, w, h) { R(g, 2, 4, w - 4, h - 10, '#7a5236'); R(g, 2, 4, w - 4, 2, '#9a6a46'); for (let i = 0; i < 6; i++) R(g, 4 + i * 4, 6, 3, 8, ['#8e2e22', '#2c5a8a', '#3e7a4a', '#c9a24a', '#6a3a7a', '#a8603a'][i]); circ(g, 5, h - 3, 2, '#2a2a2a'); circ(g, w - 6, h - 3, 2, '#2a2a2a'); },
    globe(g, w, h) { R(g, w / 2 - 1, 16, 2, h - 18, '#8a6442'); R(g, 2, h - 3, w - 4, 3, '#6a4630'); circ(g, w / 2, 9, 7, '#3b6fd8'); R(g, w / 2 - 4, 6, 4, 3, '#4bb36b'); R(g, w / 2 + 1, 10, 4, 3, '#4bb36b'); P(g, w / 2 - 3, 4, '#a8d2ee'); },
    archWindow(g, w, h) { R(g, 0, 6, w, h - 6, '#4a2e1e'); circ(g, w / 2, 9, w / 2 - 1, '#4a2e1e'); R(g, 3, 9, w - 6, h - 12, '#f0c88a'); circ(g, w / 2, 10, w / 2 - 4, '#f0c88a'); R(g, 3, 9, w - 6, 6, '#f8dca8'); R(g, w / 2 - 1, 4, 2, h - 6, '#4a2e1e'); R(g, 3, h / 2, w - 6, 2, '#4a2e1e'); for (let x = 4; x < w - 4; x++) R(g, x, h - 6 - (x % 4), 1, 3 + (x % 4), '#c86a30'); },
    trophyPedestalNote(g, w, h) { },
  };

  const NO_OUTLINE = new Set(['thread']);
  function prop(name, w, h, opt = {}, seed = 1) {
    const key = propKey(name, opt);
    if (key && IMG['prop:' + key]) { // v4: 실제 PNG 소품 (칸 크기 그대로, 외곽선 포함)
      const { c, g } = mk(w, h); g.drawImage(IMG['prop:' + key], 0, 0, w, h); c.pad = 0; c.src = key; use('prop:' + key); return c;
    }
    const { c, g } = mk(w, h); const r = rng(seed * 9973 + w * 31 + h);
    (PR[name] || (() => R(g, 0, 0, w, h, '#f0f')))(g, w, h, r, opt);
    if (NO_OUTLINE.has(name)) { c.pad = 0; return c; }
    // 1px 여백을 두고 외곽선 → 호출 측은 pad 만큼 왼쪽·위로 당겨 그린다(좌표·충돌 데이터는 그대로)
    const o = mk(w + 2, h + 2); o.g.drawImage(c, 1, 1); outline(o.c, '#2a1e2c'); o.c.pad = 1;
    return o.c;
  }

  /* ---------------- 캐릭터 (치비 28×42 — 주인공 A 저해상도 27×41 비율·팔레트에 맞춤) ----------------
     A 측정값: 머리 0~21행(전체의 약 절반), 외곽선 거의 검정, 재킷 #243048, 피부 #f0ccb4 */
  const SKIN = '#f2cdb2', SKIN_S = '#dca88e', INK = '#1a1012', OUTLINE = '#120a10';
  const NAVY = '#26324c', NAVY_L = '#36425e', NAVY_D = '#151c30', SHIRT = '#f2f0ea', SHIRT_S = '#c8c8d0';
  const PANTS = '#30303c', PANTS_D = '#22222c', SKIRT = '#262c48';
  const SHOE = { loafer: ['#4a3028', '#6a4a3a'], sneaker: ['#e8e6e0', '#b8b6b0'], dark: ['#2a2a34', '#4a4a56'] };
  function chibi(p, dir, frame) {
    if (dir === 2) return mirror(chibi(p, 1, frame));
    const { c, g } = mk(28, 42);
    const hair = p.hair, hD = shade(hair, -30), hL = shade(hair, 34);
    const casual = p.casual; // 'hoodie' | 'sweater' | undefined(교복)
    const top = p.top || NAVY, tL = shade(top, 18), tD = shade(top, -22);
    const long = p.style === 'long', pony = p.style === 'pony', bob = p.style === 'bob';
    const shoe = SHOE[p.shoes || 'loafer'];
    const legA = frame === 1 ? -1 : 0, legB = frame === 2 ? -1 : 0, sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    const eye = p.eye || '#4a2c24';
    // ── 뒤로 늘어지는 머리(몸 뒤)
    if (dir === 0 && long) { R(g, 4, 12, 20, 20, hD); for (let x = 5; x < 23; x += 3) P(g, x, 31, hD); }
    if (dir === 1 && long) { R(g, 14, 10, 9, 21, hD); }
    if (dir === 0 && bob) { R(g, 4, 12, 20, 9, hD); }
    // ── 다리·하의
    const sock = p.socks === 'black' ? '#22202a' : '#f2f0ea';
    if (dir === 1) {
      if (p.skirt) {
        R(g, 9 + sw, 34 + legA, 3, 4, SKIN); R(g, 14 - sw, 34 + legB, 3, 4, SKIN_S);
        R(g, 9 + sw, p.socks === 'black' ? 34 + legA : 36 + legA, 3, p.socks === 'black' ? 4 : 2, sock); R(g, 14 - sw, p.socks === 'black' ? 34 + legB : 36 + legB, 3, p.socks === 'black' ? 4 : 2, shade(sock, -20));
        R(g, 8 + sw, 38 + legA, 5, 2, shoe[0]); R(g, 13 - sw, 38 + legB, 5, 2, shade(shoe[0], -15));
      } else {
        R(g, 10 + sw, 32, 4, 6 + legA, PANTS); R(g, 14 - sw, 32, 4, 6 + legB, PANTS_D);
        R(g, 9 + sw, 38 + legA, 6, 2, shoe[0]); P(g, 10 + sw, 38 + legA, shoe[1]); R(g, 13 - sw, 38 + legB, 6, 2, shade(shoe[0], -15));
      }
    } else {
      if (p.skirt) {
        const lx = 10, rx = 15;
        R(g, lx, 35 + legA, 3, 4, SKIN); R(g, rx, 35 + legB, 3, 4, SKIN);
        if (p.socks === 'black') { R(g, lx, 35 + legA, 3, 4, sock); R(g, rx, 35 + legB, 3, 4, sock); }
        else { R(g, lx, 37 + legA, 3, 2, sock); R(g, rx, 37 + legB, 3, 2, sock); }
        R(g, lx - 1, 39 + legA, 4, 2, shoe[0]); R(g, rx, 39 + legB, 4, 2, shoe[0]); P(g, lx - 1, 39 + legA, shoe[1]); P(g, rx + 3, 39 + legB, shoe[1]);
      } else {
        R(g, 9, 32, 10, 2, PANTS); R(g, 9, 34, 4, 5 + legA, PANTS); R(g, 15, 34, 4, 5 + legB, PANTS); R(g, 12, 34, 1, 4, PANTS_D); R(g, 15, 34, 1, 4, PANTS_D);
        R(g, 8, 39 + legA, 5, 2, shoe[0]); R(g, 15, 39 + legB, 5, 2, shoe[0]); P(g, 8, 39 + legA, shoe[1]); P(g, 19, 39 + legB, shoe[1]);
      }
    }
    // ── 몸통
    if (dir === 1) {
      if (p.skirt) { R(g, 8, 30, 11, 5, SKIRT); for (let x = 9; x < 19; x += 2) R(g, x, 31, 1, 4, shade(SKIRT, -16)); }
      R(g, 9, 21, 10, 11, top); R(g, 9, 21, 10, 1, tL); R(g, 16, 22, 3, 9, tD);
      if (!casual) { R(g, 8, 22, 2, 3, SHIRT); P(g, 8, 23, p.ribbon ? (p.tie || '#c8323c') : (p.tie || '#c8323c')); }
      if (p.apron) { R(g, 8, 24, 3, 9, p.apron); }
      if (p.strap) R(g, 15, 21, 1, 7, '#5a3a2a');
      R(g, 12 - sw, 22, 4, 8, tD); R(g, 12 - sw, 22, 1, 8, top); R(g, 12 - sw, 30, 4, 2, SKIN);
      if (p.track) R(g, 14 - sw, 22, 1, 8, '#e8e6e0');
      if (p.armband) R(g, 12 - sw, 24, 4, 2, p.armband);
    } else {
      if (p.skirt) { R(g, 7, 30, 14, 5, SKIRT); for (let x = 8; x < 21; x += 2) R(g, x, 31, 1, 4, shade(SKIRT, -16)); R(g, 7, 34, 14, 1, shade(SKIRT, -24)); }
      R(g, 7, 21, 14, 11, top); R(g, 7, 21, 14, 1, tL); R(g, 18, 22, 3, 10, tD);
      if (dir === 0) {
        if (casual === 'hoodie') { R(g, 9, 21, 10, 2, tL); R(g, 12, 23, 1, 3, SHIRT); R(g, 15, 23, 1, 3, SHIRT); R(g, 9, 27, 10, 3, tD); }
        else if (casual === 'sweater') { R(g, 11, 21, 6, 1, tD); R(g, 7, 30, 14, 2, tD); for (let x = 8; x < 21; x += 2) P(g, x, 31, tL); }
        else {
          R(g, 11, 21, 6, 4, SHIRT); R(g, 12, 25, 4, 1, SHIRT); P(g, 11, 22, SHIRT_S); P(g, 16, 22, SHIRT_S);
          R(g, 10, 21, 1, 6, tD); R(g, 17, 21, 1, 6, tD); P(g, 11, 25, tD); P(g, 16, 25, tD); // 라펠
          if (p.track) { R(g, 13, 21, 2, 11, SHIRT_S); R(g, 13, 22, 2, 4, p.tie || '#c8323c'); }
          else if (p.ribbon) { const rc = p.tie || '#c8323c'; R(g, 10, 22, 3, 2, rc); R(g, 15, 22, 3, 2, rc); R(g, 13, 22, 2, 2, shade(rc, -25)); P(g, 12, 24, rc); P(g, 15, 24, rc); }
          else { const tc = p.tie || '#c8323c'; R(g, 13, 22, 2, 6, tc); R(g, 13, 22, 2, 1, shade(tc, -25)); P(g, 13, 23, shade(tc, 30)); }
          P(g, 14, 29, '#c9a24a'); if (!p.apron) P(g, 18, 24, '#d8b048'); // 단추·교표
        }
        if (p.apron) { const a = p.apron; R(g, 9, 24, 10, 10, a); R(g, 10, 23, 8, 1, a); R(g, 9, 24, 10, 1, shade(a, 20)); R(g, 9, 33, 10, 1, shade(a, -25)); R(g, 10, 21, 1, 3, shade(a, -15)); R(g, 17, 21, 1, 3, shade(a, -15)); if (p.paint) { P(g, 11, 27, '#e8434f'); P(g, 16, 26, '#3b6fd8'); P(g, 13, 30, '#4bb36b'); P(g, 15, 31, '#e8a03a'); } }
        if (p.strap) { R(g, 9, 21, 1, 7, '#5a3a2a'); R(g, 18, 21, 1, 7, '#5a3a2a'); }
      } else {
        R(g, 13, 22, 1, 9, tD);
        if (p.strap) { R(g, 9, 22, 10, 8, '#3a3644'); R(g, 9, 22, 10, 1, '#55505f'); R(g, 11, 25, 6, 2, '#2a2632'); }
      }
      // 팔 (걷기 시 앞뒤로 흔듦)
      R(g, 5, 22 + sw, 2, 8, dir === 3 ? tD : top); R(g, 21, 22 - sw, 2, 8, tD); R(g, 5, 22 + sw, 1, 8, tL);
      R(g, 5, 30 + sw, 2, 2, SKIN); R(g, 21, 30 - sw, 2, 2, SKIN_S);
      if (p.track) { R(g, 5, 23 + sw, 1, 6, '#e8e6e0'); R(g, 22, 23 - sw, 1, 6, '#e8e6e0'); }
      if (p.armband) { if (dir === 0) R(g, 21, 24 - sw, 2, 3, p.armband); else R(g, 5, 24 + sw, 2, 3, p.armband); }
    }
    // ── 머리
    const fringe = (y0, xs) => xs.forEach(([x, h]) => R(g, x, y0, 1, h, hair));
    if (dir === 3) {
      circ(g, 14, 10, 10, hair); R(g, 3, 7, 22, 12, hair); R(g, 4, 18, 20, 3, hair);
      R(g, 7, 3, 9, 2, hL); R(g, 6, 5, 4, 1, hL); for (let x = 7; x < 22; x += 4) R(g, x, 8, 1, 10, hD);
      R(g, 6, 20, 16, 1, hD);
      if (long) { R(g, 4, 18, 20, 13, hair); for (let x = 6; x < 23; x += 3) R(g, x, 19, 1, 11, hD); R(g, 5, 30, 18, 1, hD); }
      if (bob) { R(g, 4, 18, 20, 3, hair); }
      if (pony) { R(g, 11, 17, 6, 12, hair); R(g, 13, 18, 1, 10, hD); R(g, 11, 15, 6, 3, p.scrunchie || '#e8434f'); }
      if (p.band) R(g, 4, 6, 20, 1, p.band);
      if (p.beret) { R(g, 3, 0, 21, 6, p.beret); R(g, 3, 5, 21, 1, shade(p.beret, -30)); R(g, 6, 1, 8, 1, shade(p.beret, 25)); }
      if (p.phones) { R(g, 5, 1, 18, 2, '#3a3a46'); R(g, 2, 9, 3, 6, '#2a2a34'); R(g, 23, 9, 3, 6, '#2a2a34'); }
    } else if (dir === 1) {
      circ(g, 15, 9, 9, hair); R(g, 4, 5, 4, 6, hair); // 둥근 머리 윤곽
      R(g, 5, 10, 9, 11, SKIN); R(g, 6, 20, 10, 1, SKIN); R(g, 7, 21, 6, 1, SKIN_S); R(g, 4, 13, 1, 4, SKIN); // 옆얼굴 R(g, 3, 7, 3, 4, hair); R(g, 13, 7, 11, 13, hair); R(g, 22, 5, 3, 12, hair); R(g, 8, 1, 10, 1, hair);
      R(g, 8, 2, 8, 2, hL); R(g, 6, 5, 3, 1, hL); for (let y = 9; y < 19; y += 3) R(g, 17, y, 5, 1, hD); R(g, 13, 19, 8, 1, hD);
      R(g, 5, 10, 6, 2, hair); P(g, 5, 12, hair); P(g, 8, 12, hair);
      R(g, 14, 13, 3, 4, SKIN); P(g, 15, 14, SKIN_S); // 귀
      if (long) { R(g, 14, 17, 9, 13, hair); for (let y = 19; y < 30; y += 3) R(g, 16, y, 6, 1, hD); }
      if (bob) { R(g, 13, 17, 9, 4, hair); }
      if (pony) { R(g, 22, 6, 4, 14, hair); R(g, 23, 8, 1, 10, hD); R(g, 20, 5, 3, 3, p.scrunchie || '#e8434f'); }
      // 눈(옆)
      R(g, 6, 13, 3, 1, INK); R(g, 6, 14, 1, 2, INK); P(g, 7, 14, '#fff'); P(g, 8, 14, eye); R(g, 7, 15, 2, 1, eye); R(g, 6, 16, 3, 1, shade(eye, 35));
      P(g, 6, 18, '#f0a8a0'); P(g, 5, 19, '#a85050');
      if (p.glasses) { R(g, 5, 12, 5, 1, '#3a3a44'); R(g, 5, 17, 5, 1, '#3a3a44'); R(g, 9, 12, 1, 6, '#3a3a44'); R(g, 10, 14, 4, 1, '#3a3a44'); }
      if (p.band) { R(g, 6, 5, 14, 1, p.band); P(g, 5, 6, p.band); }
      if (p.beret) { R(g, 4, 0, 19, 6, p.beret); R(g, 4, 5, 19, 1, shade(p.beret, -30)); R(g, 7, 1, 7, 1, shade(p.beret, 25)); R(g, 13, -1, 2, 1, p.beret); }
      if (p.phones) { R(g, 8, 1, 12, 2, '#3a3a46'); R(g, 13, 10, 5, 6, '#2a2a34'); R(g, 14, 11, 3, 4, '#4a4a58'); P(g, 15, 12, '#e8434f'); }
      if (p.spiky) { P(g, 7, 0, hair); P(g, 12, 0, hair); P(g, 18, 1, hair); P(g, 23, 3, hair); }
    } else {
      // 얼굴
      circ(g, 14, 10, 10, hair); R(g, 3, 6, 22, 5, hair); // 둥근 머리 윤곽
      R(g, 6, 11, 16, 9, SKIN); R(g, 7, 20, 14, 1, SKIN); R(g, 9, 21, 10, 1, SKIN_S);
      R(g, 3, 10, 4, bob ? 11 : long ? 9 : 8, hair); R(g, 21, 10, 4, bob ? 11 : long ? 9 : 8, hair);
      R(g, 6, 11, 16, 1, hair); fringe(12, [[6, 2], [7, 1], [9, 2], [10, 1], [13, 2], [14, 1], [17, 1], [18, 2], [20, 1], [21, 2]]);
      R(g, 8, 2, 8, 2, hL); R(g, 6, 4, 4, 1, hL); R(g, 17, 3, 3, 1, hL); R(g, 11, 6, 1, 5, hD); R(g, 16, 6, 1, 5, hD); R(g, 4, 8, 1, 8, hD); R(g, 23, 8, 1, 8, hD);
      if (long) { R(g, 3, 17, 4, 14, hair); R(g, 21, 17, 4, 14, hair); R(g, 4, 18, 1, 12, hD); R(g, 23, 18, 1, 12, hD); }
      if (p.wavy) { P(g, 2, 22, hair); P(g, 2, 26, hair); P(g, 25, 24, hair); P(g, 25, 28, hair); }
      if (pony) { R(g, 22, 3, 4, 16, hair); R(g, 24, 5, 1, 12, hD); R(g, 21, 2, 3, 3, p.scrunchie || '#e8434f'); }
      if (p.spiky) { P(g, 6, 0, hair); P(g, 11, 0, hair); P(g, 16, 0, hair); P(g, 21, 1, hair); P(g, 2, 6, hair); P(g, 25, 7, hair); }
      // 눈 (A처럼 크고 진한 눈)
      for (const ex of [8, 17]) {
        R(g, ex - (ex === 8 ? 1 : 0), 13, 4, 1, INK); R(g, ex, 14, 3, 3, INK);
        P(g, ex, 14, '#fff'); R(g, ex + 1, 14, 1, 2, eye); R(g, ex, 16, 3, 1, shade(eye, 30)); P(g, ex + 2, 15, eye);
      }
      R(g, 7, 17, 2, 1, '#f2aaa2'); R(g, 19, 17, 2, 1, '#f2aaa2');
      R(g, 13, 18, 2, 1, '#a85050');
      if (p.glasses) { const gc = '#3a3a44'; for (const ex of [7, 16]) { R(g, ex, 12, 5, 1, gc); R(g, ex, 17, 5, 1, gc); R(g, ex, 13, 1, 4, gc); R(g, ex + 4, 13, 1, 4, gc); } R(g, 12, 14, 4, 1, gc); }
      if (p.band) { R(g, 5, 5, 18, 1, p.band); P(g, 4, 6, p.band); P(g, 23, 6, p.band); }
      if (p.beret) { R(g, 3, 0, 22, 6, p.beret); R(g, 2, 2, 25, 3, p.beret); R(g, 3, 5, 22, 1, shade(p.beret, -30)); R(g, 6, 1, 9, 1, shade(p.beret, 28)); R(g, 13, -1, 2, 1, p.beret); }
      if (p.phones) { R(g, 6, 0, 16, 2, '#3a3a46'); R(g, 1, 9, 4, 7, '#2a2a34'); R(g, 23, 9, 4, 7, '#2a2a34'); R(g, 2, 10, 2, 5, '#4a4a58'); R(g, 24, 10, 2, 5, '#4a4a58'); }
    }
    return outline(c, OUTLINE);
  }
  function chibiSet(p) { const s = []; for (let d = 0; d < 4; d++) { s[d] = []; for (let f = 0; f < 3; f++) s[d][f] = chibi(p, d, f); } return s; }

  /* ---------------- 초상화 (40×40, 화면 3배) — 맵 스프라이트와 같은 look 파라미터 사용 ---------------- */
  function portrait(p, face = 'normal') {
    const { c, g } = mk(40, 40);
    const hair = p.hair, hD = shade(hair, -30), hL = shade(hair, 34);
    const top = p.top || NAVY, tL = shade(top, 18), tD = shade(top, -22);
    const long = p.style === 'long', pony = p.style === 'pony', bob = p.style === 'bob', casual = p.casual;
    if (long) { R(g, 5, 14, 30, 26, hD); }
    if (pony) { R(g, 30, 6, 7, 26, hair); R(g, 32, 8, 1, 22, hD); R(g, 34, 10, 1, 18, hL); }
    // 어깨·상의
    R(g, 4, 32, 32, 8, top); R(g, 4, 32, 32, 1, tL); R(g, 30, 33, 6, 7, tD);
    if (casual === 'hoodie') { R(g, 10, 31, 20, 3, tL); R(g, 15, 34, 1, 5, SHIRT); R(g, 24, 34, 1, 5, SHIRT); }
    else if (casual === 'sweater') { R(g, 14, 32, 12, 2, tD); }
    else {
      R(g, 14, 31, 12, 9, SHIRT); P(g, 14, 31, SHIRT_S); P(g, 25, 31, SHIRT_S);
      R(g, 12, 32, 2, 8, tD); R(g, 26, 32, 2, 8, tD); R(g, 14, 36, 2, 4, top); R(g, 24, 36, 2, 4, top); // 라펠
      if (p.track) { R(g, 19, 31, 2, 9, SHIRT_S); R(g, 18, 33, 4, 6, p.tie || '#c8323c'); }
      else if (p.ribbon) { const rc = p.tie || '#c8323c'; R(g, 13, 33, 6, 3, rc); R(g, 21, 33, 6, 3, rc); R(g, 19, 33, 2, 3, shade(rc, -25)); R(g, 18, 36, 2, 3, rc); R(g, 21, 36, 2, 3, rc); }
      else { const tc = p.tie || '#c8323c'; R(g, 18, 32, 4, 8, tc); R(g, 18, 32, 4, 2, shade(tc, -25)); R(g, 19, 34, 1, 5, shade(tc, 30)); }
      if (!p.apron) P(g, 29, 36, '#d8b048');
    }
    if (p.track) { R(g, 6, 34, 2, 6, '#e8e6e0'); R(g, 32, 34, 2, 6, '#e8e6e0'); }
    if (p.apron) { R(g, 12, 36, 16, 4, p.apron); R(g, 12, 36, 16, 1, shade(p.apron, 20)); if (p.paint) { P(g, 15, 38, '#e8434f'); P(g, 23, 37, '#3b6fd8'); } }
    if (p.strap) { R(g, 9, 32, 2, 8, '#5a3a2a'); R(g, 29, 32, 2, 8, '#5a3a2a'); }
    if (p.armband) R(g, 31, 35, 4, 4, p.armband);
    R(g, 17, 28, 6, 4, SKIN_S);
    // 얼굴
    circ(g, 20, 14, 15, hair); R(g, 5, 9, 30, 6, hair); // 둥근 머리 윤곽
    R(g, 9, 13, 22, 16, SKIN); R(g, 10, 29, 20, 1, SKIN); R(g, 13, 30, 14, 1, SKIN_S); R(g, 8, 16, 1, 8, SKIN); R(g, 31, 16, 1, 8, SKIN);
    R(g, 5, 12, 4, bob ? 18 : long ? 24 : 12, hair); R(g, 31, 12, 4, bob ? 18 : long ? 24 : 12, hair);
    R(g, 9, 13, 22, 2, hair);
    [[10, 3], [12, 2], [14, 4], [17, 2], [19, 3], [22, 2], [24, 4], [27, 2], [29, 3]].forEach(([x, h]) => R(g, x, 15, 1, h, hair));
    R(g, 12, 3, 12, 2, hL); R(g, 9, 6, 5, 1, hL); R(g, 25, 4, 5, 1, hL); R(g, 16, 7, 1, 7, hD); R(g, 23, 7, 1, 7, hD); R(g, 6, 11, 1, 12, hD); R(g, 33, 11, 1, 12, hD);
    if (long) { R(g, 5, 24, 4, 12, hair); R(g, 31, 24, 4, 12, hair); R(g, 6, 25, 1, 10, hD); R(g, 33, 25, 1, 10, hD); }
    if (p.wavy) { P(g, 4, 28, hair); P(g, 4, 33, hair); P(g, 35, 30, hair); P(g, 35, 35, hair); }
    if (pony) { R(g, 29, 2, 5, 4, p.scrunchie || '#e8434f'); }
    if (p.spiky) { P(g, 9, 1, hair); P(g, 16, 0, hair); P(g, 24, 0, hair); P(g, 30, 2, hair); P(g, 4, 8, hair); P(g, 35, 9, hair); }
    if (p.band) { R(g, 6, 8, 28, 2, p.band); }
    if (p.beret) { R(g, 4, 0, 32, 7, p.beret); R(g, 3, 3, 35, 3, p.beret); R(g, 4, 6, 32, 1, shade(p.beret, -30)); R(g, 8, 1, 12, 1, shade(p.beret, 28)); R(g, 19, 0, 3, 1, shade(p.beret, -15)); }
    if (p.phones) { R(g, 8, 0, 24, 3, '#3a3a46'); R(g, 9, 0, 22, 1, '#55556a'); R(g, 1, 13, 6, 10, '#2a2a34'); R(g, 33, 13, 6, 10, '#2a2a34'); R(g, 2, 14, 3, 8, '#4a4a58'); R(g, 35, 14, 3, 8, '#4a4a58'); }
    // 표정
    const eye = p.eye || '#4a2c24';
    const eyes = (ex) => {
      if (face === 'smile') { R(g, ex, 21, 6, 1, INK); P(g, ex - 1, 22, INK); P(g, ex + 6, 22, INK); return; }
      if (face === 'serious') { R(g, ex - 1, 19, 7, 1, INK); R(g, ex, 20, 6, 3, eye); R(g, ex, 20, 6, 1, INK); P(g, ex + 1, 21, '#fff'); R(g, ex, 22, 6, 1, shade(eye, 30)); return; }
      const t = face === 'surprise' ? 17 : 18, h = face === 'surprise' ? 8 : 7;
      R(g, ex - 1, t, 7, 1, INK); R(g, ex, t + 1, 6, h - 1, INK); R(g, ex + 1, t + 2, 4, h - 3, eye); R(g, ex + 1, t + h - 2, 4, 1, shade(eye, 34));
      R(g, ex + 1, t + 2, 2, 2, '#fff'); P(g, ex + 4, t + h - 3, '#fff');
      if (face === 'sad' || face === 'worry') R(g, ex - 1, t, 7, 1, SKIN);
    };
    eyes(11); eyes(23);
    const brow = shade(hair, -10);
    if (face === 'worry' || face === 'sad') { R(g, 11, 16, 3, 1, brow); R(g, 14, 15, 3, 1, brow); R(g, 23, 15, 3, 1, brow); R(g, 26, 16, 3, 1, brow); }
    else if (face === 'serious') { R(g, 11, 17, 6, 1, brow); R(g, 23, 17, 6, 1, brow); P(g, 16, 18, brow); P(g, 23, 18, brow); }
    else if (face === 'surprise') { R(g, 11, 14, 6, 1, brow); R(g, 23, 14, 6, 1, brow); }
    if (p.glasses) { const gc = '#3a3a44'; for (const ex of [9, 22]) { R(g, ex, 17, 9, 1, gc); R(g, ex, 26, 9, 1, gc); R(g, ex, 18, 1, 8, gc); R(g, ex + 8, 18, 1, 8, gc); } R(g, 18, 20, 4, 1, gc); P(g, 10, 18, '#e8f0ff'); P(g, 23, 18, '#e8f0ff'); }
    R(g, 10, 26, 3, 1, '#f2aaa2'); R(g, 27, 26, 3, 1, '#f2aaa2');
    if (face === 'smile') { R(g, 18, 27, 4, 1, '#8a3030'); R(g, 19, 28, 2, 1, '#e07a7a'); }
    else if (face === 'surprise') { R(g, 19, 26, 3, 3, '#6a2424'); P(g, 20, 28, '#e07a7a'); }
    else if (face === 'sad') { R(g, 18, 28, 4, 1, '#8a3030'); P(g, 17, 29, '#8a3030'); P(g, 22, 29, '#8a3030'); P(g, 12, 26, '#9ad0f0'); P(g, 12, 27, '#9ad0f0'); }
    else if (face === 'worry') { R(g, 18, 28, 4, 1, '#8a3030'); P(g, 22, 27, '#8a3030'); }
    else if (face === 'serious') { R(g, 18, 28, 4, 1, '#8a3030'); }
    else { R(g, 19, 28, 2, 1, '#8a3030'); }
    return outline(c, OUTLINE);
  }

  /* ---------------- 아이콘 ---------------- */
  const ICON_SRC = {
    music: ['.....##.....', '.....#y#....', '.....#yy#...', '.....#y#y#..', '.....#y#.#..', '.....#y#....', '.....#y#....', '..####y#....', '.#yyyyy#....', '.#yyyy#.....', '..####......', '............'], // v10 음표(즐거움·노래)
    clock: ['...######...', '..#wwwwww#..', '.#wwww#www#.', '#wwwww#wwww#', '#wwwww#wwww#', '#wwwww###ww#', '#wwwwwwwwww#', '#wwwwwwwwww#', '.#wwwwwwww#.', '..#wwwwww#..', '...######...', '............'], // v10 시계(민준)
    search: ['..####......', '.#wwww#.....', '#wbbbbw#....', '#wbcbbw#....', '#wbbbbw#....', '#wbbbbw#....', '.#wwww##....', '..#####y#...', '......#yy#..', '.......#yy#.', '........#yy#', '.........##.'],
    talk: ['............', '.##########.', '#wwwwwwwwww#', '#wwwwwwwwww#', '#ww#ww#ww#w#', '#ww#ww#ww#w#', '#wwwwwwwwww#', '#wwwwwwwwww#', '.###ww#####.', '...#w#......', '...##.......', '............'],
    door: ['..########..', '..#bbbbbb#..', '..#bwwwwb#..', '..#bwbbwb#..', '..#bwwwwb#..', '..#bbbbbb#..', '..#bbbbyb#..', '..#bbbbbb#..', '..#bbbbbb#..', '..#bbbbbb#..', '.##########.', '............'],
    note: ['.#########..', '.#wwwwwwww#.', '##w#####ww#.', '.#wwwwwwww#.', '##w######w#.', '.#wwwwwwww#.', '##w####www#.', '.#wwwwwwww#.', '##w######w#.', '.#wwwwwwww#.', '.##########.', '............'],
    gear: ['.....##.....', '..#.#ww#.#..', '.#w#wwww#w#.', '..#wwwwww#..', '.#ww####ww#.', '#www#..#www#', '#www#..#www#', '.#ww####ww#.', '..#wwwwww#..', '.#w#wwww#w#.', '..#.#ww#.#..', '.....##.....'],
    pause: ['............', '.####..####.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.#ww#..#ww#.', '.####..####.', '............'],
    star: ['.....##.....', '....#yy#....', '....#yy#....', '#####yy#####', '#yyyyyyyyyy#', '.#yyyyyyyy#.', '..#yyyyyy#..', '..#yyyyyy#..', '.#yyy##yyy#.', '.#yy#..#yy#.', '#yy#....#yy#', '###......###'],
    check: ['............', '..........##', '.........#g#', '........#gg#', '.##....#gg#.', '#gg#..#gg#..', '#ggg##gg#...', '.#gggggg#...', '..#gggg#....', '...#gg#.....', '....##......', '............'],
    exclaim: ['....####....', '....#yy#....', '....#yy#....', '....#yy#....', '....#yy#....', '....#yy#....', '....#yy#....', '....####....', '............', '....####....', '....#yy#....', '....####....'],
    question: ['...######...', '..#wwwwww#..', '.#ww####ww#.', '.####..#ww#.', '......#ww#..', '.....#ww#...', '....#ww#....', '....####....', '............', '....####....', '....#ww#....', '....####....'],
    hint: ['....####....', '...#yyyy#...', '..#yywyyy#..', '..#ywyyyy#..', '..#yyyyyy#..', '...#yyyy#...', '....#yy#....', '....####....', '....#ww#....', '....####....', '.....##.....', '............'],
    dots: ['............', '............', '............', '............', '............', '.##..##..##.', '#ww##ww##ww#', '#ww##ww##ww#', '.##..##..##.', '............', '............', '............'],
  };
  const ICO_COL = { '#': '#1a1426', w: '#f4ecdf', b: '#8fb8e8', c: '#ffffff', y: '#ffd35a', g: '#8fe3c4' };
  const ICONS = {};
  function buildIcons() {
    for (const k in ICON_SRC) {
      const rows = ICON_SRC[k]; const { c, g } = mk(12, 12);
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && ICO_COL[ch]) P(g, x, y, k === 'door' && ch === 'b' ? '#b8865a' : ICO_COL[ch]); }));
      ICONS[k] = { c, url: c.toDataURL() };
    }
    const css = Object.keys(ICONS).map(k => `.ico-${k}{background-image:url(${ICONS[k].url})}`).join('\n');
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }

  /* ---------------- 학생 A 스프라이트 시트 처리 ---------------- */
  // 1536×1024, 3열×4행, 셀 512×256. 행: 정면/왼쪽/오른쪽/뒤, 열: 대기/걷기A/걷기B
  const A_TARGET_H = 41; // 저해상도 높이(px) → 화면에서 2배
  function processSheet(img) {
    const COLS = 3, ROWS = 4, CW = img.width / COLS, CH = img.height / ROWS;
    const src = mk(img.width, img.height); src.g.drawImage(img, 0, 0);
    const data = src.g.getImageData(0, 0, img.width, img.height).data, W = img.width;
    const boxes = [];
    let maxH = 1;
    for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = r * CH; y < (r + 1) * CH; y++) for (let x = col * CW; x < (col + 1) * CW; x++) { if (data[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      const bh = y1 - y0 + 1; maxH = Math.max(maxH, bh);
      // 머리 영역(상단 38%)의 알파 중심 → 걷기 프레임에서도 흔들리지 않는 기준점
      let sx = 0, n = 0; const yh = y0 + bh * 0.38;
      for (let y = y0; y < yh; y++) for (let x = x0; x <= x1; x++) if (data[(y * W + x) * 4 + 3] > 40) { sx += x; n++; }
      boxes.push({ r, col, x0, y0, x1, y1, ax: n ? sx / n : (x0 + x1) / 2 });
    }
    const k = A_TARGET_H / maxH;
    const frames = [[], [], [], []];
    for (const b of boxes) {
      const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1; const tw = Math.max(1, Math.round(bw * k)), th = Math.max(1, Math.round(bh * k));
      const out = mk(tw, th); const od = out.g.createImageData(tw, th); const o = od.data;
      for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
        const sx0 = b.x0 + Math.floor(tx / k), sx1 = Math.min(b.x1 + 1, b.x0 + Math.floor((tx + 1) / k)), sy0 = b.y0 + Math.floor(ty / k), sy1 = Math.min(b.y1 + 1, b.y0 + Math.floor((ty + 1) / k));
        const buckets = new Map(); let tot = 0, cov = 0;
        for (let y = sy0; y < Math.max(sy1, sy0 + 1); y++) for (let x = sx0; x < Math.max(sx1, sx0 + 1); x++) {
          const i = (y * W + x) * 4; tot++; if (data[i + 3] < 128) continue; cov++;
          const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
          const e = buckets.get(key) || [0, 0, 0, 0]; e[0] += data[i]; e[1] += data[i + 1]; e[2] += data[i + 2]; e[3]++; buckets.set(key, e);
        }
        const oi = (ty * tw + tx) * 4;
        if (cov / tot < 0.42) { o[oi + 3] = 0; continue; }
        // 가장 많은 색 + 어두운 외곽선 우선(외곽선 보존)
        let best = null, bestScore = -1;
        for (const e of buckets.values()) { const lum = (e[0] + e[1] + e[2]) / (3 * e[3]); const score = e[3] * (lum < 60 ? 1.35 : 1); if (score > bestScore) { bestScore = score; best = e; } }
        o[oi] = best[0] / best[3]; o[oi + 1] = best[1] / best[3]; o[oi + 2] = best[2] / best[3]; o[oi + 3] = 255;
      }
      out.g.putImageData(od, 0, 0);
      frames[b.r][b.col] = { c: out.c, ax: Math.round((b.ax - b.x0) * k), w: tw, h: th };
    }
    // 초상화용: 정면 대기 프레임의 머리·어깨 부분
    const f0 = boxes[0]; const side = f0.x1 - f0.x0 + 1;
    const pc = mk(40, 40); pc.g.imageSmoothingEnabled = false;
    const cropH = side * 1.0; const tmp = mk(side, cropH); tmp.g.drawImage(src.c, f0.x0, f0.y0, side, cropH, 0, 0, side, cropH);
    const pk = 40 / side; const td = tmp.g.getImageData(0, 0, side, cropH).data; const pd = pc.g.createImageData(40, 40);
    for (let ty = 0; ty < 40; ty++) for (let tx = 0; tx < 40; tx++) {
      let rr = 0, gg = 0, bb = 0, n = 0, cov = 0, tot = 0;
      for (let y = Math.floor(ty / pk); y < Math.floor((ty + 1) / pk); y++) for (let x = Math.floor(tx / pk); x < Math.floor((tx + 1) / pk); x++) { const i = (y * side + x) * 4; tot++; if (td[i + 3] > 128) { cov++; rr += td[i]; gg += td[i + 1]; bb += td[i + 2]; n++; } }
      const oi = (ty * 40 + tx) * 4; if (!tot || cov / tot < 0.45) continue; pd.data[oi] = rr / n; pd.data[oi + 1] = gg / n; pd.data[oi + 2] = bb / n; pd.data[oi + 3] = 255;
    }
    pc.g.putImageData(pd, 0, 0);
    return { frames, portrait: pc.c, scale: k, maxH };
  }

  function trophyIcon() { const { c, g } = mk(16, 18); R(g, 4, 13, 8, 4, '#c8ccd4'); R(g, 5, 13, 6, 1, '#eef0f4'); star(g, 8, 7, 6, '#f3c23b', '#fff0a0'); return outline(c, '#24182a'); }

  return { TL, mk, rng, R, P, circ, shade, star, paintTile, prop, chibiSet, portrait, buildIcons, ICONS, processSheet, trophyIcon, loadAssets, charFrames, portraitPNG, IMG, STATUS, ASSETS, CHAR_IDS, markDraw, report };
})();
