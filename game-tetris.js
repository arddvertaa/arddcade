/**
 * GAME 12: TETRIS
 * Warna: Magenta/Hot Pink (#ff47ab)
 * Canvas-based Tetris with pixel/arcade styling
 */
const TetrisGame = (() => {
  const SK = 'arcade_tetris_best';
  const COLS = 10, ROWS = 20, CELL = 22;
  const PIECES = [
    { shape: [[1,1,1,1]], color: '#00d4ff' },           // I
    { shape: [[1,1],[1,1]], color: '#ffe600' },          // O
    { shape: [[0,1,0],[1,1,1]], color: '#b44fff' },      // T
    { shape: [[1,0,0],[1,1,1]], color: '#ff6b00' },      // L
    { shape: [[0,0,1],[1,1,1]], color: '#00d4ff' },      // J
    { shape: [[0,1,1],[1,1,0]], color: '#00ff9d' },      // S
    { shape: [[1,1,0],[0,1,1]], color: '#ff2d78' },      // Z
  ];

  const SPECIAL_PIECES = [
    { shape: [[1]], color: '#ffffff', chance: 0.05 },    // Rare 1x1 block
  ];

  let grid = [], currentPiece = null, nextPiece = null, pos = { x: 0, y: 0 };
  let score = 0, lines = 0, level = 1, combo = 0, gameLoop = null, running = false, paused = false;
  let dropInterval = 800, lastDrop = 0, canvas, ctx, nextCanvas, nextCtx;

  function getBest() { return parseInt(localStorage.getItem(SK) || '0'); }
  function saveBest(s) { if (s > getBest()) { localStorage.setItem(SK, s); return true; } return false; }

  function newGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function randomPiece() {
    if (Math.random() < 0.05) { // 5% chance for special piece
       const sp = SPECIAL_PIECES[0];
       return { shape: sp.shape.map(r => [...r]), color: sp.color, isSpecial: true };
    }
    const p = PIECES[Math.floor(Math.random() * PIECES.length)];
    return { shape: p.shape.map(r => [...r]), color: p.color };
  }

  function rotate(shape) {
    const rows = shape.length, cols = shape[0].length;
    const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = shape[r][c];
    }
    return rotated;
  }

  function canPlace(shape, px, py) {
    for (let r = 0; r < shape.length; r++) for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        const nx = px + c, ny = py + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
        if (ny >= 0 && grid[ny][nx]) return false;
      }
    }
    return true;
  }

  function place() {
    const { shape, color } = currentPiece;
    for (let r = 0; r < shape.length; r++) for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        const ny = pos.y + r, nx = pos.x + c;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) grid[ny][nx] = color;
      }
    }
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r].every(c => c !== null)) {
        grid.splice(r, 1);
        grid.unshift(Array(COLS).fill(null));
        cleared++;
        r++; // recheck this row
      }
    }
    if (cleared > 0) {
      combo++;
      const pts = [0, 100, 300, 500, 800][cleared] || 800;
      const comboBonus = combo > 1 ? combo * 50 : 0;
      score += (pts * level) + comboBonus;
      lines += cleared;
      
      const oldLevel = level;
      level = Math.floor(lines / 10) + 1;
      if (level > oldLevel) {
        sfxWin(); 
        flashEffect();
      } else {
        sfxCorrect();
      }
      
      dropInterval = Math.max(100, 800 - (level - 1) * 70);
      updateUI();
    } else {
      combo = 0;
    }
  }

  function flashEffect() {
    if (!canvas) return;
    canvas.style.filter = 'brightness(2) saturate(2)';
    setTimeout(() => { if(canvas) canvas.style.filter = ''; }, 150);
  }

  function getTheme() {
    const themes = [
      { bg: '#060810', grid: 'rgba(255,71,171,0.06)' },
      { bg: '#0a0610', grid: 'rgba(0,212,255,0.06)' },
      { bg: '#06100a', grid: 'rgba(0,255,157,0.06)' },
      { bg: '#100a06', grid: 'rgba(255,230,0,0.06)' },
      { bg: '#10060a', grid: 'rgba(180,79,255,0.06)' }
    ];
    return themes[(level - 1) % themes.length];
  }

  function spawn() {
    currentPiece = nextPiece || randomPiece();
    nextPiece = randomPiece();
    pos.x = Math.floor((COLS - currentPiece.shape[0].length) / 2);
    pos.y = -currentPiece.shape.length + 1;
    drawNext();
    if (!canPlace(currentPiece.shape, pos.x, pos.y + 1) && pos.y <= 0) {
      // Check if spawn position is blocked
      if (!canPlace(currentPiece.shape, pos.x, pos.y)) {
        endGame();
        return false;
      }
    }
    return true;
  }

  function moveDown() {
    if (canPlace(currentPiece.shape, pos.x, pos.y + 1)) {
      pos.y++;
    } else {
      place();
      clearLines();
      if (!spawn()) return;
    }
    draw();
  }

  function moveLeft() {
    if (canPlace(currentPiece.shape, pos.x - 1, pos.y)) { pos.x--; sfxClick(); draw(); }
  }

  function moveRight() {
    if (canPlace(currentPiece.shape, pos.x + 1, pos.y)) { pos.x++; sfxClick(); draw(); }
  }

  function rotatePiece() {
    const rotated = rotate(currentPiece.shape);
    if (canPlace(rotated, pos.x, pos.y)) {
      currentPiece.shape = rotated;
      sfxClick();
      draw();
    } else if (canPlace(rotated, pos.x - 1, pos.y)) {
      pos.x--; currentPiece.shape = rotated; sfxClick(); draw();
    } else if (canPlace(rotated, pos.x + 1, pos.y)) {
      pos.x++; currentPiece.shape = rotated; sfxClick(); draw();
    }
  }

  function hardDrop() {
    while (canPlace(currentPiece.shape, pos.x, pos.y + 1)) pos.y++;
    place();
    clearLines();
    spawn();
    draw();
  }

  function draw() {
    if (!ctx) return;
    const theme = getTheme();
    
    // Background
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

    // Grid lines
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 0.5;
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(COLS * CELL, r * CELL); ctx.stroke();
    }
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, ROWS * CELL); ctx.stroke();
    }

    // Placed blocks
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (grid[r][c]) {
        drawBlock(ctx, c, r, grid[r][c]);
      }
    }

    // Ghost piece
    if (currentPiece) {
      let ghostY = pos.y;
      while (canPlace(currentPiece.shape, pos.x, ghostY + 1)) ghostY++;
      for (let r = 0; r < currentPiece.shape.length; r++) for (let c = 0; c < currentPiece.shape[r].length; c++) {
        if (currentPiece.shape[r][c]) {
          const gy = ghostY + r, gx = pos.x + c;
          if (gy >= 0 && gy < ROWS) {
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            ctx.fillRect(gx * CELL + 1, gy * CELL + 1, CELL - 2, CELL - 2);
            ctx.strokeStyle = currentPiece.color + '44';
            ctx.lineWidth = 1;
            ctx.strokeRect(gx * CELL + 1, gy * CELL + 1, CELL - 2, CELL - 2);
          }
        }
      }
    }

    // Current piece
    if (currentPiece) {
      for (let r = 0; r < currentPiece.shape.length; r++) for (let c = 0; c < currentPiece.shape[r].length; c++) {
        if (currentPiece.shape[r][c]) {
          const dy = pos.y + r, dx = pos.x + c;
          if (dy >= 0) drawBlock(ctx, dx, dy, currentPiece.color, currentPiece.isSpecial);
        }
      }
    }
  }

  function drawBlock(context, x, y, color, special = false) {
    const px = x * CELL, py = y * CELL;
    context.fillStyle = color;
    context.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
    
    if (special) {
      context.strokeStyle = '#fff';
      context.lineWidth = 2;
      context.strokeRect(px + 3, py + 3, CELL - 6, CELL - 6);
    } else {
      // Highlight
      context.fillStyle = 'rgba(255,255,255,0.25)';
      context.fillRect(px + 1, py + 1, CELL - 2, 2);
      context.fillRect(px + 1, py + 1, 2, CELL - 2);
      // Shadow
      context.fillStyle = 'rgba(0,0,0,0.3)';
      context.fillRect(px + CELL - 3, py + 1, 2, CELL - 2);
      context.fillRect(px + 1, py + CELL - 3, CELL - 2, 2);
    }
  }

  function drawNext() {
    if (!nextCtx || !nextPiece) return;
    const nc = nextCanvas;
    nextCtx.fillStyle = '#060810';
    nextCtx.fillRect(0, 0, nc.width, nc.height);
    const s = nextPiece.shape;
    const ox = Math.floor((4 - s[0].length) / 2);
    const oy = Math.floor((4 - s.length) / 2);
    for (let r = 0; r < s.length; r++) for (let c = 0; c < s[r].length; c++) {
      if (s[r][c]) {
        const px = (ox + c) * 18, py = (oy + r) * 18;
        nextCtx.fillStyle = nextPiece.color;
        nextCtx.fillRect(px + 1, py + 1, 16, 16);
        nextCtx.fillStyle = 'rgba(255,255,255,0.2)';
        nextCtx.fillRect(px + 1, py + 1, 16, 2);
      }
    }
  }

  function updateUI() {
    const se = document.getElementById('tetris-score'), le = document.getElementById('tetris-lines'), lv = document.getElementById('tetris-level'), cb = document.getElementById('tetris-combo'), cbb = document.getElementById('tetris-combo-box');
    if (se) se.textContent = score;
    if (le) le.textContent = lines;
    if (lv) lv.textContent = level;
    if (cb) cb.textContent = combo > 1 ? `x${combo} COMBO!` : '';
    if (cbb) cbb.style.display = combo > 1 ? 'flex' : 'none';
  }

  function gameStep(ts) {
    if (!running || paused) { if (running) gameLoop = requestAnimationFrame(gameStep); return; }
    if (ts - lastDrop > dropInterval) { moveDown(); lastDrop = ts; }
    gameLoop = requestAnimationFrame(gameStep);
  }

  function render() {
    const best = getBest();
    return `<div class="tetris-game">
      <div class="game-title game-title-shared" style="color:#ff47ab">🎮 TETRIS</div>
      <div class="tetris-layout">
        <div class="tetris-main">
          <canvas id="tetris-canvas" width="${COLS * CELL}" height="${ROWS * CELL}"></canvas>
        </div>
        <div class="tetris-sidebar">
          <div class="tetris-next-label">NEXT</div>
          <canvas id="tetris-next" width="72" height="72"></canvas>
          <div class="tetris-info-box"><div class="tetris-info-val" id="tetris-score">0</div><div class="tetris-info-lbl">SKOR</div></div>
          <div class="tetris-info-box"><div class="tetris-info-val" id="tetris-lines">0</div><div class="tetris-info-lbl">LINES</div></div>
          <div class="tetris-info-box"><div class="tetris-info-val" id="tetris-level">1</div><div class="tetris-info-lbl">LEVEL</div></div>
          <div class="tetris-info-box" id="tetris-combo-box" style="border-color:var(--neon-yellow);display:none"><div class="tetris-info-val" id="tetris-combo" style="color:var(--neon-yellow);font-size:0.5rem"></div></div>
          <div class="tetris-info-box"><div class="tetris-info-val">${best || '---'}</div><div class="tetris-info-lbl">BEST</div></div>
        </div>
      </div>
      <div class="tetris-controls">
        <button class="tetris-ctrl-btn" onclick="TetrisGame.moveLeft()">◀</button>
        <button class="tetris-ctrl-btn" onclick="TetrisGame.rotatePiece()">🔄</button>
        <button class="tetris-ctrl-btn" onclick="TetrisGame.moveDown()">▼</button>
        <button class="tetris-ctrl-btn" onclick="TetrisGame.moveRight()">▶</button>
        <button class="tetris-ctrl-btn tetris-drop-btn" onclick="TetrisGame.hardDrop()">⏬</button>
      </div>
      <button class="tetris-start-btn" id="tetris-start-btn" onclick="TetrisGame.start()">🎮 MULAI!</button>
    </div>`;
  }

  function init() {
    stop();
    score = 0; lines = 0; level = 1; dropInterval = 800; paused = false;
    document.getElementById('tetris-game-container').innerHTML = render();
    canvas = document.getElementById('tetris-canvas');
    ctx = canvas ? canvas.getContext('2d') : null;
    nextCanvas = document.getElementById('tetris-next');
    nextCtx = nextCanvas ? nextCanvas.getContext('2d') : null;
    drawIdle();
  }

  function drawIdle() {
    if (!ctx) return;
    ctx.fillStyle = '#060810';
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    ctx.fillStyle = 'rgba(255,71,171,0.05)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ctx.fillRect(c * CELL, r * CELL, CELL - 1, CELL - 1);
    ctx.fillStyle = 'rgba(255,71,171,0.6)';
    ctx.font = 'bold 14px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS START', COLS * CELL / 2, ROWS * CELL / 2);
  }

  function start() {
    grid = newGrid();
    score = 0; lines = 0; level = 1; dropInterval = 800; running = true; paused = false;
    nextPiece = randomPiece();
    spawn();
    updateUI();
    draw();
    const btn = document.getElementById('tetris-start-btn');
    if (btn) btn.style.display = 'none';
    lastDrop = performance.now();
    gameLoop = requestAnimationFrame(gameStep);
  }

  function endGame() {
    running = false;
    if (gameLoop) cancelAnimationFrame(gameLoop);
    const isNew = saveBest(score);
    sfxGameOver();
    if (isNew) launchConfetti();

    setTimeout(() => {
      if (!ctx) return;
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      ctx.fillStyle = '#ff47ab';
      ctx.font = 'bold 18px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', COLS * CELL / 2, ROWS * CELL / 2 - 20);
      ctx.fillStyle = '#ffe600';
      ctx.font = 'bold 14px Orbitron, sans-serif';
      ctx.fillText(`Score: ${score}`, COLS * CELL / 2, ROWS * CELL / 2 + 10);
      ctx.fillText(`Lines: ${lines}`, COLS * CELL / 2, ROWS * CELL / 2 + 30);
      if (isNew) {
        ctx.fillStyle = '#ffe600';
        ctx.font = 'bold 10px "Press Start 2P", monospace';
        ctx.fillText('★ NEW BEST! ★', COLS * CELL / 2, ROWS * CELL / 2 + 55);
      }
      const btn = document.getElementById('tetris-start-btn');
      if (btn) { btn.style.display = 'block'; btn.textContent = '🔄 MAIN LAGI'; btn.onclick = () => TetrisGame.start(); }
    }, 200);
    onScoreUpdate('tetris');
  }

  function stop() {
    running = false;
    if (gameLoop) cancelAnimationFrame(gameLoop);
  }

  // Keyboard controls
  document.addEventListener('keydown', e => {
    if (!running || paused) return;
    const modal = document.getElementById('modal-tetris');
    if (!modal || !modal.classList.contains('active')) return;
    switch (e.key) {
      case 'ArrowLeft': case 'a': moveLeft(); e.preventDefault(); break;
      case 'ArrowRight': case 'd': moveRight(); e.preventDefault(); break;
      case 'ArrowDown': case 's': moveDown(); e.preventDefault(); break;
      case 'ArrowUp': case 'w': rotatePiece(); e.preventDefault(); break;
      case ' ': hardDrop(); e.preventDefault(); break;
    }
  });

  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-tetris', 'lb-tetris'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' pts';
    });
  }

  return { init, start, stop, moveLeft, moveRight, moveDown: moveDown, rotatePiece, hardDrop, updateLeaderboard, getBest };
})();
