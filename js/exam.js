/* =============================================================================
   exam.js — the timed CBT examination.

   Rules that must hold, because they are what makes this an examination rather
   than a quiz:
     * No correct answers and no explanations until the paper is submitted.
     * The timer keeps running, and the paper submits itself when it expires.
     * Navigation is free: any question, in any order, with flagging.
     * Submission always asks for confirmation unless time has run out.

   The timer is checked against the wall clock rather than counted down tick by
   tick, so a phone that sleeps or a backgrounded tab cannot hand the student
   extra minutes.
   ============================================================================= */

const Exam = (() => {
  let paper = null;
  let ticker = null;

  function setup(subject) {
    const topics = Bank.topicsOf(subject);
    const name = subject === 'biology' ? 'Biology' : 'Chemistry';
    const total = Bank.count(subject);

    UI.el('exam-setup').innerHTML = `
      <div class="card">
        <h2>CBT examination: ${name}</h2>
        <div class="notice info">
          <strong>Before you begin</strong>
          Questions are chosen at random. You may move freely between them, flag any question for
          review, and change your answers. Correct answers and explanations appear only after you
          submit. The paper submits itself automatically when the time runs out.
        </div>
        <div class="grid three">
          <div class="field">
            <label for="ex-count">Number of questions</label>
            <select id="ex-count">
              <option value="20">20 questions</option>
              <option value="40" selected>40 questions</option>
              <option value="50">50 questions</option>
              <option value="${total}">All ${total} questions</option>
            </select>
          </div>
          <div class="field">
            <label for="ex-time">Time allowed</label>
            <select id="ex-time">
              <option value="15">15 minutes</option>
              <option value="30" selected>30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
            </select>
          </div>
          <div class="field">
            <label for="ex-topic">Scope</label>
            <select id="ex-topic">
              <option value="all">Whole syllabus</option>
              ${topics.map(t => `<option value="${t.id}">${UI.esc(t.title)}</option>`).join('')}
            </select>
          </div>
        </div>
        <p class="help" id="ex-note" style="color:var(--ink-faint);font-size:.85rem"></p>
        <div class="btn-row">
          <button class="btn btn-gold" id="ex-begin">Begin examination</button>
          <button class="btn btn-ghost" id="ex-back">Back to subjects</button>
        </div>
      </div>`;

    const refresh = () => {
      const topic = UI.el('ex-topic').value;
      const have = Bank.available(subject, { topic });
      const want = Number(UI.el('ex-count').value);
      const minutes = Number(UI.el('ex-time').value);
      const n = Math.min(want, have);
      const perQuestion = n ? Math.round((minutes * 60) / n) : 0;
      UI.el('ex-note').textContent = have === 0
        ? 'There are no questions in that scope yet.'
        : `You will sit ${n} question${n === 1 ? '' : 's'} in ${minutes} minutes — about ${perQuestion} seconds each.`;
      UI.el('ex-begin').disabled = have === 0;
    };
    ['ex-count', 'ex-time', 'ex-topic'].forEach(id => UI.el(id).addEventListener('change', refresh));
    refresh();

    UI.el('ex-begin').addEventListener('click', () => begin(subject));
    UI.el('ex-back').addEventListener('click', () => App.go('subjects'));
  }

  function begin(subject) {
    const count = Number(UI.el('ex-count').value);
    const minutes = Number(UI.el('ex-time').value);
    const topic = UI.el('ex-topic').value;
    const questions = Bank.select(subject, { topic, count });
    if (!questions.length) { UI.toast('No questions available for that scope.'); return; }

    paper = {
      subject, questions, index: 0,
      answers: new Array(questions.length).fill(null),
      flags: new Array(questions.length).fill(false),
      startedAt: Date.now(),
      endsAt: Date.now() + minutes * 60000,
      minutes, submitted: false
    };

    UI.el('exam-setup').style.display = 'none';
    UI.el('exam-run').style.display = '';
    renderShell();
    render();
    startTimer();
    window.addEventListener('beforeunload', warnOnLeave);
  }

  function warnOnLeave(e) {
    if (paper && !paper.submitted) { e.preventDefault(); e.returnValue = ''; }
  }

  function startTimer() {
    stopTimer();
    ticker = setInterval(tick, 500);
    tick();
  }
  function stopTimer() { if (ticker) { clearInterval(ticker); ticker = null; } }

  function tick() {
    if (!paper || paper.submitted) return;
    const left = (paper.endsAt - Date.now()) / 1000;
    const node = UI.el('exam-timer');
    if (node) {
      node.textContent = UI.clock(left);
      node.className = 'timer' + (left <= 60 ? ' danger' : left <= 300 ? ' warning' : '');
    }
    if (left <= 0) { stopTimer(); submit(true); }
  }

  function renderShell() {
    UI.el('exam-run').innerHTML = `
      <div class="exam-bar">
        <span aria-hidden="true">⏱</span>
        <span class="timer" id="exam-timer" role="timer" aria-live="off">--:--</span>
        <span class="counts" id="exam-counts"></span>
        <span class="spacer"></span>
        <button class="btn btn-gold btn-sm" id="exam-submit">Submit examination</button>
      </div>
      <div id="exam-question"></div>
      <div class="card" style="margin-top:14px">
        <h3 style="font-size:.95rem">Question navigation</h3>
        <div class="palette" id="exam-palette"></div>
        <div class="legend">
          <span><i class="swatch answered"></i> Answered</span>
          <span><i class="swatch flagged"></i> Flagged for review</span>
          <span><i class="swatch"></i> Not yet answered</span>
        </div>
      </div>`;
    UI.el('exam-submit').addEventListener('click', () => submit(false));
  }

  function render() {
    const q = paper.questions[paper.index];
    const n = paper.questions.length;
    const chosen = paper.answers[paper.index];
    const letters = ['A', 'B', 'C', 'D'];

    UI.el('exam-question').innerHTML = `
      <div class="question-card">
        <div class="question-meta">
          <strong style="color:var(--navy)">Question ${paper.index + 1} of ${n}</strong>
          <span class="pill neutral">${UI.esc(Bank.topicTitle(paper.subject, q.topic))}</span>
          ${paper.flags[paper.index] ? '<span class="pill medium">Flagged</span>' : ''}
        </div>
        <div class="question-text">${UI.esc(q.question)}</div>
        <div class="options" id="exam-options">
          ${letters.map(L => `
            <button class="option ${chosen === L ? 'selected' : ''}" data-letter="${L}">
              <span class="letter">${L}</span><span class="text">${UI.esc(q.options[L])}</span>
            </button>`).join('')}
        </div>
        <div class="btn-row" style="margin-top:16px">
          <button class="btn btn-ghost btn-sm" id="exam-prev" ${paper.index === 0 ? 'disabled' : ''}>Previous</button>
          <button class="btn btn-primary btn-sm" id="exam-next" ${paper.index === n - 1 ? 'disabled' : ''}>Next</button>
          <button class="btn btn-ghost btn-sm" id="exam-flag">
            ${paper.flags[paper.index] ? 'Remove flag' : 'Flag for review'}</button>
          <button class="btn btn-ghost btn-sm" id="exam-clear" ${chosen ? '' : 'disabled'}>Clear answer</button>
        </div>
      </div>`;

    UI.el('exam-options').querySelectorAll('.option').forEach(button => {
      button.addEventListener('click', () => {
        paper.answers[paper.index] = button.dataset.letter;
        render();
      });
    });
    UI.el('exam-prev').addEventListener('click', () => move(paper.index - 1));
    UI.el('exam-next').addEventListener('click', () => move(paper.index + 1));
    UI.el('exam-flag').addEventListener('click', () => {
      paper.flags[paper.index] = !paper.flags[paper.index];
      render();
    });
    UI.el('exam-clear').addEventListener('click', () => {
      paper.answers[paper.index] = null;
      render();
    });

    renderPalette();
    updateCounts();
  }

  function move(to) {
    if (to < 0 || to >= paper.questions.length) return;
    paper.index = to;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderPalette() {
    const palette = UI.el('exam-palette');
    palette.innerHTML = paper.questions.map((q, i) => {
      const classes = ['', paper.answers[i] ? 'answered' : '', paper.flags[i] ? 'flagged' : '',
                       i === paper.index ? 'current' : ''].join(' ').trim();
      return `<button class="${classes}" data-index="${i}"
               aria-label="Question ${i + 1}${paper.answers[i] ? ', answered' : ', not answered'}">${i + 1}</button>`;
    }).join('');
    palette.querySelectorAll('button').forEach(b =>
      b.addEventListener('click', () => move(Number(b.dataset.index))));
  }

  function updateCounts() {
    const answered = paper.answers.filter(Boolean).length;
    const flagged = paper.flags.filter(Boolean).length;
    UI.el('exam-counts').textContent =
      `${answered} answered · ${paper.questions.length - answered} left${flagged ? ` · ${flagged} flagged` : ''}`;
  }

  async function submit(automatic) {
    if (!paper || paper.submitted) return;
    const unanswered = paper.answers.filter(a => a === null).length;

    if (!automatic) {
      const ok = await UI.confirmDialog({
        title: 'Submit your examination?',
        body: `<p>You have answered <strong>${paper.questions.length - unanswered}</strong> of
               <strong>${paper.questions.length}</strong> questions.</p>
               ${unanswered ? `<p class="notice warn" style="margin:10px 0 0">
                 <strong>${unanswered} question${unanswered === 1 ? ' is' : 's are'} unanswered.</strong>
                 Unanswered questions score nothing.</p>` : ''}
               <p style="margin-top:10px">You cannot return to the paper after submitting.</p>`,
        confirmText: 'Submit now', cancelText: 'Go back to the paper'
      });
      if (!ok) return;
    }

    paper.submitted = true;
    stopTimer();
    window.removeEventListener('beforeunload', warnOnLeave);

    const spent = Math.round((Date.now() - paper.startedAt) / 1000);
    let correct = 0;
    const review = paper.questions.map((q, i) => {
      const chosen = paper.answers[i];
      const right = chosen === q.answer;
      if (right) correct++;
      Storage.recordAnswer(paper.subject, q, right);
      return { q, chosen, right };
    });

    const record = {
      date: new Date().toISOString(),
      subject: paper.subject,
      total: paper.questions.length,
      correct,
      incorrect: review.filter(r => r.chosen && !r.right).length,
      unanswered: review.filter(r => !r.chosen).length,
      percent: UI.percent(correct, paper.questions.length),
      seconds: spent,
      allowed: paper.minutes,
      automatic: !!automatic,
      topics: topicBreakdown(review)
    };
    Storage.recordExam(record);
    Results.show(record, review, paper.subject);
  }

  function topicBreakdown(review) {
    const out = {};
    review.forEach(({ q, right }) => {
      const t = out[q.topic] || { attempted: 0, correct: 0 };
      t.attempted++;
      if (right) t.correct++;
      out[q.topic] = t;
    });
    return out;
  }

  function reset() {
    stopTimer();
    window.removeEventListener('beforeunload', warnOnLeave);
    paper = null;
    UI.el('exam-run').innerHTML = '';
    UI.el('exam-run').style.display = 'none';
    UI.el('exam-setup').style.display = '';
  }

  function isRunning() { return !!paper && !paper.submitted; }

  return { setup, reset, isRunning };
})();
