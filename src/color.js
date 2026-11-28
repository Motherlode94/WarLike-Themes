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
