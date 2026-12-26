/* =============================================================================
   questions.js — loading and selecting questions.

   The banks are plain JSON files fetched with relative paths, so the whole
   application works from a GitHub Pages subdirectory without configuration.
   ============================================================================= */

const Bank = (() => {
  const cache = {};
  let syllabus = null;
  const notes = {};

  async function getJSON(path) {
    const response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
    return response.json();
  }

  async function loadSyllabus() {
    if (!syllabus) syllabus = await getJSON('data/syllabus.json');
    return syllabus;
  }

  async function loadSubject(subject) {
    if (!cache[subject]) {
      const data = await getJSON(`data/${subject}.json`);
      // Guard against a malformed bank taking down the page.
      data.questions = (data.questions || []).filter(q =>
        q && q.id && q.question && q.options && q.answer && q.options[q.answer]);
      cache[subject] = data;
    }
    return cache[subject];
  }

  async function loadNotes(subject) {
    if (!notes[subject]) notes[subject] = await getJSON(`data/notes-${subject}.json`);
    return notes[subject];
  }

  function topicsOf(subject) {
    return syllabus ? syllabus[subject].topics : [];
  }

  function topicTitle(subject, topicId) {
    const topic = topicsOf(subject).find(t => t.id === topicId);
    return topic ? topic.title : topicId;
  }

  /** Fisher-Yates: an unbiased shuffle, unlike sorting by Math.random(). */
  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /**
   * Pick questions for a session.
   * Filters are applied first; if too few remain, every matching question is
   * used rather than silently padding the set with questions from elsewhere.
   */
  function select(subject, { topic = 'all', difficulty = 'all', count = 10 } = {}) {
    const all = (cache[subject] && cache[subject].questions) || [];
    let pool = all;
    if (topic !== 'all') pool = pool.filter(q => q.topic === topic);
    if (difficulty !== 'all') pool = pool.filter(q => q.difficulty === difficulty);
    return shuffle(pool).slice(0, Math.min(count, pool.length));
  }

  function available(subject, { topic = 'all', difficulty = 'all' } = {}) {
    const all = (cache[subject] && cache[subject].questions) || [];
    let pool = all;
    if (topic !== 'all') pool = pool.filter(q => q.topic === topic);
    if (difficulty !== 'all') pool = pool.filter(q => q.difficulty === difficulty);
    return pool.length;
  }

  function byId(subject, id) {
    const all = (cache[subject] && cache[subject].questions) || [];
    return all.find(q => q.id === id) || null;
  }

  function count(subject) {
    return (cache[subject] && cache[subject].questions.length) || 0;
  }

  function countByTopic(subject, topicId) {
    const all = (cache[subject] && cache[subject].questions) || [];
    return all.filter(q => q.topic === topicId).length;
  }

  return {
    loadSyllabus, loadSubject, loadNotes, topicsOf, topicTitle,
    select, available, byId, count, countByTopic, shuffle,
    syllabus: () => syllabus, notes: s => notes[s]
  };
})();
