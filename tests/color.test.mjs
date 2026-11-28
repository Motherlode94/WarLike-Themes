import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hexToRgb, rgbToHex, contrast, wcag, mix, toHsl, fromHsl, ensureContrast, deriveTheme, audit, themeToCss, slugify, TOKEN_KEYS } from '../src/color.js';

const tokens = JSON.parse(readFileSync(new URL('../tokens/themes.json', import.meta.url))).themes;

test('conversions and WCAG contrast', () => {
  assert.deepEqual(hexToRgb('#abc'), [170, 187, 204]); assert.equal(rgbToHex([255, 0, 128]), '#FF0080');
  assert.throws(() => hexToRgb('nope'), /invalide/);
  assert.equal(Math.round(contrast('#000000', '#FFFFFF') * 10) / 10, 21);
  assert.equal(wcag(7.2), 'AAA'); assert.equal(wcag(4.6), 'AA'); assert.equal(wcag(3.2), 'AA grand texte'); assert.equal(wcag(2), 'Échec');
  assert.equal(mix('#000000', '#FFFFFF', 0.5), '#808080');
  for (const c of ['#D9D28B', '#121711', '#6A795D', '#FF0080']) assert.ok(contrast(fromHsl(toHsl(c)), c) < 1.02, c);
});

test('ensureContrast reaches the target in both directions', () => {
  assert.ok(contrast(ensureContrast('#777777', '#FFFFFF', 4.5), '#FFFFFF') >= 4.5);
  assert.ok(contrast(ensureContrast('#555555', '#101010', 7), '#101010') >= 7);
  assert.equal(ensureContrast('#000000', '#FFFFFF'), '#000000');
});

test('derived themes are complete and pass the accessibility audit', () => {
  for (const base of [{ bg: '#0F1020', fg: '#E8E8F0', accent: '#FF44DA' }, { bg: '#FAF7F0', fg: '#2A2A2A', accent: '#D9D28B' }, { bg: '#101713', fg: '#777777', accent: '#334433' }]) {
    const t = deriveTheme(base);
    assert.deepEqual(Object.keys(t).filter(k => k !== 'scheme').sort(), [...TOKEN_KEYS].sort());
    const failed = audit(t).filter(r => !r.ok).map(r => r.label);
    assert.deepEqual(failed, [], JSON.stringify(base));
  }
  assert.equal(deriveTheme({ bg: '#FFFFFF', fg: '#111111', accent: '#3366FF' }).scheme, 'light');
});

test('built-in palettes pass the main text checks', () => {
  for (const [id, t] of Object.entries(tokens)) {
    const main = audit(t).filter(r => ['Texte sur fond', 'Texte sur surface', 'Bouton principal', 'Texte secondaire'].includes(r.label));
    assert.ok(main.every(r => r.ok), id + ' ' + JSON.stringify(main.filter(r => !r.ok)));
  }
});

test('CSS export matches the build output format', () => {
  const css = readFileSync(new URL('../src/themes.css', import.meta.url), 'utf8');
  assert.ok(css.includes(themeToCss('clean', tokens.clean)));
  assert.equal(slugify('Néon Été 2026!'), 'neon-ete-2026');
});
