/* =============================================================================
   results.js — the score report and the answer review.

   The report exists to be acted on, not admired. Every section points towards
   something the student should do next: the weak topics name themselves, and
   each wrong answer is shown with the correct one and the reason.
   ============================================================================= */

const Results = (() => {

  function show(record, review, subject) {
    const v = UI.verdict(record.percent);
    const minutes = Math.floor(record.seconds / 60);
    const seconds = record.seconds % 60;
    const name = subject === 'biology' ? 'Biology' : 'Chemistry';

    const topicRows = Object.entries(record.topics)
      .map(([topicId, t]) => ({
        title: Bank.topicTitle(subject, topicId),
        attempted: t.attempted, correct: t.correct,
        pct: UI.percent(t.correct, t.attempted)
      }))
      .sort((a, b) => a.pct - b.pct);

    const weak = topicRows.filter(t => t.pct < 60);

    UI.el('results-body').innerHTML = `
      <div class="card" style="text-align:center">
        <div class="eyebrow">${name} examination result</div>
        ${UI.scoreRing(record.percent)}
        <div class="verdict ${v.cls}">${v.word}</div>
        <p style="color:var(--ink-soft);max-width:48ch;margin:0 auto 4px">${v.note}</p>
        ${record.automatic ? `<p class="notice warn" style="margin-top:12px;text-align:left">
            <strong>Time expired</strong> The paper was submitted automatically. Practise pacing
            yourself: in the real UTME the clock does not wait.</p>` : ''}
      </div>

      <div class="grid four" style="margin-top:14px">
        <div class="stat"><div class="value">${record.total}</div><div class="label">questions</div></div>
        <div class="stat good"><div class="value">${record.correct}</div><div class="label">correct</div></div>
        <div class="stat bad"><div class="value">${record.incorrect}</div><div class="label">incorrect</div></div>
        <div class="stat"><div class="value">${record.unanswered}</div><div class="label">unanswered</div></div>
      </div>

      <div class="card">
        <h3>Time</h3>
        <p style="margin:0;color:var(--ink-soft)">You used
          <strong>${minutes}m ${seconds}s</strong> of the ${record.allowed} minutes allowed, which is
          about <strong>${Math.round(record.seconds / Math.max(1, record.total))} seconds</strong>
          a question.</p>
      </div>

      <div class="card">
        <h3>Topic by topic</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Topic</th><th class="num">Score</th><th style="width:34%">Performance</th></tr></thead>
            <tbody>
              ${topicRows.map(t => `
                <tr>
                  <td>${UI.esc(t.title)}</td>
                  <td class="num">${t.correct}/${t.attempted}</td>
                  <td>${UI.bar(t.pct, t.pct >= 60 ? '' : t.pct >= 40 ? 'amber' : 'red')}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${weak.length ? `
      <div class="card">
        <h3>Revise these next</h3>
        <p style="color:var(--ink-soft);font-size:.9rem">You scored below 60% in
           ${weak.length} topic${weak.length === 1 ? '' : 's'}. Read the notes, then practise that
           topic on its own before sitting another paper.</p>
        ${weak.map(t => `
          <div class="topic-row">
            <div class="title"><strong>${UI.esc(t.title)}</strong>
              <span>${t.correct} of ${t.attempted} correct</span></div>
            <button class="btn btn-ghost btn-sm" data-revise="${UI.esc(t.title)}">Read notes</button>
          </div>`).join('')}
      </div>` : `
      <div class="notice good"><strong>Well balanced</strong>
        You scored at least 60% in every topic that appeared. Widen the scope or raise the
        difficulty for your next paper.</div>`}

      <div class="card">
        <h3>Answer review</h3>
        <p style="color:var(--ink-soft);font-size:.9rem">Every question, with the correct answer
           and the reason. This is the part that raises your score.</p>
        <div class="btn-row" style="margin-bottom:12px">
          <button class="btn btn-ghost btn-sm" id="rv-all">Show all</button>
          <button class="btn btn-ghost btn-sm" id="rv-wrong">Only what I got wrong</button>
        </div>
        <div id="review-list"></div>
      </div>

      <div class="btn-row" style="margin-top:16px">
        <button class="btn btn-primary" id="rs-again">Take another examination</button>
        <button class="btn btn-ghost" id="rs-practice">Practise a topic</button>
        <button class="btn btn-ghost" id="rs-dash">My progress</button>
        <button class="btn btn-ghost" id="rs-print">Print this report</button>
      </div>`;

    const renderReview = only => {
      const list = only === 'wrong' ? review.filter(r => !r.right) : review;
      UI.el('review-list').innerHTML = list.length ? list.map((r, i) => reviewItem(r, i, subject)).join('')
        : '<div class="empty"><div class="ico">✅</div>You answered every question correctly.</div>';
    };
    renderReview('all');

    UI.el('rv-all').addEventListener('click', () => renderReview('all'));
    UI.el('rv-wrong').addEventListener('click', () => renderReview('wrong'));
    UI.el('rs-again').addEventListener('click', () => { Exam.reset(); App.openExam(subject); });
    UI.el('rs-practice').addEventListener('click', () => { Exam.reset(); App.openPractice(subject); });
    UI.el('rs-dash').addEventListener('click', () => { Exam.reset(); App.go('dashboard'); });
    UI.el('rs-print').addEventListener('click', () => window.print());
    UI.el('results-body').querySelectorAll('[data-revise]').forEach(b =>
      b.addEventListener('click', () => { Exam.reset(); App.openSyllabus(subject); }));

    App.go('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function reviewItem(r, i, subject) {
    const { q, chosen, right } = r;
    const letters = ['A', 'B', 'C', 'D'];
    const status = right ? '<span class="pill easy">Correct</span>'
      : chosen ? '<span class="pill hard">Incorrect</span>'
               : '<span class="pill neutral">Not answered</span>';
    return `
      <div class="question-card" style="margin-bottom:12px">
        <div class="question-meta">
          <strong>${i + 1}.</strong> ${status}
          <span class="pill ${q.difficulty}">${q.difficulty}</span>
          <span class="pill neutral">${UI.esc(Bank.topicTitle(subject, q.topic))}</span>
        </div>
        <div class="question-text" style="font-size:1rem">${UI.esc(q.question)}</div>
        <div class="options">
          ${letters.map(L => {
            let cls = 'option';
            if (L === q.answer) cls += ' correct';
            else if (L === chosen) cls += ' wrong';
            return `<div class="${cls}" style="cursor:default">
                      <span class="letter">${L}</span>
                      <span class="text">${UI.esc(q.options[L])}
                      ${L === chosen && !right ? ' <em style="color:var(--red);font-size:.82rem">— your answer</em>' : ''}
                      ${L === q.answer ? ' <em style="color:var(--green);font-size:.82rem">— correct</em>' : ''}
                      </span>
                    </div>`;
          }).join('')}
        </div>
        <div class="explain">
          <h4>Why</h4>
          <p style="margin:0">${UI.esc(q.explanation)}</p>
          <div class="objective"><strong>Learning objective:</strong> ${UI.esc(q.objective)}</div>
        </div>
      </div>`;
  }

  return { show };
})();
