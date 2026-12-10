// Directory build of a canonical SKILL.md. The Claude directory policy bans paid product
// placements in plugin output (Software Directory Policy 4C), so the plugin copy loses every
// hand-off to getregdata's paid services. The canonical repo keeps them.
//
// - whole sections "## Cross-sell ..." and "## More on getregdata.com" are dropped;
// - in "## Related skills", bullets naming a skill this plugin does not ship are dropped;
// - text between <!-- plugin:omit --> and <!-- /plugin:omit --> is dropped (may span lines);
// - PLUGIN_REWRITES (below) reword what would read as promotion: pointers to getregdata's own
//   paid actors, "paid" pitches for third-party services, commercial brands, "front door" upsell;
// - runs of blank lines are collapsed.

// Whole-text rewrites for the directory build, applied to the canonical text before anything else
// (frontmatter and code blocks included). Each one removes or neutralises wording a directory
// reviewer reads as promotion (Software Directory Policy 4C). findLeaks() fails the sync if a
// canonical edit brings such wording back in a shape these do not cover.
const PLUGIN_REWRITES = [
  // --- pointers to getregdata's own paid products ---
  [/^(\s*author:\s*)regdata\s*$/gm, '$1getregdata'],
  [/ \(or the regdata workflow skills\)/g, ''],
  [/, and route to the paid (?:ACRA BizFile API|ICRIS Cyber Search) or the regdata actors when you need depth the free dataset does not carry/g, ''],
  [/ - route to the regdata credit-risk actors/g, ''],
  [/; PEP screening is a separate data problem handled via the regdata PEP actors and \(with a licence caveat\) aggregators/g,
    '; PEP screening is a separate problem that these lists do not cover'],
  [/(The (?:open-data API|ACRA open dataset) is free and (?:keyless|needs no key));[^"\n]*?this skill points you to[^"\n]*?regdata registry actors\./g, '$1.'],
  [/ For real UBO, use the beneficial-ownership actors below\./g, ''],
  [/No API key, no paid service required\./g, 'No API key required.'],
  // a skill this plugin does not ship
  [/use the `sam-gov-exclusions` skill \(free SAM\.gov API\) for the US\s+System for Award Management exclusions list\./g,
    'SAM.gov publishes the US System for Award Management exclusions list.'],
  // --- official register services: say where the data lives, without a "paid" pitch ---
  [/the paid ICRIS Cyber Search/g, "ICRIS, the Companies Registry's own search service"],
  [/the paid BizFile Business Profile API/g, "ACRA's BizFile Business Profile service"],
  [/the paid BizFile API/g, "BizFile, ACRA's own information service"],
  [/largely \*\*paid and web-only\*\*/g, 'largely **web-only**'],
  [/\(that is the paid Registro Nacional\)/g, '(that is the Registro Nacional)'],
  [/in the paid, web-only Registro Nacional/g, 'in the web-only Registro Nacional'],
  [/which is largely paid and web-only/g, 'which is largely web-only'],
  [/is \*\*paid and has no API\*\*/g, 'is **not open data and has no API**'],
  [/- \*\*The certified full profile stays paid\.\*\* RECOM issues the legally-certified extract \(with historical filings\) for a fee and has no API\./g,
    '- **The certified full profile is out of scope.** RECOM issues the legally-certified extract (with historical filings) itself and has no API.'],
  [/Note the split: this free open-data path fully covers company lookup, but Registru centras's own paid services \(extended official extract, real-time subscriptions, full financial documents\) remain paid - the open data is the free front door, not a replacement for a certified extract\./g,
    'Note the split: this open-data path fully covers company lookup; the certified official extract and full financial documents are separate Registru centras services, not open data.'],
  [/\(free registration, some paid endpoints\)/g, '(free registration)'],
  [/; RECOM certified extracts are paid\./g, '.'],
  [/can be \*\*paid\/gated\*\*/g, 'can be **gated**'],
  // --- commercial third parties are not named at all ---
  [/, ReceitaWS\)/g, ')'],
  [/Three free options, all keyless:/g, 'Two free options, both keyless:'],
  [/^- \*\*ReceitaWS\*\* - .*\n/gm, ''],
  [/^\|[^\n]*receitaws\.com\.br[^\n]*\n/gim, ''],
  [/; ReceitaWS uses \*\*legacy field names\*\* \(see below\)/g, ''],
  [/^\*\*ReceitaWS uses legacy field names\.\*\*.*\n\n/gm, ''],
  [/^\*\*ReceitaWS free tier is thin\.\*\*.*\n\n/gm, ''],
  [/Handle PEP exposure\s+separately:[\s\S]*?Do not treat it as free for business use\./g,
    'This skill does not screen for PEPs:\nreport PEP status as "not checked", never as clear.'],
  [/Note: the old keyless Socrata API is\s+retired, and the OpenSanctions `worldbank_debarred` mirror is CC-BY-NC \(non-commercial\)\s+- so for commercial use read the official public page, not the NC feed\./g,
    'Note: the old keyless Socrata API is\n  retired - read the official public page.'],
  [/ before a deep Societe\.com pull/g, ' by name, SIREN or director'],
  // --- "front door" implies a paid room behind it ---
  [/ as the front door for /g, ' for '],
  [/national registry front door/g, 'national registry'],
  [/national lookup front door/g, 'national lookup'],
  [/Latin American front door/g, 'Latin American lookup'],
  [/another clean identity front door/g, 'another identity lookup'],
];

const DROP_SECTIONS = [/^## Cross-sell\b/i, /^## More on getregdata\.com/i];
const OPEN = '<!-- plugin:omit -->';
const CLOSE = '<!-- /plugin:omit -->';

function stripOmitted(text) {
  let out = '';
  let i = 0;
  for (;;) {
    const a = text.indexOf(OPEN, i);
    if (a < 0) return out + text.slice(i);
    const b = text.indexOf(CLOSE, a + OPEN.length);
    if (b < 0) throw new Error(`unclosed ${OPEN}`);
    out += text.slice(i, a);
    i = b + CLOSE.length;
    // A block that starts a line takes its trailing newline with it, so it leaves no empty line.
    if ((a === 0 || text[a - 1] === '\n') && text[i] === '\n') i++;
  }
}

// "(see cross-sell)", "(see gotchas + cross-sell)", " - see cross-sell": pointers to a dropped section.
const CROSS_SELL_POINTER = /\s*\((?:see )?(?:[a-z ]+ \+ )?cross-sell\)|\s+-\s+see cross-sell/gi;

// Keep the sentences of `body` that carry no leak. Returns '' when none survive.
// Stock phrases whose useful part survives once the paid mention is cut out.
const REWRITES = [
  [/needs no paid actor, no Apify token, and (\*\*)?no API key/gi, 'needs $1no API key'],
  [/needs no paid actor and no Apify token - just/gi, 'needs just'],
  [/deeper paid check/gi, 'deeper check'],
  [/getregdata-skill/g, 'registry-lookups-plugin'],
  [/,? and (?:route|routes|hand off|hands off|point|points) (?:you )?to the paid regdata[^.]*/gi, ''],
  [/ and the paid regdata (?:registry )?actors/gi, ''],
];
// Sentence ends, but not after an abbreviation such as "U.S." or "e.g.".
const SENTENCE_END = /(?<=[.!?])(?<!\b(?:U\.S|U\.K|e\.g|i\.e|vs|etc|incl|approx|No)\.)\s+(?=\S)/;

function keepCleanSentences(body) {
  let text = body.replace(CROSS_SELL_POINTER, '');
  for (const [re, to] of REWRITES) text = text.replace(re, to);
  const sentences = text.split(SENTENCE_END);
  return sentences.filter((s) => findLeaks(s).length === 0).join(' ');
}

// One prose line of the directory build, or null to drop the line.
function cleanLine(line) {
  if (!findLeaks(line).length && !CROSS_SELL_POINTER.test(line)) return line;
  CROSS_SELL_POINTER.lastIndex = 0;
  const desc = line.match(/^(description:\s*")(.*)("\s*)$/);
  if (desc) return desc[1] + keepCleanSentences(desc[2]) + desc[3];
  if (line.trimStart().startsWith('|')) return null; // a table row that leaks goes whole
  const [, lead, body] = line.match(/^(\s*(?:(?:[-*]|\d+\.)\s+)?)(.*)$/);
  const kept = keepCleanSentences(body);
  return kept ? lead + kept : null;
}

const LIST_ITEM = /^\s*(?:[-*]|\d+\.)\s/;

export function stripForPlugin(text, shipped) {
  let src = stripOmitted(text.replace(/\r\n/g, '\n'));
  for (const [re, to] of PLUGIN_REWRITES) src = src.replace(re, to);
  const out = [];
  let dropping = false;
  let inRelated = false;
  let inCode = false;
  let front = 0; // 1 inside the leading --- frontmatter ---, 2 after it
  let block = []; // consecutive lines of one paragraph or one list item (hard-wrapped prose)
  const flush = () => {
    if (!block.length || block[0] === '__DROP__') { block = []; return; }
    const joined = block.map((l, i) => (i ? l.trim() : l)).join(' ');
    if (!findLeaks(joined).length && !/cross-sell/i.test(joined)) out.push(...block);
    else { const c = cleanLine(joined); if (c !== null) out.push(c); }
    block = [];
  };
  for (const line of src.split('\n')) {
    if (line === '---' && front < 2 && !inCode) { flush(); front++; out.push(line); continue; }
    if (front === 1) { const c = cleanLine(line); if (c !== null) out.push(c); continue; }
    if (line.startsWith('## ')) {
      flush();
      dropping = DROP_SECTIONS.some((re) => re.test(line));
      inRelated = /^## Related skills/i.test(line);
    }
    if (dropping) continue;
    if (line.trimStart().startsWith('```')) { flush(); inCode = !inCode; out.push(line); continue; }
    if (inCode) { out.push(line); continue; }
    if (inRelated) {
      const m = line.match(/^\s*[-*]\s+\*\*`([a-z0-9-]+)`\*\*/);
      if (m && !shipped.includes(m[1])) { flush(); block = ['__DROP__']; continue; }
    }
    const boundary = !line.trim() || line.startsWith('#') || line.trimStart().startsWith('|') || line === '---'
      || LIST_ITEM.test(line);
    if (block[0] === '__DROP__') {
      if (!boundary) continue; // continuation of a dropped Related-skills bullet
      block = [];
    }
    if (boundary) flush();
    if (!line.trim() || line.startsWith('#') || line === '---') { out.push(line); continue; }
    if (line.trimStart().startsWith('|')) { if (cleanLine(line) !== null) out.push(line); continue; }
    block.push(line);
  }
  flush();
  // A line emptied by an inline marker leaves only whitespace; collapse it with its neighbours.
  return out.join('\n').replace(/getregdata-skill/g, 'registry-lookups-plugin').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/\n*$/, '\n');
}

const LEAKS = [
  // hand-offs to getregdata's own paid services
  /getregdata\.com\/go/i, /\bregdata\//i, /apify/i, /pay per (result|event|call)/i, /`regdata(-[a-z-]+)?`/i,
  /paid (actor|layer|check|regdata)/i, /deeper paid/i, /cross-sell/i,
  // any mention of the publisher's actor brand, or of actors at all ("getregdata" as author is fine)
  /\bregdata\b/i, /\bactors?\b/i,
  // paid pitches and commercial brands (PLUGIN_REWRITES removes the known ones)
  /\bpaid (tier|plan|licen[cs]e|service|services|api|endpoints?|search)\b/i, /\bthe paid\b/i, /for a fee\b/i,
  /receitaws/i, /opensanctions/i, /societe\.com/i, /front door/i, /this skill points you to/i,
  // remnants of the old upsell ("the depth (and the margin) is in the paid layer below")
  /value is a clean, keyless front door/i, /^(This is|These are) (an? )?open (API|APIs|datastore|data|government endpoint)s?\.$/i,
  // wording about getting past a site's protections
  /anti-?bot/i, /(solv|bypass|get past|clear)\w*[^.\n]{0,40}captcha|captcha[^.\n]{0,40}(solv|bypass)/i,
  /\bprox(y|ies)\b/i, /\bWAF\b/, /browser user-agent|Mozilla\//i, /residential (ip|exit)/i, /fingerprint/i,
];

export function findLeaks(text) {
  const hits = [];
  for (const re of LEAKS) {
    const m = text.match(re);
    if (m) hits.push(m[0]);
  }
  return hits;
}
