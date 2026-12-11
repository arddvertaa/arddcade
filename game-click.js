/**
 * js/game-click.js
 * CLICK SPEED TEST
 *
 * Fitur:
 * - 10 detik untuk klik sebanyak mungkin
 * - Hitung CPS (Clicks Per Second) real-time
 * - Progress bar timer
 * - Efek ripple visual per klik
 * - Simpan best CPS ke localStorage
 */

const ClickGame = (() => {
  const STORAGE_KEY = 'arcade_click_best';
  const DURATION = 10; // seconds

  let clicks = 0;
  let gameActive = false;
  let timeLeft = DURATION;
  let timerInterval = null;
  let startTime = null;

  /* ── Best score ── */
  function getBest() {
    return parseFloat(localStorage.getItem(STORAGE_KEY) || '0');
  }
  function saveBest(cps) {
    if (cps > getBest()) {
      localStorage.setItem(STORAGE_KEY, cps.toFixed(2));
      return true;
    }
    return false;
  }

  /* ── Render ── */
  function render() {
    const best = getBest();
    return `
      <div class="click-game">
        <div class="game-title">⚡ CLICK SPEED TEST</div>

        <div class="click-arena" id="click-arena" onclick="ClickGame.handleClick(event)">
          <div class="arena-inner">
            <div class="arena-emoji" id="click-emoji">⚡</div>
            <div class="arena-text" id="click-arena-text">KLIK UNTUK MULAI</div>
          </div>
        </div>

        <div class="timer-bar-wrap">
          <div class="timer-bar" id="click-timer-bar" style="width:100%"></div>
        </div>

        <div class="click-stats">
          <div class="cs-box">
            <div class="cs-val" id="click-count">0</div>
            <div class="cs-lbl">KLIK</div>
          </div>
          <div class="cs-box">
            <div class="cs-val" id="click-cps">0.0</div>
            <div class="cs-lbl">CPS</div>
          </div>
          <div class="cs-box">
            <div class="cs-val" id="click-time">${DURATION}.0</div>
            <div class="cs-lbl">DETIK</div>
          </div>
        </div>

        <div id="click-best-badge" style="
          font-family:var(--font-pixel);font-size:0.42rem;
          color:var(--neon-yellow);letter-spacing:1px;
          text-align:center;margin-bottom:10px;
          ${best ? '' : 'visibility:hidden'}
        ">🏅 BEST: ${best ? best + ' CPS' : '---'}</div>

        <button class="click-start-btn" id="click-action-btn" onclick="ClickGame.startOrRestart()">
          ⚡ MULAI!
        </button>
      </div>
    `;
  }

  /* ── Init ── */
  function init() {
    clicks = 0;
    gameActive = false;
    timeLeft = DURATION;
    clearInterval(timerInterval);
    document.getElementById('click-game-container').innerHTML = render();
  }

  /* ── Start / Restart ── */
  function startOrRestart() {
    if (gameActive) return;
    init(); // fresh reset

    // Wait for DOM then start
    setTimeout(() => {
      clicks = 0;
      gameActive = true;
      timeLeft = DURATION;
      startTime = Date.now();

      const arena = document.getElementById('click-arena');
      const emojiEl = document.getElementById('click-emoji');
      const textEl = document.getElementById('click-arena-text');
      const btn = document.getElementById('click-action-btn');

      if (emojiEl) emojiEl.textContent = '⚡';
      if (textEl) textEl.textContent = 'KLIK! KLIK! KLIK!';
      if (btn) btn.style.display = 'none';

      timerInterval = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        timeLeft = Math.max(0, DURATION - elapsed);

        const timerBar = document.getElementById('click-timer-bar');
        const timeEl = document.getElementById('click-time');
        const cpsEl = document.getElementById('click-cps');

        if (timerBar) timerBar.style.width = `${(timeLeft / DURATION) * 100}%`;
        if (timeEl) timeEl.textContent = timeLeft.toFixed(1);
        if (cpsEl) cpsEl.textContent = elapsed > 0 ? (clicks / elapsed).toFixed(1) : '0.0';

        // Color shift as time runs out
        if (timeLeft < 3) {
          if (timerBar) timerBar.style.background = 'var(--neon-pink)';
        } else if (timeLeft < 5) {
          if (timerBar) timerBar.style.background = 'var(--neon-orange)';
        }

        if (timeLeft <= 0) {
          clearInterval(timerInterval);
          endGame();
        }
      }, 50);
    }, 50);
  }

  /* ── Handle click ── */
  function handleClick(event) {
    if (!gameActive) return;

    clicks++;

    // Update click count
    const countEl = document.getElementById('click-count');
    if (countEl) countEl.textContent = clicks;

    // Ripple effect
    createRipple(event);

    // Emoji pulse
    const emojiEl = document.getElementById('click-emoji');
    if (emojiEl) {
      emojiEl.style.transform = 'scale(0.8)';
      setTimeout(() => {
        if (emojiEl) emojiEl.style.transform = 'scale(1)';
      }, 80);
    }
  }

  /* ── Ripple effect ── */
  function createRipple(e) {
    const arena = document.getElementById('click-arena');
    if (!arena) return;
    const rect = arena.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const size = 40;

    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.cssText = `
      width: ${size}px; height: ${size}px;
      left: ${x - size / 2}px; top: ${y - size / 2}px;
    `;
    arena.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  }

  /* ── End game ── */
  function endGame() {
    gameActive = false;

    const totalSecs = DURATION;
    const finalCPS = parseFloat((clicks / totalSecs).toFixed(2));
    const isNew = saveBest(finalCPS);

    const emojiEl = document.getElementById('click-emoji');
    const textEl = document.getElementById('click-arena-text');
    const btn = document.getElementById('click-action-btn');
    const badgeEl = document.getElementById('click-best-badge');

    if (emojiEl) emojiEl.textContent = finalCPS >= 10 ? '🏆' : finalCPS >= 6 ? '⭐' : '😤';
    if (textEl) {
      let rating = '';
      if (finalCPS >= 12) rating = '💎 PENGOCOG!';
      else if (finalCPS >= 10) rating = '🏆 PRO GAMER!';
      else if (finalCPS >= 7) rating = '⭐ BAGUS!';
      else if (finalCPS >= 4) rating = '👍 LUMAYAN!';
      else rating = '😅 SLOW HEN JIR!';
      textEl.textContent = rating;
    }

    if (btn) {
      btn.style.display = 'block';
      btn.textContent = '🔄 MAIN LAGI';
      btn.className = 'click-restart-btn';
      btn.onclick = () => init();
    }

    if (badgeEl) {
      badgeEl.style.visibility = 'visible';
      badgeEl.textContent = isNew
        ? `⭐ NEW BEST: ${finalCPS} CPS! ⭐`
        : `🏅 BEST: ${getBest()} CPS`;
    }

    const cpsEl = document.getElementById('click-cps');
    if (cpsEl) {
      cpsEl.textContent = finalCPS;
      cpsEl.style.color = 'var(--neon-green)';
      cpsEl.style.textShadow = '0 0 20px rgba(0,255,157,0.6)';
    }

    updateLeaderboard();
  }

  /* ── Update landing page ── */
  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-click', 'lb-click'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' CPS';
    });
  }

  return { init, handleClick, startOrRestart, updateLeaderboard, getBest };
})();
