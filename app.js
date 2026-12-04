(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const slug = value => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
  const directory = new URL('./', location.href).pathname;
  const baseKey = 'field-notes-quiz:v3:' + directory;
  const aliases = [directory, directory + 'index.html'];
  const selectionNotes = [];
  const compareIds = new Intl.Collator('en', { numeric: true }).compare;
  let categories = [], manifest, bank = [], byId = new Map(), state, category = '', generation = 0;
  const key = () => baseKey + ':' + category;
  const fresh = () => ({ domain: '', mode: 'all', order: bank.map(q => q.id), current: null, response: null, results: Object.create(null), drafts: Object.create(null), migrationNotes: [] });
  const answerIndexes = q => q.type === 'multi' ? q.answer : [q.answer];
  const exactSet = (choices, answer) => choices.length === answer.length && answer.every(index => choices.includes(index));
  const accepted = (q, value) => q.accept.some(answer => answer.trim().toLowerCase() === value.trim().toLowerCase());

  async function json(file, validate) {
    try {
      const response = await fetch(file, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + response.statusText);
      const value = await response.json();
      validate(value);
      return value;
    } catch (error) { throw new Error(file + ': ' + error.message); }
  }
  function validateCategories(value) {
    if (!Array.isArray(value) || !value.length) throw new Error('Expected a nonempty category array.');
    const ids = new Set();
    value.forEach((entry, index) => {
      if (!entry || !slug(entry.id) || !text(entry.title) || ids.has(entry.id)) throw new Error('Invalid or duplicate category at position ' + (index + 1) + '.');
      ids.add(entry.id);
    });
  }
  function validateManifest(value, id) {
    if (!value || value.id !== id || !text(value.title) || !Array.isArray(value.domains) ||
        (value.note !== undefined && typeof value.note !== 'string')) throw new Error('Expected a category index with matching id, title and domains.');
    const ids = new Set(), files = new Set();
    value.domains.forEach((domain, index) => {
      if (!domain || !text(domain.id) || !text(domain.title) || ids.has(domain.id) ||
          typeof domain.file !== 'string' || !/^[a-z0-9][a-z0-9_-]*\.json$/.test(domain.file) || files.has(domain.file) ||
          !(domain.weight === null || (Number.isFinite(domain.weight) && domain.weight >= 0 && domain.weight <= 100))) {
        throw new Error('Invalid or duplicate domain at position ' + (index + 1) + '.');
      }
      ids.add(domain.id); files.add(domain.file);
    });
  }
  function validateQuestions(value, id, domain, ids) {
    if (!Array.isArray(value)) throw new Error('Expected a question array.');
    value.forEach((q, index) => {
      const label = q && text(q.id) ? q.id : 'position ' + (index + 1);
      if (!q || !text(q.id) || ids.has(q.id) || q.category !== id || q.domain !== domain ||
          !['mcq', 'multi', 'recall', 'input'].includes(q.type) || !['q', 'explain', 'source'].every(field => text(q[field]))) {
        throw new Error('Invalid or duplicate question ' + label + '; check id, category, domain, type and required text fields.');
      }
      if (q.type === 'mcq' || q.type === 'multi') {
        if (!Array.isArray(q.options) || q.options.length < 2 || !q.options.every(text) || new Set(q.options).size !== q.options.length) throw new Error('Invalid options for ' + label + '.');
        const answer = answerIndexes(q);
        if (!Array.isArray(answer) || !answer.length || new Set(answer).size !== answer.length ||
            !answer.every(index => Number.isInteger(index) && index >= 0 && index < q.options.length)) throw new Error('Invalid answer indexes for ' + label + '.');
      } else if (!text(q.answer) || (q.type === 'input' && (!Array.isArray(q.accept) || !q.accept.length || !q.accept.every(text)))) {
        throw new Error('Invalid answer or accepted answers for ' + label + '.');
      }
      if (q.commands !== undefined && (!Array.isArray(q.commands) || !q.commands.every(slug))) throw new Error('Invalid command ids for ' + label + '.');
      ids.add(q.id);
    });
  }
  function restoreResponse(q, response) {
    if (!response || typeof response !== 'object') return null;
    const r = { revealed: response.revealed === true, result: null };
    if (q.type === 'mcq') {
      if (!Number.isInteger(response.choice) || response.choice < 0 || response.choice >= q.options.length) return null;
      return { choice: response.choice, revealed: true, result: response.choice === q.answer ? 'correct' : 'missed' };
    }
    if (q.type === 'multi') {
      r.choices = Array.isArray(response.choices) ? [...new Set(response.choices.filter(index => Number.isInteger(index) && index >= 0 && index < q.options.length))] : [];
      if (r.revealed) r.result = exactSet(r.choices, q.answer) ? 'correct' : 'missed';
    } else if (q.type === 'input') {
      r.text = typeof response.text === 'string' ? response.text : '';
      r.checked = response.checked === true;
      if (r.revealed) r.result = r.checked && accepted(q, r.text) ? 'correct' : 'missed';
    } else if (r.revealed && ['correct', 'missed'].includes(response.result)) r.result = response.result;
    return r;
  }
  function legacyKeys() {
    const keys = aliases.map(path => 'field-notes-quiz:v2:' + path + ':' + category);
    if (category === 'cka') keys.push(...aliases.map(path => 'field-notes-quiz:v1:' + path));
    return keys;
  }
  function normalize(saved) {
    const value = fresh();
    if (manifest.domains.some(domain => domain.id === saved.domain)) value.domain = saved.domain;
    if (saved.mode === 'misses') value.mode = 'misses';
    if (Array.isArray(saved.order)) {
      value.order = [...new Set(saved.order.filter(id => byId.has(id)))];
      const seen = new Set(value.order);
      for (const q of bank) if (!seen.has(q.id)) value.order.push(q.id);
    }
    if (saved.results && typeof saved.results === 'object') for (const q of bank) {
      if (Object.hasOwn(saved.results, q.id) && ['correct', 'missed'].includes(saved.results[q.id])) value.results[q.id] = saved.results[q.id];
    }
    if (saved.drafts && typeof saved.drafts === 'object') for (const q of bank) {
      if (!Object.hasOwn(saved.drafts, q.id)) continue;
      const draft = restoreResponse(q, saved.drafts[q.id]);
      if (draft && !draft.result) value.drafts[q.id] = draft;
    }
    if (byId.has(saved.current)) {
      value.current = saved.current;
      value.response = restoreResponse(byId.get(saved.current), saved.response);
      if (value.response) {
        if (value.response.result) value.results[value.current] = value.response.result;
        else value.drafts[value.current] = value.response;
      }
    }
    if (Array.isArray(saved.migrationNotes)) value.migrationNotes = saved.migrationNotes.filter(note => typeof note === 'string');
    return value;
  }
  function restore() {
    state = fresh();
    const notes = [...selectionNotes];
    const load = storageKey => {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
        return saved && typeof saved === 'object' && !Array.isArray(saved) ? normalize(saved) : null;
      } catch { notes.push('Could not read saved progress at ' + storageKey + '; other saved progress was kept.'); return null; }
    };
    const canonical = load(key());
    if (canonical) state = canonical;
    else {
      const sources = legacyKeys().map(load).filter(Boolean);
      if (sources.length) {
        state = sources[0];
        for (const other of sources.slice(1)) {
          for (const [id, result] of Object.entries(other.results)) {
            if (state.results[id] && state.results[id] !== result) {
              notes.push('Conflicting result for ' + id + ': kept missed for review (legacy saves have no timestamps).');
              state.results[id] = 'missed';
              if (state.current === id && state.response && state.response.result) state.response = null;
            } else state.results[id] = result;
          }
          for (const [id, draft] of Object.entries(other.drafts)) {
            if (!Object.hasOwn(state.drafts, id)) state.drafts[id] = draft;
            else if (JSON.stringify(state.drafts[id]) !== JSON.stringify(draft)) notes.push('Conflicting draft for ' + id + ': kept the directory save before index.html, then v1 saves.');
          }
          for (const field of ['domain', 'mode', 'order', 'current']) {
            if (JSON.stringify(state[field]) !== JSON.stringify(other[field])) notes.push('Conflicting ' + field + ': kept the directory save before index.html, then v1 saves. Other results and distinct drafts were merged.');
          }
        }
      }
    }
    state.migrationNotes = [...new Set([...state.migrationNotes, ...notes])];
  }
  function save() {
    if (state.current && state.response && !state.response.result) state.drafts[state.current] = state.response;
    try {
      localStorage.setItem(key(), JSON.stringify(state));
      localStorage.setItem(baseKey + ':category', category);
      // Delete legacy data only after the canonical state is durable; v3 is authoritative thereafter.
      for (const storageKey of legacyKeys()) localStorage.removeItem(storageKey);
      for (const path of aliases) localStorage.removeItem('field-notes-quiz:v2:' + path + ':category');
      $('storage-note').textContent = 'Saved on this browser · no account or sync.' + (state.migrationNotes.length ? ' Migration: ' + state.migrationNotes.join(' ') : '');
    } catch { $('storage-note').textContent = 'Progress could not be fully saved or migrated: browser storage is unavailable or full. Existing legacy saves have not been overwritten; this session still works until you close or reload it.'; }
  }
  function matches(q) { return !state.domain || q.domain === state.domain; }
  function queue(keepFeedback = true) {
    return state.order.filter(id => matches(byId.get(id)) && (state.mode === 'all' || state.results[id] === 'missed' ||
      (keepFeedback && id === state.current && state.response && state.response.result)));
  }
  function resetQueue() {
    state.response = null;
    state.current = queue(false)[0] || null;
    render(true); save();
  }
  function paragraph(parent, value, className) {
    const p = document.createElement('p');
    p.textContent = value;
    if (className) p.className = className;
    parent.append(p);
    return p;
  }
  function sourceLink(parent, source) {
    let url;
    try { url = new URL(source); } catch { /* Plain-text citations stay plain text. */ }
    if (!url || !['http:', 'https:'].includes(url.protocol)) { parent.append(document.createTextNode(source)); return; }
    const a = document.createElement('a');
    a.href = url.href; a.textContent = source + ' (opens in a new tab)';
    a.target = '_blank'; a.rel = 'noopener noreferrer'; parent.append(a);
  }
  function feedback(q) {
    const region = $('feedback'), r = state.response;
    region.replaceChildren(); delete region.dataset.result;
    if (!r || !r.revealed) return;
    if (r.result) {
      region.dataset.result = r.result;
      paragraph(region, r.result === 'correct' ? 'Correct — this card is clear of misses.' : 'Missed — added to your review queue.', 'answer');
    }
    const answer = q.type === 'mcq' || q.type === 'multi' ? answerIndexes(q).map(index => q.options[index]).join('\n') : q.answer;
    paragraph(region, 'Answer: ' + answer, 'answer');
    paragraph(region, q.explain, 'explain');
    sourceLink(paragraph(region, 'Source: ', 'source'), q.source);
  }
  function render(focusQuestion = false) {
    const ids = queue();
    if (!ids.includes(state.current)) { state.current = ids[0] || null; state.response = null; }
    if (!state.response && Object.hasOwn(state.drafts, state.current)) state.response = state.drafts[state.current];
    const filtered = bank.filter(matches), misses = filtered.filter(q => state.results[q.id] === 'missed').length;
    const studied = filtered.filter(q => state.results[q.id]).length;
    $('all').setAttribute('aria-pressed', String(state.mode === 'all'));
    $('misses').setAttribute('aria-pressed', String(state.mode === 'misses'));
    $('misses').textContent = 'Review misses (' + misses + ')';
    $('shuffle').disabled = ids.length < 2;
    $('summary').textContent = (state.mode === 'misses' ? 'Review misses' : 'All cards') + ' · ' + studied + '/' + filtered.length + ' studied · ' + misses + ' missed';
    const q = byId.get(state.current);
    $('card').hidden = !q; $('empty').hidden = !!q;
    if (!q) {
      $('empty-title').textContent = !bank.length ? 'No cards in this category yet' : !filtered.length ? 'No cards match these filters' : 'No misses to review';
      $('empty-message').textContent = !bank.length ? 'Add questions to this category’s JSON files to begin.' : !filtered.length ? 'Choose another domain or category.' : 'A correct review clears a miss. Choose All cards to practise again, or change your filters.';
      if (focusQuestion) $('empty-title').focus();
      return;
    }
    const r = state.response, revealed = !!(r && r.revealed);
    const domain = manifest.domains.find(domain => domain.id === q.domain);
    $('badge').textContent = manifest.title + ' / ' + domain.title;
    $('position').textContent = (ids.indexOf(q.id) + 1) + ' / ' + ids.length;
    $('question').textContent = q.q;
    $('hint').textContent = q.type === 'mcq' ? 'Choose one answer. Feedback appears immediately.' : q.type === 'multi' ? 'Choose ' + q.answer.length + ' answers, then check the complete selection.' : q.type === 'input' ? 'Type your answer, then check it. Case and surrounding whitespace are ignored. Revealing without checking counts as a miss.' : 'Say or think your answer, then reveal it and grade yourself.';
    $('options').replaceChildren(); $('options').hidden = !['mcq', 'multi'].includes(q.type);
    if (q.type === 'mcq' || q.type === 'multi') q.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'option'; button.textContent = option; button.disabled = revealed;
      const chosen = q.type === 'mcq' ? !!r && r.choice === index : !!r && r.choices.includes(index);
      if (q.type === 'multi') button.setAttribute('aria-pressed', String(chosen));
      if (revealed) {
        if (answerIndexes(q).includes(index)) { button.classList.add('correct'); button.textContent += ' — correct answer'; }
        if (chosen) { button.textContent += ' — your choice'; if (!answerIndexes(q).includes(index)) button.classList.add('missed'); }
      }
      button.addEventListener('click', () => {
        if (q.type === 'mcq') { state.response = { choice: index, revealed: true, result: null }; record(index === q.answer ? 'correct' : 'missed'); }
        else {
          const choices = state.response ? [...state.response.choices] : [];
          const position = choices.indexOf(index);
          if (position < 0) choices.push(index); else choices.splice(position, 1);
          state.response = { choices, revealed: false, result: null };
          render(); save(); $('options').children[index].focus();
        }
      });
      $('options').append(button);
    });
    $('input-form').hidden = q.type !== 'input';
    $('typed-answer').value = q.type === 'input' && r ? r.text : '';
    $('typed-answer').disabled = revealed;
    $('check-input').hidden = revealed;
    $('check-multi').hidden = q.type !== 'multi' || revealed;
    $('reveal').hidden = !['recall', 'input'].includes(q.type) || revealed;
    $('grade').hidden = q.type !== 'recall' || !revealed || !!r.result;
    $('next').hidden = !r || !r.result;
    const remaining = queue(false);
    $('next').textContent = state.mode === 'misses' && !remaining.length ? 'Finish review →' : ids.length === 1 ? 'Study this card again →' : ids.indexOf(q.id) === ids.length - 1 ? 'Back to first card →' : 'Next card →';
    const links = $('question-commands');
    links.replaceChildren(); links.hidden = !q.commands || !q.commands.length;
    if (!links.hidden) {
      links.append(document.createTextNode('Commands: '));
      q.commands.forEach((id, index) => {
        if (index) links.append(document.createTextNode(' · '));
        const a = document.createElement('a'); a.href = 'commands.html#' + encodeURIComponent(id); a.textContent = id; links.append(a);
      });
    }
    feedback(q);
    if (focusQuestion) $('question').focus();
  }
  function record(result) {
    if (state.response && state.response.result) return;
    state.response = { ...state.response, revealed: true, result };
    state.results[state.current] = result;
    delete state.drafts[state.current];
    render(); save(); $('next').focus();
  }
  function showError(error) {
    $('load-error').hidden = false; $('error-message').textContent = error.message;
    $('summary').textContent = 'Data could not load.';
  }
  async function loadCategory(id) {
    const run = ++generation;
    category = id;
    $('category').value = id;
    $('card').hidden = true; $('empty').hidden = true; $('load-error').hidden = true;
    $('domain').disabled = true;
    document.querySelectorAll('.toolbar button').forEach(control => control.disabled = true);
    $('summary').textContent = 'Loading data/' + id + '/index.json…';
    try {
      const nextManifest = await json('data/' + id + '/index.json', value => validateManifest(value, id));
      const ids = new Set();
      const files = await Promise.all(nextManifest.domains.map(domain => json('data/' + id + '/' + domain.file, value => validateQuestions(value, id, domain.id, ids))));
      if (run !== generation) return;
      manifest = nextManifest; bank = files.flat().sort((a, b) => compareIds(a.id, b.id)); byId = new Map(bank.map(q => [q.id, q]));
      restore();
      $('title').textContent = manifest.title; document.title = manifest.title + ' · Study cards';
      $('scope').textContent = manifest.note || 'Source-linked practice. No account or sync.';
      $('domain').replaceChildren(new Option('All domains', ''));
      manifest.domains.forEach(domain => $('domain').add(new Option(domain.title + (domain.weight === null ? '' : ' (' + domain.weight + '%)'), domain.id)));
      $('domain').value = state.domain; $('domain').disabled = false;
      document.querySelectorAll('.toolbar button').forEach(control => control.disabled = false);
      render(); save();
    } catch (error) { if (run === generation) showError(error); }
  }
  async function start() {
    $('load-error').hidden = true;
    try {
      categories = await json('data/categories.json', validateCategories);
      $('category').replaceChildren(...categories.map(entry => new Option(entry.title, entry.id)));
      $('category').disabled = false;
      let selected = category || categories[0].id;
      try {
        const values = [localStorage.getItem(baseKey + ':category'), ...aliases.map(path => localStorage.getItem('field-notes-quiz:v2:' + path + ':category'))];
        const saved = values.find(value => categories.some(entry => entry.id === value));
        if (saved) selected = saved;
        if (!values[0] && values[1] && values[2] && values[1] !== values[2]) selectionNotes.push('Conflicting selected category: kept the directory selection before index.html. Both categories’ progress remains available.');
      } catch { /* Session-only progress still works. */ }
      await loadCategory(selected);
    } catch (error) { showError(error); }
  }
  $('category').addEventListener('change', event => { loadCategory(event.target.value); });
  $('domain').addEventListener('change', event => { state.domain = event.target.value; resetQueue(); });
  $('all').addEventListener('click', () => { state.mode = 'all'; resetQueue(); });
  $('misses').addEventListener('click', () => { state.mode = 'misses'; resetQueue(); });
  $('shuffle').addEventListener('click', () => {
    const before = queue(false);
    for (let i = state.order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [state.order[i], state.order[j]] = [state.order[j], state.order[i]];
    }
    const after = queue(false);
    if (after.length > 1 && after.every((id, index) => id === before[index])) {
      const a = state.order.indexOf(after[0]), b = state.order.indexOf(after[1]);
      [state.order[a], state.order[b]] = [state.order[b], state.order[a]];
    }
    resetQueue();
  });
  $('reset').addEventListener('click', () => {
    if (!window.confirm('Reset all progress for ' + manifest.title + '? This clears this category’s results and misses and restores its original filters and numeric question ID order. Other categories are unchanged. This cannot be undone.')) return;
    state = fresh(); $('domain').value = ''; render(true);
    // Persist an empty canonical state so stale aliases can never resurrect a reset.
    save();
  });
  $('check-multi').addEventListener('click', () => {
    const q = byId.get(state.current);
    if (!state.response) state.response = { choices: [], revealed: false, result: null };
    record(exactSet(state.response.choices, q.answer) ? 'correct' : 'missed');
  });
  $('typed-answer').addEventListener('input', event => {
    state.response = { text: event.target.value, checked: false, revealed: false, result: null }; save();
  });
  $('input-form').addEventListener('submit', event => {
    event.preventDefault();
    const q = byId.get(state.current);
    if (state.response && state.response.revealed) return;
    state.response = { text: $('typed-answer').value, checked: true, revealed: false, result: null };
    record(accepted(q, state.response.text) ? 'correct' : 'missed');
  });
  $('reveal').addEventListener('click', () => {
    const q = byId.get(state.current);
    if (q.type === 'input') { state.response = { text: $('typed-answer').value, checked: false, revealed: false, result: null }; record('missed'); }
    else { state.response = { revealed: true, result: null }; render(); save(); $('knew').focus(); }
  });
  $('knew').addEventListener('click', () => record('correct'));
  $('missed').addEventListener('click', () => record('missed'));
  $('next').addEventListener('click', () => {
    const start = state.order.indexOf(state.current);
    state.response = null;
    const eligible = new Set(queue(false));
    state.current = state.order.slice(start + 1).concat(state.order.slice(0, start + 1)).find(id => eligible.has(id)) || null;
    render(true); save();
  });
  $('retry').addEventListener('click', () => { if (categories.length) loadCategory(category); else start(); });
  start();
})();
