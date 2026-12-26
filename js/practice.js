/* =============================================================================
   practice.js — topic practice with immediate feedback.

   Practice differs from the examination in one deliberate way: the student sees
   whether each answer is right, and why, the moment they answer. Examinations
   withhold that until submission.
   ============================================================================= */

const Practice = (() => {
  let session = null;

  function setup(subject) {
    const topics = Bank.topicsOf(subject);
    const options = topics.map(t =>
      `<option value="${t.id}">${UI.esc(t.title)} (${Bank.countByTopic(subject, t.id)})</option>`).join('');
    const name = subject === 'biology' ? 'Biology' : 'Chemistry';

    UI.el('practice-setup').innerHTML = `
      <div class="card">
        <h2>Practice: ${name}</h2>
        <p style="color:var(--ink-soft)">Answer at your own pace. You will see the correct answer
           and an explanation immediately after each question.</p>
        <div class="grid three">
          <div class="field">
            <label for="pr-topic">Topic</label>
            <select id="pr-topic">
              <option value="all">All topics (${Bank.count(subject)} questions)</option>
              ${options}
            </select>
          </div>
          <div class="field">
            <label for="pr-diff">Difficulty</label>
            <select id="pr-diff">
              <option value="all">Every level</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div class="field">
            <label for="pr-count">Number of questions</label>
            <select id="pr-count">
              <option value="5">5 questions</option>
              <option value="10" selected>10 questions</option>
              <option value="20">20 questions</option>
              <option value="40">40 questions</option>
            </select>
          </div>
        </div>
        <p id="pr-availability" class="help" style="color:var(--ink-faint);font-size:.85rem"></p>
        <div class="btn-row">
          <button class="btn btn-primary" id="pr-start">Start practising</button>
          <button class="btn btn-ghost" id="pr-back">Back to subjects</button>
        </div>
      </div>`;

    const refresh = () => {
      const topic = UI.el('pr-topic').value;
      const difficulty = UI.el('pr-diff').value;
      const n = Bank.available(subject, { topic, difficulty });
      const wanted = Number(UI.el('pr-count').value);
      UI.el('pr-availability').textContent = n === 0
        ? 'No questions match that combination yet. Try another topic or difficulty.'
        : `${n} question${n === 1 ? '' : 's'} match your choice${n < wanted ? ` — you will be given all ${n}.` : '.'}`;
      UI.el('pr-start').disabled = n === 0;
    };
    ['pr-topic', 'pr-diff', 'pr-count'].forEach(id =>
      UI.el(id).addEventListener('change', refresh));
    refresh();

    UI.el('pr-start').addEventListener('click', () => start(subject));
    UI.el('pr-back').addEventListener('click', () => App.go('subjects'));
  }

  function start(subject) {
    const topic = UI.el('pr-topic').value;
    const difficulty = UI.el('pr-diff').value;
    const count = Number(UI.el('pr-count').value);
    const questions = Bank.select(subject, { topic, difficulty, count });
    if (!questions.length) { UI.toast('No questions match that selection.'); return; }

    session = {
      subject, questions, index: 0,
      answers: new Array(questions.length).fill(null),
      checked: new Array(questions.length).fill(false),
      correct: 0, started: Date.now(), retrying: false
    };
    UI.el('practice-setup').style.display = 'none';
    UI.el('practice-run').style.display = '';
    render();
  }

  function render() {
    const q = session.questions[session.index];
    const n = session.questions.length;
    const answered = session.answers[session.index];
    const checked = session.checked[session.index];
    const letters = ['A', 'B', 'C', 'D'];

    const optionsHtml = letters.map(letter => {
      let cls = 'option';
      if (checked) {
        if (letter === q.answer) cls += ' correct';
        else if (letter === answered) cls += ' wrong';
      } else if (letter === answered) cls += ' selected';
      return `<button class="${cls}" data-letter="${letter}" ${checked ? 'disabled' : ''}>
                <span class="letter">${letter}</span>
                <span class="text">${UI.esc(q.options[letter])}</span>
              </button>`;
    }).join('');

    UI.el('practice-run').innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <strong>Question ${session.index + 1} of ${n}</strong>
          <span style="font-size:.85rem;color:var(--ink-soft)">Score so far:
            <strong style="color:var(--green)">${session.correct}</strong> /
            ${session.checked.filter(Boolean).length}</span>
        </div>
        ${UI.bar(((session.index) / n) * 100)}
      </div>

      <div class="question-card">
        <div class="question-meta">
          <span class="pill ${q.difficulty}">${q.difficulty}</span>
          <span class="pill neutral">${UI.esc(Bank.topicTitle(session.subject, q.topic))}</span>
          <span>${UI.esc(q.subtopic)}</span>
        </div>
        <div class="question-text">${UI.esc(q.question)}</div>
        <div class="options" id="pr-options">${optionsHtml}</div>
        ${checked ? explainBlock(q, answered) : ''}
        <div class="btn-row" style="margin-top:16px">
          ${checked ? '' : `<button class="btn btn-primary" id="pr-check" ${answered ? '' : 'disabled'}>Check answer</button>`}
          ${checked && session.index < n - 1 ? '<button class="btn btn-primary" id="pr-next">Next question</button>' : ''}
          ${checked && session.index === n - 1 ? '<button class="btn btn-gold" id="pr-finish">See my results</button>' : ''}
          ${session.index > 0 ? '<button class="btn btn-ghost" id="pr-prev">Previous</button>' : ''}
          <button class="btn btn-ghost" id="pr-quit">End session</button>
        </div>
      </div>`;

    UI.el('pr-options').querySelectorAll('.option').forEach(button => {
      button.addEventListener('click', () => {
        if (session.checked[session.index]) return;
        session.answers[session.index] = button.dataset.letter;
        render();
      });
    });

    const on = (id, fn) => { const node = UI.el(id); if (node) node.addEventListener('click', fn); };
    on('pr-check', check);
    on('pr-next', () => { session.index++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    on('pr-prev', () => { session.index--; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    on('pr-finish', finish);
    on('pr-quit', quit);
  }

  function explainBlock(q, chosen) {
    const right = chosen === q.answer;
    return `
      <div class="explain">
        <h4>${right ? 'Correct' : 'Not quite'}</h4>
        ${right ? '' : `<p style="margin:0 0 6px"><strong>The correct answer is ${q.answer}:</strong>
                        ${UI.esc(q.options[q.answer])}</p>`}
        <p style="margin:0">${UI.esc(q.explanation)}</p>
        <div class="objective"><strong>Learning objective:</strong> ${UI.esc(q.objective)}</div>
      </div>`;
  }

  function check() {
    const q = session.questions[session.index];
    const chosen = session.answers[session.index];
    if (!chosen) return;
    session.checked[session.index] = true;
    const right = chosen === q.answer;
    if (right) session.correct++;
    Storage.recordAnswer(session.subject, q, right);
    render();
  }

  async function quit() {
    const done = session.checked.filter(Boolean).length;
    if (done === 0) { reset(); App.go('subjects'); return; }
    const ok = await UI.confirmDialog({
      title: 'End this practice session?',
      body: `<p>You have answered ${done} of ${session.questions.length} questions. Your answers
             so far have already been saved to your progress.</p>`,
      confirmText: 'End session', cancelText: 'Keep practising'
    });
    if (ok) finish();
  }

  function finish() {
    const done = session.checked.filter(Boolean).length;
    const pct = UI.percent(session.correct, done || 1);
    const minutes = Math.max(1, Math.round((Date.now() - session.started) / 60000));
    Storage.recordSession();

    const wrong = session.questions.filter((q, i) =>
      session.checked[i] && session.answers[i] !== q.answer);

    const v = UI.verdict(pct);
    UI.el('practice-run').innerHTML = `
      <div class="card" style="text-align:center">
        ${UI.scoreRing(pct)}
        <div class="verdict ${v.cls}">${v.word}</div>
        <p style="color:var(--ink-soft)">You answered <strong>${session.correct}</strong> of
           <strong>${done}</strong> correctly in about ${minutes} minute${minutes === 1 ? '' : 's'}.</p>
        <p style="color:var(--ink-soft);font-size:.9rem">${v.note}</p>
        <div class="btn-row" style="justify-content:center">
          ${wrong.length ? '<button class="btn btn-primary" id="pr-retry">Retry the ones I missed</button>' : ''}
          <button class="btn btn-ghost" id="pr-again">New practice session</button>
          <button class="btn btn-ghost" id="pr-dash">View my progress</button>
        </div>
      </div>
      ${wrong.length ? `<div class="card"><h3>Questions to review (${wrong.length})</h3>
        ${wrong.map(q => `<div style="padding:10px 0;border-bottom:1px solid var(--line-soft)">
            <div style="font-weight:600;margin-bottom:4px">${UI.esc(q.question)}</div>
            <div style="font-size:.88rem;color:var(--green)"><strong>${q.answer}:</strong>
              ${UI.esc(q.options[q.answer])}</div>
            <div style="font-size:.86rem;color:var(--ink-soft);margin-top:4px">${UI.esc(q.explanation)}</div>
          </div>`).join('')}</div>` : ''}`;

    const on = (id, fn) => { const node = UI.el(id); if (node) node.addEventListener('click', fn); };
    on('pr-retry', () => {
      session = {
        subject: session.subject, questions: Bank.shuffle(wrong), index: 0,
        answers: new Array(wrong.length).fill(null),
        checked: new Array(wrong.length).fill(false),
        correct: 0, started: Date.now(), retrying: true
      };
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    on('pr-again', () => { reset(); App.openPractice(session ? session.subject : 'biology'); });
    on('pr-dash', () => { reset(); App.go('dashboard'); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function reset() {
    session = null;
    UI.el('practice-run').innerHTML = '';
    UI.el('practice-run').style.display = 'none';
    UI.el('practice-setup').style.display = '';
  }

  function isRunning() {
    return !!session && session.checked.some(Boolean) && !session.checked.every(Boolean);
  }

  return { setup, reset, isRunning };
})();
