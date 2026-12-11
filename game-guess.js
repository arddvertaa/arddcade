/**
 * js/game-guess.js
 * TEBAK ANGKA — Number Guessing Game
 *
 * Fitur:
 * - Angka random 1-100
 * - 10 percobaan maksimal
 * - Feedback panas/dingin
 * - Sistem skor (makin sedikit percobaan = skor lebih tinggi)
 * - Riwayat tebakan
 * - Simpan best score ke localStorage
 */

const GuessGame = (() => {
  const MAX_TRIES = 10;
  const STORAGE_KEY = 'arcade_guess_best';

  let secret = 0;
  let tries = 0;
  let gameOver = false;
  let history = [];

  /* ── Score calculation ── */
  function calcScore(triesUsed) {
    return Math.max(100 - (triesUsed - 1) * 10, 10);
  }

  /* ── Save best score ── */
  function getBest() {
    return parseInt(localStorage.getItem(STORAGE_KEY) || '0');
  }
  function saveBest(score) {
    if (score > getBest()) {
      localStorage.setItem(STORAGE_KEY, score);
      return true;
    }
    return false;
  }

  /* ── Feedback message ── */
  function getFeedback(guess) {
    const diff = Math.abs(guess - secret);
    if (guess === secret) return { type: 'correct', msg: `🎯 BENAR! Angkanya adalah ${secret}!` };

    let heat = '';
    if (diff <= 5) heat = '🔥🔥🔥 SANGAT PANAS!';
    else if (diff <= 10) heat = '🔥🔥 PANAS!';
    else if (diff <= 20) heat = '🔥 HANGAT';
    else if (diff <= 40) heat = '❄️ DINGIN';
    else heat = '🧊 SANGAT DINGIN!';

    if (guess > secret) return { type: 'big', msg: `⬇️ Terlalu besar! ${heat}` };
    return { type: 'small', msg: `⬆️ Terlalu kecil! ${heat}` };
  }

  /* ── Render the game HTML ── */
  function render() {
    const best = getBest();
    return `
      <div class="guess-game">
        <div class="game-title">🔢 TEBAK ANGKA</div>
        <div class="game-subtitle">TEBAK ANGKA 1-100 DALAM 10 PERCOBAAN</div>

        <div class="mystery-box" id="gg-mystery">
          <span class="q-mark" id="gg-qmark">?</span>
        </div>

        <div class="stats-row">
          <div class="stat-pill">
            <div class="sp-val" id="gg-tries">0</div>
            <div class="sp-lbl">PERCOBAAN</div>
          </div>
          <div class="stat-pill">
            <div class="sp-val" id="gg-left">${MAX_TRIES}</div>
            <div class="sp-lbl">SISA</div>
          </div>
          <div class="stat-pill">
            <div class="sp-val">${best || '---'}</div>
            <div class="sp-lbl">BEST</div>
          </div>
        </div>

        <div class="attempts-bar" id="gg-dots">
          ${Array(MAX_TRIES).fill('<div class="attempt-dot"></div>').join('')}
        </div>

        <div class="feedback-area" id="gg-feedback"></div>

        <div class="input-row" id="gg-input-row">
          <input
            type="number" min="1" max="100"
            class="num-input" id="gg-input"
            placeholder="1–100"
            onkeydown="if(event.key==='Enter') GuessGame.submit()"
          />
          <button class="submit-btn" onclick="GuessGame.submit()">TEBAK</button>
        </div>

        <div class="history-list" id="gg-history" style="display:none"></div>

        <div id="gg-result" style="display:none; text-align:center; padding:10px 0;">
          <div class="score-display" id="gg-score-val"></div>
          <div class="best-score-badge" id="gg-best-badge"></div>
          <button class="restart-btn" onclick="GuessGame.restart()">🔄 MAIN LAGI</button>
        </div>
      </div>
    `;
  }

  /* ── Init ── */
  function init() {
    secret = Math.floor(Math.random() * 100) + 1;
    tries = 0;
    gameOver = false;
    history = [];

    const container = document.getElementById('guess-game-container');
    container.innerHTML = render();

    document.getElementById('gg-input').focus();
  }

  /* ── Submit guess ── */
  function submit() {
    if (gameOver) return;

    const input = document.getElementById('gg-input');
    const val = parseInt(input.value);

    if (isNaN(val) || val < 1 || val > 100) {
      showFeedback({ type: 'error', msg: '⚠️ Masukkan angka antara 1 dan 100!' });
      input.style.animation = 'none';
      setTimeout(() => { input.style.animation = ''; }, 10);
      return;
    }

    tries++;
    input.value = '';

    const fb = getFeedback(val);
    history.unshift({ val, type: fb.type });

    updateDot(tries - 1, fb.type === 'correct' ? 'correct' : 'used');
    updateStats();
    showFeedback(fb);
    updateHistory();

    if (fb.type === 'correct') {
      endGame(true);
    } else if (tries >= MAX_TRIES) {
      endGame(false);
    }

    if (!gameOver) input.focus();
  }

  /* ── Update UI ── */
  function updateStats() {
    document.getElementById('gg-tries').textContent = tries;
    document.getElementById('gg-left').textContent = MAX_TRIES - tries;
  }

  function updateDot(index, cls) {
    const dots = document.querySelectorAll('.attempt-dot');
    if (dots[index]) {
      dots[index].className = `attempt-dot ${cls}`;
    }
  }

  function showFeedback(fb) {
    const area = document.getElementById('gg-feedback');
    const typeClass = {
      correct: 'feedback-correct',
      big: 'feedback-too-big',
      small: 'feedback-too-small',
      lose: 'feedback-lose',
      error: 'feedback-too-big',
    }[fb.type] || '';

    area.innerHTML = `<div class="feedback-msg ${typeClass}">${fb.msg}</div>`;
  }

  function updateHistory() {
    const el = document.getElementById('gg-history');
    if (history.length > 0) el.style.display = 'block';

    const colors = {
      correct: '#00ff9d',
      big: '#ff6b00',
      small: '#00d4ff',
    };
    const arrows = { correct: '✅', big: '⬇️', small: '⬆️' };

    el.innerHTML = history.map((h, i) =>
      `<div class="history-item" style="background:rgba(255,255,255,0.02);">
        <span style="color:${colors[h.type] || '#fff'}">${arrows[h.type] || ''} Tebakan #${tries - i}: <strong>${h.val}</strong></span>
      </div>`
    ).join('');
  }

  /* ── End game ── */
  function endGame(won) {
    gameOver = true;
    document.getElementById('gg-input-row').style.display = 'none';

    // Mark remaining dots as fail
    if (!won) {
      const dots = document.querySelectorAll('.attempt-dot');
      dots.forEach((d, i) => {
        if (i >= tries - 1) d.classList.add('fail');
      });
    }

    const resultEl = document.getElementById('gg-result');
    const scoreEl = document.getElementById('gg-score-val');
    const badgeEl = document.getElementById('gg-best-badge');
    const mysteryEl = document.getElementById('gg-mystery');
    const qmarkEl = document.getElementById('gg-qmark');

    if (won) {
      const score = calcScore(tries);
      const isNew = saveBest(score);
      mysteryEl.classList.add('revealed');
      qmarkEl.textContent = secret;

      showFeedback({ type: 'correct', msg: `🏆 SELAMAT! Kamu menang dalam ${tries} percobaan!` });
      scoreEl.textContent = `🏆 SKOR: ${score}`;
      badgeEl.textContent = isNew ? '⭐ NEW BEST SCORE! ⭐' : `🏅 BEST: ${getBest()}`;
      updateLeaderboard();
    } else {
      mysteryEl.classList.add('revealed');
      qmarkEl.textContent = secret;
      showFeedback({ type: 'lose', msg: `💀 GAME OVER! Angkanya adalah ${secret}!` });
      scoreEl.textContent = '😵 DONGOKKK';
      badgeEl.textContent = `🏅 BEST: ${getBest() || '---'}`;
    }

    resultEl.style.display = 'block';
  }

  /* ── Restart ── */
  function restart() {
    init();
  }

  /* ── Update landing page leaderboard ── */
  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    const els = ['best-guess', 'lb-guess'];
    els.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' pts';
    });
  }

  return { init, submit, restart, updateLeaderboard, getBest };
})();
