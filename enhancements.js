/**
 * enhancements.js
 * Pixel Arcade — UI/UX Enhancement Layer
 *
 * Self-contained module: injects all HTML, hooks into existing globals.
 * No external dependencies. Load AFTER main index.html scripts.
 *
 * Features:
 *  1.  Splash screen (session-based, auto-dismiss)
 *  2.  4-Theme switcher (Cyber / Neon / Matrix / Gold)
 *  3.  Cursor trail particle canvas
 *  4.  XP / Level system (12 levels)
 *  5.  Game search + category filter
 *  6.  Stats modal (per-game scores + play count)
 *  7.  Keyboard shortcuts overlay
 *  8.  Scroll-to-top button
 *  9.  Swipe-down to close modal (mobile)
 * 10.  Background chiptune music (Web Audio API)
 * 11.  3D card tilt on hover
 * 12.  Floating score / XP popup
 * 13.  Screen shake on game-over
 * 14.  Play-count tracking
 * 15.  BGM + Stats buttons in header
 */

'use strict';

/* ─────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────── */
const XP_THRESHOLDS = [0, 100, 250, 500, 900, 1500, 2300, 3400, 5000, 7500, 10000, 15000];
const LEVEL_TITLES  = ['ROOKIE','PLAYER','GAMER','PRO','VETERAN','MASTER','CHAMPION','LEGEND','GODLIKE','PIXEL GOD','ARCADE KING','S-TIER'];

const GAME_META = [
  { id:'dino',     icon:'🦕', name:'Dino Blast',    key:'arcade_dino_best',     unit:'pts', color:'#00ff9d', cats:['aksi','classic'] },
  { id:'guess',    icon:'🔢', name:'Tebak Angka',   key:'arcade_guess_best',    unit:'pts', color:'#00d4ff', cats:['puzzle','angka'] },
  { id:'memory',   icon:'🧠', name:'Memory Game',   key:'arcade_memory_best',   unit:'s',   color:'#00ff9d', cats:['puzzle','otak'] },
  { id:'click',    icon:'⚡', name:'Click Speed',   key:'arcade_click_best',    unit:'CPS', color:'#ffe600', cats:['speed','reflex'] },
  { id:'word',     icon:'📝', name:'Word Scramble', key:'arcade_word_best',     unit:'pts', color:'#b44fff', cats:['puzzle','kata'] },
  { id:'reaction', icon:'🎯', name:'Reaction Time', key:'arcade_reaction_best', unit:'ms',  color:'#ff2d78', cats:['speed','reflex'] },
  { id:'math',     icon:'🧮', name:'Math Rush',     key:'arcade_math_best',     unit:'pts', color:'#ff6b00', cats:['puzzle','angka'] },
  { id:'snake',    icon:'🐍', name:'Snake',         key:'arcade_snake_best',    unit:'pts', color:'#00ff9d', cats:['aksi','classic'] },
  { id:'mole',     icon:'🐹', name:'Whack-a-Mole',  key:'arcade_mole_best',     unit:'pts', color:'#ff9500', cats:['aksi','reflex'] },
  { id:'color',    icon:'🎨', name:'Color Match',   key:'arcade_color_best',    unit:'pts', color:'#00d4ff', cats:['puzzle','otak'] },
  { id:'sudoku',   icon:'🧩', name:'Sudoku',        key:'arcade_sudoku_best',   unit:'s',   color:'#00e5c1', cats:['puzzle','angka'] },
  { id:'tetris',   icon:'🎮', name:'Tetris',        key:'arcade_tetris_best',   unit:'pts', color:'#ff47ab', cats:['aksi','classic'] },
];

const GAME_CATEGORIES = Object.fromEntries(GAME_META.map(g => [g.id, g.cats]));

/* ─────────────────────────────────────────────────────
   FEATURE 1: SPLASH SCREEN
───────────────────────────────────────────────────── */
function initSplashScreen() {
  if (sessionStorage.getItem('arcade_visited')) return;

  const el = document.createElement('div');
  el.id = 'splash-screen';
  el.innerHTML = `
    <div class="splash-logo">👾 PIXEL<br>ARDCADE</div>
    <div class="splash-sub">⬡ LOADING ASSETS...</div>
    <div class="splash-bar"><div class="splash-bar-fill"></div></div>
    <div class="splash-tagline">
      12 GAMES &nbsp;•&nbsp; ACHIEVEMENTS &nbsp;•&nbsp; DAILY CHALLENGE<br>
      SOUND FX &nbsp;•&nbsp; LEADERBOARD &nbsp;•&nbsp; XP SYSTEM
    </div>
    <div class="splash-skip">CLICK ANYWHERE TO SKIP ▶</div>
  `;
  document.body.prepend(el);

  const dismiss = () => {
    clearTimeout(autoTimer);
    el.style.animation = 'splashOut 0.75s ease forwards';
    setTimeout(() => {
      el.remove();
      sessionStorage.setItem('arcade_visited', '1');
    }, 750);
  };

  const autoTimer = setTimeout(dismiss, 2600);
  el.addEventListener('click', dismiss);
}

/* ─────────────────────────────────────────────────────
   FEATURE 2: THEME SWITCHER
───────────────────────────────────────────────────── */
const THEMES = {
  cyber:  { name:'CYBER',  primary:'#00d4ff', gridLine:'rgba(100,120,255,0.07)', headerBg:'rgba(8,8,16,0.92)' },
  neon:   { name:'NEON',   primary:'#ff2d78', gridLine:'rgba(255,45,120,0.07)', headerBg:'rgba(16,5,10,0.92)' },
  matrix: { name:'MATRIX', primary:'#00ff9d', gridLine:'rgba(0,255,157,0.07)', headerBg:'rgba(4,12,6,0.92)'  },
  golden: { name:'GOLD',   primary:'#ffe600', gridLine:'rgba(255,230,0,0.07)', headerBg:'rgba(14,12,4,0.92)' },
};

const THEME_COLORS = {
  cyber:  '#00d4ff',
  neon:   '#ff2d78',
  matrix: '#00ff9d',
  golden: '#ffe600',
};

let _currentTheme = localStorage.getItem('arcade_theme') || 'cyber';

function applyTheme(name) {
  const t = THEMES[name];
  if (!t) return;
  _currentTheme = name;
  localStorage.setItem('arcade_theme', name);

  const root = document.documentElement;
  if (name === 'cyber') {
    // Restore defaults
    root.style.removeProperty('--neon-blue');
    root.style.removeProperty('--grid-line');
    document.querySelector('.bg-grid')?.style.removeProperty('background-image');
  } else {
    root.style.setProperty('--neon-blue', t.primary);
    root.style.setProperty('--grid-line', t.gridLine);
  }

  // Update meta-theme-color for browser chrome
  let meta = document.querySelector('meta[name=theme-color]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
  meta.content = t.primary;

  // Highlight active dot
  document.querySelectorAll('.theme-dot').forEach(d => {
    d.classList.toggle('active', d.dataset.theme === name);
  });
}

function cycleTheme() {
  const keys = Object.keys(THEMES);
  const next = keys[(keys.indexOf(_currentTheme) + 1) % keys.length];
  applyTheme(next);
  showFloatingScore(`🎨 ${THEMES[next].name} THEME`);
}

function initThemeSwitcher() {
  const wrap = document.createElement('div');
  wrap.id = 'theme-switcher';

  const panel = document.createElement('div');
  panel.className = 'theme-panel';

  Object.entries(THEMES).forEach(([key, theme]) => {
    const dot = document.createElement('div');
    dot.className = 'theme-dot' + (key === _currentTheme ? ' active' : '');
    dot.dataset.theme = key;
    dot.title = theme.name;
    dot.style.background = THEME_COLORS[key];
    dot.style.boxShadow = `0 0 12px ${THEME_COLORS[key]}88`;
    dot.addEventListener('click', () => { applyTheme(key); panel.classList.remove('open'); });
    panel.appendChild(dot);
  });

  const toggleBtn = document.createElement('button');
  toggleBtn.className = 'theme-toggle-btn';
  toggleBtn.title = 'Change Theme (T)';
  toggleBtn.textContent = '🎨';
  toggleBtn.addEventListener('click', () => panel.classList.toggle('open'));

  // Close panel when clicking outside
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) panel.classList.remove('open');
  });

  wrap.appendChild(panel);
  wrap.appendChild(toggleBtn);
  document.body.appendChild(wrap);

  // Restore saved theme on init
  if (_currentTheme !== 'cyber') applyTheme(_currentTheme);
}

/* ─────────────────────────────────────────────────────
   FEATURE 3: CURSOR TRAIL
───────────────────────────────────────────────────── */
function initCursorTrail() {
  if (window.matchMedia('(hover: none)').matches) return; // skip touch devices

  const canvas = document.createElement('canvas');
  canvas.id = 'cursor-trail-canvas';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const trail = [];
  const MAX_PTS = 22;
  let W, H;

  const resize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  document.addEventListener('mousemove', ({ clientX: x, clientY: y }) => {
    trail.push({ x, y, life: 1 });
    if (trail.length > MAX_PTS) trail.shift();
  }, { passive: true });

  const loop = () => {
    ctx.clearRect(0, 0, W, H);
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      p.life -= 0.055;
      if (p.life <= 0) { trail.splice(i, 1); continue; }
      const r = p.life * 4.5;
      const alpha = p.life * 0.55;
      const hex = Math.round(alpha * 255).toString(16).padStart(2, '0');
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = (THEME_COLORS[_currentTheme] || '#00d4ff') + hex;
      ctx.fill();
    }
    requestAnimationFrame(loop);
  };
  loop();
}

/* ─────────────────────────────────────────────────────
   FEATURE 4: XP / LEVEL SYSTEM
───────────────────────────────────────────────────── */
const xpStore = {
  get:    ()    => parseInt(localStorage.getItem('arcade_xp') || '0'),
  set:    (v)   => localStorage.setItem('arcade_xp', String(v)),
  add:    (n)   => xpStore.set(xpStore.get() + n),
  level:  ()    => { const xp = xpStore.get(); let l = 0; XP_THRESHOLDS.forEach((t,i) => { if(xp >= t) l = i; }); return l; },
  pct:    ()    => {
    const xp = xpStore.get(), l = xpStore.level();
    const cur = XP_THRESHOLDS[l] ?? 0;
    const nxt = XP_THRESHOLDS[l + 1] ?? (cur + 1000);
    return Math.min(100, ((xp - cur) / (nxt - cur)) * 100);
  },
  toNext: ()    => {
    const xp = xpStore.get(), l = xpStore.level();
    const nxt = XP_THRESHOLDS[l + 1];
    return nxt != null ? Math.max(0, nxt - xp) : 0;
  },
};

const XP_PER_GAME = { dino:25, guess:15, memory:20, click:10, word:20, reaction:15, math:15, snake:20, mole:10, color:15, sudoku:30, tetris:25 };

function updateXPBar() {
  const l = xpStore.level();
  const el = {
    fill:  document.getElementById('xp-bar-fill'),
    level: document.getElementById('xp-level-text'),
    pts:   document.getElementById('xp-points-text'),
  };
  if (el.fill)  el.fill.style.width = `${xpStore.pct()}%`;
  if (el.level) el.level.textContent = `LV.${l} ${LEVEL_TITLES[l] || 'LEGEND'}`;
  if (el.pts)   el.pts.textContent   = `${xpStore.get()} XP`;
}

function grantXP(gameId) {
  const prevLevel = xpStore.level();
  const amount = XP_PER_GAME[gameId] || 10;
  xpStore.add(amount);
  updateXPBar();
  showFloatingScore(`+${amount} XP`, window.innerWidth / 2 - 30, window.innerHeight / 2 - 60);

  const newLevel = xpStore.level();
  if (newLevel > prevLevel) {
    showLevelUpSplash(newLevel);
    typeof launchConfetti === 'function' && launchConfetti();
  }
}

function showLevelUpSplash(level) {
  const el = document.createElement('div');
  el.className = 'level-up-splash';
  el.innerHTML = `
    <div class="level-up-title">⬆ LEVEL UP!</div>
    <div class="level-up-sub">LEVEL ${level} — ${LEVEL_TITLES[level] || 'LEGEND'}</div>
  `;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
  typeof sfxWin === 'function' && sfxWin();
}

function initXPBar() {
  const headerRight = document.querySelector('.header-right');
  if (!headerRight) return;

  const wrap = document.createElement('div');
  wrap.className = 'xp-bar-wrap';
  wrap.title = 'Click to open Stats (P)';
  wrap.addEventListener('click', openStatsModal);
  wrap.innerHTML = `
    <div class="xp-bar-top">
      <span class="xp-level-text" id="xp-level-text">LV.0 ROOKIE</span>
      <span class="xp-points-text" id="xp-points-text">0 XP</span>
    </div>
    <div class="xp-bar"><div class="xp-bar-fill" id="xp-bar-fill" style="width:0%"></div></div>
  `;

  const usernameBtn = document.getElementById('username-display');
  if (usernameBtn) usernameBtn.before(wrap);
  else headerRight.prepend(wrap);

  updateXPBar();
}

/* ─────────────────────────────────────────────────────
   FEATURE 5: GAME SEARCH + FILTER
───────────────────────────────────────────────────── */
let _activeFilter = 'all';

function initGameFilter() {
  const section = document.querySelector('.game-grid-section');
  const grid    = document.getElementById('main-game-grid');
  if (!section || !grid) return;

  const bar = document.createElement('div');
  bar.className = 'game-filter-bar';
  bar.innerHTML = `
    <div class="game-search-wrap">
      <span class="game-search-icon">🔍</span>
      <input type="text" id="game-search" class="game-search-input"
             placeholder="Cari game..." autocomplete="off" spellcheck="false"/>
    </div>
    <div class="filter-tags" id="filter-tags">
      <span class="filter-tag active" data-filter="all">ALL</span>
      <span class="filter-tag" data-filter="puzzle">🧩 PUZZLE</span>
      <span class="filter-tag" data-filter="aksi">⚡ AKSI</span>
      <span class="filter-tag" data-filter="speed">🏃 SPEED</span>
      <span class="filter-tag" data-filter="classic">🕹 KLASIK</span>
      <span class="filter-tag" data-filter="angka">🔢 ANGKA</span>
      <span class="filter-tag" data-filter="otak">🧠 OTAK</span>
    </div>
  `;

  // Add "no results" placeholder inside grid
  const noRes = document.createElement('div');
  noRes.id = 'no-results-msg';
  noRes.className = 'no-results-msg';
  noRes.textContent = '😅 GAME NOT FOUND...';
  grid.appendChild(noRes);

  section.insertBefore(bar, grid);

  document.getElementById('game-search').addEventListener('input', runFilter);

  document.getElementById('filter-tags').addEventListener('click', (e) => {
    const tag = e.target.closest('.filter-tag');
    if (!tag) return;
    document.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
    tag.classList.add('active');
    _activeFilter = tag.dataset.filter;
    runFilter();
  });
}

function runFilter() {
  const q     = (document.getElementById('game-search')?.value || '').toLowerCase().trim();
  const cards = document.querySelectorAll('.game-card[data-game]');
  let visible = 0;

  cards.forEach(card => {
    const id   = card.dataset.game;
    const cats = GAME_CATEGORIES[id] || [];
    const text = (card.textContent || '').toLowerCase();

    const matchCat  = _activeFilter === 'all' || cats.includes(_activeFilter);
    const matchText = !q || text.includes(q) || id.includes(q);

    const show = matchCat && matchText;
    card.classList.toggle('hidden', !show);
    if (show) visible++;
  });

  const noRes = document.getElementById('no-results-msg');
  if (noRes) noRes.classList.toggle('visible', visible === 0);
}

/* ─────────────────────────────────────────────────────
   FEATURE 6: STATS MODAL
───────────────────────────────────────────────────── */
const playCountStore = {
  get: (id) => parseInt(localStorage.getItem(`arcade_plays_${id}`) || '0'),
  inc: (id) => playCountStore.set(id, playCountStore.get(id) + 1),
  set: (id, v) => localStorage.setItem(`arcade_plays_${id}`, String(v)),
  total: () => GAME_META.reduce((s, g) => s + playCountStore.get(g.id), 0),
};

function initStatsModal() {
  const modal = document.createElement('div');
  modal.id = 'stats-modal';
  modal.innerHTML = `
    <div class="modal-overlay" id="stats-overlay"></div>
    <div class="stats-box">
      <button class="modal-close" id="stats-close-x" style="position:absolute;top:16px;right:16px">✕</button>
      <div class="stats-title">📊 PLAYER STATS</div>
      <div id="stats-content"></div>
      <button id="stats-close-btn">✕ TUTUP</button>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById('stats-overlay').addEventListener('click', closeStatsModal);
  document.getElementById('stats-close-x').addEventListener('click', closeStatsModal);
  document.getElementById('stats-close-btn').addEventListener('click', closeStatsModal);

  // Add Stats button to header
  const headerRight = document.querySelector('.header-right');
  if (headerRight) {
    const btn = document.createElement('button');
    btn.id = 'stats-btn';
    btn.textContent = '📊 STATS';
    btn.addEventListener('click', openStatsModal);
    const usernameBtn = document.getElementById('username-display');
    if (usernameBtn) usernameBtn.after(btn);
    else headerRight.appendChild(btn);
  }
}

function openStatsModal() {
  const modal = document.getElementById('stats-modal');
  if (!modal) return;
  modal.classList.add('active');
  renderStatsContent();
}

function closeStatsModal() {
  document.getElementById('stats-modal')?.classList.remove('active');
}

function renderStatsContent() {
  const content = document.getElementById('stats-content');
  if (!content) return;

  const level      = xpStore.level();
  const xp         = xpStore.get();
  const pct        = xpStore.pct();
  const toNext     = xpStore.toNext();
  const totalPlays = playCountStore.total();
  const withScore  = GAME_META.filter(g => localStorage.getItem(g.key)).length;

  // Find max score for bar proportions
  const maxScore = Math.max(1, ...GAME_META.map(g => parseFloat(localStorage.getItem(g.key) || '0')));

  content.innerHTML = `
    <div class="stats-summary">
      <div class="stat-summary-box">
        <div class="stat-summary-val">${totalPlays}</div>
        <div class="stat-summary-lbl">GAMES PLAYED</div>
      </div>
      <div class="stat-summary-box">
        <div class="stat-summary-val">${withScore}<span style="font-size:1rem;color:rgba(180,79,255,0.4)">/12</span></div>
        <div class="stat-summary-lbl">SCORED</div>
      </div>
      <div class="stat-summary-box">
        <div class="stat-summary-val">${xp}</div>
        <div class="stat-summary-lbl">TOTAL XP</div>
      </div>
    </div>

    <div class="stats-level-bar-wrap">
      <div class="stats-level-info">
        <span class="stats-level-name">LV.${level} ${LEVEL_TITLES[level] || 'LEGEND'}</span>
        <span class="stats-level-next">${toNext > 0 ? toNext + ' XP to next' : 'MAX LEVEL!'}</span>
      </div>
      <div class="stats-level-bar">
        <div class="stats-level-fill" id="sl-fill" style="width:0%"></div>
      </div>
    </div>

    <div class="stats-section-label">BEST SCORES</div>
    <div class="stats-games-list">
      ${GAME_META.map(g => {
        const raw   = localStorage.getItem(g.key);
        const score = raw ? parseFloat(raw) : null;
        const plays = playCountStore.get(g.id);
        const barW  = score != null ? Math.max(3, (score / maxScore) * 100).toFixed(1) : 0;
        const disp  = score != null ? `${raw} ${g.unit}` : '---';
        return `
          <div class="stat-game-row" onclick="typeof openGame==='function'&&openGame('${g.id}')">
            <div class="stat-game-icon">${g.icon}</div>
            <div class="stat-game-info">
              <div class="stat-game-name">${g.name}</div>
              <div class="stat-game-meta">
                <div class="stat-game-bar-wrap">
                  <div class="stat-game-bar" data-w="${barW}" style="width:0%;background:${g.color}80"></div>
                </div>
                <span class="stat-game-plays">${plays}x</span>
              </div>
            </div>
            <div class="stat-game-score" style="color:${score != null ? g.color : 'rgba(107,122,171,0.4)'}">
              ${disp}
            </div>
          </div>`;
      }).join('')}
    </div>
  `;

  // Animate bars after a tick
  requestAnimationFrame(() => {
    document.getElementById('sl-fill')?.style.setProperty('width', `${pct}%`);
    content.querySelectorAll('.stat-game-bar[data-w]').forEach(bar => {
      bar.style.width = bar.dataset.w + '%';
      bar.style.background = bar.style.background.replace('80', '');
    });
  });
}

/* ─────────────────────────────────────────────────────
   FEATURE 7: KEYBOARD SHORTCUTS
───────────────────────────────────────────────────── */
function initKeyboardShortcuts() {
  const overlay = document.createElement('div');
  overlay.id = 'shortcuts-overlay';
  overlay.innerHTML = `
    <div class="modal-overlay" id="sc-overlay"></div>
    <div class="shortcuts-box">
      <button class="modal-close" id="sc-close" style="position:absolute;top:16px;right:16px">✕</button>
      <div class="shortcuts-title">⌨️ SHORTCUTS</div>
      <div class="shortcuts-grid">
        <div class="shortcut-item"><span class="kbd">?</span><span class="shortcut-desc">Show shortcuts</span></div>
        <div class="shortcut-item"><span class="kbd">ESC</span><span class="shortcut-desc">Close modal</span></div>
        <div class="shortcut-item"><span class="kbd">1–9</span><span class="shortcut-desc">Open game 1–9</span></div>
        <div class="shortcut-item"><span class="kbd">M</span><span class="shortcut-desc">Toggle music</span></div>
        <div class="shortcut-item"><span class="kbd">S</span><span class="shortcut-desc">Toggle SFX</span></div>
        <div class="shortcut-item"><span class="kbd">T</span><span class="shortcut-desc">Cycle theme</span></div>
        <div class="shortcut-item"><span class="kbd">/</span><span class="shortcut-desc">Search games</span></div>
        <div class="shortcut-item"><span class="kbd">P</span><span class="shortcut-desc">Open stats</span></div>
      </div>
      <div class="shortcuts-hint">PRESS ESC OR CLICK OUTSIDE TO CLOSE</div>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById('sc-overlay').addEventListener('click', closeShortcuts);
  document.getElementById('sc-close').addEventListener('click', closeShortcuts);

  document.addEventListener('keydown', globalKeyHandler);
}

function closeShortcuts() { document.getElementById('shortcuts-overlay')?.classList.remove('active'); }

const GAME_ORDER = ['dino','guess','memory','click','word','reaction','math','snake','mole'];

function globalKeyHandler(e) {
  const active = document.activeElement;
  const isInput = active && ['INPUT','TEXTAREA','SELECT'].includes(active.tagName);
  const anyGame = !!document.querySelector('.game-modal.active');

  if (isInput) return;

  switch (e.key) {
    case '?':
      e.preventDefault();
      document.getElementById('shortcuts-overlay')?.classList.toggle('active');
      return;

    case '/':
      e.preventDefault();
      closeShortcuts();
      document.getElementById('game-search')?.focus();
      return;

    case 'm': case 'M':
      if (!anyGame) { e.preventDefault(); toggleBGM(); }
      return;

    case 's': case 'S':
      if (!anyGame) { e.preventDefault(); typeof toggleSound === 'function' && toggleSound(); }
      return;

    case 't': case 'T':
      if (!anyGame) { e.preventDefault(); cycleTheme(); }
      return;

    case 'p': case 'P':
      if (!anyGame) { e.preventDefault(); openStatsModal(); }
      return;

    case '1': case '2': case '3': case '4': case '5':
    case '6': case '7': case '8': case '9':
      if (!anyGame) {
        const g = GAME_ORDER[parseInt(e.key) - 1];
        if (g) { e.preventDefault(); typeof openGame === 'function' && openGame(g); }
      }
      return;
  }
}

/* ─────────────────────────────────────────────────────
   FEATURE 8: SCROLL TO TOP
───────────────────────────────────────────────────── */
function initScrollToTop() {
  const btn = document.createElement('button');
  btn.id = 'scroll-to-top';
  btn.title = 'Scroll to top';
  btn.innerHTML = '▲';
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(btn);

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 450);
  }, { passive: true });
}

/* ─────────────────────────────────────────────────────
   FEATURE 9: SWIPE DOWN TO CLOSE MODAL (MOBILE)
───────────────────────────────────────────────────── */
function initSwipeToClose() {
  let touchStartY = 0, touchStartX = 0;

  document.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - touchStartY;
    const dx = Math.abs(e.changedTouches[0].clientX - touchStartX);
    if (dy > 90 && dx < 50) {
      const modal = document.querySelector('.game-modal.active');
      if (modal) {
        const id = modal.id.replace('modal-', '');
        typeof closeGame === 'function' && closeGame(id);
      }
    }
  }, { passive: true });
}

/* ─────────────────────────────────────────────────────
   FEATURE 10: BACKGROUND CHIPTUNE MUSIC
───────────────────────────────────────────────────── */
// Chiptune: two-voice arpeggio over I-IV-V-I progression (C major)
const BGM_CHORDS = [
  [261.63, 329.63, 392.00], // C  maj
  [261.63, 329.63, 392.00],
  [349.23, 440.00, 523.25], // F  maj
  [349.23, 440.00, 523.25],
  [392.00, 493.88, 587.33], // G  maj
  [392.00, 493.88, 587.33],
  [261.63, 329.63, 523.25], // C  maj2
  [261.63, 329.63, 523.25],
];

let _bgmCtx    = null;
let _bgmGain   = null;
let _bgmTimer  = null;
let _bgmOn     = false;
let _bgmStep   = 0;
let _bgmChord  = 0;
const BGM_TEMPO = 140; // ms per note

function _bgmTick() {
  if (!_bgmOn || !_bgmCtx || !_bgmGain) return;
  const chord = BGM_CHORDS[_bgmChord % BGM_CHORDS.length];
  const freq  = chord[_bgmStep % chord.length];

  try {
    const osc = _bgmCtx.createOscillator();
    const env = _bgmCtx.createGain();
    osc.connect(env);
    env.connect(_bgmGain);
    osc.type = 'square';
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0.07, _bgmCtx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, _bgmCtx.currentTime + 0.13);
    osc.start();
    osc.stop(_bgmCtx.currentTime + 0.14);
  } catch (_) { /* ignore */ }

  _bgmStep++;
  if (_bgmStep >= chord.length * 2) { _bgmStep = 0; _bgmChord++; }
}

function startBGM() {
  try {
    if (!_bgmCtx) {
      _bgmCtx  = new (window.AudioContext || window.webkitAudioContext)();
      _bgmGain = _bgmCtx.createGain();
      _bgmGain.gain.value = 0.45;
      _bgmGain.connect(_bgmCtx.destination);
    }
    if (_bgmCtx.state === 'suspended') _bgmCtx.resume();
    _bgmOn    = true;
    _bgmTimer = setInterval(_bgmTick, BGM_TEMPO);
    _updateBGMBtn(true);
  } catch (err) {
    console.warn('[BGM] init failed:', err);
  }
}

function stopBGM() {
  _bgmOn = false;
  clearInterval(_bgmTimer);
  _bgmTimer = null;
  _updateBGMBtn(false);
}

function toggleBGM() { _bgmOn ? stopBGM() : startBGM(); }

function _updateBGMBtn(on) {
  const btn = document.getElementById('bgm-btn');
  if (!btn) return;
  btn.textContent = on ? '🎵 BGM ON' : '🎵 BGM OFF';
  btn.classList.toggle('playing', on);
}

function initBGMButton() {
  const headerRight = document.querySelector('.header-right');
  if (!headerRight) return;

  const btn = document.createElement('button');
  btn.id      = 'bgm-btn';
  btn.className = 'sound-toggle';
  btn.textContent = '🎵 BGM OFF';
  btn.style.color = '#b44fff';
  btn.style.background = 'rgba(180,79,255,0.08)';
  btn.style.borderColor = 'rgba(180,79,255,0.2)';
  btn.addEventListener('click', toggleBGM);

  const soundToggle = document.getElementById('sound-toggle');
  if (soundToggle) soundToggle.after(btn);
  else headerRight.prepend(btn);
}

/* ─────────────────────────────────────────────────────
   FEATURE 11: 3D CARD TILT
───────────────────────────────────────────────────── */
function initCardTilt() {
  if (window.matchMedia('(hover: none)').matches) return;

  document.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r   = card.getBoundingClientRect();
      const rx  = ((e.clientY - r.top  - r.height / 2) / (r.height / 2)) * -7;
      const ry  = ((e.clientX - r.left - r.width  / 2) / (r.width  / 2)) * 7;
      card.style.transform = `translateY(-6px) scale(1.01) perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      card.style.transition = 'transform 0.08s ease';
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.55s cubic-bezier(0.34,1.56,0.64,1)';
    });
  });
}

/* ─────────────────────────────────────────────────────
   FEATURE 12: FLOATING SCORE POPUP
───────────────────────────────────────────────────── */
function showFloatingScore(text, x, y) {
  const el = document.createElement('div');
  el.className = 'float-popup';
  el.textContent = text;
  el.style.left = `${x ?? window.innerWidth  / 2 - 40}px`;
  el.style.top  = `${y ?? window.innerHeight / 2 - 60}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

window.showFloatingScore = showFloatingScore; // expose globally

/* ─────────────────────────────────────────────────────
   FEATURE 13: SCREEN SHAKE
───────────────────────────────────────────────────── */
function screenShake() {
  const target = document.querySelector('.game-modal.active .modal-box') || document.body;
  target.classList.add('screen-shake');
  setTimeout(() => target.classList.remove('screen-shake'), 460);
}

window.screenShake = screenShake;

/* Patch existing sfxGameOver to trigger shake */
document.addEventListener('DOMContentLoaded', () => {
  const _orig = window.sfxGameOver;
  window.sfxGameOver = function () {
    typeof _orig === 'function' && _orig();
    screenShake();
  };
});

/* ─────────────────────────────────────────────────────
   FEATURE 14: PLAY COUNT + XP HOOK
───────────────────────────────────────────────────── */
/* Patch window.onScoreUpdate (defined in index.html inline script) */
document.addEventListener('DOMContentLoaded', () => {
  const _origOnScore = window.onScoreUpdate;
  window.onScoreUpdate = function (gameId) {
    typeof _origOnScore === 'function' && _origOnScore(gameId);
    playCountStore.inc(gameId);
    grantXP(gameId);
    updateXPBar();
  };
});

/* ─────────────────────────────────────────────────────
   FOOTER SHORTCUT HINT
───────────────────────────────────────────────────── */
function addFooterHint() {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  const hint = document.createElement('p');
  hint.className = 'footer-shortcuts-hint';
  hint.textContent = '⌨ PRESS ? FOR KEYBOARD SHORTCUTS';
  hint.addEventListener('click', () => document.getElementById('shortcuts-overlay')?.classList.toggle('active'));
  footer.appendChild(hint);
}

/* ─────────────────────────────────────────────────────
   MAIN INIT
───────────────────────────────────────────────────── */
function initEnhancements() {
  initSplashScreen();    // 1
  initThemeSwitcher();   // 2
  initCursorTrail();     // 3
  initXPBar();           // 4
  initGameFilter();      // 5
  initStatsModal();      // 6
  initKeyboardShortcuts(); // 7
  initScrollToTop();     // 8
  initSwipeToClose();    // 9
  initBGMButton();       // 10 — button only; BGM starts on user click (autoplay policy)
  addFooterHint();

  // Card tilt: defer until cards are fully rendered
  setTimeout(initCardTilt, 600);     // 11
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEnhancements);
} else {
  initEnhancements();
}
