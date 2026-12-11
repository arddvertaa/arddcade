/**
 * js/main.js
 * PIXEL ARCADE — Main Orchestrator
 *
 * - Modal open/close logic
 * - Game initialization per modal
 * - Load leaderboard scores from localStorage
 * - Global top score display
 * - Card entrance animations
 */

/* ── Open a game modal ── */
function openGame(gameId) {
  const modal = document.getElementById(`modal-${gameId}`);
  if (!modal) return;

  // Close any open modal first
  document.querySelectorAll('.game-modal.active').forEach(m => {
    if (m.id !== `modal-${gameId}`) m.classList.remove('active');
  });

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Initialize the correct game
  switch (gameId) {
    case 'guess':  GuessGame.init();  break;
    case 'memory': MemoryGame.init(); break;
    case 'click':  ClickGame.init();  break;
    case 'word':   WordGame.init();   break;
  }
}

/* ── Close a game modal ── */
function closeGame(gameId) {
  const modal = document.getElementById(`modal-${gameId}`);
  if (!modal) return;
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

/* ── Keyboard ESC to close ── */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.game-modal.active').forEach(m => {
      const id = m.id.replace('modal-', '');
      closeGame(id);
    });
  }
});

/* ── Load all saved scores on page load ── */
function loadSavedScores() {
  GuessGame.updateLeaderboard();
  MemoryGame.updateLeaderboard();
  ClickGame.updateLeaderboard();
  WordGame.updateLeaderboard();
  updateGlobalTopScore();
}

/* ── Global top score (just a fun display) ── */
function updateGlobalTopScore() {
  const guessB = GuessGame.getBest() || 0;
  const memB   = MemoryGame.getBest() || 0;
  const clickB = ClickGame.getBest() || 0;
  const wordB  = WordGame.getBest() || 0;

  const hasAny = guessB || memB || clickB || wordB;
  const el = document.getElementById('global-top-score');
  if (!el) return;

  if (!hasAny) {
    el.textContent = '---';
  } else {
    // Just show a combined "all time" total for fun
    el.textContent = (guessB + wordB + Math.round(clickB * 10)).toString().padStart(4, '0');
  }
}

/* ── Card entrance animation on load ── */
function animateCards() {
  const cards = document.querySelectorAll('.game-card');
  cards.forEach((card, i) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(40px)';
    card.style.transition = 'none';

    setTimeout(() => {
      card.style.transition = 'opacity 0.5s ease, transform 0.5s cubic-bezier(0.34,1.56,0.64,1)';
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, 200 + i * 100);
  });
}

/* ── Leaderboard card animation ── */
function animateLBCards() {
  const cards = document.querySelectorAll('.lb-card');
  cards.forEach((card, i) => {
    card.style.opacity = '0';
    card.style.transform = 'scale(0.9)';

    setTimeout(() => {
      card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      card.style.opacity = '1';
      card.style.transform = 'scale(1)';
    }, 400 + i * 80);
  });
}

/* ── Section reveal on scroll ── */
function setupScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'none';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.section-header, .leaderboard-section').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
}

/* ── Run on DOM ready ── */
document.addEventListener('DOMContentLoaded', () => {
  loadSavedScores();
  animateCards();
  animateLBCards();
  setupScrollReveal();

  // Prevent scrolling modal from scrolling body
  document.querySelectorAll('.modal-box').forEach(box => {
    box.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });
  });

  console.log('%c👾 PIXEL ARCADE', 'color: #00d4ff; font-size: 24px; font-weight: bold;');
  console.log('%c4 Games | Built with pure HTML, CSS & JS', 'color: #6b7aab; font-size: 12px;');
});