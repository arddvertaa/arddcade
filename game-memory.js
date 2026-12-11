/**
 * js/game-memory.js
 * MEMORY GAME — Card Matching Game
 *
 * Fitur:
 * - 16 kartu (8 pasang emoji)
 * - Timer sejak kartu pertama diklik
 * - Hitung berapa percobaan
 * - Simpan best time ke localStorage
 * - Animasi flip kartu 3D
 */

const MemoryGame = (() => {
  const STORAGE_KEY = 'arcade_memory_best';

  const EMOJIS = ['🦊', '🐉', '🌙', '⚡', '🎮', '💎', '🔥', '🎯'];

  let cards = [];
  let flipped = [];
  let matched = 0;
  let moves = 0;
  let timerInterval = null;
  let startTime = null;
  let elapsed = 0;
  let gameStarted = false;
  let locked = false;

  /* ── Best score ── */
  function getBest() {
    return parseInt(localStorage.getItem(STORAGE_KEY) || '0');
  }
  function saveBest(secs) {
    const prev = getBest();
    if (!prev || secs < prev) {
      localStorage.setItem(STORAGE_KEY, secs);
      return true;
    }
    return false;
  }
  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  /* ── Shuffle ── */
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ── Render ── */
  function render() {
    const best = getBest();
    cards = shuffle([...EMOJIS, ...EMOJIS]).map((emoji, idx) => ({
      id: idx, emoji, isFlipped: false, isMatched: false
    }));

    return `
      <div class="memory-game">
        <div class="game-title">🧠 MEMORY GAME</div>
        <div class="mem-stats">
          <div class="mem-stat">
            <div class="ms-val" id="mem-timer">0s</div>
            <div class="ms-lbl">WAKTU</div>
          </div>
          <div class="mem-stat">
            <div class="ms-val" id="mem-moves">0</div>
            <div class="ms-lbl">PERCOBAAN</div>
          </div>
          <div class="mem-stat">
            <div class="ms-val" id="mem-matched">0/8</div>
            <div class="ms-lbl">COCOK</div>
          </div>
          <div class="mem-stat">
            <div class="ms-val">${best ? formatTime(best) : '---'}</div>
            <div class="ms-lbl">BEST</div>
          </div>
        </div>

        <div class="mem-board" id="mem-board">
          ${cards.map(c => `
            <div class="memory-game mem-card" id="mcard-${c.id}" onclick="MemoryGame.flip(${c.id})">
              <div class="mem-card-inner">
                <div class="mem-card-front">?</div>
                <div class="mem-card-back">${c.emoji}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <button class="mem-restart-btn" onclick="MemoryGame.restart()">🔄 SHUFFLE & MAIN LAGI</button>
      </div>
    `;
  }

  /* ── Init ── */
  function init() {
    flipped = [];
    matched = 0;
    moves = 0;
    gameStarted = false;
    locked = false;
    elapsed = 0;
    clearInterval(timerInterval);

    document.getElementById('memory-game-container').innerHTML = render();
  }

  /* ── Start timer on first click ── */
  function startTimer() {
    if (gameStarted) return;
    gameStarted = true;
    startTime = Date.now();
    timerInterval = setInterval(() => {
      elapsed = Math.floor((Date.now() - startTime) / 1000);
      const el = document.getElementById('mem-timer');
      if (el) el.textContent = formatTime(elapsed);
    }, 500);
  }

  /* ── Flip card ── */
  function flip(id) {
    if (locked) return;
    const card = cards.find(c => c.id === id);
    if (!card || card.isFlipped || card.isMatched) return;

    startTimer();

    card.isFlipped = true;
    const el = document.getElementById(`mcard-${id}`);
    el.classList.add('flipped');

    flipped.push(card);

    if (flipped.length === 2) {
      locked = true;
      moves++;
      const movEl = document.getElementById('mem-moves');
      if (movEl) movEl.textContent = moves;

      const [a, b] = flipped;
      if (a.emoji === b.emoji) {
        // Match!
        setTimeout(() => {
          document.getElementById(`mcard-${a.id}`).classList.add('matched');
          document.getElementById(`mcard-${b.id}`).classList.add('matched');
          a.isMatched = b.isMatched = true;
          matched++;
          const matchEl = document.getElementById('mem-matched');
          if (matchEl) matchEl.textContent = `${matched}/8`;
          flipped = [];
          locked = false;
          if (matched === 8) endGame();
        }, 400);
      } else {
        // No match — flip back
        setTimeout(() => {
          const elA = document.getElementById(`mcard-${a.id}`);
          const elB = document.getElementById(`mcard-${b.id}`);
          if (elA) elA.classList.remove('flipped');
          if (elB) elB.classList.remove('flipped');
          a.isFlipped = b.isFlipped = false;
          flipped = [];
          locked = false;
        }, 900);
      }
    }
  }

  /* ── End game ── */
  function endGame() {
    clearInterval(timerInterval);
    const isNew = saveBest(elapsed);

    setTimeout(() => {
      const board = document.getElementById('mem-board');
      if (!board) return;
      board.insertAdjacentHTML('afterend', `
        <div style="text-align:center;padding:16px 0;animation:slideDown 0.5s ease">
          <div style="font-family:var(--font-display);font-size:2rem;font-weight:900;color:var(--neon-green);text-shadow:0 0 30px rgba(0,255,157,0.6);">
            🏆 SELESAI!
          </div>
          <div style="font-family:var(--font-display);font-size:1.1rem;color:var(--text-muted);margin:8px 0;">
            Waktu: <span style="color:var(--neon-green)">${formatTime(elapsed)}</span> &nbsp;|&nbsp;
            Percobaan: <span style="color:var(--neon-green)">${moves}</span>
          </div>
          ${isNew ? '<div style="font-family:var(--font-pixel);font-size:0.5rem;color:var(--neon-yellow);margin:6px 0;letter-spacing:2px;">⭐ NEW BEST TIME! ⭐</div>' : ''}
        </div>
      `);
      updateLeaderboard();
    }, 500);
  }

  /* ── Restart ── */
  function restart() {
    clearInterval(timerInterval);
    init();
  }

  /* ── Update landing page ── */
  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-memory', 'lb-memory'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = formatTime(best);
    });
  }

  return { init, flip, restart, updateLeaderboard, getBest };
})();
