/* =============================================================================
   dashboard.js — the student's own record, and the syllabus explorer.
   ============================================================================= */

const Dashboard = (() => {

  const BADGES = [
    { id: 'first',    ico: '🎯', name: 'First steps',   desc: 'Answer your first question',
      earned: s => total(s) >= 1 },
    { id: 'fifty',    ico: '📚', name: 'Fifty up',      desc: 'Answer 50 questions',
      earned: s => total(s) >= 50 },
    { id: 'hundred',  ico: '💯', name: 'Century',       desc: 'Answer 100 questions',
      earned: s => total(s) >= 100 },
    { id: 'exam',     ico: '📝', name: 'Examined',      desc: 'Complete a CBT examination',
      earned: s => s.exams.length >= 1 },
    { id: 'five',     ico: '🏆', name: 'Five papers',   desc: 'Complete five examinations',
      earned: s => s.exams.length >= 5 },
    { id: 'distinct', ico: '⭐', name: 'Distinction',   desc: 'Score 80% or more in an examination',
      earned: s => s.exams.some(e => e.percent >= 80) },
    { id: 'streak3',  ico: '🔥', name: 'Three in a row',desc: 'Study three days running',
      earned: () => Storage.streak() >= 3 },
    { id: 'streak7',  ico: '🚀', name: 'Full week',     desc: 'Study seven days running',
      earned: () => Storage.streak() >= 7 },
    { id: 'both',     ico: '⚗️', name: 'Both subjects', desc: 'Practise Biology and Chemistry',
      earned: s => s.attempts.biology > 0 && s.attempts.chemistry > 0 },
    { id: 'topics',   ico: '🗺️', name: 'Explorer',      desc: 'Mark ten topics as covered',
      earned: s => s.completedTopics.length >= 10 }
  ];

  function total(s) { return s.attempts.biology + s.attempts.chemistry; }
  function totalRight(s) { return s.correct.biology + s.correct.chemistry; }

  function render() {
    const s = Storage.load();
    const attempted = total(s);
    const correct = totalRight(s);
    const overall = UI.percent(correct, attempted);
    const streak = Storage.streak();

    if (attempted === 0) {
      UI.el('dashboard-body').innerHTML = `
        <div class="card empty">
          <div class="ico">📊</div>
          <h3>Nothing recorded yet</h3>
          <p>Answer some questions and this page will fill with your scores, your weak topics and
             your examination history.</p>
          <div class="btn-row" style="justify-content:center">
            <button class="btn btn-primary" id="dash-practice">Start practising</button>
            <button class="btn btn-ghost" id="dash-exam">Take an examination</button>
          </div>
        </div>
        ${storageNotice()}`;
      UI.el('dash-practice').addEventListener('click', () => App.go('subjects'));
      UI.el('dash-exam').addEventListener('click', () => App.go('subjects'));
      return;
    }

    const bio = subjectBlock(s, 'biology', 'Biology');
    const chm = subjectBlock(s, 'chemistry', 'Chemistry');
    const weak = weakTopics(s);
    const goal = s.goal.questionsPerDay;
    const todayCount = answeredToday(s);

    UI.el('dashboard-body').innerHTML = `
      <div class="grid four">
        <div class="stat"><div class="value">${attempted}</div><div class="label">questions attempted</div></div>
        <div class="stat good"><div class="value">${correct}</div><div class="label">correct</div></div>
        <div class="stat bad"><div class="value">${attempted - correct}</div><div class="label">incorrect</div></div>
        <div class="stat"><div class="value">${overall}%</div><div class="label">overall accuracy</div></div>
      </div>

      <div class="grid two" style="margin-top:14px">
        ${bio}
        ${chm}
      </div>

      <div class="grid two" style="margin-top:14px">
        <div class="card">
          <h3>Study activity</h3>
          <div class="grid three">
            <div class="stat"><div class="value">${streak}</div><div class="label">day streak</div></div>
            <div class="stat"><div class="value">${s.studyDays.length}</div><div class="label">days studied</div></div>
            <div class="stat"><div class="value">${s.sessions}</div><div class="label">practice sessions</div></div>
          </div>
          <div style="margin-top:14px">
            <div style="display:flex;justify-content:space-between;font-size:.86rem;margin-bottom:5px">
              <span>Today's goal</span><strong>${todayCount} / ${goal}</strong>
            </div>
            ${UI.bar(Math.min(100, (todayCount / goal) * 100))}
            <div class="field" style="margin-top:12px">
              <label for="goal-input">Questions a day</label>
              <input type="number" id="goal-input" min="1" max="200" value="${goal}">
              <div class="help">A realistic daily target beats an ambitious one you abandon.</div>
            </div>
            <button class="btn btn-ghost btn-sm" id="goal-save">Save goal</button>
          </div>
        </div>

        <div class="card">
          <h3>Topics needing work</h3>
          ${weak.length ? weak.map(t => `
            <div class="topic-row">
              <div class="title"><strong>${UI.esc(t.title)}</strong>
                <span>${t.correct} of ${t.attempted} correct — ${t.pct}%</span></div>
              <div style="width:90px">${UI.bar(t.pct, t.pct >= 40 ? 'amber' : 'red')}</div>
            </div>`).join('')
            : '<p style="color:var(--ink-soft)">Nothing below 60% so far. Attempt more topics to get a fuller picture.</p>'}
        </div>
      </div>

      <div class="card">
        <h3>Recent examinations</h3>
        ${s.exams.length ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Subject</th><th class="num">Score</th>
                       <th class="num">Percent</th><th class="num">Time</th></tr></thead>
            <tbody>
              ${s.exams.slice(0, 10).map(e => `
                <tr>
                  <td>${UI.formatDate(e.date)}</td>
                  <td>${e.subject === 'biology' ? 'Biology' : 'Chemistry'}</td>
                  <td class="num">${e.correct}/${e.total}</td>
                  <td class="num"><strong style="color:${e.percent >= 60 ? 'var(--green)' : e.percent >= 40 ? 'var(--amber)' : 'var(--red)'}">${e.percent}%</strong></td>
                  <td class="num">${UI.clock(e.seconds)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${trendNote(s)}` : '<p style="color:var(--ink-soft)">No examinations completed yet.</p>'}
      </div>

      <div class="card">
        <h3>Achievements</h3>
        <div class="grid four">
          ${BADGES.map(b => {
            const earned = b.earned(s);
            return `<div class="badge-tile ${earned ? 'earned' : ''}">
                      <div class="ico">${b.ico}</div>
                      <div class="name">${UI.esc(b.name)}</div>
                      <div class="desc">${UI.esc(b.desc)}</div>
                    </div>`;
          }).join('')}
        </div>
      </div>

      ${storageNotice()}

      <div class="card">
        <h3>Your data</h3>
        <p style="color:var(--ink-soft);font-size:.9rem">Your progress is stored in this browser
           only. Download a copy before clearing your browser data, or to move your record to
           another device.</p>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm" id="data-export">Download my progress</button>
          <button class="btn btn-ghost btn-sm" id="data-import">Restore from a file</button>
          <button class="btn btn-danger btn-sm" id="data-reset">Reset all progress</button>
        </div>
        <input type="file" id="data-file" accept="application/json" style="display:none">
      </div>`;

    UI.el('goal-save').addEventListener('click', () => {
      Storage.setGoal(UI.el('goal-input').value);
      UI.toast('Daily goal saved.');
      render();
    });
    UI.el('data-export').addEventListener('click', exportProgress);
    UI.el('data-import').addEventListener('click', () => UI.el('data-file').click());
    UI.el('data-file').addEventListener('change', importProgress);
    UI.el('data-reset').addEventListener('click', resetProgress);
  }

  function storageNotice() {
    if (!Storage.available()) {
      return `<div class="notice alert"><strong>Progress cannot be saved in this browser</strong>
        Storage is blocked, which usually means private browsing mode. You can still practise and
        sit examinations, but nothing will be remembered after you close this tab.</div>`;
    }
    return `<div class="notice info"><strong>Where your progress is kept</strong>
      Everything is saved in this browser on this device. It will not appear if you use a different
      phone, computer or browser, and clearing your browsing data will erase it. Use
      <em>Download my progress</em> below to keep a copy.</div>`;
  }

  function subjectBlock(s, key, label) {
    const attempted = s.attempts[key];
    const correct = s.correct[key];
    const pct = UI.percent(correct, attempted);
    return `
      <div class="card">
        <h3>${label}</h3>
        ${attempted ? `
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
            <span style="font-size:1.6rem;font-weight:800;color:var(--navy)">${pct}%</span>
            <span style="font-size:.85rem;color:var(--ink-soft)">${correct} of ${attempted} correct</span>
          </div>
          ${UI.bar(pct, pct >= 60 ? '' : pct >= 40 ? 'amber' : 'red')}`
        : '<p style="color:var(--ink-soft);margin:0">Not attempted yet.</p>'}
      </div>`;
  }

  function weakTopics(s) {
    const syllabus = Bank.syllabus();
    if (!syllabus) return [];
    const rows = [];
    Object.entries(s.topicStats).forEach(([topicId, t]) => {
      if (t.attempted < 2) return;                 // too few to judge
      const subject = topicId.startsWith('bio') ? 'biology' : 'chemistry';
      const pct = UI.percent(t.correct, t.attempted);
      if (pct < 60) rows.push({ title: Bank.topicTitle(subject, topicId), ...t, pct });
    });
    return rows.sort((a, b) => a.pct - b.pct).slice(0, 6);
  }

  function answeredToday(s) {
    const today = Storage.today();
    return s.exams.filter(e => (e.date || '').slice(0, 10) === today)
                  .reduce((n, e) => n + e.total, 0);
  }

  function trendNote(s) {
    if (s.exams.length < 2) return '';
    const recent = s.exams.slice(0, 3).map(e => e.percent);
    const older = s.exams.slice(3, 6).map(e => e.percent);
    if (!older.length) return '';
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const change = Math.round(avg(recent) - avg(older));
    if (change > 2) return `<p class="notice good" style="margin-top:12px"><strong>You are improving</strong>
      Your recent papers average ${change} percentage points higher than your earlier ones.</p>`;
    if (change < -2) return `<p class="notice warn" style="margin-top:12px"><strong>Slipping slightly</strong>
      Your recent papers average ${Math.abs(change)} points lower than before. Slow down and review
      your answers rather than sitting more papers.</p>`;
    return '';
  }

  function exportProgress() {
    const blob = new Blob([Storage.exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `super-edu-progress-${Storage.today()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    UI.toast('Progress file downloaded.');
  }

  function importProgress(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        Storage.importData(reader.result);
        UI.toast('Progress restored.');
        render();
      } catch (e) {
        UI.toast('That file could not be read as a Super Edu progress file.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  async function resetProgress() {
    const ok = await UI.confirmDialog({
      title: 'Reset all progress?',
      body: `<p>This erases every score, examination record and achievement stored in this
             browser. It cannot be undone.</p>
             <p>If you might want this record later, download it first.</p>`,
      confirmText: 'Erase everything', cancelText: 'Keep my progress', danger: true
    });
    if (ok) { Storage.reset(); UI.toast('Progress reset.'); render(); }
  }

  // --------------------------------------------------------------- syllabus
  function renderSyllabus(subject) {
    const s = Storage.load();
    const topics = Bank.topicsOf(subject);
    const notes = Bank.notes(subject);
    const name = subject === 'biology' ? 'Biology' : 'Chemistry';
    const done = topics.filter(t => s.completedTopics.includes(t.id)).length;

    UI.el('syllabus-body').innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div><h2 style="margin:0">${name} syllabus</h2>
            <p style="margin:2px 0 0;color:var(--ink-soft);font-size:.9rem">
              ${done} of ${topics.length} topics marked as covered</p></div>
          <button class="btn btn-ghost btn-sm" id="syl-switch">
            Switch to ${subject === 'biology' ? 'Chemistry' : 'Biology'}</button>
        </div>
        <div style="margin-top:10px">${UI.bar((done / topics.length) * 100)}</div>
        <p class="help" style="color:var(--ink-faint);font-size:.82rem;margin-top:10px">
          Topic structure follows the published JAMB UTME syllabus. Super Edu is independent and is
          not affiliated with or endorsed by JAMB. Check the current syllabus on the official
          JAMB e-syllabus before your examination.</p>
      </div>

      ${topics.map(topic => {
        const note = notes && notes.notes[topic.id];
        const covered = s.completedTopics.includes(topic.id);
        const stat = s.topicStats[topic.id];
        const qCount = Bank.countByTopic(subject, topic.id);
        return `
          <details class="note">
            <summary>
              <span style="flex:1">${UI.esc(topic.title)}</span>
              ${stat ? `<span class="pill ${stat.correct / stat.attempted >= 0.6 ? 'easy' : 'hard'}">
                 ${UI.percent(stat.correct, stat.attempted)}%</span>` : ''}
              <span class="pill neutral">${qCount} Q</span>
            </summary>
            <div class="body">
              <p style="font-size:.86rem;color:var(--ink-faint);margin-top:12px">
                <strong>Subtopics:</strong> ${topic.subtopics.map(UI.esc).join(' · ')}</p>
              ${note ? renderNote(note) : '<p>Notes for this topic are being prepared.</p>'}
              <div class="btn-row" style="margin-top:14px">
                <button class="btn btn-primary btn-sm" data-practise="${topic.id}">Practise this topic</button>
                <button class="btn btn-ghost btn-sm" data-cover="${topic.id}">
                  ${covered ? 'Mark as not covered' : 'Mark as covered'}</button>
              </div>
            </div>
          </details>`;
      }).join('')}`;

    UI.el('syl-switch').addEventListener('click', () =>
      App.openSyllabus(subject === 'biology' ? 'chemistry' : 'biology'));

    UI.el('syllabus-body').querySelectorAll('[data-cover]').forEach(b =>
      b.addEventListener('click', () => {
        const nowCovered = Storage.toggleTopic(b.dataset.cover);
        UI.toast(nowCovered ? 'Topic marked as covered.' : 'Topic unmarked.');
        renderSyllabus(subject);
      }));

    UI.el('syllabus-body').querySelectorAll('[data-practise]').forEach(b =>
      b.addEventListener('click', () => {
        App.openPractice(subject);
        setTimeout(() => {
          const select = UI.el('pr-topic');
          if (select) { select.value = b.dataset.practise; select.dispatchEvent(new Event('change')); }
        }, 60);
      }));
  }

  function renderNote(note) {
    return `
      <h4>What you should be able to do</h4>
      <ul>${note.objectives.map(o => `<li>${UI.esc(o)}</li>`).join('')}</ul>
      <p>${UI.esc(note.summary)}</p>
      ${note.sections.map(sec => `
        <h4>${UI.esc(sec.heading)}</h4>
        <p style="font-size:.93rem">${UI.esc(sec.body)}</p>`).join('')}
      <h4>Key definitions</h4>
      ${note.definitions.map(d =>
        `<div class="definition"><b>${UI.esc(d.term)}</b> — ${UI.esc(d.meaning)}</div>`).join('')}
      <h4>Examples</h4>
      <ul>${note.examples.map(e => `<li>${UI.esc(e)}</li>`).join('')}</ul>
      <h4>Examination tips</h4>
      <ul class="tip-list">${note.tips.map(t => `<li>${UI.esc(t)}</li>`).join('')}</ul>`;
  }

  return { render, renderSyllabus };
})();
