import { identifyNumber, identifyMany } from './identifier.js';
import { loadPrefixConfig } from './config.js';

const $ = (s) => document.querySelector(s);
let config;
let latestResults = [];
let chart;
let lastStats = { total: 0, valid: 0, invalid: 0, counts: {} };

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

function switchView(view) {
  document.querySelectorAll('.tab').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.view').forEach(section => section.classList.toggle('hidden', section.id !== `view-${view}`));
  if (view === 'dashboard') renderDashboard();
}

function renderSingle(result) {
  const host = $('#single-result');
  if (!result.valid) {
    host.innerHTML = `<div class="result error"><b>Number not identified</b><span>${escapeHtml(result.message)}</span></div>`;
    return;
  }
  host.innerHTML = `<div class="result success"><span class="result-label">ORIGINAL TCRA PREFIX ALLOCATION</span><strong>${escapeHtml(result.network.name)}</strong><span>${escapeHtml(result.normalized)} · Prefix ${escapeHtml(result.prefix)}</span><small>Allocation holder: ${escapeHtml(result.network.legalName)}. Current operator may differ if the number was ported.</small></div>`;
}

function parsePastedNumbers(text) {
  return String(text).split(/[\n\r,;\t]+/).map(x => x.trim()).filter(Boolean);
}

async function readSpreadsheet(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return parsePastedNumbers(await file.text());
  if (ext === 'csv') {
    const text = await file.text();
    return text.split(/\r?\n/).map(line => line.split(/[;,\t]/)[0].replace(/^\s*["']|["']\s*$/g, '').trim()).filter(Boolean);
  }
  if (!window.XLSX) throw new Error('Excel reader did not load. Check your internet connection or use CSV.');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' }).map(row => String(row[0] ?? '').trim()).filter(Boolean);
}

function updateStats(results) {
  const counts = Object.fromEntries(config.networks.map(n => [n.name, 0]));
  let valid = 0;
  results.forEach(r => { if (r.valid) { counts[r.network.name]++; valid++; } });
  lastStats = { total: results.length, valid, invalid: results.length - valid, counts };
}

function renderBulk(results) {
  latestResults = results;
  updateStats(results);
  $('#bulk-output').classList.remove('hidden');
  $('#bulk-summary').innerHTML = `
    <div class="summary-card"><strong>${results.length}</strong><span>Total numbers</span></div>
    <div class="summary-card"><strong>${lastStats.valid}</strong><span>Matched</span></div>
    <div class="summary-card"><strong>${lastStats.invalid}</strong><span>Not matched</span></div>
    <div class="summary-card"><strong>${config.networks.filter(n => lastStats.counts[n.name] > 0).length}</strong><span>Networks found</span></div>`;
  $('#bulk-results').innerHTML = results.map(r => `<tr><td>${escapeHtml(r.input)}</td><td>${escapeHtml(r.normalized || '—')}</td><td>${escapeHtml(r.prefix || '—')}</td><td>${escapeHtml(r.valid ? r.network.name : '—')}</td><td><span class="status ${r.valid ? 'ok' : 'bad'}">${r.valid ? 'Matched' : escapeHtml(r.message)}</span></td></tr>`).join('');
}

function toCsv() {
  const rows = [['Input','Normalized','International','Prefix','Original allocation','Legal allocation holder','Status']];
  latestResults.forEach(r => rows.push([r.input, r.normalized || '', r.international || '', r.prefix || '', r.network?.name || '', r.network?.legalName || '', r.valid ? 'Matched' : r.message]));
  return rows.map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  downloadBlob(new Blob(['\uFEFF', toCsv()], { type: 'text/csv;charset=utf-8' }), 'mtandaocheck-results.csv');
}

function exportXlsx() {
  if (!window.XLSX) { toast('Excel export library is unavailable. Use CSV export.'); return; }
  const rows = latestResults.map(r => ({ Input:r.input, Normalized:r.normalized || '', International:r.international || '', Prefix:r.prefix || '', 'Original allocation':r.network?.name || '', 'Allocation holder':r.network?.legalName || '', Status:r.valid ? 'Matched' : r.message }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, 'Results'); XLSX.writeFile(book, 'mtandaocheck-results.xlsx');
}

function renderDashboard() {
  $('#stats-grid').innerHTML = [
    ['Numbers analysed', lastStats.total], ['Matched', lastStats.valid], ['Not matched', lastStats.invalid], ['Networks detected', config.networks.filter(n => lastStats.counts[n.name] > 0).length]
  ].map(([label, value]) => `<div class="stat-card"><span>${label}</span><strong>${value}</strong></div>`).join('');
  $('#allocation-list').innerHTML = config.networks.map(n => `<div class="allocation-row"><span class="network-dot" style="background:${n.color}"></span><div><b>${escapeHtml(n.name)}</b><small>${escapeHtml(n.legalName)}</small><span class="prefixes">${n.prefixes.join(' · ')}</span></div><strong>${n.prefixes.length}</strong></div>`).join('');

  if (!window.Chart) { $('#chart-fallback').classList.remove('hidden'); return; }
  $('#chart-fallback').classList.add('hidden');
  const labels = config.networks.map(n => n.name);
  const values = labels.map(label => lastStats.counts[label] || 0);
  if (chart) chart.destroy();
  chart = new Chart($('#network-chart'), {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: config.networks.map(n => n.color), borderWidth: 2, borderColor: '#fff' }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '63%', plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } } } }
  });
}

let toastTimer;
function toast(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

async function init() {
  config = await loadPrefixConfig();
  $('#source-link').href = config.source.url;
  document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => switchView(button.dataset.view)));
  document.querySelectorAll('.example').forEach(button => button.addEventListener('click', () => { $('#phone-input').value = button.dataset.number; $('#single-form').requestSubmit(); }));
  $('#single-form').addEventListener('submit', event => { event.preventDefault(); renderSingle(identifyNumber($('#phone-input').value, config)); });
  $('#bulk-form').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const pasted = parsePastedNumbers($('#bulk-input').value);
      const file = $('#file-input').files[0];
      const imported = file ? await readSpreadsheet(file) : [];
      const values = [...pasted, ...imported];
      if (!values.length) { toast('Paste or import at least one phone number.'); return; }
      if (values.length > 10000) { toast('Please process 10,000 numbers or fewer at a time.'); return; }
      renderBulk(identifyMany(values, config));
      toast(`Analysed ${values.length} number${values.length === 1 ? '' : 's'}.`);
    } catch (error) { toast(error.message || 'Could not read that file.'); }
  });
  $('#export-csv').addEventListener('click', exportCsv);
  $('#export-xlsx').addEventListener('click', exportXlsx);
  renderDashboard();
}

init().catch(error => { console.error(error); $('#single-result').innerHTML = `<div class="result error">Could not load TCRA prefix configuration. Refresh the page or check the deployment files.</div>`; });
