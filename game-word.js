/**
 * js/game-word.js
 * WORD SCRAMBLE — Indonesian Word Unscramble Game
 *
 * Fitur:
 * - 10 kata Indonesia diacak per ronde
 * - 15 detik per kata
 * - Skip tersedia (tanpa poin)
 * - Skor berdasarkan kecepatan menjawab
 * - Simpan best score ke localStorage
 */

const WordGame = (() => {
  const STORAGE_KEY = 'arcade_word_best';
  const TOTAL_WORDS = 10;
  const TIME_PER_WORD = 15;

  /* ── Word bank ── */
  const WORD_BANK = [
    { word: 'MATAHARI', hint: 'Benda langit yang bersinar di siang hari' },
    { word: 'KOMPUTER', hint: 'Mesin elektronik untuk memproses data' },
    { word: 'PERPUSTAKAAN', hint: 'Tempat menyimpan dan membaca buku' },
    { word: 'PENERBANGAN', hint: 'Kegiatan yang dilakukan pesawat' },
    { word: 'KUPU_KUPU', hint: 'Serangga cantik bersayap warna-warni' },
    { word: 'DINOSAURUS', hint: 'Reptil raksasa zaman prasejarah' },
    { word: 'SEMANGKA', hint: 'Buah besar berwarna merah & hijau' },
    { word: 'INDONESIA', hint: 'Nama negara kepulauan kita' },
    { word: 'TELEPON', hint: 'Alat komunikasi jarak jauh' },
    { word: 'PERTUMBUHAN', hint: 'Proses menjadi lebih besar' },
    { word: 'KEYBOARD', hint: 'Papan ketik komputer' },
    { word: 'LANGIT', hint: 'Area di atas kepala kita' },
    { word: 'GAJAH', hint: 'Hewan mamalia terbesar di darat' },
    { word: 'JAMBU', hint: 'Buah tropis yang segar' },
    { word: 'BINTANG', hint: 'Titik cahaya di langit malam' },
    { word: 'MOBIL', hint: 'Kendaraan beroda empat' },
    { word: 'KUCING', hint: 'Hewan peliharaan yang suka mengeong' },
    { word: 'RUMAH', hint: 'Tempat tinggal' },
    { word: 'BUNGA', hint: 'Organ reproduksi pada tumbuhan' },
    { word: 'NAGA', hint: 'Makhluk mitologi bersayap dan bernapas api' },
    { word: 'ASTRONOT', hint: 'Orang yang pergi ke luar angkasa' },
    { word: 'BOROBUDUR', hint: 'Candi Buddha terbesar di dunia' },
    { word: 'CAKRAWALA', hint: 'Garis pertemuan antara langit dan bumi' },
    { word: 'DRAGONFLY', hint: 'Nama lain dari serangga capung' },
    { word: 'ESKALATOR', hint: 'Tangga berjalan di pusat perbelanjaan' },
    { word: 'FOTOGRAFI', hint: 'Seni atau proses mengambil gambar dengan kamera' },
    { word: 'GELOMBANG', hint: 'Gerakan air laut yang bergulung-gulung' },
    { word: 'HELIKOPTER', hint: 'Pesawat terbang dengan baling-baling di atas' },
    { word: 'INSTRUMEN', hint: 'Alat musik atau alat kerja teknis' },
    { word: 'JEMBATAN', hint: 'Konstruksi untuk menyeberangi sungai atau jalan' },
    { word: 'KANGGURU', hint: 'Hewan berkantung asal Australia' },
    { word: 'LABIRIN', hint: 'Jalan berliku yang membingungkan' },
    { word: 'MATAHARI', hint: 'Pusat tata surya kita' },
    { word: 'NAVIGASI', hint: 'Penentuan posisi dan arah perjalanan' },
    { word: 'OKSIGEN', hint: 'Gas yang kita hirup untuk bernapas' },
    { word: 'PELANGI', hint: 'Lengkungan warna di langit setelah hujan' },
    { word: 'QUARTZ', hint: 'Jenis mineral kristal yang sering ada di jam' },
    { word: 'RESTORAN', hint: 'Tempat umum untuk membeli dan makan hidangan' },
    { word: 'SAMUDERA', hint: 'Lautan yang sangat luas' },
    { word: 'TELESKOP', hint: 'Alat untuk melihat benda langit yang jauh' },
    { word: 'UNIVERSITAS', hint: 'Lembaga pendidikan tinggi' },
    { word: 'VAKSINASI', hint: 'Pemberian virus lemah untuk kekebalan tubuh' },
    { word: 'WAKTU', hint: 'Sesuatu yang ditunjukkan oleh jam' },
    { word: 'XYLOFON', hint: 'Alat musik pukul dari bilah kayu atau logam' },
    { word: 'YOGURT', hint: 'Produk olahan susu yang difermentasi' },
    { word: 'ZEBRA', hint: 'Kuda liar yang tubuhnya bergaris hitam putih' },
    { word: 'MARS', hint: 'Planet yang dijuluki Planet Merah' },
    { word: 'PRAMUKA', hint: 'Organisasi pendidikan kepanduan di Indonesia' },
    { word: 'SAKSOFON', hint: 'Alat musik tiup dari logam' },
    { word: 'KULKAS', hint: 'Lemari pendingin makanan' },
    { word: 'MERPATI', hint: 'Burung yang sering melambangkan perdamaian' },
    { word: 'KOMPAS', hint: 'Alat penunjuk arah mata angin' },
    { word: 'COKLAT', hint: 'Makanan manis dari biji kakao' },
    { word: 'BAKSO', hint: 'Makanan berbentuk bulat dari daging sapi' },
    { word: 'KENTANG', hint: 'Umbi-umbian yang sering dibuat french fries' },
    { word: 'PANDA', hint: 'Beruang pemakan bambu dari Tiongkok' },
    { word: 'KERETA', hint: 'Transportasi darat yang berjalan di atas rel' },
    { word: 'SATE', hint: 'Daging tusuk yang dibakar' },
    { word: 'PELUIT', hint: 'Alat yang mengeluarkan bunyi nyaring saat ditiup' },
    { word: 'PAYUNG', hint: 'Alat pelindung dari hujan atau panas' },

    /* ── Tambahan kata baru ── */
    { word: 'ANGKASA', hint: 'Ruang luar yang luas di luar atmosfer bumi' },
    { word: 'BERLIAN', hint: 'Batu permata paling keras dan berharga' },
    { word: 'CAHAYA', hint: 'Gelombang elektromagnetik yang membuat kita bisa melihat' },
    { word: 'DANAU', hint: 'Genangan air tawar yang dikelilingi daratan' },
    { word: 'EMBUN', hint: 'Tetesan air kecil yang muncul di pagi hari' },
    { word: 'FLAMINGO', hint: 'Burung berwarna merah muda dengan kaki panjang' },
    { word: 'GUNUNG', hint: 'Bentang alam yang sangat tinggi menjulang ke langit' },
    { word: 'HUJAN', hint: 'Air yang jatuh dari awan ke bumi' },
    { word: 'ILMUWAN', hint: 'Orang yang menekuni dunia sains dan penelitian' },
    { word: 'JERAPAH', hint: 'Hewan mamalia dengan leher sangat panjang' },
    { word: 'KARANG', hint: 'Ekosistem bawah laut tempat ikan berlindung' },
    { word: 'LUMBA_LUMBA', hint: 'Mamalia laut yang cerdas dan suka melompat' },
    { word: 'MIKROSKOP', hint: 'Alat untuk melihat benda yang sangat kecil' },
    { word: 'NUKLIR', hint: 'Energi yang dihasilkan dari reaksi inti atom' },
    { word: 'ORKESTRA', hint: 'Kelompok musisi yang memainkan alat musik bersama' },
    { word: 'PIRAMIDA', hint: 'Bangunan kuno berbentuk segitiga dari Mesir' },
    { word: 'RAKSASA', hint: 'Makhluk atau sesuatu yang berukuran sangat besar' },
    { word: 'SATELIT', hint: 'Benda buatan manusia yang mengorbit bumi di angkasa' },
    { word: 'TSUNAMI', hint: 'Gelombang laut raksasa akibat gempa di dasar laut' },
    { word: 'VULKANIK', hint: 'Berkaitan dengan aktivitas gunung berapi' },
  ];

  let round = [];
  let currentIdx = 0;
  let score = 0;
  let correctCount = 0;
  let timerInterval = null;
  let timeLeft = TIME_PER_WORD;
  let gameActive = false;
  let answered = false;

  /* ── Shuffle string ── */
  function scramble(word) {
    // Clean underscores for display
    const clean = word.replace(/_/g, ' ');
    const letters = clean.split('');
    let shuffled;
    let attempts = 0;
    do {
      for (let i = letters.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [letters[i], letters[j]] = [letters[j], letters[i]];
      }
      shuffled = letters.join('');
      attempts++;
    } while (shuffled === clean && attempts < 20);
    return shuffled;
  }

  /* ── Best score ── */
  function getBest() {
    return parseInt(localStorage.getItem(STORAGE_KEY) || '0');
  }
  function saveBest(s) {
    if (s > getBest()) { localStorage.setItem(STORAGE_KEY, s); return true; }
    return false;
  }

/* ── Proper Fisher-Yates shuffle ── */
function fisherYates(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── Build round ── */
function buildRound() {
  return fisherYates(WORD_BANK)   // ← ganti .sort(() => Math.random()-0.5)
    .slice(0, TOTAL_WORDS)
    .map(w => ({
      ...w,
      scrambled: scramble(w.word),
    }));
}

  /* ── Render container ── */
  function render() {
    round = buildRound();
    currentIdx = 0;
    score = 0;
    correctCount = 0;
    gameActive = true;
    answered = false;

    return `
      <div class="word-game">
        <div class="game-title">📝 WORD SCRAMBLE</div>

        <div class="word-progress" id="wg-progress">
          ${Array(TOTAL_WORDS).fill(0).map((_, i) =>
            `<div class="progress-dot ${i === 0 ? 'current' : ''}" id="wdot-${i}"></div>`
          ).join('')}
        </div>

        <div class="word-timer-row">
          <div class="timer-bar-wrap">
            <div class="timer-bar" id="wg-timer-bar" style="width:100%;background:linear-gradient(90deg,var(--neon-purple),var(--neon-pink))"></div>
          </div>
          <div class="timer-txt" id="wg-timer">${TIME_PER_WORD}</div>
        </div>

        <div class="scrambled-display" id="wg-scrambled"></div>
        <div class="hint-text" id="wg-hint"></div>

        <div class="word-feedback" id="wg-feedback"></div>

        <div class="word-input-row">
          <input
            type="text" class="word-input" id="wg-input"
            placeholder="Ketik jawaban..."
            autocomplete="off" spellcheck="false"
            onkeydown="if(event.key==='Enter') WordGame.submit()"
          />
          <button class="word-submit-btn" onclick="WordGame.submit()">✓</button>
        </div>

        <button class="word-skip-btn" onclick="WordGame.skip()">⏭ SKIP (−0 poin)</button>

        <div class="word-stats-row">
          <div class="ws-box">
            <div class="ws-val" id="wg-score">0</div>
            <div class="ws-lbl">SKOR</div>
          </div>
          <div class="ws-box">
            <div class="ws-val" id="wg-correct">0/${TOTAL_WORDS}</div>
            <div class="ws-lbl">BENAR</div>
          </div>
          <div class="ws-box">
            <div class="ws-val">${getBest() || '---'}</div>
            <div class="ws-lbl">BEST</div>
          </div>
        </div>
      </div>
    `;
  }

  /* ── Init ── */
  function init() {
    clearInterval(timerInterval);
    document.getElementById('word-game-container').innerHTML = render();
    loadWord();
    document.getElementById('wg-input').focus();
  }

  /* ── Load current word ── */
  function loadWord() {
    if (currentIdx >= TOTAL_WORDS) { endGame(); return; }

    answered = false;
    timeLeft = TIME_PER_WORD;

    const w = round[currentIdx];
    const scramEl = document.getElementById('wg-scrambled');
    const hintEl = document.getElementById('wg-hint');
    const input = document.getElementById('wg-input');
    const fbEl = document.getElementById('wg-feedback');

    if (scramEl) {
      scramEl.style.animation = 'none';
      setTimeout(() => {
        scramEl.style.animation = 'slideDown 0.4s ease';
        scramEl.textContent = w.scrambled;
      }, 10);
    }
    if(hintEl){
  hintEl.textContent=`💡 ${w.hint}`;
  hintEl.style.cssText='font-size:1.1rem;font-weight:700;font-family:Rajdhani,sans-serif;font-style:normal;color:#00d4ff;line-height:1.5;background:rgba(0,212,255,0.1);border:1px solid rgba(0,212,255,0.25);border-radius:10px;padding:8px 18px;display:inline-block;text-shadow:0 0 12px rgba(0,212,255,0.4);margin-bottom:20px;';
}
    if (input) { input.value = ''; input.classList.remove('shake'); }
    if (fbEl) fbEl.textContent = '';

    startWordTimer();
  }

  /* ── Timer per word ── */
  function startWordTimer() {
    clearInterval(timerInterval);
    const start = Date.now();

    timerInterval = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      timeLeft = Math.max(0, TIME_PER_WORD - elapsed);

      const bar = document.getElementById('wg-timer-bar');
      const txt = document.getElementById('wg-timer');
      if (bar) bar.style.width = `${(timeLeft / TIME_PER_WORD) * 100}%`;
      if (txt) txt.textContent = Math.ceil(timeLeft);

      // Color warning
      if (timeLeft < 5) {
        if (bar) bar.style.background = 'var(--neon-pink)';
        if (txt) txt.style.color = 'var(--neon-pink)';
      } else {
        if (bar) bar.style.background = 'linear-gradient(90deg,var(--neon-purple),var(--neon-pink))';
        if (txt) txt.style.color = 'var(--neon-purple)';
      }

      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        if (!answered) timeOut();
      }
    }, 100);
  }

  /* ── Submit answer ── */
  function submit() {
    if (answered || !gameActive) return;
    const input = document.getElementById('wg-input');
    if (!input) return;

    const answer = input.value.trim().toUpperCase().replace(/\s+/g, '_');
    const correct = round[currentIdx].word;

    if (answer === correct || answer === correct.replace(/_/g, '') || answer === correct.replace(/_/g, ' ')) {
      answered = true;
      clearInterval(timerInterval);

      // Score based on time remaining
      const pts = Math.round(10 + timeLeft * 6);
      score += pts;
      correctCount++;

      updateDot(currentIdx, 'correct');
      showFeedback(`✅ BENAR! +${pts} poin`, 'feedback-correct');

      const scoreEl = document.getElementById('wg-score');
      const corrEl = document.getElementById('wg-correct');
      if (scoreEl) scoreEl.textContent = score;
      if (corrEl) corrEl.textContent = `${correctCount}/${TOTAL_WORDS}`;

      setTimeout(() => nextWord(), 1200);
    } else {
      // Wrong answer
      input.classList.remove('shake');
      void input.offsetWidth;
      input.classList.add('shake');
      showFeedback(`❌ Salah! Coba lagi...`, 'feedback-too-big');
      input.value = '';
    }
  }

  /* ── Skip ── */
  function skip() {
    if (answered || !gameActive) return;
    answered = true;
    clearInterval(timerInterval);

    const correct = round[currentIdx].word.replace(/_/g, ' ');
    showFeedback(`⏭ Dilewati! Jawabannya: ${correct}`, 'feedback-too-small');
    updateDot(currentIdx, 'wrong');

    setTimeout(() => nextWord(), 1200);
  }

  /* ── Time out ── */
  function timeOut() {
    if (answered) return;
    answered = true;
    const correct = round[currentIdx].word.replace(/_/g, ' ');
    showFeedback(`⏰ WAKTU HABIS! Jawabannya: ${correct}`, 'feedback-lose');
    updateDot(currentIdx, 'wrong');
    setTimeout(() => nextWord(), 1300);
  }

  /* ── Next word ── */
  function nextWord() {
    currentIdx++;
    updateDot(currentIdx, 'current');
    loadWord();
  }

  /* ── Update progress dot ── */
  function updateDot(idx, cls) {
    const dot = document.getElementById(`wdot-${idx}`);
    if (dot) dot.className = `progress-dot ${cls}`;
  }

  /* ── Show feedback ── */
  function showFeedback(msg, cls) {
    const el = document.getElementById('wg-feedback');
    if (!el) return;
    el.className = `word-feedback ${cls || ''}`;
    el.textContent = msg;
    el.style.animation = 'none';
    setTimeout(() => { el.style.animation = 'slideDown 0.3s ease'; }, 10);
  }

  /* ── End game ── */
  function endGame() {
    clearInterval(timerInterval);
    gameActive = false;

    const isNew = saveBest(score);
    const container = document.getElementById('word-game-container');
    if (!container) return;

    const accuracy = Math.round((correctCount / TOTAL_WORDS) * 100);
    let grade = '';
    if (accuracy === 100) grade = '💎 CITERRR!';
    else if (accuracy >= 80) grade = '🏆 KEREN!';
    else if (accuracy >= 60) grade = '⭐ MID LUWH!';
    else if (accuracy >= 40) grade = '👍 BISA MAIN GA SIH!';
    else grade = '😅 NOOB BGT JIR';

    container.innerHTML = `
      <div class="word-game" style="text-align:center">
        <div class="game-title">📝 WORD SCRAMBLE</div>
        <div style="font-size:3rem;margin:16px 0;animation:float 2s ease-in-out infinite">🏁</div>
        <div style="font-family:var(--font-display);font-size:1.3rem;font-weight:900;color:var(--neon-purple);margin-bottom:8px;">${grade}</div>
        <div class="score-display" style="font-family:var(--font-display);font-size:2.5rem;font-weight:900;color:var(--neon-yellow);text-shadow:0 0 30px rgba(255,230,0,0.6);animation:scoreIn 0.6s cubic-bezier(0.34,1.56,0.64,1);">
          ${score} PTS
        </div>
        ${isNew ? `<div style="font-family:var(--font-pixel);font-size:0.5rem;color:var(--neon-yellow);margin:8px 0;letter-spacing:2px;animation:blink 1s step-end infinite;">⭐ NEW BEST SCORE! ⭐</div>` : ''}
        <div style="display:flex;gap:16px;justify-content:center;margin:16px 0;">
          <div class="ws-box">
            <div class="ws-val" style="color:var(--neon-green)">${correctCount}/${TOTAL_WORDS}</div>
            <div class="ws-lbl">BENAR</div>
          </div>
          <div class="ws-box">
            <div class="ws-val" style="color:var(--neon-purple)">${accuracy}%</div>
            <div class="ws-lbl">AKURASI</div>
          </div>
          <div class="ws-box">
            <div class="ws-val">${getBest()}</div>
            <div class="ws-lbl">BEST</div>
          </div>
        </div>
        <button class="word-restart-btn" onclick="WordGame.init()">🔄 MAIN LAGI</button>
      </div>
    `;

    updateLeaderboard();
  }

  /* ── Update landing page ── */
  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-word', 'lb-word'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' pts';
    });
  }

  return { init, submit, skip, updateLeaderboard, getBest };
})();