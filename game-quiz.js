/**
 * game-quiz.js
 * QUIZ TRIVIA
 * Color: Hot Pink (#ff47ff)
 *
 * Fitur:
 * - Fetch dari Open Trivia API (opentdb.com)
 * - 10 soal per sesi, 4 pilihan jawaban
 * - Timer 15 detik per soal
 * - Skor: 10 pts base + time bonus
 * - Tampilkan kategori per soal
 * - Highlight jawaban benar/salah
 * - Fallback 10 soal offline jika API gagal
 * - Best score ke localStorage
 */

const QuizGame = (() => {
  const SK        = 'arcade_quiz_best';
  const QUESTIONS = 10;
  const Q_TIME    = 15;
  const COLOR     = '#ff47ff';

  /* ── Fallback questions (offline / API error) ── */
  const FALLBACK = [
    { category:'Sains', question:'Planet terbesar di tata surya kita adalah?', correct:'Jupiter', wrong:['Saturnus','Bumi','Mars'] },
    { category:'Teknologi', question:'Bahasa pemrograman yang dibuat oleh Brendan Eich adalah?', correct:'JavaScript', wrong:['Python','Java','PHP'] },
    { category:'Geografi', question:'Negara dengan populasi terbesar di dunia adalah?', correct:'India', wrong:['China','Amerika Serikat','Indonesia'] },
    { category:'Sains', question:'Simbol kimia untuk emas adalah?', correct:'Au', wrong:['Ag','Fe','Cu'] },
    { category:'Teknologi', question:'HTML singkatan dari?', correct:'HyperText Markup Language', wrong:['High Text Machine Language','HyperText Modern Language','Hyper Transfer Markup Link'] },
    { category:'Matematika', question:'Berapakah nilai Pi (π) hingga dua desimal?', correct:'3.14', wrong:['2.71','1.61','3.16'] },
    { category:'Sains', question:'Kecepatan cahaya di ruang hampa sekitar?', correct:'300.000 km/s', wrong:['150.000 km/s','500.000 km/s','1.000.000 km/s'] },
    { category:'Teknologi', question:'Git adalah sebuah sistem?', correct:'Version Control', wrong:['Database','Framework','Operating System'] },
    { category:'Geografi', question:'Ibu kota Australia adalah?', correct:'Canberra', wrong:['Sydney','Melbourne','Brisbane'] },
    { category:'Sejarah', question:'Tahun berapa Indonesia merdeka?', correct:'1945', wrong:['1942','1949','1950'] },
  ];

  let questions   = [];
  let current     = 0;
  let score       = 0;
  let answered    = false;
  let timerInt    = null;
  let timeLeft    = Q_TIME;
  let loading     = false;

  /* ── Storage ── */
  function getBest() { return parseInt(localStorage.getItem(SK) || '0'); }
  function saveBest(s) { if (s > getBest()) { localStorage.setItem(SK, s); return true; } return false; }

  /* ── Fetch from OpenTDB ── */
  async function fetchQuestions() {
    try {
      const res  = await fetch('https://opentdb.com/api.php?amount=10&type=multiple&encode=url3986', { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      if (data.response_code !== 0) throw new Error('API returned non-zero code');

      return data.results.map(q => ({
        category: decodeURIComponent(q.category),
        question: decodeURIComponent(q.question),
        correct:  decodeURIComponent(q.correct_answer),
        wrong:    q.incorrect_answers.map(a => decodeURIComponent(a)),
      }));
    } catch (_) {
      return null; // triggers fallback
    }
  }

  /* ── Shuffle array ── */
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ── Render loading state ── */
  function renderLoading() {
    return `
      <div class="quiz-game">
        <div class="game-title" style="color:${COLOR}">❓ QUIZ TRIVIA</div>
        <div class="quiz-loading">
          <div class="quiz-loading-spinner"></div>
          <div class="quiz-loading-text">MEMUAT SOAL...</div>
        </div>
      </div>
    `;
  }

  /* ── Render one question ── */
  function renderQuestion() {
    const q       = questions[current];
    const opts    = shuffle([q.correct, ...q.wrong]);
    const pct     = Math.round(((current) / QUESTIONS) * 100);

    return `
      <div class="quiz-game">
        <div class="game-title" style="color:${COLOR}">❓ QUIZ TRIVIA</div>

        <div class="quiz-header">
          <span class="quiz-category">${q.category}</span>
          <span class="quiz-qnum" style="color:${COLOR}">${current + 1} / ${QUESTIONS}</span>
        </div>

        <div class="quiz-progress-bar">
          <div class="quiz-progress-fill" style="width:${pct}%;background:${COLOR}"></div>
        </div>

        <div class="quiz-timer-wrap">
          <div class="quiz-timer-fill" id="quiz-timer-fill" style="width:100%;background:${COLOR}"></div>
        </div>
        <div class="quiz-timer-text" id="quiz-timer-text">${Q_TIME}s</div>

        <div class="quiz-score-row">
          <span style="font-family:var(--font-pixel);font-size:0.38rem;color:var(--text-muted)">SKOR</span>
          <span style="font-family:var(--font-display);font-weight:900;font-size:1rem;color:${COLOR}" id="quiz-score">${score}</span>
        </div>

        <div class="quiz-question" id="quiz-question">${q.question}</div>

        <div class="quiz-options" id="quiz-options">
          ${opts.map((opt, i) => `
            <button
              class="quiz-option-btn"
              id="qopt-${i}"
              onclick="QuizGame.answer('${encodeURIComponent(opt)}', ${i})"
            >${opt}</button>
          `).join('')}
        </div>

        <div class="quiz-feedback" id="quiz-feedback"></div>
      </div>
    `;
  }

  /* ── Render final result ── */
  function renderResult() {
    const isNew  = saveBest(score);
    const pct    = Math.round((score / (QUESTIONS * (10 + Q_TIME))) * 100);
    let   rating = '';
    const correct = Math.round(score / 15); // approx

    if (pct >= 85)      rating = '🧠 EINSTEIN WANNABE!';
    else if (pct >= 65) rating = '⭐ CERDAS BANGET!';
    else if (pct >= 45) rating = '👍 LUMAYAN NIH!';
    else                rating = '📚 BANYAK BELAJAR YA!';

    return `
      <div class="quiz-game">
        <div class="game-title" style="color:${COLOR}">❓ QUIZ TRIVIA</div>
        <div class="quiz-result">
          <div class="quiz-result-score" style="color:${COLOR}">${score} PTS</div>
          <div class="quiz-result-rating">${rating}</div>
          <div class="quiz-result-sub">SKOR TOTAL ${score} DARI MAKSIMAL ${QUESTIONS * (10 + Q_TIME)}</div>
          <div class="quiz-result-badge" style="color:${isNew?'#ffe600':'var(--text-muted)'}">
            ${isNew ? `⭐ NEW BEST: ${score} PTS! ⭐` : `🏅 BEST: ${getBest()} PTS`}
          </div>
          <button class="quiz-restart-btn" onclick="QuizGame.init()">🔄 MAIN LAGI</button>
        </div>
      </div>
    `;
  }

  /* ── Init ── */
  async function init() {
    clearInterval(timerInt);
    questions = []; current = 0; score = 0; answered = false;

    const container = document.getElementById('quiz-game-container');
    container.innerHTML = renderLoading();

    // Fetch or fallback
    const fetched = await fetchQuestions();
    questions = fetched || shuffle(FALLBACK);
    if (!fetched) console.info('[QuizGame] Using fallback questions (API unavailable)');

    container.innerHTML = renderQuestion();
    startTimer();
  }

  /* ── Timer per question ── */
  function startTimer() {
    clearInterval(timerInt);
    timeLeft = Q_TIME;
    timerInt = setInterval(() => {
      timeLeft--;
      const fillEl = document.getElementById('quiz-timer-fill');
      const textEl = document.getElementById('quiz-timer-text');
      if (fillEl) {
        fillEl.style.width = `${(timeLeft / Q_TIME) * 100}%`;
        if (timeLeft <= 5)  fillEl.style.background = 'var(--neon-pink)';
        else if (timeLeft <= 8) fillEl.style.background = 'var(--neon-orange)';
      }
      if (textEl) textEl.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        clearInterval(timerInt);
        // Time's up — auto wrong
        revealAnswer(-1);
      }
    }, 1000);
  }

  /* ── Answer ── */
  function answer(encodedOpt, btnIdx) {
    if (answered) return;
    clearInterval(timerInt);
    revealAnswer(btnIdx, decodeURIComponent(encodedOpt));
  }

  function revealAnswer(btnIdx, chosen) {
    if (answered) return;
    answered = true;

    const q      = questions[current];
    const isCorrect = chosen === q.correct;
    const opts   = document.querySelectorAll('.quiz-option-btn');

    opts.forEach((btn, i) => {
      btn.disabled = true;
      if (btn.textContent.trim() === q.correct) {
        btn.classList.add('quiz-opt-correct');
      } else if (i === btnIdx && !isCorrect) {
        btn.classList.add('quiz-opt-wrong');
      }
    });

    const feedbackEl = document.getElementById('quiz-feedback');
    if (isCorrect) {
      const bonus = timeLeft > 0 ? timeLeft : 0;
      const pts   = 10 + bonus;
      score += pts;
      if (feedbackEl) {
        feedbackEl.textContent = `✅ BENAR! +${pts} PTS (${timeLeft}s bonus)`;
        feedbackEl.style.color = '#00ff9d';
      }
      typeof sfxCorrect === 'function' && sfxCorrect();
    } else {
      if (feedbackEl) {
        feedbackEl.textContent = btnIdx === -1
          ? `⏰ WAKTU HABIS! Jawaban: ${q.correct}`
          : `❌ SALAH! Jawaban: ${q.correct}`;
        feedbackEl.style.color = '#ff2d78';
      }
      typeof sfxWrong === 'function' && sfxWrong();
    }

    // Update score display
    const scoreEl = document.getElementById('quiz-score');
    if (scoreEl) scoreEl.textContent = score;

    // Next question after delay
    setTimeout(nextQuestion, 1600);
  }

  /* ── Next question or result ── */
  function nextQuestion() {
    current++;
    if (current >= questions.length) {
      showResult();
    } else {
      answered = false;
      document.getElementById('quiz-game-container').innerHTML = renderQuestion();
      startTimer();
    }
  }

  function showResult() {
    clearInterval(timerInt);
    if (score > getBest()) typeof launchConfetti === 'function' && launchConfetti();
    typeof sfxWin === 'function' && sfxWin();
    document.getElementById('quiz-game-container').innerHTML = renderResult();
    updateLeaderboard();
    typeof onScoreUpdate === 'function' && onScoreUpdate('quiz');
  }

  function updateLeaderboard() {
    const best = getBest();
    if (!best) return;
    ['best-quiz', 'lb-quiz'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = best + ' pts';
    });
  }

  return { init, answer, updateLeaderboard, getBest };
})();
