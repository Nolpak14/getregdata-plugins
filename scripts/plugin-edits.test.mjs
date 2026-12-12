import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyPluginEdits, renameSkills, RENAME } from './plugin-edits.mjs';
import { findLeaks } from './transform.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PLUGIN = path.resolve(ROOT, process.env.REGISTRY_LOOKUPS_REPO || '../registry-lookups');
const skillDirs = fs.readdirSync(path.join(PLUGIN, 'skills'));
const read = (s) => fs.readFileSync(path.join(PLUGIN, 'skills', s, 'SKILL.md'), 'utf8');

test('an edit that no longer matches is reported, not skipped silently', () => {
  const { missing } = applyPluginEdits('lithuania-company-registry', '# s\n\nNothing to change here.\n');
  assert.ok(missing.length >= 2);
});

test('a skill without edits passes through, global edits still apply', () => {
  const { text, missing } = applyPluginEdits('norway-company-registry', '- screen them against sanctions and PEP lists.\n');
  assert.deepEqual(missing, []);
  assert.equal(text, '- screen them against the official sanctions lists.\n');
});

test('a Related skills section left without bullets is removed', () => {
  const { text } = applyPluginEdits('norway-company-registry', '# s\n\nBody.\n\n## Related skills\n\n');
  assert.equal(text, '# s\n\nBody.\n');
  const kept = applyPluginEdits('norway-company-registry', '# s\n\n## Related skills\n\n- **`a-b`** - x.\n').text;
  assert.ok(kept.includes('## Related skills'));
});

test('renameSkills maps canonical names to plugin names', () => {
  assert.equal(renameSkills('use `sanctions-pep-screening` next'), 'use `sanctions-screening` next');
  assert.equal(RENAME['sanctions-pep-screening'], 'sanctions-screening');
});

test('built plugin: folder name = skill name, and no canonical-only name remains', () => {
  for (const s of skillDirs) {
    const t = read(s);
    assert.match(t, new RegExp(`^name: ${s}$`, 'm'), s);
    for (const from of Object.keys(RENAME)) assert.ok(!t.includes(from), `${s} still says ${from}`);
  }
});

test('built plugin: every backticked skill-like name in a Related skills section is shipped', () => {
  for (const s of skillDirs) {
    const rel = read(s).split(/^## Related skills$/m)[1] || '';
    for (const m of rel.matchAll(/\*\*`([a-z0-9-]+)`\*\*/g)) assert.ok(skillDirs.includes(m[1]), `${s} -> ${m[1]}`);
  }
});

test('built plugin: no leak wording, no upsell-shaped phrases, no em-dash', () => {
  const UPSELL = /deeper check|go deep|paying for|spend on a|cheapest|full registry record|fuller adverse|\u2014/i;
  for (const f of [...skillDirs.map((s) => path.join(PLUGIN, 'skills', s, 'SKILL.md')), path.join(PLUGIN, 'README.md')]) {
    const t = fs.readFileSync(f, 'utf8');
    if (!f.endsWith('README.md')) assert.deepEqual(findLeaks(t), [], f);
    assert.ok(!UPSELL.test(t), `${f}: ${(t.match(UPSELL) || [])[0]}`);
  }
});

test('plugin.json carries only keys the directory validator knows', () => {
  const j = JSON.parse(fs.readFileSync(path.join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8'));
  const known = ['name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords'];
  assert.deepEqual(Object.keys(j).filter((k) => !known.includes(k)), []);
});
