/**
 * game-typing.js
 * TYPING SPEED TEST
 * Color: Lime (#a3ff00)
 *
 * Fitur:
 * - 60 detik countdown
 * - Real-time WPM + akurasi
 * - Highlight karakter (correct/wrong/cursor)
 * - 15 passages random
 * - Rating WPM dengan emoji
 * - Best WPM ke localStorage
 */

const TypingGame = (() => {
  const SK       = 'arcade_typing_best';
  const DURATION = 60;
  const COLOR    = '#a3ff00';

  const PASSAGES = [
    "The quick brown fox jumps over the lazy dog near the riverbank at sunset.",
    "Programming is the art of telling another human being what you want the computer to do.",
    "In the heart of the city stood an ancient arcade glowing with neon lights.",
    "Every pixel on this screen represents a tiny dream waiting to be clicked.",
    "The stars above blinked like old arcade game sprites in a dark velvet sky.",
    "Speed is not always the answer but in a typing test it very much is correct.",
    "Code is like humor and when you have to explain it it is probably bad code.",
    "The best error message is the one that never shows up to the end user at all.",
    "Gaming is not just entertainment it is a portal to worlds without any limits.",
    "Pixels never lie but the humans who program them sometimes make big mistakes.",
    "A good programmer looks both ways before crossing a one way street every time.",
    "There are only two hard things in computer science caching and naming things.",
    "Any sufficiently advanced technology is indistinguishable from magic and fun.",
    "The computer was born to solve problems that did not exist before it was made.",
    "First solve the problem then write the code as clean and simple as possible.",
  ];

  let passage  = '';
  let typed    = '';
  let started  = false;
  let finished = false;
  let timeLeft = DURATION;
  let interval = null;
  let correctChars = 0;

  /* ── Storage ── */
  function getBest() { return parseInt(localStorage.getItem(SK) || '0'); }
  function saveBest(wpm) {
    if (wpm > getBest()) { localStorage.setItem(SK, wpm); return true; }
    return false;
  }

  /* ── Calculations ── */
  function calcWPM() {
    const elapsed = DURATION - timeLeft;
    return elapsed > 0 ? Math.round((correctChars / 5) / (elapsed / 60)) : 0;
  }
  function calcAcc() {
    const total = typed.length;
    return total > 0 ? Math.round((correctChars / total) * 100) : 100;
  }

  /* ── Passage display: chars with color spans ── */
  function renderPassage() {
    return [...passage].map((ch, i) => {
      let cls = 'tp-pending';
      if (i < typed.length)       cls = typed[i] === ch ? 'tp-ok' : 'tp-err';
      else if (i === typed.length) cls = 'tp-cursor';
      const safe = ch === ' '
        ? '<span class="' + cls + '">&nbsp;</span>'
        : `<span class="${cls}">${ch.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</span>`;
      return safe;
    }).join('');
  }

  /* ── Render ── */
  function render() {
    const best = getBest();
    passage = PASSAGES[Math.floor(Math.random() * PASSAGES.length)];
    typed   = '';
    return `
      <div class="typing-game">
        <div class="game-title" style="color:${COLOR};text-shadow:0 0 20px ${COLOR}66">⌨️ TYPING TEST</div>
        <div class="typing-subtitle">KETIK SECEPAT MUNGKIN DALAM 60 DETIK</div>

        <div class="typing-stats">
          <div class="typing-stat">
            <div class="ts-val" id="typ-wpm" style="color:${COLOR}">0</div>
            <div class="ts-lbl">WPM</div>
          </div>
          <div class="typing-stat">
            <div class="ts-val" id="typ-acc">100</div>
            <div class="ts-lbl">AKURASI%</div>
          </div>
          <div class="typing-stat">
            <div class="ts-val" id="typ-time">${DURATION}</div>
            <div class="ts-lbl">DETIK</div>
          </div>
          <div class="typing-stat">
            <div class="ts-val">${best || '---'}</div>
            <div class="ts-lbl">BEST WPM</div>
          </div>
        </div>

        <div class="typing-timer-wrap">
          <div class="typing-timer-fill" id="typ-timer" style="width:100%;background:${COLOR}"></div>
        </div>

        <div class="typing-passage-box" id="typ-passage">${renderPassage()}</div>

        <textarea
          id="typ-input"
          class="typing-input"
          placeholder="Mulai mengetik untuk memulai countdown..."
          autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
          oninput="TypingGame.handleInput(this.value)"
          onpaste="return false"
        ></textarea>

        <div id="typ-result" style="display:none">
          <div class="typ-result-inner">
            <div class="typ-final-wpm" id="typ-final-wpm"></div>
            <div class="typ-final-sub"  id="typ-final-sub"></div>
            <div class="typ-best-badge" id="typ-best-badge"></div>
            <button class="typing-restart-btn" onclick="TypingGame.init()">🔄 COBA LAGI</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ── Init ── */
  function init() {
    clearInterval(interval);
    typed = ''; started = false; finished = false; timeLeft = DURATION; correctChars = 0;
    document.getElementById('typing-game-container').innerHTML = render();
    setTimeout(() => document.getElementById('typ-input')?.focus(), 80);
  }

  /* ── Handle keystroke ── */
  function handleInput(val) {
    if (finished) return;
    if (!started) startTimer();

    // Prevent typing past passage length
    if (val.length > passage.length) {
      const input = document.getElementById('typ-input');
      if (input) input.value = val.slice(0, passage.length);
      val = val.slice(0, passage.length);
    }

    typed = val;
    correctChars = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === passage[i]) correctChars++;
    }

    // Re-render passage highlight
    const passEl = document.getElementById('typ-passage');
    if (passEl) passEl.innerHTML = renderPassage();

    // Live stats
    const wpm = calcWPM();
    const acc = calcAcc();
    _setEl('typ-wpm', wpm);
    const accEl = document.getElementById('typ-acc');
    if (accEl) {
      accEl.textContent = acc;
      accEl.style.color = acc >= 95 ? '#a3ff00' : acc >= 80 ? '#ffe600' : '#ff2d78';
    }

    // Complete passage?
    if (typed.length >= passage.length) {
      clearInterval(interval);
      endGame();
    }
  }

  /* ── Timer ── */
  function startTimer() {
    started = true;
    interval = setInterval(() => {
      timeLeft = Math.max(0, timeLeft - 1);
      const pct     = (timeLeft / DURATION) * 100;
      const timerEl = document.getElementById('typ-timer');
      const timeEl  = document.getElementById('typ-time');
      if (timerEl) {
        timerEl.style.width = `${pct}%`;
        timerEl.style.background =
          timeLeft < 10 ? 'var(--neon-pink)' :
          timeLeft < 20 ? 'var(--neon-orange)' : COLOR;
      }
      if (timeEl) timeEl.textContent = timeLeft;
      if (timeLeft <= 0) { clearInterval(interval); endGame(); }
    }, 1000);
  }

  /* ── End game ── */
  function endGame() {
    if (finished) return;
    finished = true;
    const elapsed  = DURATION - timeLeft;
    const wpm      = calcWPM();
    const acc      = calcAcc();
    const isNew    = saveBest(wpm);

    const input = document.getElementById('typ-input');
    if (input) input.disabled = true;

    let rating = '🐢 SLOW MODE';
    if (wpm >= 80)      rating = '💎 PENGOCOK KEYBOARD!';
    else if (wpm >= 60) rating = '🏆 PRO TYPIST!';
    else if (wpm >= 40) rating = '⭐ BAGUS BANGET!';
    else if (wpm >= 20) rating = '👍 LUMAYAN NIH!';

    _setEl('typ-final-wpm', `${wpm} WPM`);
    _setEl('typ-final-sub',  `AKURASI: ${acc}% | CHARS: ${correctChars} | ${rating}`);
    _setEl('typ-best-badge', isNew ? `⭐ NEW BEST: ${wpm} WPM! ⭐` : `🏅 BEST: ${getBest()} WPM`);

    const badge = document.getElementById('typ-best-badge');
    if (badge) badge.style.color = isNew ? 'var(--neon-yellow)' : 'var(--text-muted)';

    const result = document.getElementById('typ-result');
    if (result) result.style.display = 'block';

    if (wpm >= 50) { typeof sfxWin      === 'function' && sfxWin();     typeof launchConfetti === 'function' && launchConfetti(); }
    else           { typeof sfxCorrect  === 'function' && sfxCorrect(); }

    updateLeaderboard();
    typeof onScoreUpdate === 'function' && onScoreUpdate('typing');
  }

  /* ── Leaderboard ── */
  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-typing', 'lb-typing'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' WPM';
    });
  }

  /* ── Util ── */
  function _setEl(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  return { init, handleInput, updateLeaderboard, getBest };
})();
