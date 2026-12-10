import test from 'node:test';
import assert from 'node:assert/strict';
import { stripForPlugin, findLeaks } from './transform.mjs';

const doc = [
  '# s', '', 'Intro.', '',
  '## Workflow', '', '1. Do it.', '',
  '## Cross-sell - where the free front door leads', '', 'Buy [`regdata/x`](https://getregdata.com/go/x/).', '',
  '## Related skills', '', '- **`regdata-kyc-aml`** - paid.', '- **`gleif-lei-lookup`** - free LEI.', '',
  '## More on getregdata.com', '', '- https://getregdata.com/skills/', '',
].join('\n');

test('drops cross-sell and more-on sections', () => {
  const out = stripForPlugin(doc, ['gleif-lei-lookup']);
  assert.ok(!out.includes('Cross-sell'));
  assert.ok(!out.includes('More on getregdata.com'));
  assert.ok(out.includes('## Workflow'));
});

test('cross-sell as last section is dropped to EOF', () => {
  const out = stripForPlugin('# s\n\n## A\n\nkeep\n\n## Cross-sell\n\nbuy\n', []);
  assert.ok(!out.includes('buy'));
  assert.ok(out.includes('keep'));
});

test('related skills keeps shipped, drops unshipped', () => {
  const out = stripForPlugin(doc, ['gleif-lei-lookup']);
  assert.ok(out.includes('`gleif-lei-lookup`'));
  assert.ok(!out.includes('regdata-kyc-aml'));
});

test('omit markers remove their content', () => {
  const out = stripForPlugin('a\n<!-- plugin:omit -->\nsecret paid\n<!-- /plugin:omit -->\nb\n', []);
  assert.equal(out, 'a\nb\n');
});

test('inline omit markers on one line', () => {
  const out = stripForPlugin('Step one.<!-- plugin:omit --> Then buy it.<!-- /plugin:omit -->\n', []);
  assert.equal(out, 'Step one.\n');
});

test('unclosed omit marker throws', () => {
  assert.throws(() => stripForPlugin('a\n<!-- plugin:omit -->\nrest\n', []), /unclosed/);
});

test('no triple blank lines', () => {
  const out = stripForPlugin(doc, ['gleif-lei-lookup']);
  assert.ok(!/\n\n\n/.test(out));
});

test('CRLF equals LF', () => {
  assert.equal(stripForPlugin(doc.replace(/\n/g, '\r\n'), ['gleif-lei-lookup']), stripForPlugin(doc, ['gleif-lei-lookup']));
});

test('findLeaks', () => {
  assert.ok(findLeaks('see https://getregdata.com/go/x/').length > 0);
  assert.ok(findLeaks('route to **`regdata-credit-risk`**').length > 0);
  assert.ok(findLeaks('the actor bypasses the CAPTCHA').length > 0);
  assert.deepEqual(findLeaks('the lookup page carries a captcha. Do not scrape it.'), []);
  assert.ok(findLeaks('RECOM sells the paid certified extract').length > 0); // paid pitches are reworded since 1.1.5
  assert.deepEqual(findLeaks('plain text about KRS'), []);
});

test('drops only the leaking sentence in prose', () => {
  const out = stripForPlugin('Free data from ARES. This skill needs no paid actor, no Apify token. Use it first.\n', []);
  assert.equal(out, 'Free data from ARES. Use it first.\n');
});

test('description keeps its quotes when the last sentence goes', () => {
  const out = stripForPlugin('---\nname: x\ndescription: "Look up companies. It hands off to the paid regdata actors."\n---\n', []);
  assert.ok(out.includes('description: "Look up companies."'));
});

test('see cross-sell parentheticals are removed, sentence kept', () => {
  const out = stripForPlugin('Read the accounts and screen ISIR (see cross-sell).\n', []);
  assert.equal(out, 'Read the accounts and screen ISIR.\n');
});

test('code blocks are untouched', () => {
  const src = '```bash\ncurl https://x # paid actor\n```\n';
  assert.equal(stripForPlugin(src, []), src);
});

test('a list item whose only sentence leaks is dropped', () => {
  const out = stripForPlugin('1. Check.\n2. Run `regdata/krs-fullnames-scraper` for names\n3. Done.\n', []);
  assert.equal(out, '1. Check.\n3. Done.\n');
});

test('hard-wrapped list item that leaks is dropped whole, neighbours keep their wrapping', () => {
  const src = 'Other sources:\n\n- **Poland** - `regdata/pep` returns Sejm members across\n  terms for PEP screening.\n- **EU** - the free list covers\n  every member state.\n';
  const out = stripForPlugin(src, []);
  assert.equal(out, 'Other sources:\n\n- **EU** - the free list covers\n  every member state.\n');
});

test('hard-wrapped paragraph drops only the leaking sentence', () => {
  const src = 'Refresh before signing off. This mirrors the discipline\nin `regdata-kyc-aml`. Keep the date.\n';
  assert.equal(stripForPlugin(src, []), 'Refresh before signing off. Keep the date.\n');
});

test('dropped related bullet right before a heading leaves no placeholder', () => {
  const out = stripForPlugin('## Related skills\n\n- **`regdata`** - router.\n## Next\n', []);
  assert.ok(!out.includes('__DROP__'));
  assert.ok(!out.includes('router'));
});

test('prose line starting with Word: outside frontmatter is a normal paragraph', () => {
  const src = 'Note: keep this\ncontinued. It uses `regdata-kyc-aml` too.\n';
  assert.equal(stripForPlugin(src, []), 'Note: keep this continued.\n');
});

test('stock no-paid-actor sentence keeps its useful part', () => {
  const out = stripForPlugin('Free SEC data. This skill needs no paid actor, no Apify token, and no API key - just a declarative `User-Agent` header. Use it for U.S. public-company checks.\n', []);
  assert.equal(out, 'Free SEC data. This skill needs no API key - just a declarative `User-Agent` header. Use it for U.S. public-company checks.\n');
});

test('deeper paid check is reworded, not dropped', () => {
  const out = stripForPlugin('You confirm the VAT status, and flag anything that needs a deeper paid check.\n', []);
  assert.equal(out, 'You confirm the VAT status, and flag anything that needs a deeper check.\n');
});

test('trailing route-to-paid clause is cut, sentence kept', () => {
  const out = stripForPlugin('Use it for U.S. public-company checks, and route to the paid regdata actors when you need private US companies.\n', []);
  assert.equal(out, 'Use it for U.S. public-company checks.\n');
});

test('front-door upsell fragments are dropped', () => {
  const out = stripForPlugin('Intro.\n\nThis is an open API. Its value is a clean, keyless front door to Hong Kong identity.\n\nThese are open APIs. Their value is a clean, keyless front door.\n\nKeep me.\n', []);
  assert.equal(out, 'Intro.\n\nKeep me.\n');
});

test('pointers to the publisher\'s own actors are removed, the useful part stays', () => {
  const src = [
    '---', 'name: s', 'description: "Look up X. Trigger on: \'x\'. The open-data API is free and keyless; for directors - and for jurisdictions with no free API - this skill points you to the paid ICRIS Cyber Search and the regdata registry actors."',
    'metadata:', '  author: regdata', '---', '',
    'Use it as the front door for X entity verification, and route to the paid ICRIS Cyber Search or the regdata actors when you need depth the free dataset does not carry.', '',
    'brreg gives you only the flag - route to the regdata credit-risk actors.', '',
    'Not in this source, and route to the Registro Nacional (or the regdata workflow skills) when needed.', '',
    'A UBO can sit outside the tree. For real UBO, use the beneficial-ownership actors below.', '',
  ].join('\n');
  const out = stripForPlugin(src, []);
  assert.deepEqual(findLeaks(out), []);
  assert.ok(out.includes('The open-data API is free and keyless."'));
  assert.ok(out.includes('  author: getregdata'));
  assert.ok(out.includes('Use it for X entity verification.'));
  assert.ok(out.includes('brreg gives you only the flag.'));
  assert.ok(out.includes('route to the Registro Nacional when needed.'));
  assert.ok(out.includes('A UBO can sit outside the tree.'));
  assert.ok(!/regdata(?! *$)/m.test(out.replace(/getregdata/g, '')));
});

test('official register services are named without a paid pitch; commercial brands are dropped', () => {
  const src = [
    '# s', '',
    'Those need the paid ICRIS Cyber Search.', '',
    '```', '-> escalate to the paid BizFile Business Profile API', '```', '',
    '- **`france-company-lookup`** - free French entity resolution before a deep Societe.com pull.', '',
    'Three free options, all keyless:', '',
    '- **BrasilAPI** - primary.',
    '- **ReceitaWS** - keyless; it has a paid tier for scale.', '',
    '| 1 | BrasilAPI | `GET https://brasilapi.com.br/api/cnpj/v1/{cnpj}` |',
    '| 3 | ReceitaWS | `GET https://receitaws.com.br/v1/cnpj/{cnpj}` |', '',
  ].join('\n');
  const out = stripForPlugin(src, ['france-company-lookup']);
  assert.deepEqual(findLeaks(out), []);
  assert.ok(out.includes("Those need ICRIS, the Companies Registry's own search service."));
  assert.ok(out.includes("-> escalate to ACRA's BizFile Business Profile service"));
  assert.ok(out.includes('free French entity resolution by name, SIREN or director.'));
  assert.ok(out.includes('Two free options, both keyless:'));
  assert.ok(out.includes('BrasilAPI'));
  assert.ok(!/receitaws/i.test(out));
});

test('findLeaks flags own-brand, actor, paid-pitch and front-door wording', () => {
  for (const s of ['route to the regdata actors', 'use the UBO actor', 'it has a paid tier', 'the paid X search', 'issued for a fee', 'the free front door', 'OpenSanctions has it', 'a Societe.com pull']) {
    assert.ok(findLeaks(s).length > 0, s);
  }
  for (const s of ['author: getregdata', 'PaidUp capital', 'not a commercial aggregator', 'free reuse, no licence fee']) {
    assert.deepEqual(findLeaks(s), [], s);
  }
});
