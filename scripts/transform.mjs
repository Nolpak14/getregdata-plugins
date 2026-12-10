// Directory build of a canonical SKILL.md. The Claude directory policy bans paid product
// placements in plugin output (Software Directory Policy 4C), so the plugin copy loses every
// hand-off to getregdata's paid services. The canonical repo keeps them.
//
// - whole sections "## Cross-sell ..." and "## More on getregdata.com" are dropped;
// - in "## Related skills", bullets naming a skill this plugin does not ship are dropped;
// - text between <!-- plugin:omit --> and <!-- /plugin:omit --> is dropped (may span lines);
// - runs of blank lines are collapsed.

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
  const src = stripOmitted(text.replace(/\r\n/g, '\n'));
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
