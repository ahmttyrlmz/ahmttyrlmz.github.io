'use strict';

const key = 'ahmttyrlmz-applications-v1';
const $ = id => document.getElementById(id);
let records = [], savedRaw = null, recovery = false;

function el(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function notice(message, original = false) {
  $('storage-notice').hidden = !message;
  $('storage-message').textContent = message;
  $('download-original').hidden = !original;
  $('clear-broken').hidden = !original;
}

function readSaved() {
  try {
    savedRaw = localStorage.getItem(key);
    records = validateRecords(JSON.parse(savedRaw ?? '[]'));
    recovery = false;
    notice('');
  } catch (error) {
    // Leave the original bytes untouched. Never replace a broken backup with [].
    recovery = true;
    records = [];
    notice('Saved applications could not be read. They have not been changed. Download the original data for recovery, restore a valid backup, or explicitly clear the unreadable data.', savedRaw !== null);
  }
  for (const control of $('form').elements) control.disabled = recovery;
  $('export').disabled = recovery;
  render();
}

function commit(next) {
  try {
    const clean = validateRecords(next);
    if (localStorage.getItem(key) !== savedRaw) {
      readSaved();
      throw Error('Applications changed in another tab. The latest records are now shown; please repeat your change.');
    }
    const raw = JSON.stringify(clean);
    localStorage.setItem(key, raw);
    // Only update the UI state after storage succeeds.
    records = clean;
    savedRaw = raw;
    recovery = false;
    notice('');
    for (const control of $('form').elements) control.disabled = false;
    $('export').disabled = false;
    $('save-status').textContent = 'Saved in this browser.';
    render();
    return true;
  } catch (error) {
    notice('Change not saved: ' + error.message + ' Your previous saved records were preserved.', recovery && savedRaw !== null);
    $('save-status').textContent = '';
    return false;
  }
}

function update(id, patch) {
  if (!commit(records.map(record => record.id === id ? {...record, ...patch} : record))) render();
}

function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], {type: 'application/json'}));
  const link = el('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function render() {
  const list = $('list');
  list.replaceChildren();
  if (recovery) {
    $('summary').textContent = 'Saved data needs attention. No applications have been removed.';
    return;
  }
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const shown = records.filter(record => !$('filter').value || record.status === $('filter').value).sort((a, b) => a.deadline.localeCompare(b.deadline));
  $('summary').textContent = records.length + ' applications · ' + records.filter(record => record.status === 'Submitted').length + ' submitted';
  if (!shown.length) list.append(el('p', 'No applications in this view.'));
  for (const record of shown) {
    const article = el('article');
    article.append(el('h2', record.university), el('p', record.program + ' · ' + record.country));
    const days = daysUntil(record.deadline, today);
    article.append(el('p', 'Deadline: ' + record.deadline + ' · ' + (days < 0 ? 'Passed' : days === 0 ? 'Today' : days + ' days remaining')));
    const label = el('label', 'Status');
    const select = el('select');
    for (const status of statuses) select.append(el('option', status));
    select.value = record.status;
    select.onchange = () => update(record.id, {status: select.value});
    label.append(select);
    article.append(label, el('h3', 'Document checklist (' + record.docs.length + '/' + documents.length + ')'));
    for (const documentName of documents) {
      const checkLabel = el('label');
      const checkbox = el('input');
      checkbox.type = 'checkbox';
      checkbox.checked = record.docs.includes(documentName);
      checkbox.onchange = () => update(record.id, {docs: checkbox.checked ? [...record.docs, documentName] : record.docs.filter(item => item !== documentName)});
      checkLabel.append(checkbox, document.createTextNode(documentName));
      article.append(checkLabel);
    }
    const noteLabel = el('label', 'Notes');
    const textarea = el('textarea');
    textarea.maxLength = 1000;
    textarea.value = record.notes;
    textarea.rows = 3;
    textarea.onchange = () => update(record.id, {notes: textarea.value});
    noteLabel.append(textarea);
    article.append(noteLabel);
    const remove = el('button', 'Remove application');
    remove.className = 'secondary';
    remove.onclick = () => {
      if (confirm('Remove ' + record.university + '?')) commit(records.filter(item => item.id !== record.id));
    };
    article.append(remove);
    list.append(article);
  }
}

$('form').onsubmit = event => {
  event.preventDefault();
  if (recovery) return;
  const record = {
    id: crypto.randomUUID(),
    university: $('university').value.trim(),
    program: $('program').value.trim(),
    country: $('country').value.trim(),
    deadline: $('deadline').value,
    status: 'Planning', docs: [], notes: ''
  };
  if (commit([...records, record])) event.target.reset();
};
$('filter').onchange = render;
$('export').onclick = () => download(JSON.stringify(records, null, 2), 'applications.json');
$('download-original').onclick = () => download(savedRaw ?? '', 'applications-recovery.json');
$('clear-broken').onclick = () => {
  if (!confirm('Permanently clear the unreadable saved data? Download the original first if you need to recover it.')) return;
  try {
    if (localStorage.getItem(key) !== savedRaw) {
      readSaved();
      throw Error('Saved data changed in another tab. Review it before clearing.');
    }
    localStorage.removeItem(key);
    readSaved();
  } catch (error) { notice('Could not clear saved data: ' + error.message, savedRaw !== null); }
};
$('import').onchange = async () => {
  const file = $('import').files[0];
  try {
    if (!file) return;
    if (file.size > 2000000) throw Error('Backup is too large');
    const restored = validateRecords(JSON.parse(await file.text()));
    if (confirm('Replace saved data with ' + restored.length + ' imported applications?')) commit(restored);
  } catch (error) { notice('Import failed: ' + error.message + '. Your saved data was not changed.', recovery && savedRaw !== null); }
  finally { $('import').value = ''; }
};
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) {
    readSaved();
    $('save-status').textContent = recovery ? '' : 'Updated from another tab.';
  }
});
readSaved();
