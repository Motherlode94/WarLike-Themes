import { THEMES, initializeTheme, applyTheme } from './src/theme.js';
import { TOKEN_KEYS, deriveTheme, audit, wcag, themeToCss, slugify, isHex, fromHsl } from './src/color.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); for (const k of kids) if (k != null) n.append(k); return n; };
let storage; try { storage = localStorage; } catch {}
const root = document.documentElement, select = $('theme');
for (const id of THEMES) select.add(new Option(id, id));
select.value = initializeTheme(root, { storage });
let palettes = {}, registry = [];

const setVars = (node, t) => { for (const k of TOKEN_KEYS) node.style.setProperty('--wlt-' + k, t[k]); node.style.colorScheme = t.scheme; };
const clearVars = node => { for (const k of TOKEN_KEYS) node.style.removeProperty('--wlt-' + k); node.style.colorScheme = ''; };

async function load() {
  try {
    const [p, a] = await Promise.all(['./tokens/themes.json', './registry/apps.json'].map(async url => { const r = await fetch(url); if (!r.ok) throw Error(url); return r.json(); }));
    palettes = p.themes; registry = a.apps; render(); renderCompare(); renderAudit(); renderRegistry(); studio();
  } catch { $('registry').textContent = 'Registre indisponible.'; }
}
function render() {
  $('swatches').replaceChildren(...Object.entries(palettes[select.value] || {}).filter(([k]) => k !== 'scheme').map(([k, v]) => { const div = el('div', { className: 'swatch' }), sw = el('span'); sw.style.backgroundColor = v; div.append(sw, k + ' ' + v); return div; }));
}
select.onchange = () => { clearVars(root); applyTheme(root, select.value, { storage }); render(); };

// Comparaison : chaque carte porte sa propre palette en variables locales
function renderCompare() {
  $('compareGrid').replaceChildren(...Object.entries(palettes).map(([id, t]) => {
    const card = el('button', { type: 'button', className: 'mini', title: 'Appliquer ' + id, onclick: () => { select.value = id; select.onchange(); } },
      el('strong', { textContent: id }), el('span', { className: 'wlt-muted', textContent: t.scheme === 'dark' ? 'sombre' : 'clair' }),
      el('span', { className: 'mini-row' }, el('span', { className: 'wlt-btn wlt-primary', textContent: 'Action' }), el('span', { className: 'wlt-badge wlt-success', textContent: 'ok' }), el('span', { className: 'wlt-badge wlt-danger', textContent: 'erreur' })),
      el('span', { className: 'mini-dots' }, ...['bg', 'surface', 'accent', 'selected', 'success', 'warning', 'danger', 'info'].map(k => { const d = el('i', { title: k }); d.style.backgroundColor = t[k]; return d; })));
    setVars(card, t); return card;
  }));
}

function auditTable(t) {
  return el('table', { className: 'wlt-table' }, el('thead', {}, el('tr', {}, ...['Paire', 'Couleurs', 'Ratio', 'Niveau'].map(h => el('th', { textContent: h })))),
    el('tbody', {}, ...audit(t).map(r => { const sw = (k) => { const s = el('i', { className: 'dot', title: k + ' ' + t[k] }); s.style.backgroundColor = t[k]; return s; };
      return el('tr', {}, el('td', { textContent: r.label }), el('td', {}, sw(r.a), sw(r.b)), el('td', { textContent: r.ratio.toFixed(2) + ' : 1' }),
        el('td', {}, el('span', { className: 'wlt-badge ' + (r.ok ? 'wlt-success' : r.label.includes('indicatif') ? 'wlt-warning' : 'wlt-danger'), textContent: r.ok ? (r.min >= 4.5 ? wcag(r.ratio) : 'OK') : 'Insuffisant' }))); })));
}
function renderAudit() {
  $('auditTable').replaceChildren(...Object.entries(palettes).map(([id, t]) => { const res = audit(t), ok = res.filter(r => r.ok).length;
    return el('details', { className: 'wlt-card audit', open: id === select.value }, el('summary', {}, el('strong', { textContent: id }), ' ', el('span', { className: 'wlt-badge ' + (ok === res.length ? 'wlt-success' : 'wlt-warning'), textContent: ok + '/' + res.length + ' contrôles' })), auditTable(t)); }));
}

// Registre des applications
function renderRegistry() {
  const modes = [...new Set(registry.map(a => a.mode))].sort(), counts = registry.reduce((m, a) => (m[a.status] = (m[a.status] || 0) + 1, m), {});
  if ($('regMode').options.length === 1) $('regMode').append(...modes.map(m => new Option(m, m)));
  $('regStats').replaceChildren(el('span', { className: 'wlt-badge', textContent: registry.length + ' applications' }), ...Object.entries(counts).map(([s, n]) => el('span', { className: 'wlt-badge ' + (s === 'pending' ? 'wlt-warning' : 'wlt-success'), textContent: n + ' ' + (s === 'pending' ? 'en attente' : s) })));
  const q = $('regSearch').value.toLowerCase(), m = $('regMode').value;
  $('registry').replaceChildren(...registry.filter(a => (!m || a.mode === m) && a.repository.toLowerCase().includes(q)).map(a => el('li', {}, el('strong', { textContent: a.repository }), ' ', el('span', { className: 'wlt-muted', textContent: a.mode }), ' ', el('span', { className: 'wlt-badge ' + (a.status === 'pending' ? 'wlt-warning' : 'wlt-success'), textContent: a.status === 'pending' ? 'en attente' : a.status }))));
}
$('regSearch').oninput = renderRegistry; $('regMode').onchange = renderRegistry;

// Studio : génération, ajustement, contrôle et export
const SAVED = 'warlike-theme-custom-v1';
let current = null, overrides = {};
const readSaved = () => { try { return JSON.parse(storage?.getItem(SAVED) || '[]'); } catch { return []; } };
function studio() {
  const base = { bg: $('stBg').value, fg: $('stFg').value, accent: $('stAccent').value };
  current = { ...deriveTheme(base), ...overrides };
  setVars($('stPreview'), current);
  const res = audit(current), ok = res.filter(r => r.ok).length;
  $('stScore').textContent = ok + '/' + res.length; $('stScore').className = 'wlt-badge ' + (ok === res.length ? 'wlt-success' : 'wlt-warning');
  $('stAudit').replaceChildren(auditTable(current));
  $('stTokens').replaceChildren(...TOKEN_KEYS.map(k => el('label', {}, el('span', { textContent: k }), Object.assign(el('input', { type: 'color', value: current[k].toLowerCase() }), { oninput: e => { overrides[k] = e.target.value.toUpperCase(); studio(); } }))));
  const id = slugify($('stName').value) || 'mon-theme';
  $('stCode').textContent = themeToCss(id, current);
  renderSaved();
}
for (const id of ['stBg', 'stFg', 'stAccent']) $(id).addEventListener('input', () => { overrides = {}; studio(); });
$('stName').addEventListener('input', studio);
$('stRandom').onclick = () => { const h = Math.random() * 360, dark = Math.random() < .7;
  $('stBg').value = fromHsl([h, .25, dark ? .08 : .96]).toLowerCase(); $('stFg').value = fromHsl([h, .15, dark ? .92 : .12]).toLowerCase(); $('stAccent').value = fromHsl([(h + 150 + Math.random() * 60) % 360, .75, .58]).toLowerCase(); overrides = {}; studio(); };
$('stApply').onclick = () => { setVars(root, current); $('stStatus').textContent = 'Thème appliqué au portail pour cette visite. Choisis un thème dans le menu pour revenir.'; };
const exportJson = () => JSON.stringify({ [slugify($('stName').value) || 'mon-theme']: current }, null, 2);
const copy = async (text, what) => { try { await navigator.clipboard.writeText(text); $('stStatus').textContent = what + ' copié.'; } catch { $('stStatus').textContent = 'Copie impossible : sélectionne le code ci-dessous.'; } };
$('stCopyJson').onclick = () => copy(exportJson(), 'JSON'); $('stCopyCss').onclick = () => copy($('stCode').textContent, 'CSS');
$('stDownload').onclick = () => { const a = el('a', { href: URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' })), download: (slugify($('stName').value) || 'mon-theme') + '.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
$('stSave').onclick = () => { const name = $('stName').value.trim() || 'Mon thème', list = readSaved().filter(t => t.name !== name);
  list.unshift({ name, base: { bg: $('stBg').value, fg: $('stFg').value, accent: $('stAccent').value }, overrides }); try { storage?.setItem(SAVED, JSON.stringify(list.slice(0, 12))); $('stStatus').textContent = '« ' + name + ' » enregistré dans ce navigateur.'; } catch { $('stStatus').textContent = 'Enregistrement impossible dans ce navigateur.'; } renderSaved(); };
function renderSaved() {
  const list = readSaved();
  $('stSaved').replaceChildren(...(list.length ? list.map((t, i) => el('li', {}, el('button', { type: 'button', className: 'wlt-btn wlt-ghost', textContent: t.name, onclick: () => { $('stName').value = t.name; $('stBg').value = t.base.bg; $('stFg').value = t.base.fg; $('stAccent').value = t.base.accent; overrides = Object.fromEntries(Object.entries(t.overrides || {}).filter(([, v]) => isHex(v))); studio(); } }),
    el('button', { type: 'button', className: 'wlt-btn wlt-ghost', textContent: '×', ariaLabel: 'Supprimer ' + t.name, onclick: () => { const l = readSaved(); l.splice(i, 1); try { storage?.setItem(SAVED, JSON.stringify(l)); } catch {} renderSaved(); } }))) : [el('li', { className: 'wlt-muted', textContent: 'Aucun thème enregistré.' })]));
}

// Navigation
const pages = ['preview', 'compare', 'a11y', 'studio', 'tokens', 'apps', 'guide'];
function route() { const id = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'preview'; for (const p of pages) $(p).hidden = p !== id;
  for (const b of document.querySelectorAll('[data-page]')) { if (b.dataset.page === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } }
for (const b of document.querySelectorAll('[data-page]')) b.onclick = () => { location.hash = b.dataset.page; };
window.addEventListener('hashchange', route);
for (const t of document.querySelectorAll('.wlt-tabs [role=tab]')) t.onclick = () => { for (const x of t.parentElement.children) x.setAttribute('aria-selected', String(x === t)); };
$('download').onclick = () => { if (!palettes[select.value]) return; const url = URL.createObjectURL(new Blob([JSON.stringify(palettes[select.value], null, 2)], { type: 'application/json' })); const a = el('a', { href: url, download: select.value + '.json' }); a.click(); URL.revokeObjectURL(url); };
route(); load();
