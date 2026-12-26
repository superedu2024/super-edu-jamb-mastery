/* =============================================================================
   ui.js — small shared helpers used by every screen.
   ============================================================================= */

const UI = (() => {
  /** Escape anything that will be placed inside innerHTML. */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function el(id) { return document.getElementById(id); }

  function toast(message, ms = 2600) {
    const box = el('toast');
    if (!box) return;
    box.textContent = message;
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(() => box.classList.remove('show'), ms);
  }

  /** A confirmation dialog that returns a promise, so callers can await it. */
  function confirmDialog({ title, body, confirmText = 'Confirm', cancelText = 'Cancel',
                           danger = false }) {
    return new Promise(resolve => {
      const backdrop = el('modal');
      backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h3 id="modal-title">${esc(title)}</h3>
          <div>${body}</div>
          <div class="btn-row">
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modal-yes">${esc(confirmText)}</button>
            <button class="btn btn-ghost" id="modal-no">${esc(cancelText)}</button>
          </div>
        </div>`;
      backdrop.classList.add('open');
      const finish = answer => {
        backdrop.classList.remove('open');
        backdrop.innerHTML = '';
        document.removeEventListener('keydown', onKey);
        resolve(answer);
      };
      const onKey = e => { if (e.key === 'Escape') finish(false); };
      document.addEventListener('keydown', onKey);
      el('modal-yes').addEventListener('click', () => finish(true));
      el('modal-no').addEventListener('click', () => finish(false));
      backdrop.addEventListener('click', e => { if (e.target === backdrop) finish(false); });
      el('modal-yes').focus();
    });
  }

  function clock(seconds) {
    const s = Math.max(0, Math.round(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m >= 60) {
      const h = Math.floor(m / 60);
      return `${h}:${String(m % 60).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function percent(part, whole) {
    if (!whole) return 0;
    return Math.round((part / whole) * 1000) / 10;
  }

  function verdict(pct) {
    if (pct >= 80) return { word: 'Excellent', cls: 'excellent',
                            note: 'You have a strong grasp of this material. Keep the standard up.' };
    if (pct >= 60) return { word: 'Good', cls: 'good',
                            note: 'A solid result. Review the questions you missed and you will go higher.' };
    if (pct >= 40) return { word: 'Fair', cls: 'fair',
                            note: 'You are on your way. Concentrate on the weak topics listed below.' };
    return { word: 'Needs work', cls: 'poor',
             note: 'Do not be discouraged. Study the notes for the weak topics, then practise them one at a time.' };
  }

  function bar(pct, cls = '') {
    const width = Math.max(0, Math.min(100, pct));
    return `<div class="bar ${cls}"><span style="width:${width}%"></span></div>`;
  }

  function scoreRing(pct) {
    const deg = Math.max(0, Math.min(100, pct)) * 3.6;
    const colour = pct >= 60 ? 'var(--green)' : pct >= 40 ? 'var(--gold)' : 'var(--red)';
    return `<div class="score-ring" style="background:conic-gradient(${colour} ${deg}deg, var(--line-soft) ${deg}deg)">
              <div class="inner"><div><div class="pct">${pct}%</div><div class="cap">score</div></div></div>
            </div>`;
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('en-GB',
        { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { return String(iso).slice(0, 10); }
  }

  return { esc, el, toast, confirmDialog, clock, percent, verdict, bar, scoreRing, formatDate };
})();
