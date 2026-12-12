#!/usr/bin/env node
// Copies skills from the canonical repo (github.com/Nolpak14/getregdata, local ../getregdata)
// into each plugin repo. registry-lookups lives in its own repo (github.com/Nolpak14/registry-lookups,
// local ../registry-lookups, override with REGISTRY_LOOKUPS_REPO) so the directory submission has its own
// repository and path; this repo's marketplace points at it. The canonical repo stays the only place skills are
// edited; this repo is a packaging layer for the Claude plugin directory.
//
//   node scripts/sync.mjs           copy (overwrite) every listed skill
//   node scripts/sync.mjs --check   exit 1 if any plugin copy differs from the canonical skill
//
// Why copies and not symlinks: a plugin installs only its own folder, the directory rejects
// paths that leave it, and symlinks break on Windows and in scanners.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripForPlugin, findLeaks } from './transform.mjs';
import { applyPluginEdits, renameSkills, RENAME } from './plugin-edits.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CANON = path.resolve(process.env.GETREGDATA_REPO || path.join(ROOT, '..', 'getregdata'), 'skills');
const CHECK = process.argv.includes('--check');
// every skill of the canonical repo, shipped here or not
const ALL_CANON = fs.readdirSync(CANON).filter((d) => fs.existsSync(path.join(CANON, d, 'SKILL.md')));
const outName = (s) => RENAME[s] || s;

// plugin folder -> skills it ships. registry-lookups = free skills that need no key at all
// (keyed free skills join once they take their key through userConfig instead of $ENV).
// Not shipped: vietnam-business (its only source is a private company's API with no stated terms).
const PLUGINS = {
  [process.env.REGISTRY_LOOKUPS_REPO || '../registry-lookups']: [
    'poland-company-registry', 'czech-company-registry', 'norway-company-registry', 'finland-company-registry',
    'france-company-lookup', 'latvia-company-registry', 'lithuania-company-registry', 'romania-company-registry',
    'vies-vat-validation', 'gleif-lei-lookup', 'sec-edgar-us', 'brazil-cnpj', 'costa-rica-hacienda',
    'dominican-republic-rnc', 'hong-kong-companies', 'israel-companies-registry', 'singapore-acra',
    'thailand-dbd', 'sanctions-pep-screening', 'icij-offshore-leaks',
    'eu-transparency-register', 'eu-financial-transparency', 'eu-ted-procurement', 'us-federal-awards',
    'world-bank-contracts',
  ],
};

const norm = (b) => b.toString('utf8').replace(/\r\n/g, '\n');
function filesUnder(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...filesUnder(p)); else out.push(p);
  }
  return out;
}

let drift = 0, copied = 0, leaks = 0, stale = 0;
for (const [plugin, skills] of Object.entries(PLUGINS)) {
  const dest = path.resolve(ROOT, plugin, 'skills');
  const present = fs.existsSync(dest) ? fs.readdirSync(dest) : [];
  for (const extra of present.filter((d) => !skills.map(outName).includes(d))) {
    drift++; console.log(`EXTRA   ${plugin}/skills/${extra} (not in the list)`);
    if (!CHECK) fs.rmSync(path.join(dest, extra), { recursive: true });
  }
  for (const s of skills) {
    const src = path.join(CANON, s);
    if (!fs.existsSync(path.join(src, 'SKILL.md'))) { console.error(`MISSING canonical skill ${s}`); process.exit(1); }
    for (const f of filesUnder(src)) {
      const rel = path.relative(src, f);
      const to = path.join(dest, outName(s), rel);
      // SKILL.md and other text files get the directory build: no paid hand-offs (transform.mjs).
      const isText = /\.(md|txt|json|ya?ml)$/i.test(rel);
      let want = isText ? stripForPlugin(norm(fs.readFileSync(f)), skills) : norm(fs.readFileSync(f));
      if (isText) {
        if (rel === 'SKILL.md') {
          // skill-specific wording that is wrong inside this plugin (plugin-edits.mjs)
          const ed = applyPluginEdits(s, want);
          want = ed.text;
          for (const m of ed.missing) { stale++; console.log(`STALE   ${s}: edit no longer matches: ${m}`); }
        }
        const hit = findLeaks(want);
        // any backticked name of a canonical skill that this plugin does not ship
        for (const m of want.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)) if (ALL_CANON.includes(m[1]) && !skills.includes(m[1])) hit.push(`unshipped skill ${m[1]}`);
        // "the `x-y` skill" where x-y is not shipped in this plugin points nowhere (or at a paid skill)
        for (const m of want.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`\*{0,2} skill\b/g)) if (!skills.includes(m[1])) hit.push(`unshipped skill ${m[1]}`);
        if (hit.length) { leaks++; console.log(`LEAK    ${plugin}/skills/${s}/${rel}: ${[...new Set(hit)].join(', ')}`); }
        want = renameSkills(want);
      }
      const same = fs.existsSync(to) && norm(fs.readFileSync(to)) === want;
      if (same) continue;
      drift++;
      if (CHECK) { console.log(`DRIFT   ${plugin}/skills/${s}/${rel}`); continue; }
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, want);
      copied++;
    }
  }
  // the README table lists exactly the shipped skills
  const readme = norm(fs.readFileSync(path.resolve(ROOT, plugin, 'README.md')));
  const listed = [...readme.matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((m) => m[1]);
  const shippedNames = skills.map(outName);
  for (const n of shippedNames.filter((n) => !listed.includes(n))) { stale++; console.log(`README  ${plugin}: ${n} is shipped but not in the table`); }
  for (const n of listed.filter((n) => !shippedNames.includes(n))) { stale++; console.log(`README  ${plugin}: ${n} is in the table but not shipped`); }
}
if (stale) { console.error(`${stale} stale edit(s) or README row(s) - fix scripts/plugin-edits.mjs or the README`); process.exit(1); }
if (leaks) { console.error(`${leaks} file(s) leak paid or method wording - add <!-- plugin:omit --> markers in the canonical skill`); process.exit(1); }
if (CHECK) { console.log(drift ? `${drift} file(s) out of sync - run node scripts/sync.mjs` : 'in sync'); process.exit(drift ? 1 : 0); }
console.log(`copied ${copied} file(s)`);
