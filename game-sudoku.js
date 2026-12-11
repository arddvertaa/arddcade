/**
 * GAME 11: SUDOKU PUZZLE
 * Warna: Teal/Cyan (#00e5c1)
 * Arcade pixel-style Sudoku with 3 difficulties
 */
const SudokuGame = (() => {
  const SK = 'arcade_sudoku_best';
  let board = [], solution = [], selected = null, errors = 0, timerInt = null, timeLeft = 0, started = false, completed = false;

  function getBest() { return parseInt(localStorage.getItem(SK) || '0'); }
  function saveBest(s) { const p = getBest(); if (!p || s < p) { localStorage.setItem(SK, s); return true; } return false; }

  // Generate a valid solved Sudoku board
  function generateSolution() {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    function isValid(b, r, c, n) {
      for (let i = 0; i < 9; i++) { if (b[r][i] === n || b[i][c] === n) return false; }
      const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
      for (let i = br; i < br + 3; i++) for (let j = bc; j < bc + 3; j++) { if (b[i][j] === n) return false; }
      return true;
    }
    function fill(b) {
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
        if (b[r][c] === 0) {
          const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
          for (const n of nums) { if (isValid(b, r, c, n)) { b[r][c] = n; if (fill(b)) return true; b[r][c] = 0; } }
          return false;
        }
      }
      return true;
    }
    fill(b);
    return b;
  }

  function makePuzzle(diff) {
    const sol = generateSolution();
    const puzzle = sol.map(r => [...r]);
    const removeMap = { easy: 35, normal: 45, hard: 55 };
    let toRemove = removeMap[diff] || 45;
    const cells = [];
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) cells.push([r, c]);
    cells.sort(() => Math.random() - 0.5);
    for (let i = 0; i < toRemove && i < cells.length; i++) {
      puzzle[cells[i][0]][cells[i][1]] = 0;
    }
    return { puzzle, solution: sol };
  }

  function render() {
    const best = getBest();
    const diff = (typeof difficulties !== 'undefined' && difficulties.sudoku) || 'normal';
    const data = makePuzzle(diff);
    board = data.puzzle.map(r => [...r]);
    solution = data.solution;

    // Set time limit based on difficulty
    const timeLimits = { easy: 600, normal: 420, hard: 240 };
    timeLeft = timeLimits[diff] || 420;

    let boardHTML = '<div class="sudoku-board" id="sudoku-board">';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        const isGiven = val !== 0;
        const borderR = (c + 1) % 3 === 0 && c < 8 ? 'sudoku-border-r' : '';
        const borderB = (r + 1) % 3 === 0 && r < 8 ? 'sudoku-border-b' : '';
        boardHTML += `<div class="sudoku-cell ${isGiven ? 'sudoku-given' : 'sudoku-empty'} ${borderR} ${borderB}" 
          id="scell-${r}-${c}" onclick="SudokuGame.selectCell(${r},${c})" data-r="${r}" data-c="${c}">${val || ''}</div>`;
      }
    }
    boardHTML += '</div>';

    let numPad = '<div class="sudoku-numpad">';
    for (let n = 1; n <= 9; n++) {
      numPad += `<button class="sudoku-num-btn" onclick="SudokuGame.placeNum(${n})">${n}</button>`;
    }
    numPad += `<button class="sudoku-num-btn sudoku-erase-btn" onclick="SudokuGame.placeNum(0)">✕</button>`;
    numPad += '</div>';

    return `<div class="sudoku-game">
      <div class="game-title game-title-shared" style="color:#00e5c1">🧩 SUDOKU</div>
      <div style="text-align:center;margin-bottom:8px"><span class="diff-indicator diff-${diff}">${diff.toUpperCase()}</span></div>
      <div class="sudoku-stats">
        <div class="sudoku-stat"><div class="sudoku-stat-val" id="sudoku-timer">${fmtTimer(timeLeft)}</div><div class="sudoku-stat-lbl">WAKTU</div></div>
        <div class="sudoku-stat"><div class="sudoku-stat-val" id="sudoku-errors">0</div><div class="sudoku-stat-lbl">ERROR</div></div>
        <div class="sudoku-stat"><div class="sudoku-stat-val">${best ? formatTime(best) : '---'}</div><div class="sudoku-stat-lbl">BEST</div></div>
      </div>
      ${boardHTML}
      ${numPad}
      <button class="sudoku-restart-btn" onclick="SudokuGame.init()">🔄 PUZZLE BARU</button>
    </div>`;
  }

  function init() {
    clearInterval(timerInt);
    selected = null; errors = 0; started = false; completed = false;
    document.getElementById('sudoku-game-container').innerHTML = render();
  }

  function startTimer() {
    if (started) return;
    started = true;
    timerInt = setInterval(() => {
      timeLeft--;
      const el = document.getElementById('sudoku-timer');
      if (el) {
        el.textContent = fmtTimer(timeLeft);
        if (timeLeft <= 30) el.style.color = '#ff2d78';
      }
      if (timeLeft <= 0) {
        clearInterval(timerInt);
        endGame(false);
      }
    }, 1000);
  }

  function fmtTimer(s) {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  function selectCell(r, c) {
    if (completed) return;
    if (board[r][c] !== 0 && solution[r][c] === board[r][c]) return;
    document.querySelectorAll('.sudoku-cell').forEach(el => el.classList.remove('sudoku-selected'));
    const el = document.getElementById(`scell-${r}-${c}`);
    if (el) { el.classList.add('sudoku-selected'); }
    selected = { r, c };
  }

  function placeNum(n) {
    if (!selected || completed) return;
    if (!started) startTimer();
    const { r, c } = selected;
    const el = document.getElementById(`scell-${r}-${c}`);
    if (!el || el.classList.contains('sudoku-given')) return;

    if (n === 0) {
      board[r][c] = 0;
      el.textContent = '';
      el.classList.remove('sudoku-wrong', 'sudoku-correct');
      sfxClick();
      return;
    }

    board[r][c] = n;
    el.textContent = n;

    if (n === solution[r][c]) {
      el.classList.remove('sudoku-wrong');
      el.classList.add('sudoku-correct');
      sfxCorrect();
      if (checkComplete()) { endGame(true); }
    } else {
      el.classList.remove('sudoku-correct');
      el.classList.add('sudoku-wrong');
      errors++;
      const errEl = document.getElementById('sudoku-errors');
      if (errEl) errEl.textContent = errors;
      sfxWrong();
      if (errors >= 5) endGame(false);
    }
  }

  function checkComplete() {
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
    return true;
  }

  function endGame(win) {
    completed = true;
    clearInterval(timerInt);
    
    const diff = (typeof difficulties !== 'undefined' && difficulties.sudoku) || 'normal';
    const timeLimits = { easy: 600, normal: 420, hard: 240 };
    const elapsed = timeLimits[diff] - timeLeft;

    let isNew = false;
    if (win) {
      isNew = saveBest(elapsed);
      sfxWin();
      if (isNew) launchConfetti();
    } else {
      sfxGameOver();
    }

    const container = document.getElementById('sudoku-board');
    if (container) {
      const title = win ? '🏆 SELESAI!' : '💀 GAME OVER';
      const color = win ? '#00e5c1' : '#ff2d78';
      const sub = win ? `Waktu: <span style="color:#00e5c1">${fmtTimer(elapsed)}</span> | Error: <span style="color:#00e5c1">${errors}</span>` : 
                       (timeLeft <= 0 ? 'Waktu habis!' : 'Terlalu banyak error!');
      
      container.insertAdjacentHTML('afterend', `
        <div style="text-align:center;padding:16px 0;animation:slideDown 0.5s ease">
          <div style="font-family:var(--font-display);font-size:2rem;font-weight:900;color:${color};text-shadow:0 0 30px ${win?'rgba(0,229,193,0.6)':'rgba(255,45,120,0.6)'}">${title}</div>
          <div style="font-family:var(--font-display);font-size:1rem;color:var(--text-muted);margin:8px 0">${sub}</div>
          ${isNew ? '<div style="font-family:var(--font-pixel);font-size:0.45rem;color:var(--neon-yellow);margin:6px 0;letter-spacing:2px">⭐ NEW BEST! ⭐</div>' : ''}
        </div>`);
    }
    onScoreUpdate('sudoku');
  }

  // Keyboard support
  document.addEventListener('keydown', e => {
    if (!selected || completed) return;
    const modal = document.getElementById('modal-sudoku');
    if (!modal || !modal.classList.contains('active')) return;
    const n = parseInt(e.key);
    if (n >= 1 && n <= 9) { placeNum(n); e.preventDefault(); }
    if (e.key === 'Backspace' || e.key === 'Delete') { placeNum(0); e.preventDefault(); }
  });

  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-sudoku', 'lb-sudoku'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = formatTime(best);
    });
  }

  return { init, selectCell, placeNum, updateLeaderboard, getBest };
})();
