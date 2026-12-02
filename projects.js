'use strict';
const normalize = value => String(value).normalize('NFC').toLocaleLowerCase('tr').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '');
function matchesProject(text, category, query, selectedCategory) {
  const normalized = normalize(text);
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return (!selectedCategory || category === selectedCategory) && terms.every(term => normalized.includes(term));
}
if (typeof module !== 'undefined') module.exports = { matchesProject, normalize };
if (typeof document !== 'undefined') {
  const search = document.getElementById('project-search');
  const filter = document.getElementById('filter');
  const cards = [...document.querySelectorAll('[data-field]')];
  const chips = [...document.querySelectorAll('[data-category]')];
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  const requestedCategory = params.get('category') || '';
  if ([...filter.options].some(option => option.value === requestedCategory)) filter.value = requestedCategory;
  function render(updateURL = true) {
    let count = 0;
    for (const card of cards) {
      card.hidden = !matchesProject(card.textContent, card.dataset.field, search.value, filter.value);
      if (!card.hidden) count++;
    }
    document.getElementById('project-count').textContent = `${count} of ${cards.length} projects shown`;
    document.getElementById('empty-results').hidden = count !== 0;
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.category === filter.value));
    if (updateURL) {
      const url = new URL(location.href);
      if (search.value.trim()) url.searchParams.set('q', search.value.trim()); else url.searchParams.delete('q');
      if (filter.value) url.searchParams.set('category', filter.value); else url.searchParams.delete('category');
      history.replaceState(null, '', url);
    }
  }
  search.addEventListener('input', () => render());
  filter.addEventListener('change', () => render());
  chips.forEach(chip => chip.addEventListener('click', () => { filter.value = chip.dataset.category; render(); }));
  document.getElementById('clear-filter').addEventListener('click', () => { search.value = ''; filter.value = ''; render(); search.focus(); });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName) && !event.target.isContentEditable) { event.preventDefault(); search.focus(); }
  });
  render(false);
}
