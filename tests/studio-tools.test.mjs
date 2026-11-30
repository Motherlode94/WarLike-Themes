import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOKEN_KEYS, CHECKS, contrast, luminance, deriveTheme, audit, themeToCss, VISION, simulate, simulateTheme, statusGap, colorDistance, harmonies, invertBase, fixTheme, parseTheme, buildShare, parseShare, themeToScss, themeToDesignTokens, toHsl } from '../src/color.js';

const tokens = JSON.parse(readFileSync(new URL('../tokens/themes.json', import.meta.url))).themes;
const base = { bg: '#0F1020', fg: '#E8E8F0', accent: '#FF44DA' }, theme = deriveTheme(base);

test('colour-vision simulation keeps greys, changes hues and never touches the theme', () => {
  for (const type of Object.keys(VISION)) { assert.equal(simulate('#808080', type), '#808080'); assert.equal(simulate('#FFFFFF', type), '#FFFFFF'); assert.match(simulate('#FF0000', type), /^#[0-9A-F]{6}$/); }
  assert.notEqual(simulate('#FF0000', 'protanopia'), '#FF0000'); assert.equal(simulate('#ff0000', 'aucune'), '#FF0000');
  const copy = { ...theme }, sim = simulateTheme(theme, 'deuteranopia'); assert.deepEqual(theme, copy); assert.equal(sim.scheme, theme.scheme); assert.deepEqual(Object.keys(sim).sort(), ['scheme', ...TOKEN_KEYS].sort());
  const rg = { success: '#2E9E4F', danger: '#C9463D' }, d = statusGap(rg, 'deuteranopia'), t = statusGap(rg, 'tritanopia');
  assert.ok(d.kept < 75 && d.distance < d.normal, JSON.stringify(d)); assert.equal(d.close, true); assert.ok(t.kept > 0, JSON.stringify(t));
  assert.deepEqual(statusGap({ success: '#123456', danger: '#123456' }, 'protanopia'), { distance: 0, normal: 0, kept: 100, close: true });
  assert.equal(statusGap({ success: '#000000', danger: '#FFFFFF' }, 'protanopia').close, false); assert.equal(Math.round(colorDistance('#000000', '#FFFFFF')), 765); assert.equal(colorDistance('#ABCDEF', '#ABCDEF'), 0);
});

test('accent harmonies keep saturation and lightness', () => {
  const h = harmonies('#FF44DA'); assert.deepEqual(h.map(x => x.id), ['complement', 'analog-1', 'analog-2', 'triad-1', 'triad-2']);
  const [h0, s0, l0] = toHsl('#FF44DA'); for (const x of h) { const [, s, l] = toHsl(x.color); assert.ok(Math.abs(s - s0) < 0.03 && Math.abs(l - l0) < 0.02, x.id); }
  assert.ok(Math.abs(((toHsl(h[0].color)[0] - h0 + 360) % 360) - 180) < 3); assert.equal(new Set(h.map(x => x.color)).size, 5);
});

test('inverse variant flips the scheme and still passes the audit', () => {
  const inv = invertBase(base); assert.equal(inv.accent, '#FF44DA'); assert.ok(luminance(inv.bg) > luminance(inv.fg));
  const light = deriveTheme(inv); assert.equal(light.scheme, 'light'); assert.equal(theme.scheme, 'dark');
  assert.deepEqual(audit(light).filter(r => !r.ok && !r.label.includes('indicatif')), []);
  assert.equal(deriveTheme(invertBase(inv)).scheme, 'dark');
});

test('fixTheme repairs failing pairs and leaves a healthy theme alone', () => {
  assert.deepEqual(fixTheme(theme).changed, []);
  const broken = { ...theme, 'fg-muted': theme.surface, danger: theme.surface, 'accent-contrast': theme.accent }, r = fixTheme(broken);
  assert.deepEqual(r.changed.sort(), ['accent-contrast', 'danger', 'fg-muted']); assert.equal(broken.danger, theme.surface);
  for (const [a, b, label, min] of CHECKS) if (!label.includes('indicatif')) assert.ok(contrast(r.theme[a], r.theme[b]) >= min, label);
  for (const [id, t] of Object.entries(tokens)) assert.deepEqual(fixTheme(t).changed, [], 'shipped palette ' + id + ' must not need fixing');
});

test('themes can be imported from JSON or CSS, with clear refusals', () => {
  const fromJson = parseTheme(JSON.stringify({ 'mon-theme': theme })); assert.equal(fromJson.name, 'mon-theme'); assert.deepEqual(fromJson.theme, theme);
  assert.deepEqual(parseTheme(JSON.stringify(theme)).theme, theme); assert.deepEqual(parseTheme(JSON.stringify({ version: '1.0.0', themes: { a: tokens.clean } })).theme, tokens.clean);
  const fromCss = parseTheme(themeToCss('nuit-rose', theme)); assert.equal(fromCss.name, 'nuit-rose'); assert.deepEqual(fromCss.theme, theme);
  const noScheme = { ...theme }; delete noScheme.scheme; assert.equal(parseTheme(JSON.stringify(noScheme)).theme.scheme, 'dark');
  assert.throws(() => parseTheme(''), /Colle/); assert.throws(() => parseTheme('{oops'), /illisible/); assert.throws(() => parseTheme('[1]'.padStart(4, ' ')), /Aucun thème|Jetons/); assert.throws(() => parseTheme('{"a":1}'), /Aucun thème/);
  assert.throws(() => parseTheme(JSON.stringify({ ...theme, accent: 'red' })), /Jetons manquants ou invalides : accent/); assert.throws(() => parseTheme('--wlt-bg:#000;'), /Jetons manquants/); assert.throws(() => parseTheme('x'.repeat(20001)), /trop long/);
  assert.equal(parseTheme(JSON.stringify({ ['n'.repeat(90)]: theme })).name.length, 40);
});

test('share links round-trip and reject anything malformed', () => {
  const link = buildShare({ name: 'Nuit rose', base: { bg: '#0f1020', fg: '#e8e8f0', accent: '#ff44da' }, overrides: { danger: '#ff0000', nope: '#000000', info: 'bleu' } });
  assert.match(link, /^studio\?n=Nuit\+rose&bg=0F1020&fg=E8E8F0&accent=FF44DA&o=danger\.FF0000$/);
  assert.deepEqual(parseShare('#' + link), { name: 'Nuit rose', base: { bg: '#0F1020', fg: '#E8E8F0', accent: '#FF44DA' }, overrides: { danger: '#FF0000' } });
  assert.deepEqual(parseShare(buildShare({ base })), { name: '', base, overrides: {} });
  for (const bad of ['', '#studio', '#compare?bg=000000', '#studio?bg=zz&fg=000000&accent=000000', '#studio?bg=000000&fg=000000']) assert.equal(parseShare(bad), null, bad);
  assert.deepEqual(parseShare('#studio?bg=000000&fg=ffffff&accent=ff0000&o=evil.<script>_fg.12345_accent.00FF00').overrides, { accent: '#00FF00' });
});

test('SCSS and design-token exports list the 17 tokens', () => {
  const scss = themeToScss('nuit', theme); assert.equal(scss.split('\n').length, 18); assert.ok(scss.includes('$wlt-surface-raised: ' + theme['surface-raised'] + ';'));
  const dt = JSON.parse(themeToDesignTokens('nuit', theme)).nuit; assert.deepEqual(dt.accent, { $type: 'color', $value: theme.accent }); assert.equal(Object.keys(dt).filter(k => !k.startsWith('$')).length, 17);
});
