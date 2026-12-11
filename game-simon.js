/**
 * game-simon.js
 * SIMON SAYS — Color Sequence Memory
 * Color: Hot Orange (#ff9500)
 *
 * Fitur:
 * - 4 tombol warna neon (merah, hijau, biru, kuning)
 * - Sequence makin panjang tiap ronde
 * - Kecepatan makin cepat tiap 5 ronde
 * - Sound cue tiap warna (Web Audio)
 * - Visual flash + glow per klik
 * - Best score ke localStorage
 */

const SimonGame = (() => {
  const SK = 'arcade_simon_best';

  /* 4 pad config */
  const PADS = [
    { id: 0, color: '#ff2d78', label: '🔴', note: 261.63, name: 'MERAH' },
    { id: 1, color: '#00ff9d', label: '🟢', note: 329.63, name: 'HIJAU' },
    { id: 2, color: '#00d4ff', label: '🔵', note: 392.00, name: 'BIRU'  },
    { id: 3, color: '#ffe600', label: '🟡', note: 523.25, name: 'KUNING' },
  ];

  let sequence     = [];
  let playerInput  = [];
  let round        = 0;
  let isShowing    = false;
  let isPlaying    = false;
  let gameOver     = false;
  let audioCtx     = null;

  /* ── Storage ── */
  function getBest() { return parseInt(localStorage.getItem(SK) || '0'); }
  function saveBest(s) { if (s > getBest()) { localStorage.setItem(SK, s); return true; } return false; }

  /* ── Audio: simple sine tone ── */
  function playTone(freq, duration = 300) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc  = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.35, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration / 1000);
      osc.start();
      osc.stop(audioCtx.currentTime + duration / 1000 + 0.05);
    } catch (_) {}
  }

  function playErrorTone() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc  = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, audioCtx.currentTime);
      osc.frequency.linearRampToValueAtTime(60, audioCtx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      osc.start(); osc.stop(audioCtx.currentTime + 0.55);
    } catch (_) {}
  }

  /* ── Flash a single pad ── */
  function flashPad(padId, duration) {
    return new Promise(resolve => {
      const el = document.getElementById(`simon-pad-${padId}`);
      if (!el) { resolve(); return; }
      const pad = PADS[padId];
      el.classList.add('simon-active');
      el.style.boxShadow = `0 0 40px ${pad.color}, 0 0 80px ${pad.color}66, inset 0 0 30px ${pad.color}44`;
      playTone(pad.note, duration - 80);
      setTimeout(() => {
        el.classList.remove('simon-active');
        el.style.boxShadow = '';
        resolve();
      }, duration);
    });
  }

  /* ── Show full sequence ── */
  async function showSequence() {
    isShowing = true;
    disablePads(true);
    updateStatus(`PERHATIKAN URUTANNYA... (ronde ${round})`);

    // Speed based on round
    const speed = Math.max(300, 700 - Math.floor((round - 1) / 5) * 80);
    const gap   = Math.max(100, 200 - Math.floor((round - 1) / 5) * 20);

    for (let i = 0; i < sequence.length; i++) {
      await new Promise(r => setTimeout(r, gap));
      await flashPad(sequence[i], speed);
    }

    await new Promise(r => setTimeout(r, 300));
    isShowing  = false;
    disablePads(false);
    updateStatus('ULANGI URUTANNYA!');
    updateProgress(0);
  }

  /* ── Start a new round ── */
  function nextRound() {
    round++;
    playerInput = [];
    sequence.push(Math.floor(Math.random() * 4));
    showSequence();
  }

  /* ── Player presses a pad ── */
  function pressP(padId) {
    if (isShowing || !isPlaying || gameOver) return;
    typeof sfxClick === 'function' && sfxClick();

    flashPad(padId, 200);
    playerInput.push(padId);
    const idx     = playerInput.length - 1;
    const correct = sequence[idx];

    if (padId !== correct) {
      // Wrong!
      playErrorTone();
      endGame();
      return;
    }

    updateProgress(playerInput.length);

    if (playerInput.length === sequence.length) {
      // Round complete!
      typeof sfxCorrect === 'function' && sfxCorrect();
      updateStatus(`✅ RONDE ${round} SELESAI!`);
      updateScore();

      if (round % 5 === 0) {
        updateStatus(`🔥 LEVEL UP! RONDE ${round} — MAKIN CEPAT!`);
      }

      setTimeout(nextRound, 900);
    }
  }

  /* ── End game ── */
  function endGame() {
    isPlaying = false;
    gameOver  = true;
    disablePads(true);
    const finalScore = round - 1;
    const isNew = saveBest(finalScore);

    updateStatus(`💀 SALAH! SELESAI DI RONDE ${round}`);

    const resultEl = document.getElementById('simon-result');
    const scoreEl  = document.getElementById('simon-final-score');
    const badgeEl  = document.getElementById('simon-best-badge');

    if (scoreEl)  scoreEl.textContent  = `RONDE: ${finalScore}`;
    if (badgeEl)  badgeEl.textContent  = isNew ? `⭐ NEW BEST: ${finalScore} RONDE! ⭐` : `🏅 BEST: ${getBest()} RONDE`;
    if (resultEl) resultEl.style.display = 'block';

    // Flash all pads red
    PADS.forEach(p => {
      const el = document.getElementById(`simon-pad-${p.id}`);
      if (el) { el.style.background = 'rgba(255,45,120,0.4)'; el.style.borderColor = '#ff2d78'; }
    });

    typeof sfxGameOver === 'function' && sfxGameOver();
    updateLeaderboard();
    typeof onScoreUpdate === 'function' && onScoreUpdate('simon');
  }

  /* ── UI helpers ── */
  function updateStatus(msg) {
    const el = document.getElementById('simon-status');
    if (el) el.textContent = msg;
  }

  function updateScore() {
    const el = document.getElementById('simon-score');
    if (el) el.textContent = round;
  }

  function updateProgress(done) {
    const el = document.getElementById('simon-progress-fill');
    if (el) el.style.width = sequence.length > 0 ? `${(done / sequence.length) * 100}%` : '0%';
  }

  function disablePads(disabled) {
    PADS.forEach(p => {
      const el = document.getElementById(`simon-pad-${p.id}`);
      if (el) el.style.pointerEvents = disabled ? 'none' : 'auto';
    });
  }

  /* ── Render ── */
  function render() {
    const best = getBest();
    return `
      <div class="simon-game">
        <div class="game-title" style="color:#ff9500;text-shadow:0 0 20px rgba(255,149,0,0.5)">🎯 SIMON SAYS</div>

        <div class="simon-stats">
          <div class="simon-stat">
            <div class="ss-val" id="simon-score">0</div>
            <div class="ss-lbl">RONDE</div>
          </div>
          <div class="simon-stat">
            <div class="ss-val" id="simon-best-disp">${best || '---'}</div>
            <div class="ss-lbl">BEST</div>
          </div>
        </div>

        <div class="simon-status" id="simon-status">TEKAN START UNTUK MULAI</div>

        <div class="simon-progress-wrap">
          <div class="simon-progress-fill" id="simon-progress-fill" style="width:0%"></div>
        </div>

        <div class="simon-board">
          ${PADS.map(p => `
            <div
              class="simon-pad"
              id="simon-pad-${p.id}"
              onclick="SimonGame.pressP(${p.id})"
              style="
                background: ${p.color}1a;
                border: 3px solid ${p.color}55;
                color: ${p.color};
              "
            >
              <div class="simon-pad-label">${p.label}</div>
              <div class="simon-pad-name">${p.name}</div>
            </div>
          `).join('')}
        </div>

        <div id="simon-result" style="display:none;text-align:center;padding:10px 0">
          <div class="simon-final-score" id="simon-final-score"></div>
          <div class="simon-best-badge"  id="simon-best-badge"></div>
          <button class="simon-btn-start" onclick="SimonGame.startGame()" style="margin-top:12px">🔄 MAIN LAGI</button>
        </div>

        <button class="simon-btn-start" id="simon-start-btn" onclick="SimonGame.startGame()">
          ▶ MULAI!
        </button>
      </div>
    `;
  }

  /* ── Init ── */
  function init() {
    sequence = []; playerInput = []; round = 0;
    isShowing = false; isPlaying = false; gameOver = false;
    document.getElementById('simon-game-container').innerHTML = render();
  }

  function startGame() {
    sequence = []; playerInput = []; round = 0;
    isShowing = false; isPlaying = true; gameOver = false;

    // Hide result & start button
    const resultEl    = document.getElementById('simon-result');
    const startBtn    = document.getElementById('simon-start-btn');
    if (resultEl) resultEl.style.display = 'none';
    if (startBtn) startBtn.style.display = 'none';

    // Reset pads
    PADS.forEach(p => {
      const el = document.getElementById(`simon-pad-${p.id}`);
      if (el) { el.style.background = `${p.color}1a`; el.style.borderColor = `${p.color}55`; }
    });

    updateScore();
    nextRound();
  }

  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-simon', 'lb-simon'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' ronde';
    });
  }

  return { init, startGame, pressP, updateLeaderboard, getBest };
})();
