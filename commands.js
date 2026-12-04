(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const slug = value => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
  let categories = [], commands = [];
  async function json(file, validate) {
    try {
      const response = await fetch(file, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + response.statusText);
      const value = await response.json(); validate(value); return value;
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
  function validateCommands(value) {
    if (!Array.isArray(value)) throw new Error('Expected a command array.');
    const ids = new Set();
    value.forEach((command, index) => {
      const label = command && text(command.id) ? command.id : 'position ' + (index + 1);
      if (!command || !slug(command.id) || ids.has(command.id) || !categories.some(entry => entry.id === command.category) ||
          !['name', 'summary', 'syntax', 'source'].every(field => text(command[field])) ||
          !Array.isArray(command.examples) || !command.examples.every(example => example && text(example.cmd) && text(example.what)) ||
          (command.notes !== undefined && typeof command.notes !== 'string')) {
        throw new Error('Invalid or duplicate command ' + label + '; check id, category, required text and examples.');
      }
      ids.add(command.id);
    });
  }
  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (className) node.className = className;
    return node;
  }
  function sourceLink(parent, source) {
    let url;
    try { url = new URL(source); } catch { /* Plain-text citations stay plain text. */ }
    if (!url || !['http:', 'https:'].includes(url.protocol)) { parent.append(document.createTextNode(source)); return; }
    const a = element('a', source + ' (opens in a new tab)');
    a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; parent.append(a);
  }
  function render() {
    const query = $('search').value.trim().toLowerCase();
    const filtered = commands.filter(command => [command.id, command.name, command.summary, command.syntax, command.notes || '',
      categories.find(entry => entry.id === command.category).title, ...command.examples.flatMap(example => [example.cmd, example.what])].join('\n').toLowerCase().includes(query));
    $('command-groups').replaceChildren();
    $('summary').textContent = filtered.length + ' / ' + commands.length + ' commands';
    $('empty').hidden = !!filtered.length;
    $('empty').textContent = commands.length ? 'No commands match this search.' : 'No commands in the reference yet.';
    categories.forEach(category => {
      const group = filtered.filter(command => command.category === category.id);
      if (!group.length) return;
      const section = element('section', undefined, 'command-group');
      section.setAttribute('aria-label', category.title);
      section.append(element('h2', category.title, 'group-title'));
      group.forEach(command => {
        const card = element('article', undefined, 'command-card');
        card.id = command.id; card.tabIndex = -1;
        const heading = element('h3', undefined, 'command-title');
        const permalink = element('a', command.name);
        permalink.href = '#' + encodeURIComponent(command.id);
        heading.append(permalink); card.append(heading, element('p', command.summary));
        card.append(element('p', 'Syntax', 'command-label'), element('pre', command.syntax));
        command.examples.forEach(example => { card.append(element('pre', example.cmd), element('p', example.what)); });
        if (command.notes) card.append(element('p', command.notes, 'explain'));
        const source = element('p', 'Source: ', 'source'); sourceLink(source, command.source); card.append(source);
        section.append(card);
      });
      $('command-groups').append(section);
    });
  }
  function deepLink() {
    if (!location.hash) return;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { id = location.hash.slice(1); }
    const command = commands.find(command => command.id === id);
    if (!command) { $('summary').textContent += ' · No command with id “' + id + '”.'; return; }
    $('search').value = ''; render();
    const card = document.getElementById(id);
    card.scrollIntoView({ block: 'start' }); card.focus({ preventScroll: true });
  }
  async function start() {
    $('search').disabled = true; $('load-error').hidden = true; $('empty').hidden = true;
    $('command-groups').replaceChildren(); $('summary').textContent = 'Loading command reference…';
    try {
      categories = await json('data/categories.json', validateCategories);
      commands = await json('data/commands.json', validateCommands);
      $('search').disabled = false; render(); deepLink();
    } catch (error) {
      $('summary').textContent = 'Data could not load.';
      $('error-message').textContent = error.message; $('load-error').hidden = false;
    }
  }
  $('search').addEventListener('input', render);
  $('retry').addEventListener('click', start);
  window.addEventListener('hashchange', deepLink);
  start();
})();
