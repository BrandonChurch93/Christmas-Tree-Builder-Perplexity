/* Christmas Tree Builder: interface reference mock (static pictures, clickable states) */
(() => {
  const A = '../assets/';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app'), panel = $('#panel'), rail = $('#rail'), content = $('#content');
  const marker = $('#marker'), hint = $('#hint'), loader = $('#loader');
  const stages = [$('#stA'), $('#stB')];
  let active = -1, layout = 'wide', size = '', rem = 16, cur = null, curName = '', prevName = 'ornaments', prevVar = '';

  /* ---------- parameters ---------- */
  const P = {};
  try {
    const q = (location.search || '').replace(/^\?/, '') + '&' + (location.hash || '').replace(/^#/, '');
    q.split('&').forEach(kv => { if (!kv) return; const [k, v = ''] = kv.split('='); P[decodeURIComponent(k)] = decodeURIComponent(v); });
  } catch (e) {}
  if (P.i === '1') app.classList.add('instant');
  if (P.ui === '0') app.dataset.ui = '0';

  /* ---------- scenes: picture size, where the tree stands, what to keep in view ---------- */
  const S1 = { w: 2752, h: 1536, cx: .601, top: .040, bottom: .905, focus: .565 };
  const SC = {
    'S1e': S1, 'S1-bare': { ...S1, top: .185, bottom: .90 }, 'S1-lights': { ...S1, top: .105 }, 'S1-out': S1, 'S1-W': S1, 'S1-R': S1, 'S1-G': S1, 'S1-M': S1,
    'S3': { w: 2752, h: 1536, cx: .600, top: .022, bottom: .900, focus: .530 },
    'S4': { w: 2752, h: 1536, cx: .650, top: .045, bottom: .900, focus: .585 },
    'S1-P': { w: 1536, h: 2752, cx: .590, top: .21, bottom: .80, focus: .5 }
  };
  const src = k => `${A}scenes/${k}.jpg`;

  const LIVING = 'Fraser Fir · 7.5 ft · Fireside Living Room';
  const ST = {
    themes:    { scene: 'S1-W', meta: 'Blue Spruce · 7.5 ft · Fireside Living Room', stats: [52, 350], hint: 'Drag to rotate' },
    tree:      { scene: 'S1-bare', meta: LIVING, stats: [0, 0], hint: 'Drag to rotate' },
    lights:    { scene: 'S1-lights', meta: LIVING, stats: [0, 400], hint: 'Drag to rotate' },
    'lights:retro': { scene: 'S1-M', meta: LIVING, stats: [36, 200], hint: 'Drag to rotate' },
    ornaments: { scene: 'S1e', meta: LIVING, stats: [48, 400], hint: 'Click a branch to hang', hintIcon: 'mouse-pointer-click', marker: { x: 1582, y: 580, r: 24 } },
    garland:   { scene: 'S1-G', meta: LIVING, stats: [48, 400], hint: 'Drag to rotate' },
    topper:    { scene: 'S1e', meta: LIVING, stats: [48, 400], hint: 'Drag to rotate' },
    base:      { scene: 'S1-R', meta: LIVING, stats: [44, 300], hint: 'Drag to rotate' },
    room:      { scene: 'S3', meta: 'Noble Fir · 7 ft · Blue Hour Cabin', stats: [38, 24, 'Candles'], hint: 'Drag to rotate' },
    'room:studio': { scene: 'S4', meta: 'Aluminum 1965 · 6 ft · Dark Studio', stats: [30, 1, 'Color wheel'], hint: 'Drag to rotate' },
    'room:living': { scene: 'S1e', meta: LIVING, stats: [48, 400], hint: 'Drag to rotate' },
    photo:     { scene: 'S1-out', portrait: 'S1-P', meta: LIVING, stats: [48, 400] }
  };
  const LOOK = {
    'S1e': [LIVING, [48, 400]], 'S1-W': ['Blue Spruce · 7.5 ft · Fireside Living Room', [52, 350]], 'S1-R': [LIVING, [44, 300]], 'S1-M': [LIVING, [36, 200]],
    'S3': ['Noble Fir · 7 ft · Blue Hour Cabin', [38, 24, 'Candles']], 'S4': ['Aluminum 1965 · 6 ft · Dark Studio', [30, 1, 'Color wheel']]
  };
  const ORDER = ['themes', 'tree', 'lights', 'ornaments', 'garland', 'topper', 'base', 'room'];
  const LABEL = { themes: 'Themes', tree: 'Tree', lights: 'Lights', ornaments: 'Ornaments', garland: 'Garland', topper: 'Topper', base: 'Base', room: 'Room' };
  const BALL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 1 0 16 0a8 8 0 1 0 -16 0"/><path d="M11 5l1 -2l1 2"/><path d="M4.512 10.161c2.496 -1.105 4.992 -.825 7.488 .839c2.627 1.752 5.255 1.97 7.882 .653"/><path d="M4.315 15.252c2.561 -1.21 5.123 -.96 7.685 .748c2.293 1.528 4.585 1.889 6.878 1.081"/></svg>';
  const ic = n => n === 'ball' ? BALL : `<i data-lucide="${n}"></i>`;
  const ICON = { themes: 'wand-sparkles', tree: 'tree-pine', lights: 'lightbulb', ornaments: 'ball', garland: 'spline', topper: 'star', base: 'gift', room: 'armchair' };

  /* ---------- catalogue ---------- */
  const N = {
    glass: ['Mercury', 'Matte', 'Starry Night', 'Ribbed', 'Quilted', 'Snow Scene'],
    shaped: ['Teardrop', 'Spire', 'Onion', 'Icicle', 'Bell', 'Acorn', 'Star', 'Heart'],
    figures: ['Nutcracker', 'Reindeer', 'Gingerbread', 'Santa', 'Snowman', 'Angel', 'Rocking Horse', 'Robin'],
    natural: ['Pine Cone', 'Orange Slice', 'Cinnamon', 'Berries', 'Wood Star', 'Straw Star'],
    vintage: ['Reflector', 'Stencil', 'Starburst', 'Clip Bird', 'Striped Top', 'Glass Cone'],
    personal: ['Photo Frame', 'Year', 'First Christmas', 'Tiny Globe', 'Handprint', 'Monogram'],
    finish: ['Mirror', 'Satin', 'Glitter', 'Mercury', 'Crackle', 'Frosted', 'Pearl', 'Clear'],
    bulb: ['Micro', 'Classic C9', 'Globe', 'Bubble', 'Icicle', 'Candle'],
    lightcolor: ['Warm White', 'Cool White', 'Multicolor', 'Candy Cane', 'Frost'],
    garland: ['Wood Beads', 'Crystal Beads', 'Popcorn', 'Tinsel', 'Velvet Ribbon', 'Plaid Ribbon'],
    topper: ['Gold Star', 'Lit Star', 'Angel', 'Velvet Bow', 'Snowflake', 'Glass Spire', 'Punched Star', 'Starburst'],
    base: ['Linen Skirt', 'Velvet Skirt', 'Basket Collar', 'Zinc Collar', 'Wood Crate', 'Fur and Gifts'],
    snow: ['None', 'Light', 'Heavy']
  };
  const TREES = [['Fraser Fir', 'Dense and classic'], ['Noble Fir', 'Open tiers'], ['Blue Spruce', 'Silver blue needles'], ['Aluminum 1965', 'Retro shine']];
  const THEMES = [['Classic Red and Gold', 'S1e'], ['Scandinavian', 'S3'], ['1950s Vintage', 'S4'], ['Winter White', 'S1-W'], ['Rustic Lodge', 'S1-R'], ['Retro Rainbow', 'S1-M']];
  const ROOMS = [['Fireside Living Room', 'Stone hearth, snow at the window', 'S1e'], ['Blue Hour Cabin', 'Pine walls, wood stove, forest view', 'S3'], ['Dark Studio', 'Black stage, pure reflections', 'S4']];
  const COLORS = [['Red', '#B3121E'], ['Burgundy', '#6B1524'], ['Gold', '#C9A24B'], ['Champagne', '#E2CEA5'], ['Silver', '#C5CAD0'], ['Pearl', '#F2EEE6'], ['Forest', '#1F5A3A'], ['Navy', '#1B2A52'], ['Ice Blue', '#9CC6DA'], ['Blush', '#E3A3AE']];
  const PAPERS = [['#B58D62', '#B3121E'], ['#F1ECE2', '#C9A24B'], ['#1F5A3A', '#E2CEA5'], ['#8E1B22', '#F1ECE2']];

  const T = (p, i) => `${A}tiles/${p}-${i + 1}.jpg`;
  const tile = (img, name, on, o = {}) =>
    `<button class="tile${on ? ' on' : ''}${o.cls ? ' ' + o.cls : ''}" aria-pressed="${on ? 'true' : 'false'}"${o.scene ? ` data-scene="${o.scene}"` : ''}${o.meta ? ` data-meta="${o.meta}"` : ''}>` +
    `<span class="ph"><img src="${img}" alt="" draggable="false">${o.cap ? `<span class="cp"><b>${name}</b>${o.desc ? `<small>${o.desc}</small>` : ''}</span>` : ''}<span class="ck">${ic('check')}</span></span>` +
    (o.cap ? '' : `<span class="nm">${name}</span>`) + `</button>`;
  const grid = (p, sel, cls = '', cols = 3) => `<div class="tiles ${cls}" style="--cols:${cols}">${N[p].map((n, i) => tile(T(p, i), n, i === sel)).join('')}</div>`;
  const sub = (t, em, cls = '') => `<p class="sub ${cls}">${t}${em ? `<em>${em}</em>` : ''}</p>`;
  const seg = (items, sel) => `<div class="seg" role="group">${items.map((t, i) => `<button class="${i === sel ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const slider = (pct, a, b) => `<div class="sld"><span>${a}</span><div class="trk"><i style="width:${pct}%"></i><b style="left:${pct}%"></b></div><span>${b}</span></div>`;
  const toggle = (t, on) => `<button class="tg" role="switch" aria-checked="${on}"><span>${t}</span><span class="switch${on ? ' on' : ''}"></span></button>`;
  const acts = (a, b) => `<div class="acts"><button class="btn sec">${a}</button><button class="btn pri" data-next="1">${b}</button></div>`;
  const head = (t, r, act) => `<div class="sec-h"><h2>${t}</h2>${r ? `<span class="sec-r">${r}</span>` : ''}${act ? `<button class="sec-act">${act}</button>` : ''}</div>`;
  const wrap = (body, fixed, actions) => `<div class="scroll-wrap"><div class="scroll">${body}</div><div class="sb"><i></i></div></div><div class="fixed">${fixed || ''}</div>${actions}`;

  const VIEW = {
    themes: () => head('Themes', 'Start with a finished look', 'Surprise me') + wrap(
      `<div class="tiles portrait looks" style="--cols:2">${THEMES.map(([n, sc], i) => tile(`${A}tiles/theme-${i + 1}.jpg`, n, sc === cur.scene, { cap: 1, scene: sc })).join('')}</div>`,
      '', acts('Surprise me', 'Next: Tree')),
    tree: () => head('Tree', 'Fraser Fir', 'Surprise me') + wrap(
      `<div class="tiles portrait" style="--cols:2">${TREES.map(([n, d], i) => tile(T('tree', i), n, i === 0, { cap: 1, desc: d })).join('')}</div>` +
      `<div class="pair"><div class="grp">${sub('Height')}${seg(['6 ft', '7.5 ft'], 1)}</div>` +
      `<div class="grp">${sub('Snow', 'None')}<div class="tiles mini" style="--cols:3">${N.snow.map((n, i) => tile(T('snow', i), n, i === 0, { cap: 1 })).join('')}</div></div></div>`,
      '', acts('Surprise me', 'Next: Lights')),
    lights: () => {
      const retro = cur.scene === 'S1-M';
      return head('Lights', retro ? '200 lights' : '400 lights', 'Surprise me') + wrap(
        sub('Bulb', retro ? 'Classic C9' : 'Micro', 'no-sheet') + grid('bulb', retro ? 1 : 0) +
        `<div class="grp bleed">${sub('Color', retro ? 'Multicolor' : 'Warm White')}<div class="tiles strip" style="--cols:2">` +
        N.lightcolor.map((n, i) => tile(T('lightcolor', i), n, i === (retro ? 2 : 0), { cap: 1, scene: i === 2 ? 'S1-M' : (i === 0 ? 'S1-lights' : '') })).join('') +
        `<button class="tile custom"><span class="ph">${ic('palette')}<span>Custom</span></span></button></div></div>`,
        `<div class="grp">${sub('Amount', retro ? '200 lights' : '400 lights')}${slider(retro ? 24 : 46, 'Sparse', 'Lavish')}</div>` +
        `<div class="grp">${sub('Motion')}${seg(['Steady', 'Twinkle', 'Fade', 'Chase'], retro ? 1 : 0)}</div>`,
        acts('Surprise me', 'Next: Ornaments'));
    },
    ornaments: () => head('Ornaments', '48 on tree', 'Fill tree') +
      `<div class="chips">${['Glass', 'Shaped', 'Figures', 'Natural', 'Vintage', 'Personal'].map((c, i) => `<button class="chip${i === 0 ? ' on' : ''}">${c}</button>`).join('')}</div>` + wrap(
        grid('glass', 3) +
        sub('Shaped', '', 'no-sheet') + grid('shaped', -1, 'no-sheet') +
        sub('Figures', '', 'no-sheet') + grid('figures', -1, 'no-sheet') +
        sub('Natural', '', 'no-sheet') + grid('natural', -1, 'no-sheet') +
        sub('Vintage', '', 'no-sheet') + grid('vintage', -1, 'no-sheet') +
        sub('Personal', '', 'no-sheet') + grid('personal', -1, 'no-sheet'),
        `<div class="grp">${sub('Finish', 'Mirror')}<div class="fin">${N.finish.map((n, i) => `<button class="${i === 0 ? 'on' : ''}" aria-label="${n}" title="${n}"><img src="${T('fingold', i)}" alt=""></button>`).join('')}</div></div>` +
        `<div class="grp">${sub('Color', 'Gold')}<div class="sw">${COLORS.map(([n, c], i) => `<button class="${i === 2 ? 'on' : ''}" style="--c:${c}" aria-label="${n}" title="${n}" data-fin="${i === 0 ? 'finish' : (i === 2 ? 'fingold' : '')}"></button>`).join('')}<button class="any" aria-label="Custom color" title="Custom color"></button></div></div>` +
        `<div class="grp no-sheet tab-ok">${sub('Size')}${seg(['Small', 'Medium', 'Large'], 1)}</div>`,
        acts('Fill tree', 'Next: Garland')),
    garland: () => head('Garland', 'Crystal Beads', 'Surprise me') + wrap(grid('garland', 1) +
      `<div class="grp">${sub('Drape')}${seg(['Spiral', 'Swag', 'Cascade'], 1)}</div>` +
      `<div class="grp">${sub('Rows', '5 rows')}${slider(55, 'Loose', 'Full')}</div>`,
      '', acts('Surprise me', 'Next: Topper')),
    topper: () => head('Topper', 'Gold Star', 'Surprise me') + wrap(grid('topper', 0) +
      `<div class="grp">${sub('Size')}${seg(['Small', 'Medium', 'Large'], 1)}</div>` +
      `<div class="grp no-sheet"><div class="tgs">${toggle('Soft glow', true)}</div></div>`,
      '', acts('Surprise me', 'Next: Base')),
    base: () => head('Base', 'Wood Crate', 'Surprise me') + wrap(grid('base', 4) +
      `<div class="row2"><div class="grp">${sub('Gifts')}<div class="step"><button aria-label="Fewer gifts">${ic('minus')}</button><span>4</span><button aria-label="More gifts">${ic('plus')}</button></div></div>` +
      `<div class="grp">${sub('Paper')}<div class="sw paper">${PAPERS.map(([c, r], i) => `<button class="${i === 0 ? 'on' : ''}" style="--c:${c};--r:${r}" aria-label="Wrapping ${i + 1}"><i></i><b></b></button>`).join('')}</div></div></div>`,
      '', acts('Surprise me', 'Next: Room')),
    room: () => {
      const k = cur.scene;
      const t2 = k === 'S4' ? ['Color wheel', 'Floor reflections'] : (k === 'S3' ? ['Stove lit', 'Snow falling'] : ['Fire lit', 'Snow falling']);
      return head('Room', ROOMS.find(r => r[2] === k)[0]) + wrap(
        `<div class="tiles room" style="--cols:1">${ROOMS.map(([n, d, sc], i) => tile(`${A}tiles/room-${i + 1}.jpg`, n, sc === k, { cap: 1, desc: d, scene: sc })).join('')}</div>` +
        `<div class="grp">${sub('Lamps', k === 'S4' ? 'Dark' : 'Evening')}${slider(k === 'S4' ? 8 : 62, 'Dark', 'Bright')}</div>` +
        `<div class="grp"><div class="tgs">${toggle(t2[0], true)}${toggle(t2[1], true)}</div></div>`,
        '', acts('Surprise me', 'Take a photo'));
    }
  };

  /* ---------- layout ---------- */
  function setLayout() {
    const vw = innerWidth, vh = innerHeight, ar = vw / vh;
    let k;
    if (ar >= 1.2) {
      if (vw >= 1600 && vh >= 820) { layout = 'wide'; size = ''; k = Math.max(.86, Math.min(1.5, Math.min(vw / 1920, vh / 1080))); }
      else { layout = 'compact'; size = ''; k = Math.max(.5, Math.min(1.3, Math.min(vw / 1194, vh / 834))); }
    } else {
      layout = 'sheet';
      if (vw >= 600) { size = 'tablet'; k = Math.max(1, Math.min(1.35, vw / 760)); }
      else { size = 'phone'; k = Math.max(.8, Math.min(1.15, vw / 390)); }
    }
    rem = 16 * k;
    document.documentElement.style.fontSize = rem + 'px';
    app.dataset.layout = layout; app.dataset.size = size;
  }
  const uiOpen = () => curName !== 'photo' && curName !== 'loading' && app.dataset.ui !== '0';
  function freeRect() {
    const vw = innerWidth, vh = innerHeight;
    if (!uiOpen()) return { x: 0, y: 0, w: vw, h: vh };
    const r = panel.getBoundingClientRect();
    return layout === 'sheet' ? { x: 0, y: 0, w: vw, h: r.top } : { x: r.right, y: 0, w: vw - r.right, h: vh };
  }
  function sceneKey() {
    if (!cur) return 'S1e';
    return (cur.portrait && innerWidth / innerHeight < 1) ? cur.portrait : cur.scene;
  }
  function place(st, key) {
    const sc = SC[key], vw = innerWidth, vh = innerHeight, fr = freeRect();
    let s, tx, ty;
    if (layout === 'sheet' && uiOpen()) {
      const padT = 1.2 * rem, padB = .9 * rem;
      s = Math.max((fr.h - padT - padB) / ((sc.bottom - sc.top) * sc.h), fr.w / sc.w);
      ty = padT - sc.top * sc.h * s;
      tx = fr.w / 2 - sc.cx * sc.w * s;
    } else {
      s = Math.max(vw / sc.w, vh / sc.h);
      const open = uiOpen();
      const fx = open ? (layout === 'wide' ? sc.focus : sc.cx) : (sc.h > sc.w ? sc.cx : .5);
      tx = fr.x + fr.w / 2 - fx * sc.w * s;
      const ext = open ? .2 * sc.w * s : 0;
      tx = Math.min(ext, Math.max(vw - sc.w * s - ext, tx));
      ty = (vh - sc.h * s) / 2;
    }
    const W = Math.round(sc.w * s), H = Math.round(sc.h * s);
    tx = Math.round(tx); ty = Math.round(ty);
    st.style.width = W + 'px'; st.style.height = H + 'px';
    st.style.transform = `translate(${tx}px,${ty}px)`;
    st._geo = { s: W / sc.w, tx, ty, key };
  }
  function placeOverlays() {
    const st = stages[active]; if (!st || !st._geo) return;
    const g = st._geo, sc = SC[g.key];
    const m = cur && cur.marker;
    if (m && uiOpen()) {
      const x = g.tx + m.x * g.s, y = g.ty + m.y * g.s, r = Math.max(m.r * g.s * 1.4, .7 * rem);
      const ring = $('.ring', marker), bar = $('.mk-bar', marker), tag = $('.mk-tag', marker);
      ring.style.cssText = `left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px`;
      bar.style.left = x + 'px'; bar.style.top = (y - r - .8 * rem) + 'px';
      tag.style.left = x + 'px'; tag.style.top = (y + r + .55 * rem) + 'px';
      marker.hidden = false; requestAnimationFrame(() => marker.classList.add('show'));
    } else { marker.classList.remove('show'); marker.hidden = true; }
    if (layout !== 'sheet') hint.style.left = Math.round(g.tx + sc.cx * sc.w * g.s) + 'px';
  }
  const loaded = {};
  const load = url => loaded[url] || (loaded[url] = new Promise(res => { const im = new Image(); im.onload = im.onerror = () => res(url); im.src = url; }));
  async function swapScene() {
    const key = sceneKey(), url = src(key);
    await load(url);
    const cs = stages[active];
    if (cs && cs._geo && cs._geo.key === key) { place(cs, key); placeOverlays(); return; }
    const nx = (active + 1) % 2, st = stages[nx];
    if (!st.firstChild) st.innerHTML = ['', 'l', 'r', 't', 'b', 'lt', 'rt', 'lb', 'rb'].map(c => `<i class="${c}"></i>`).join('');
    $$('i', st).forEach(i => { i.style.backgroundImage = `url("${url}")`; });
    place(st, key);
    st.style.zIndex = 2; if (cs) cs.style.zIndex = 1;
    st.classList.add('on');
    const old = cs; active = nx;
    if (old) setTimeout(() => { if (stages[active] !== old) old.classList.remove('on'); }, app.classList.contains('instant') ? 0 : 720);
    placeOverlays();
  }

  /* ---------- render ---------- */
  function renderRail() {
    rail.innerHTML = ORDER.map(k => `<button data-k="${k}" aria-current="false">${ic(ICON[k])}<span>${LABEL[k]}</span></button>`).join('') +
      `<span class="sp"></span><button class="quiet" aria-label="Start over">${ic('rotate-ccw')}<span>Start over</span></button>`;
  }
  function fit() {
    $$('.scroll-wrap', content).forEach(w => {
      const s = $('.scroll', w), over = layout !== 'sheet' && s.scrollHeight > s.clientHeight + 6;
      w.classList.toggle('fade', over);
      const th = $('.sb i', w);
      if (over && th) { const upd = () => { th.style.height = (s.clientHeight / s.scrollHeight * 100) + '%'; th.style.top = (s.scrollTop / s.scrollHeight * 100) + '%'; }; upd(); s.onscroll = upd; }
    });
    fitSheet();
    content.classList.toggle('more', layout === 'sheet' && content.scrollHeight > content.clientHeight + 4);
    if (layout === 'sheet') {
      $$('.tiles', content).forEach(t => {
        const on = $('.tile.on', t); if (!on) { t.scrollLeft = 0; return; }
        const a = on.getBoundingClientRect(), b = t.getBoundingClientRect();
        const x0 = a.left - b.left + t.scrollLeft, x1 = x0 + a.width;
        t.scrollLeft = x1 <= t.clientWidth - .4 * rem ? 0 : Math.max(0, x0 - (t.clientWidth - a.width) / 2);
      });
      const on = $('button.on', rail); if (on) rail.scrollLeft = Math.max(0, on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2);
    }
  }
  /* portrait sheet: size the picture rows so every tab fills the sheet exactly */
  function fitSheet() {
    content.style.removeProperty('--k');
    if (layout !== 'sheet') return;
    const flat = el => [...el.children].flatMap(c => getComputedStyle(c).display === 'contents' ? flat(c) : [c]).filter(c => c.getClientRects().length);
    const rows = $$('.tiles', content).filter(t => !t.classList.contains('mini') && t.getClientRects().length && getComputedStyle(t).display !== 'grid');
    if (!rows.length) return;
    content.scrollTop = 0;
    content.style.justifyContent = 'flex-start';
    const measure = () => {
      const cr = content.getBoundingClientRect(), pb = parseFloat(getComputedStyle(content).paddingBottom);
      const bottom = Math.max(...flat(content).map(c => c.getBoundingClientRect().bottom));
      return (cr.bottom - pb) - bottom;
    };
    const P = rows.reduce((a, r) => a + $('.ph', r).getBoundingClientRect().height, 0);
    const solo = !$$('.grp', content).some(g => !g.classList.contains('bleed') && g.getClientRects().length);
    let k = Math.max(.82, Math.min(solo ? 2.1 : 1.5, (P + measure()) / P));
    /* if the first row would almost fit the width, shrink a touch so it fits exactly */
    const r0 = rows[0], n = r0.children.length, cs = getComputedStyle(r0);
    const tw = $('.tile', r0).getBoundingClientRect().width;
    const kFit = (r0.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.columnGap || 0) * (n - 1)) / (n * tw);
    if (kFit < k && kFit >= k * .88) k = kFit - .002;
    content.style.setProperty('--k', k.toFixed(4));
    content.style.justifyContent = '';
    content.dataset.k = k.toFixed(2);
  }
  function renderStats() {
    const [o, l, unit] = cur.stats;
    $('#stats').innerHTML = `${BALL}<span><b>${o}</b><span class="lb"> Ornaments</span></span><span class="dv"></span>${ic('lightbulb')}<span><b>${l}</b><span class="lb"> ${unit || 'Lights'}</span></span>`;
  }
  async function setState(name, variant) {
    const key = variant && ST[name + ':' + variant] ? name + ':' + variant : name;
    if (name !== 'photo') { prevName = name; prevVar = variant || ''; }
    cur = { ...ST[key] }; curName = name;
    app.dataset.state = name;
    $$('button[data-k]', rail).forEach(b => { const on = b.dataset.k === name; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
    if (VIEW[name]) content.innerHTML = VIEW[name]();
    if (name === 'photo') { const tall = innerWidth / innerHeight < 1; $$('#photo .seg button').forEach(b => b.classList.toggle('on', b.dataset.f === (tall ? 'tall' : 'wide'))); }
    $('#meta').textContent = cur.meta;
    renderStats();
    $('#hint-t').textContent = cur.hint || 'Drag to rotate';
    $('#hint .c').innerHTML = ic(cur.hintIcon || 'rotate-3d');
    lucide.createIcons();
    fit();
    await swapScene();
    try { history.replaceState(null, '', '#s=' + name + (variant ? '&v=' + variant : '')); } catch (e) {}
  }

  /* ---------- interactions ---------- */
  rail.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) setState(b.dataset.k); else if (e.target.closest('.quiet')) setState('tree'); });
  content.addEventListener('click', e => {
    const t = e.target.closest('.tile');
    if (t && !t.classList.contains('custom')) {
      $$('.tile', t.parentElement).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      t.classList.add('on'); t.setAttribute('aria-pressed', 'true');
      if (t.dataset.scene) {
        const sc = t.dataset.scene;
        if (curName === 'room') { setState('room', { S1e: 'living', S3: '', S4: 'studio' }[sc]); return; }
        if (curName === 'lights') { setState('lights', sc === 'S1-M' ? 'retro' : ''); return; }
        cur.scene = sc;
        if (LOOK[sc]) { cur.meta = LOOK[sc][0]; cur.stats = LOOK[sc][1]; $('#meta').textContent = cur.meta; renderStats(); lucide.createIcons(); }
        swapScene();
      }
      return;
    }
    const one = e.target.closest('.chip, .seg button, .fin button, .sw button');
    if (one) {
      $$(one.tagName.toLowerCase(), one.parentElement).forEach(x => x.classList.remove('on')); one.classList.add('on');
      if (one.dataset.fin) $$('.fin img', content).forEach((im, i) => { im.src = T(one.dataset.fin, i); });
      const em = one.closest('.grp') && $('.sub em', one.closest('.grp')); const lab = one.getAttribute('aria-label');
      if (em && lab && !/^Wrapping/.test(lab)) em.textContent = lab.replace('Custom color', 'Custom');
      return;
    }
    const tg = e.target.closest('.tg');
    if (tg) { const s = $('.switch', tg); s.classList.toggle('on'); tg.setAttribute('aria-checked', s.classList.contains('on')); return; }
    const nx = e.target.closest('[data-next]');
    if (nx) { const i = ORDER.indexOf(curName); if (i === ORDER.length - 1) setState('photo'); else setState(ORDER[i + 1]); }
  });
  $('#btn-out').addEventListener('click', () => setState('photo'));
  $('#btn-photo').addEventListener('click', () => setState('photo'));
  $('#btn-back').addEventListener('click', () => setState(prevName, prevVar));
  $('#btn-on').addEventListener('click', () => setState(prevName, prevVar));
  $('#photo .seg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $$('button', b.parentElement).forEach(x => x.classList.remove('on')); b.classList.add('on'); } });
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setLayout(); if (curName === 'loading') { buildStrand(lastP); return; } fit(); const st = stages[active]; if (st && st._geo) { const k = sceneKey(); if (k !== st._geo.key) swapScene(); else { place(st, k); placeOverlays(); } } }, 60); });

  /* ---------- preloader ---------- */
  const STATUS = [[0, 'Fluffing the branches'], [22, 'Untangling the lights'], [48, 'Unpacking the ornaments'], [74, 'Stoking the fire'], [92, 'Finding the star']];
  let lastP = 0, loaderVar = P.v === 'strand' ? 'strand' : 'tree';
  const STAR = 'M12 1.6l3.1 6.6 7.2 .9-5.3 5 1.4 7.1-6.4-3.5-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z';
  function buildTreeLights(p) {
    const el = $('#strand'), phone = layout === 'sheet' && size === 'phone';
    const HW = (phone ? 5.8 : 7.6) * rem, HH = (phone ? 13 : 16.5) * rem, top = 2.7 * rem, n = 5;
    const W = HW * 2 + 2 * rem, cx = W / 2, Ht = top + HH + 2.2 * rem;
    const pts = [[cx, top]];
    for (let k = 1; k <= n; k++) pts.push([cx + (k % 2 ? -1 : 1) * HW * k / n, top + HH * k / n]);
    const poly = []; let d = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + len * .1];
      d += (i ? '' : `M${a[0].toFixed(1)},${a[1].toFixed(1)}`) + ` Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
      for (let t = i ? 1 : 0; t <= 24; t++) { const u = t / 24, v = 1 - u; poly.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]); }
    }
    const cum = [0]; for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
    const total = cum[cum.length - 1], gap = (phone ? 1.16 : 1.34) * rem, count = Math.floor((total - gap * .5) / gap);
    const at = L => { let i = 1; while (i < cum.length - 1 && cum[i] < L) i++; const f = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * f, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * f]; };
    el.style.width = W + 'px'; el.style.height = Ht + 'px';
    let h = `<svg width="${W}" height="${Ht}" viewBox="0 0 ${W} ${Ht}" aria-hidden="true"><path d="${d}" fill="none" stroke="#1D3A29" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    for (let i = count; i >= 1; i--) {
      const [x, y] = at(i * gap - gap * .1), rot = ((i * 37) % 11 - 5) * 2.6;
      h += `<span class="bulb" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--rot:${rot.toFixed(1)}deg"><i></i></span>`;
    }
    h += `<svg class="star" style="left:${cx}px;top:${top - .55 * rem}px" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
    el.innerHTML = h; setProgress(p);
  }
  function buildStrand(p) {
    loader.dataset.v = loaderVar;
    if (loaderVar === 'tree') return buildTreeLights(p);
    const el = $('#strand'); el.style.height = '';
    const W = Math.min(layout === 'sheet' && size === 'phone' ? 19.5 * rem : 40 * rem, innerWidth - 3 * rem);
    const n = layout === 'sheet' && size === 'phone' ? 13 : 25, sag = (layout === 'sheet' && size === 'phone' ? 1.25 : 1.75) * rem;
    el.style.width = W + 'px';
    let h = `<svg width="${W}" height="${sag * 2}" viewBox="0 0 ${W} ${sag * 2}" aria-hidden="true"><path d="M0,2 Q${W / 2},${2 + sag * 2} ${W},2" fill="none" stroke="#1B3526" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = t * W, y = 2 + sag * (1 - Math.pow(2 * t - 1, 2));
      const rot = ((i * 37) % 11 - 5) * 2.1;
      h += `<span class="bulb" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--rot:${rot.toFixed(1)}deg"><i></i></span>`;
    }
    el.innerHTML = h; setProgress(p);
  }
  function setProgress(p) {
    lastP = p;
    const bulbs = $$('.bulb', $('#strand')), lit = Math.round(p / 100 * bulbs.length);
    bulbs.forEach((b, i) => { b.classList.toggle('on', i < lit); b.classList.toggle('head', i === lit - 1 && p < 100); });
    const star = $('.star', $('#strand')); if (star) star.classList.toggle('on', p >= 100);
    $('#pct').textContent = Math.round(p);
    let s = STATUS[0][1]; STATUS.forEach(([t, txt]) => { if (p >= t) s = txt; });
    $('#status').textContent = p >= 100 ? 'Ready' : s;
  }
  function showLoader(p) {
    curName = 'loading'; app.dataset.state = 'loading';
    $('.bg', loader).style.backgroundImage = `url("${src(innerWidth / innerHeight < 1 ? 'S1-P' : 'S1e')}")`;
    buildStrand(p);
  }
  async function liveBoot() {
    showLoader(0);
    const list = ['S1e', 'S1-bare', 'S1-lights', 'S1-out', 'S1-W', 'S1-R', 'S1-G', 'S1-M', 'S3', 'S4'].map(src);
    if (innerWidth / innerHeight < 1) list.push(src('S1-P'));
    let done = 0; list.forEach(u => load(u).then(() => done++));
    const t0 = performance.now(), MIN = 3600;
    await new Promise(res => { (function tick() { const timed = Math.min(1, (performance.now() - t0) / MIN), real = done / list.length, p = Math.min(timed, real) * 100; setProgress(p); if (p >= 100) res(); else requestAnimationFrame(tick); })(); });
    await new Promise(r => setTimeout(r, 450));
    loader.style.display = 'grid';
    await setState('ornaments');
    loader.classList.add('out');
    setTimeout(() => { loader.style.display = ''; loader.classList.remove('out'); }, 950);
  }

  /* ---------- boot ---------- */
  (async function boot() {
    setLayout(); renderRail(); lucide.createIcons();
    try { await document.fonts.ready; } catch (e) {}
    if (P.s === 'loading') { showLoader(P.p ? +P.p : 62); await load(src(innerWidth / innerHeight < 1 ? 'S1-P' : 'S1e')); }
    else if (P.s && (ST[P.s] || P.s === 'photo')) { await setState(P.s, P.v); }
    else { await liveBoot(); }
    await Promise.all($$('img').map(im => im.complete ? 1 : new Promise(r => { im.onload = im.onerror = r; })));
    window.__ready = true;
  })();
})();
