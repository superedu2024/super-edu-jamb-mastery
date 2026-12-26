/* =============================================================================
   storage.js — everything that persists between visits.

   All progress lives in the browser's localStorage. There is no server and no
   account, which keeps the platform free to host and private by default, but it
   has a consequence students must be told plainly: progress stays on the device
   and browser that created it. Clearing browser data erases it.

   Every read is defensive. A record written by an older version of the app, or
   a half-written record from a tab that was closed mid-save, must never be able
   to break a page.
   ============================================================================= */

const Storage = (() => {
  const KEY = 'superedu.jamb.v1';
  const VERSION = 1;

  function blank() {
    return {
      version: VERSION,
      created: new Date().toISOString(),
      attempts: { biology: 0, chemistry: 0 },
      correct:  { biology: 0, chemistry: 0 },
      topicStats: {},          // topicId -> { attempted, correct }
      questionStats: {},       // questionId -> { attempted, correct, lastCorrect }
      exams: [],               // completed examination records
      sessions: 0,             // practice sessions completed
      completedTopics: [],     // topic ids the student has ticked off
      studyDays: [],           // ISO dates on which the student was active
      goal: { questionsPerDay: 20 },
      lastVisit: null
    };
  }

  let state = null;

  function available() {
    try {
      const probe = '__superedu_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (e) {
      return false;
    }
  }

  const canStore = available();

  /** Fill in anything missing, so a record from an older version still works. */
  function heal(raw) {
    const base = blank();
    if (!raw || typeof raw !== 'object') return base;
    const out = Object.assign(base, raw);
    // Re-assert the shape of each part, in case a field holds the wrong type.
    ['attempts', 'correct'].forEach(k => {
      if (!out[k] || typeof out[k] !== 'object') out[k] = { biology: 0, chemistry: 0 };
      out[k].biology  = Number(out[k].biology)  || 0;
      out[k].chemistry = Number(out[k].chemistry) || 0;
    });
    if (!out.topicStats || typeof out.topicStats !== 'object') out.topicStats = {};
    if (!out.questionStats || typeof out.questionStats !== 'object') out.questionStats = {};
    if (!Array.isArray(out.exams)) out.exams = [];
    if (!Array.isArray(out.completedTopics)) out.completedTopics = [];
    if (!Array.isArray(out.studyDays)) out.studyDays = [];
    if (!out.goal || typeof out.goal !== 'object') out.goal = { questionsPerDay: 20 };
    out.sessions = Number(out.sessions) || 0;
    out.version = VERSION;
    return out;
  }

  function load() {
    if (state) return state;
    if (!canStore) { state = blank(); return state; }
    try {
      state = heal(JSON.parse(window.localStorage.getItem(KEY)));
    } catch (e) {
      console.warn('Saved progress could not be read; starting fresh.', e);
      state = blank();
    }
    return state;
  }

  function save() {
    if (!canStore) return false;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      // Most likely the storage quota is full, or private browsing is in use.
      console.warn('Progress could not be saved.', e);
      return false;
    }
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  function markActive() {
    const s = load();
    const d = today();
    if (!s.studyDays.includes(d)) { s.studyDays.push(d); s.studyDays = s.studyDays.slice(-400); }
    s.lastVisit = new Date().toISOString();
    save();
  }

  /** Record one answered question. Everything the dashboard shows is built from this. */
  function recordAnswer(subject, question, wasCorrect) {
    const s = load();
    const key = subject === 'chemistry' ? 'chemistry' : 'biology';
    s.attempts[key] += 1;
    if (wasCorrect) s.correct[key] += 1;

    const t = s.topicStats[question.topic] || { attempted: 0, correct: 0 };
    t.attempted += 1;
    if (wasCorrect) t.correct += 1;
    s.topicStats[question.topic] = t;

    const q = s.questionStats[question.id] || { attempted: 0, correct: 0 };
    q.attempted += 1;
    if (wasCorrect) q.correct += 1;
    q.lastCorrect = !!wasCorrect;
    s.questionStats[question.id] = q;

    markActive();
    save();
  }

  function recordSession() { const s = load(); s.sessions += 1; markActive(); save(); }

  function recordExam(record) {
    const s = load();
    s.exams.unshift(record);
    s.exams = s.exams.slice(0, 50);   // keep the most recent fifty
    markActive();
    save();
  }

  function toggleTopic(topicId) {
    const s = load();
    const i = s.completedTopics.indexOf(topicId);
    if (i === -1) s.completedTopics.push(topicId); else s.completedTopics.splice(i, 1);
    save();
    return s.completedTopics.includes(topicId);
  }

  function setGoal(perDay) {
    const s = load();
    s.goal.questionsPerDay = Math.max(1, Math.min(500, Number(perDay) || 20));
    save();
  }

  /** Consecutive days of activity, counting back from today or yesterday. */
  function streak() {
    const s = load();
    if (!s.studyDays.length) return 0;
    const days = [...new Set(s.studyDays)].sort().reverse();
    const start = new Date(today());
    const newest = new Date(days[0]);
    const gap = Math.round((start - newest) / 86400000);
    if (gap > 1) return 0;                 // the run has already been broken
    let count = 1;
    for (let i = 1; i < days.length; i++) {
      const a = new Date(days[i - 1]), b = new Date(days[i]);
      if (Math.round((a - b) / 86400000) === 1) count++; else break;
    }
    return count;
  }

  function answeredToday() {
    const s = load();
    const d = today();
    return s.exams.filter(e => (e.date || '').slice(0, 10) === d)
                  .reduce((n, e) => n + (e.total || 0), 0);
  }

  function reset() {
    state = blank();
    if (canStore) { try { window.localStorage.removeItem(KEY); } catch (e) {} }
    return state;
  }

  function exportData() { return JSON.stringify(load(), null, 2); }

  function importData(text) {
    const parsed = JSON.parse(text);          // throws on bad input: the caller reports it
    state = heal(parsed);
    save();
    return state;
  }

  return {
    load, save, reset, available: () => canStore,
    recordAnswer, recordSession, recordExam, toggleTopic, setGoal, markActive,
    streak, answeredToday, exportData, importData, today
  };
})();
