/* =============================================================================
   app.js — navigation, start-up and the home page.

   A single page with views swapped in and out. Routing uses the hash so that
   the browser's back button works and a student can bookmark a section, while
   everything stays on relative paths for GitHub Pages.
   ============================================================================= */

const App = (() => {
  const VIEWS = ['home', 'dashboard', 'subjects', 'practice', 'exam', 'results', 'syllabus', 'help'];
  let currentSubject = 'biology';
  let ready = false;

  // ---------------------------------------------------------------- routing
  function go(view, { silent = false } = {}) {
    if (!VIEWS.includes(view)) view = 'home';

    // Leaving a paper in progress should never happen by accident.
    if (Exam.isRunning() && view !== 'exam') {
      UI.confirmDialog({
        title: 'Leave the examination?',
        body: '<p>Your paper is still running and has not been submitted. If you leave now, the ' +
              'answers on this paper will be lost.</p>',
        confirmText: 'Leave and lose it', cancelText: 'Stay on the paper', danger: true
      }).then(ok => { if (ok) { Exam.reset(); go(view); } });
      return;
    }

    VIEWS.forEach(v => {
      const node = UI.el(`view-${v}`);
      if (node) node.classList.toggle('active', v === view);
    });
    document.querySelectorAll('.site-nav button[data-view]').forEach(b =>
      b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
    UI.el('site-nav').classList.remove('open');

    if (!silent && window.location.hash.slice(1) !== view) {
      window.location.hash = view;
    }
    if (view === 'dashboard') Dashboard.render();
    if (view === 'home') renderHome();
    // The syllabus is also reachable straight from the menu, not only through a subject
    // button, so it has to render itself here or the page arrives empty.
    if (view === 'syllabus') Dashboard.renderSyllabus(currentSubject);
    if (view === 'practice' && !UI.el('practice-setup').innerHTML.trim()) {
      Practice.setup(currentSubject);
    }
    if (view === 'exam' && !UI.el('exam-setup').innerHTML.trim()) {
      Exam.setup(currentSubject);
    }
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function fromHash() {
    const view = (window.location.hash || '#home').slice(1);
    go(VIEWS.includes(view) ? view : 'home', { silent: true });
  }

  // ---------------------------------------------------------------- screens
  function openPractice(subject) {
    currentSubject = subject;
    Practice.reset();
    Practice.setup(subject);
    go('practice');
  }

  function openExam(subject) {
    currentSubject = subject;
    Exam.reset();
    Exam.setup(subject);
    go('exam');
  }

  function openSyllabus(subject) {
    currentSubject = subject;
    Dashboard.renderSyllabus(subject);
    go('syllabus');
  }

  function renderHome() {
    const s = Storage.load();
    const attempted = s.attempts.biology + s.attempts.chemistry;
    const streak = Storage.streak();
    const bioCount = Bank.count('biology');
    const chmCount = Bank.count('chemistry');

    UI.el('home-resume').innerHTML = attempted ? `
      <div class="notice good" style="margin-bottom:0">
        <strong>Welcome back</strong>
        You have answered ${attempted} question${attempted === 1 ? '' : 's'} so far${
          streak ? `, and you are on a ${streak}-day streak` : ''}.
        <button class="btn btn-ghost btn-sm" style="margin-top:8px" id="home-continue">
          Continue where I left off</button>
      </div>` : '';
    const cont = UI.el('home-continue');
    if (cont) cont.addEventListener('click', () => go('dashboard'));

    UI.el('home-counts').textContent =
      `${bioCount + chmCount} questions across both subjects, with worked explanations for every one.`;
    UI.el('bio-count').textContent = `${bioCount} questions · 18 topics`;
    UI.el('chm-count').textContent = `${chmCount} questions · 18 topics`;
  }

  // ---------------------------------------------------------------- start-up
  async function init() {
    bindChrome();

    try {
      await Bank.loadSyllabus();
      await Promise.all([
        Bank.loadSubject('biology'), Bank.loadSubject('chemistry'),
        Bank.loadNotes('biology'), Bank.loadNotes('chemistry')
      ]);
      ready = true;
    } catch (error) {
      console.error(error);
      UI.el('loading').innerHTML = `
        <div class="notice alert">
          <strong>The question bank could not be loaded</strong>
          This usually means the <code>data</code> folder is missing or the page was opened
          directly from the file system. Open the site through a web address, or run a local
          server, and reload. Technical detail: ${UI.esc(error.message)}
        </div>`;
      return;
    }

    UI.el('loading').style.display = 'none';
    UI.el('app').style.display = '';
    Storage.markActive();
    fromHash();
    renderHome();
    registerServiceWorker();
  }

  function bindChrome() {
    document.querySelectorAll('[data-view]').forEach(b =>
      b.addEventListener('click', () => go(b.dataset.view)));

    UI.el('nav-toggle').addEventListener('click', () => {
      const nav = UI.el('site-nav');
      const open = nav.classList.toggle('open');
      UI.el('nav-toggle').setAttribute('aria-expanded', String(open));
    });

    window.addEventListener('hashchange', fromHash);

    document.querySelectorAll('[data-subject-practice]').forEach(b =>
      b.addEventListener('click', () => openPractice(b.dataset.subjectPractice)));
    document.querySelectorAll('[data-subject-exam]').forEach(b =>
      b.addEventListener('click', () => openExam(b.dataset.subjectExam)));
    document.querySelectorAll('[data-subject-syllabus]').forEach(b =>
      b.addEventListener('click', () => openSyllabus(b.dataset.subjectSyllabus)));

    UI.el('year').textContent = Math.max(2027, new Date().getFullYear());

    // Keyboard shortcuts for the examination: digits choose an option,
    // arrows move between questions. Typing in a field is left alone.
    document.addEventListener('keydown', e => {
      if (!Exam.isRunning()) return;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      const letters = { '1': 'A', '2': 'B', '3': 'C', '4': 'D',
                        a: 'A', b: 'B', c: 'C', d: 'D' };
      const letter = letters[e.key.toLowerCase()];
      if (letter) {
        const button = document.querySelector(`#exam-options .option[data-letter="${letter}"]`);
        if (button) { button.click(); e.preventDefault(); }
      }
      if (e.key === 'ArrowRight') { const n = UI.el('exam-next'); if (n && !n.disabled) n.click(); }
      if (e.key === 'ArrowLeft')  { const p = UI.el('exam-prev'); if (p && !p.disabled) p.click(); }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;         // pointless, and errors noisily
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(err =>
        console.warn('Offline support is unavailable.', err));
    });
  }

  return { init, go, openPractice, openExam, openSyllabus,
           subject: () => currentSubject, isReady: () => ready };
})();

document.addEventListener('DOMContentLoaded', App.init);
