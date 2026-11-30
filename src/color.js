// WarLike Themes — outils de couleur : contraste WCAG, mélange, ajustement et génération de palettes.
// Module sans dépendance, utilisable dans le navigateur et dans Node.

export const TOKEN_KEYS = Object.freeze(['bg', 'surface', 'surface-raised', 'surface-hover', 'sidebar', 'input', 'fg', 'fg-muted', 'border', 'accent', 'accent-contrast', 'selected', 'focus', 'success', 'warning', 'danger', 'info']);

export function hexToRgb(hex) {
  const h = String(hex).trim().replace(/^#/, '');
  const full = h.length === 3 ? [...h].map(c => c + c).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(full)) throw Error('Couleur invalide : ' + hex);
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
}
export function rgbToHex(rgb) { return '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
export const isHex = v => { try { hexToRgb(v); return true; } catch { return false; } };

export function luminance(hex) {
  return hexToRgb(hex).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
export function wcag(ratio, large = false) { const aa = large ? 3 : 4.5, aaa = large ? 4.5 : 7; return ratio >= aaa ? 'AAA' : ratio >= aa ? 'AA' : large ? 'Échec' : ratio >= 3 ? 'AA grand texte' : 'Échec'; }

export function mix(a, b, t) { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map((v, i) => v + (y[i] - v) * t)); }

export function toHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)); let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360; return [h, s, l];
}
export function fromHsl([h, s, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex([r, g, b].map(v => (v + m) * 255));
}

// Assombrit ou éclaircit `color` jusqu'à atteindre `min` de contraste contre `against` (meilleur effort).
export function ensureContrast(color, against, min = 4.5) {
  if (contrast(color, against) >= min) return color.toUpperCase();
  const [h, s, l0] = toHsl(color), lighter = luminance(against) < 0.18;
  for (let k = 1; k <= 100; k++) { const l = lighter ? l0 + (1 - l0) * k / 100 : l0 * (1 - k / 100), c = fromHsl([h, s, Math.max(0, Math.min(1, l))]); if (contrast(c, against) >= min) return c; }
  return lighter ? '#FFFFFF' : '#000000';
}

// Génère les 17 jetons sémantiques (plus le schéma) à partir de trois couleurs de base.
export function deriveTheme({ bg, fg, accent }) {
  for (const v of [bg, fg, accent]) hexToRgb(v);
  const dark = luminance(bg) < luminance(fg), up = dark ? '#FFFFFF' : '#000000';
  const surface = mix(bg, up, dark ? 0.05 : 0.0), raised = mix(bg, up, dark ? 0.1 : 0.04), hover = mix(bg, up, dark ? 0.15 : 0.08);
  const text = ensureContrast(fg, raised, 7);
  const muted = ensureContrast(mix(text, bg, 0.35), raised, 4.6);
  const acc = ensureContrast(accent, bg, 3);
  const accentContrast = contrast('#FFFFFF', acc) >= contrast('#111111', acc) ? '#FFFFFF' : mix(bg, '#000000', 0.4);
  const status = dark ? { success: '#8FD19E', warning: '#F0C46C', danger: '#F2A097', info: '#9CC8E0' } : { success: '#24693A', warning: '#8A5A0F', danger: '#A33E39', info: '#2F5F78' };
  const t = {
    scheme: dark ? 'dark' : 'light', bg: bg.toUpperCase(), surface, 'surface-raised': raised, 'surface-hover': hover, sidebar: mix(bg, up, dark ? 0.03 : 0.02),
    input: dark ? mix(bg, up, 0.08) : '#FFFFFF', fg: text, 'fg-muted': muted, border: mix(bg, text, dark ? 0.28 : 0.22),
    accent: acc, 'accent-contrast': ensureContrast(accentContrast, acc, 4.5), selected: mix(bg, acc, dark ? 0.28 : 0.18), focus: ensureContrast(acc, bg, 3),
  };
  for (const [k, v] of Object.entries(status)) t[k] = ensureContrast(v, t.surface, 4.5);
  t.selected = contrast(text, t.selected) >= 4.5 ? t.selected : mix(bg, acc, dark ? 0.18 : 0.1);
  return t;
}

// Paires à contrôler pour l'accessibilité d'une palette.
export const CHECKS = Object.freeze([
  ['fg', 'bg', 'Texte sur fond', 4.5], ['fg', 'surface', 'Texte sur surface', 4.5], ['fg', 'input', 'Texte des champs', 4.5], ['fg', 'selected', 'Texte sélectionné', 4.5],
  ['fg-muted', 'surface', 'Texte secondaire', 4.5], ['accent-contrast', 'accent', 'Bouton principal', 4.5], ['focus', 'bg', 'Anneau de focus', 3], ['border', 'bg', 'Bordures (indicatif)', 1.5],
  ['success', 'surface', 'Succès', 4.5], ['warning', 'surface', 'Avertissement', 4.5], ['danger', 'surface', 'Erreur', 4.5], ['info', 'surface', 'Information', 4.5],
]);
export function audit(theme) { return CHECKS.map(([a, b, label, min]) => { const ratio = contrast(theme[a], theme[b]); return { a, b, label, min, ratio: Math.round(ratio * 100) / 100, ok: ratio >= min }; }); }

export function themeToCss(id, t) {
  return ':root[data-wlt-theme="' + id + '"]{\n color-scheme:' + t.scheme + ';\n' + Object.entries(t).filter(([k]) => k !== 'scheme').map(([k, v]) => ' --wlt-' + k + ':' + v + ';').join('\n') + '\n}';
}
export function slugify(name) { return String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }

// ---- Studio R03 : vision des couleurs, harmonies, variante inverse, correction, import, partage et formats d'export.
// Simulation approximative des trois dichromaties (matrices appliquées en sRGB) : un repère, pas un diagnostic.
export const VISION = Object.freeze({
  protanopia: { label: 'Protanopie', m: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]] },
  deuteranopia: { label: 'Deutéranopie', m: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]] },
  tritanopia: { label: 'Tritanopie', m: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]] },
});
export function simulate(hex, type) { const v = VISION[type]; if (!v) return String(hex).toUpperCase(); const rgb = hexToRgb(hex); return rgbToHex(v.m.map(row => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])); }
export function simulateTheme(theme, type) { const out = { scheme: theme.scheme }; for (const k of TOKEN_KEYS) out[k] = simulate(theme[k], type); return out; }
// Distance entre deux couleurs (formule « redmean », 0 = identiques, environ 765 = noir / blanc).
export function colorDistance(a, b) { const x = hexToRgb(a), y = hexToRgb(b), rm = (x[0] + y[0]) / 2, d = x.map((v, i) => v - y[i]); return Math.sqrt((2 + rm / 256) * d[0] ** 2 + 4 * d[1] ** 2 + (2 + (255 - rm) / 256) * d[2] ** 2); }
// Écart entre deux statuts tels qu'ils sont perçus, comparé à l'écart en vision habituelle. `close` : écart nettement réduit (moins de 75 % de l'habituel) ou très faible.
export function statusGap(theme, type, a = 'success', b = 'danger') {
  const normal = colorDistance(theme[a], theme[b]), distance = colorDistance(simulate(theme[a], type), simulate(theme[b], type));
  return { distance: Math.round(distance), normal: Math.round(normal), kept: normal ? Math.round(distance / normal * 100) : 100, close: distance < 90 || distance < normal * 0.75 };
}

// Accents proposés autour d'une couleur : même saturation et même clarté, teinte décalée.
export function harmonies(hex) {
  const [h, s, l] = toHsl(hex), at = d => fromHsl([(h + d + 360) % 360, s, l]);
  return [{ id: 'complement', label: 'Complémentaire', color: at(180) }, { id: 'analog-1', label: 'Analogue −30°', color: at(-30) }, { id: 'analog-2', label: 'Analogue +30°', color: at(30) }, { id: 'triad-1', label: 'Triade +120°', color: at(120) }, { id: 'triad-2', label: 'Triade −120°', color: at(-120) }];
}
// Variante inverse (claire ↔ sombre) des trois couleurs de base : la clarté du fond et du texte est retournée, l'accent est gardé.
export function invertBase({ bg, fg, accent }) {
  const flip = hex => { const [h, s, l] = toHsl(hex); return fromHsl([h, s, Math.max(0.05, Math.min(0.97, 1 - l))]); };
  return { bg: flip(bg), fg: flip(fg), accent: String(accent).toUpperCase() };
}
// Corrige les paires de contraste insuffisantes (hors bordures, indicatives) en ajustant la couleur de premier plan.
export function fixTheme(theme) {
  const out = { ...theme }, changed = new Set();
  for (let pass = 0; pass < 3; pass++) for (const [a, b, label, min] of CHECKS) { if (label.includes('indicatif') || contrast(out[a], out[b]) >= min) continue; const next = ensureContrast(out[a], out[b], min); if (next !== out[a]) { out[a] = next; changed.add(a); } }
  return { theme: out, changed: [...changed] };
}
// Lit un thème collé : JSON ({ "nom": { jetons } } ou { jetons }) ou bloc CSS (--wlt-bg:#…;). Les 17 jetons sont exigés.
export function parseTheme(text) {
  const raw = String(text ?? '').trim(); if (!raw) throw Error('Colle un thème en JSON ou en CSS.'); if (raw.length > 20000) throw Error('Texte trop long.');
  let name = '', tokens = null, scheme = '';
  if (raw.startsWith('{')) {
    let data; try { data = JSON.parse(raw); } catch { throw Error('JSON illisible.'); }
    if (data && typeof data === 'object' && !Array.isArray(data)) { if (data.themes && typeof data.themes === 'object') data = data.themes; if (typeof data.bg === 'string') tokens = data; else { const first = Object.entries(data).find(([, v]) => v && typeof v === 'object' && typeof v.bg === 'string'); if (first) [name, tokens] = first; } }
    scheme = tokens?.scheme || '';
  } else {
    tokens = {}; for (const m of raw.matchAll(/--wlt-([a-z-]+)\s*:\s*(#[0-9a-f]{3,6})\b/gi)) tokens[m[1].toLowerCase()] = m[2];
    name = raw.match(/data-wlt-theme=["']?([\w-]+)/)?.[1] || ''; scheme = raw.match(/color-scheme\s*:\s*(dark|light)/i)?.[1].toLowerCase() || '';
  }
  if (!tokens) throw Error('Aucun thème reconnu dans ce texte.');
  const missing = TOKEN_KEYS.filter(k => !isHex(tokens[k])); if (missing.length) throw Error('Jetons manquants ou invalides : ' + missing.join(', '));
  const theme = { scheme: scheme === 'dark' || scheme === 'light' ? scheme : luminance(tokens.bg) < luminance(tokens.fg) ? 'dark' : 'light' };
  for (const k of TOKEN_KEYS) theme[k] = rgbToHex(hexToRgb(tokens[k]));
  return { name: String(name).slice(0, 40), theme };
}
// Lien de partage : les trois couleurs de base, le nom et les jetons ajustés, dans le fragment de l'adresse.
export function buildShare({ name = '', base, overrides = {} }) {
  const p = new URLSearchParams(); if (name) p.set('n', String(name).slice(0, 40)); for (const k of ['bg', 'fg', 'accent']) p.set(k, rgbToHex(hexToRgb(base[k])).slice(1));
  const o = Object.entries(overrides).filter(([k, v]) => TOKEN_KEYS.includes(k) && isHex(v)).map(([k, v]) => k + '.' + rgbToHex(hexToRgb(v)).slice(1)); if (o.length) p.set('o', o.join('_'));
  return 'studio?' + p.toString();
}
export function parseShare(fragment) {
  const s = String(fragment || '').replace(/^#/, ''); if (!s.startsWith('studio?')) return null;
  const p = new URLSearchParams(s.slice(7)), base = {}; for (const k of ['bg', 'fg', 'accent']) { const v = '#' + (p.get(k) || ''); if (!/^#[0-9a-f]{6}$/i.test(v)) return null; base[k] = v.toUpperCase(); }
  const overrides = {}; for (const part of (p.get('o') || '').split('_').filter(Boolean)) { const [k, v] = part.split('.'); if (TOKEN_KEYS.includes(k) && /^[0-9a-f]{6}$/i.test(v || '')) overrides[k] = '#' + v.toUpperCase(); }
  return { name: (p.get('n') || '').slice(0, 40), base, overrides };
}
// Autres formats d'export.
export function themeToScss(id, t) { return '// ' + id + ' (' + t.scheme + ')\n' + TOKEN_KEYS.map(k => '$wlt-' + k + ': ' + t[k] + ';').join('\n'); }
export function themeToDesignTokens(id, t) { return JSON.stringify({ [id]: { $description: 'WarLike Themes · ' + t.scheme, ...Object.fromEntries(TOKEN_KEYS.map(k => [k, { $type: 'color', $value: t[k] }])) } }, null, 2); }
