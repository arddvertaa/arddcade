/**
 * game-2048.js
 * 2048 TILE PUZZLE
 * Color: Cyan (#00e5ff)
 *
 * Fitur:
 * - Grid 4×4 klasik
 * - Arrow keys + WASD + swipe (mobile)
 * - Ghost tile animation (CSS class swap)
 * - Deteksi win (2048) & game over
 * - Score akumulasi dari merge
 * - Best score ke localStorage
 */

const Game2048 = (() => {
  const SK   = 'arcade_2048_best';
  const ROWS = 4, COLS = 4;

  /* Neon tile palette */
  const TILE_STYLE = {
    2:    { bg:'rgba(0,229,255,0.12)', border:'#00e5ff', text:'#00e5ff', size:'1.6rem' },
    4:    { bg:'rgba(0,255,157,0.12)', border:'#00ff9d', text:'#00ff9d', size:'1.6rem' },
    8:    { bg:'rgba(255,230,0,0.12)', border:'#ffe600', text:'#ffe600', size:'1.6rem' },
    16:   { bg:'rgba(255,107,0,0.15)', border:'#ff6b00', text:'#ff6b00', size:'1.5rem' },
    32:   { bg:'rgba(255,45,120,0.15)', border:'#ff2d78', text:'#ff2d78', size:'1.5rem' },
    64:   { bg:'rgba(180,79,255,0.18)', border:'#b44fff', text:'#b44fff', size:'1.5rem' },
    128:  { bg:'rgba(0,229,255,0.25)', border:'#00e5ff', text:'#fff',    size:'1.3rem' },
    256:  { bg:'rgba(0,255,157,0.25)', border:'#00ff9d', text:'#fff',    size:'1.3rem' },
    512:  { bg:'rgba(255,230,0,0.28)', border:'#ffe600', text:'#fff',    size:'1.3rem' },
    1024: { bg:'rgba(255,45,120,0.30)', border:'#ff2d78', text:'#fff',   size:'1.1rem' },
    2048: { bg:'rgba(255,230,0,0.45)', border:'#ffe600', text:'#ffe600', size:'1.0rem' },
  };

  let grid = [];
  let score = 0;
  let gameOver = false;
  let won = false;

  /* ── Storage ── */
  function getBest() { return parseInt(localStorage.getItem(SK) || '0'); }
  function saveBest(s) { if (s > getBest()) { localStorage.setItem(SK, s); return true; } return false; }

  /* ── Grid helpers ── */
  function newGrid()       { return Array.from({ length: ROWS }, () => Array(COLS).fill(0)); }
  function emptyTiles()    { return grid.flatMap((row,r) => row.map((v,c) => v===0?{r,c}:null)).filter(Boolean); }
  function spawnTile() {
    const empties = emptyTiles();
    if (!empties.length) return;
    const { r, c } = empties[Math.floor(Math.random() * empties.length)];
    grid[r][c] = Math.random() < 0.85 ? 2 : 4;
  }

  /* ── Slide one row LEFT (core logic) ── */
  function slideLeft(row) {
    const nums    = row.filter(v => v !== 0);
    const merged  = [];
    let   added   = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] === nums[i + 1]) {
        const val = nums[i] * 2;
        merged.push(val);
        score += val;
        i++;
      } else {
        merged.push(nums[i]);
      }
    }
    while (merged.length < COLS) merged.push(0);
    return merged;
  }

  /* ── Transform grid then slide left ── */
  function transpose(g) {
    return Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => g[r][c]));
  }
  function flipH(g) { return g.map(row => [...row].reverse()); }

  function move(direction) {
    if (gameOver) return false;
    const prev    = JSON.stringify(grid);
    let   g       = grid.map(r => [...r]);

    if      (direction === 'left')  g = g.map(slideLeft);
    else if (direction === 'right') g = flipH(flipH(g).map(slideLeft));
    else if (direction === 'up')    g = transpose(transpose(g).map(slideLeft));
    else if (direction === 'down')  g = transpose(flipH(transpose(flipH(g)).map(slideLeft)));

    grid = g;
    const moved = JSON.stringify(grid) !== prev;
    if (moved) {
      spawnTile();
      if (grid.flat().includes(2048) && !won) { won = true; }
      if (!canMove()) gameOver = true;
    }
    return moved;
  }

  function canMove() {
    if (emptyTiles().length) return true;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (c < COLS-1 && grid[r][c] === grid[r][c+1]) return true;
        if (r < ROWS-1 && grid[r][c] === grid[r+1][c]) return true;
      }
    }
    return false;
  }

  /* ── Render ── */
  function render() {
    const best = getBest();
    return `
      <div class="g2048-game">
        <div class="game-title" style="color:#00e5ff;text-shadow:0 0 20px rgba(0,229,255,0.5)">🔢 2048</div>

        <div class="g2048-header">
          <div class="g2048-score-box">
            <div class="g2048-score-lbl">SKOR</div>
            <div class="g2048-score-val" id="g2048-score">0</div>
          </div>
          <div class="g2048-score-box">
            <div class="g2048-score-lbl">BEST</div>
            <div class="g2048-score-val" id="g2048-best">${best || 0}</div>
          </div>
          <button class="g2048-new-btn" onclick="Game2048.startNew()">NEW</button>
        </div>

        <div class="g2048-hint">← ↑ ↓ → / WASD / SWIPE</div>

        <div class="g2048-grid-wrap">
          <div class="g2048-bg-grid">
            ${Array(16).fill('<div class="g2048-bg-cell"></div>').join('')}
          </div>
          <div class="g2048-tile-layer" id="g2048-tiles"></div>
        </div>

        <div id="g2048-overlay" style="display:none" class="g2048-overlay"></div>
      </div>
    `;
  }

  function renderTiles() {
    const layer = document.getElementById('g2048-tiles');
    if (!layer) return;
    layer.innerHTML = grid.flatMap((row, r) =>
      row.map((val, c) => {
        if (!val) return '';
        const st  = TILE_STYLE[val] || TILE_STYLE[2048];
        const pct = (100 / COLS);
        return `
          <div class="g2048-tile g2048-tile-new"
            style="
              left:${c * pct}%;top:${r * pct}%;
              width:${pct}%;height:${pct}%;
              background:${st.bg};
              border:2px solid ${st.border};
              color:${st.text};
              font-size:${st.size};
              box-shadow:0 0 16px ${st.border}55;
            ">
            ${val >= 1000 ? `<span style="font-size:0.8em">${val}</span>` : val}
          </div>
        `;
      })
    ).join('');

    document.getElementById('g2048-score').textContent = score;

    const bestEl = document.getElementById('g2048-best');
    if (bestEl) bestEl.textContent = Math.max(score, getBest());

    // Remove animation class after frame
    requestAnimationFrame(() => {
      layer.querySelectorAll('.g2048-tile-new').forEach(el => el.classList.remove('g2048-tile-new'));
    });
  }

  function showOverlay(msg, sub, color) {
    const el = document.getElementById('g2048-overlay');
    if (!el) return;
    el.style.display = 'flex';
    el.innerHTML = `
      <div style="text-align:center">
        <div style="font-family:var(--font-display);font-weight:900;font-size:2rem;color:${color};letter-spacing:4px;text-shadow:0 0 30px ${color}88">${msg}</div>
        <div style="font-family:var(--font-pixel);font-size:0.45rem;color:var(--text-muted);margin:10px 0;letter-spacing:1px">${sub}</div>
        <button class="g2048-new-btn" style="margin-top:8px" onclick="Game2048.startNew()">🔄 MAIN LAGI</button>
      </div>
    `;
  }

  /* ── Init / Start ── */
  function init() {
    document.getElementById('g2048-game-container').innerHTML = render();
    startNew();
    setupKeyboard();
    setupSwipe();
  }

  function startNew() {
    grid     = newGrid();
    score    = 0;
    gameOver = false;
    won      = false;
    spawnTile();
    spawnTile();
    const overlay = document.getElementById('g2048-overlay');
    if (overlay) overlay.style.display = 'none';
    renderTiles();
  }

  /* ── Input handling ── */
  let _keyBound = false;
  function setupKeyboard() {
    if (_keyBound) return;
    _keyBound = true;
    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('modal-2048');
      if (!modal?.classList.contains('active')) return;
      const map = { ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down',
                    a:'left', d:'right', w:'up', s:'down' };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      if (move(dir)) {
        typeof sfxClick === 'function' && sfxClick();
        renderTiles();
        checkEnd();
      }
    });
  }

  let _swipeBound = false, _swipeStartX = 0, _swipeStartY = 0;
  function setupSwipe() {
    if (_swipeBound) return;
    _swipeBound = true;
    const getGrid = () => document.getElementById('g2048-tiles');
    document.addEventListener('touchstart', (e) => {
      if (!getGrid()) return;
      _swipeStartX = e.touches[0].clientX;
      _swipeStartY = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      if (!getGrid()) return;
      const modal = document.getElementById('modal-2048');
      if (!modal?.classList.contains('active')) return;
      const dx = e.changedTouches[0].clientX - _swipeStartX;
      const dy = e.changedTouches[0].clientY - _swipeStartY;
      const absDx = Math.abs(dx), absDy = Math.abs(dy);
      if (Math.max(absDx, absDy) < 30) return;
      const dir = absDx > absDy ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (move(dir)) { typeof sfxClick === 'function' && sfxClick(); renderTiles(); checkEnd(); }
    }, { passive: true });
  }

  function checkEnd() {
    if (won) {
      const isNew = saveBest(score);
      typeof sfxWin === 'function' && sfxWin();
      typeof launchConfetti === 'function' && launchConfetti();
      showOverlay('🏆 2048!', `SKOR: ${score}${isNew?' — NEW BEST!':''}`, '#ffe600');
      typeof onScoreUpdate === 'function' && onScoreUpdate('2048');
      won = false; // allow continue
    } else if (gameOver) {
      saveBest(score);
      typeof sfxGameOver === 'function' && sfxGameOver();
      showOverlay('💀 GAME OVER', `SKOR: ${score} | BEST: ${getBest()}`, '#ff2d78');
      typeof onScoreUpdate === 'function' && onScoreUpdate('2048');
    }
  }

  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-2048', 'lb-2048'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' pts';
    });
  }

  return { init, startNew, updateLeaderboard, getBest };
})();
