// Directory-build edits that are specific to one skill, applied after transform.mjs.
//
// transform.mjs removes what is promotional by pattern. This file holds the rest: wording that is
// accurate in the canonical repo (where more skills and the paid hand-offs exist) but wrong or
// misleading inside this plugin - a step that points at data no shipped skill returns, a reference
// to a skill that is not here, an example that carries someone's real identifier.
//
// Every edit must match. sync.mjs fails when one no longer does, so a change in the canonical
// skill cannot silently bring the old wording back.

// canonical skill folder -> name inside the plugin. The canonical sanctions skill also routes PEP
// checks to other tools; the plugin build only screens sanctions lists, so it is named for that.
export const RENAME = { 'sanctions-pep-screening': 'sanctions-screening' };

const TAG_GOV = [/^\s+- government-registry\n/m, ''];
const REGISTER_LIST = ['(e.g. from CRBR, KRS, Handelsregister, Companies House PSC)', "(from the company's national register)"];

// Applied to every skill; these may match zero times.
const GLOBAL_EDITS = [
  [/ against sanctions and PEP lists/g, ' against the official sanctions lists'],
  // "free" here would imply a paid alternative; none is offered
  [/\bno free name search/g, 'no name search'],
  [/\bNo free name search/g, 'No name search'],
];

// from: string (must occur) or RegExp (must match). Text is the output of stripForPlugin().
const SKILL_EDITS = {
  'vies-vat-validation': [
    ['validate the VAT, then pull the full registry record.', 'validate the VAT, then look the company up in its national register.'],
    ['VIES is keyless and free; for the full company record it routes to the free national skills.', 'VIES is keyless and free.'],
    ["This is the cheapest, fastest first move in any KYB check: confirm the counterparty's VAT is real and active across all 27 member states, capture an audit-proof consultation number, then spend on a registry pull only for entities that check out.",
      "A fast first step in a KYB check: confirm the counterparty's VAT is real and active across all 27 member states and capture an audit-proof consultation number."],
    ['Before pulling (and paying for) a full registry record, you validate', 'Before any other registry work, you validate'],
    ['# With a consultation number (proof of check) - supply your own VAT as requester',
      "# With a consultation number (proof of check) - the requester is the user's own VAT number: ask for it, never invent one"],
    ['"requesterMemberStateCode":"PL","requesterNumber":"5260250274"}', '"requesterMemberStateCode":"<requester country code>","requesterNumber":"<requester VAT number>"}'],
    [' - for a UK company use `companies-house-uk` instead.', ', so a UK company cannot be validated here.'],
    [/3\. Route to the full record using the countryCode\n\s+-> pull directors \/ beneficial owners \/ financials from the right national source\n\s+\(the matching national skill where one exists\)/,
      "3. If the user also wants the company's register record\n   -> use the matching national skill (by countryCode) where this plugin has one"],
    [' EORI demand is much lower than VAT - it only matters for cross-border goods traders.', ' EORI only matters for cross-border goods traders.'],
  ],
  'icij-offshore-leaks': [
    ['a match is a prompt to dig deeper, never a conclusion', 'a match is a lead to verify, never a conclusion'],
    ['RED FLAG: escalate to enhanced DD; ask', 'RED FLAG: report it as a lead to verify; ask'],
    [' A match tells you to dig deeper - not that anyone did anything wrong.', ' A match is a lead to verify - not a sign that anyone did anything wrong.'],
    ['and you keep offshore exposure separate from sanctions, litigation and debarment: distinct data problems that together make one screen.',
      'and you keep offshore exposure separate from sanctions screening, which is a different data problem.'],
    REGISTER_LIST,
    [' This is the same adjudication discipline as `sanctions-pep-screening` and `us-court-records`.', ' This is the same adjudication discipline as `sanctions-pep-screening`.'],
    ['**Offshore exposure is not sanctions, litigation or debarment.** An offshore-leaks hit tells you a party appears in leaked offshore data - not that it is sanctioned, sued, or barred. Run those lanes separately.',
      '**Offshore exposure is not a sanctions hit.** An offshore-leaks hit tells you a party appears in leaked offshore data - not that it is sanctioned. Screen sanctions separately.'],
    [' - the sanctions and PEP lanes; run alongside this for a fuller adverse screen (sanctions + PEP + litigation + offshore).', ' - the official sanctions lists; run it alongside this check.'],
  ],
  'sanctions-pep-screening': [
    ['There is **no free official consolidated government PEP list**.', 'There is **no official consolidated government PEP list**.'],
    [/^\s+- pep\n/m, ''],
    REGISTER_LIST,
    // Debarment lists (SAM.gov, World Bank) are a different function with other sources; not part of this plugin.
    [/## Debarment - a related but separate lane[\s\S]*?(?=\n## |$)/, ''],
  ],
  'poland-company-registry': [
    ['Neither API publishes a rate limit on its documentation pages; be polite - batch white-list lookups', 'The white-list API has daily query limits set by the Ministry of Finance: batch white-list lookups'],
    [', and flag anything that needs a deeper check.', ', and report the risk signals the registers show.'],
    [/4\. Flag for a deeper check\n\s+-> statusVat not "Czynny", a dzial6 liquidation\/bankruptcy entry, a missing or late\n\s+financial statement, or a board you need to name or screen/,
      '4. Report the risk signals\n   -> statusVat not "Czynny", a dzial6 liquidation/bankruptcy entry, or a missing or late\n      financial statement'],
    ['/bank-account/58103015080000000503131332?', '/bank-account/{26-digit-account-number}?'],
  ],
  'czech-company-registry': [
    [', and decide whether it needs a financial or insolvency check.', ', and say what ARES does not show.'],
    [/4\. Flag for a deeper check\n\s+-> no recent accounts on file, a distressed sector, or a large exposure:\n\s+read the filed accounts and screen ISIR/,
      '4. Say what ARES does not show\n   -> financial figures are in the filed documents (Sbírka listin) and insolvency\n      proceedings are in ISIR; neither is part of this skill'],
  ],
  'gleif-lei-lookup': [
    TAG_GOV,
    ['before a deep national lookup', 'before a national register lookup'],
    [' - so you can then pull the deep national data from the right source.', ' - so you know which national register holds the entity.'],
    ['## Workflow: resolve, then go deep', '## Workflow'],
    [/4\. Hand off to the national source using registeredAs \+ country\n\s+-> pull beneficial owners \/ directors \/ financials from that country's register/,
      '4. If the user also wants the national register record\n   -> registeredAs + country identify it; use the matching national skill where this plugin has one'],
  ],
  'lithuania-company-registry': [
    ['counterparty verification, director discovery, and Lithuanian company due diligence', 'counterparty verification, and Lithuanian company due diligence'],
    ["'check a Lithuanian company', 'Lithuanian directors', ", "'check a Lithuanian company', "],
    ['- "Lithuanian directors and management bodies"', '- "Lithuanian management bodies"'],
    ['**Important:** hit the API host `get.data.gov.lt`. The human-facing `data.gov.lt` HTML pages return `403` to bots - do not scrape those; call the API host instead.',
      '**Important:** use the API host `get.data.gov.lt`. The `data.gov.lt` pages are the catalogue for people, not an API.'],
    ['This completes the **Baltic trio** alongside the `latvia-company-registry` skill (Estonia is the third neighbour) - all three publish their national company registers as free, keyless open data.',
      'Latvia publishes its register the same way - see the `latvia-company-registry` skill.'],
    [' Together these two skills complete the Baltic trio.', ''],
  ],
  'romania-company-registry': [
    ['you need the ONRC bulk (or RECOM) to resolve it', 'you need the ONRC bulk to resolve it'],
    [' - when the file needs legal representatives or shareholders - ', ' - when the file needs legal representatives - '],
    ['look it up in OD_FIRME.CSV (or RECOM) to get the CUI', 'look it up in OD_FIRME.CSV to get the CUI'],
    ['The bulk is only for officers / shareholders.', 'The bulk is only for legal representatives.'],
    // the ONRC open data listed here carries legal representatives, not shareholders
    ['For officers and shareholders (which ANAF does not carry)', 'For legal representatives (which ANAF does not carry)'],
    ['(officers and shareholders) via bulk CSVs', '(legal representatives) via bulk CSVs'],
    ['**Officers and shareholders (ONRC bulk)**', '**Legal representatives (ONRC bulk)**'],
    ['### 2. ONRC open data - officers and shareholders (free, CC-BY 4.0 bulk)', '### 2. ONRC open data - legal representatives (free, CC-BY 4.0 bulk)'],
    ['3. Officers / shareholders (only if the file needs them)', '3. Legal representatives (only if the file needs them)'],
    [' as the cheapest first step,', ' as a first step,'],
    ['or officers / shareholders (needs the ONRC bulk)', 'or legal representatives (needs the ONRC bulk)'],
  ],
  'finland-company-registry': [
    ['phone number anywhere (see the limits section).', 'phone number anywhere.'],
    [/^\s+- "Finnish beneficial owners"\n/m, ''],
    [/\*\*other companies' beneficial owner\s+details are chargeable\.\*\*/, "**other companies' beneficial owner\n  details are not open data.**"],
    ['purpose-bound under the AML Act and chargeable, and stop.', 'purpose-bound under the AML Act and not open data, and stop.'],
    [/everything else is sold through the Virre service and is\s+not in open data\./, 'everything else is not in open data.'],
    [/programmatically; Arelle \(`https:\/\/arelle\.org\/arelle\/`\) is the free, standard XBRL\s+processor for it\./, 'programmatically with an XBRL processor.'],
  ],
  'france-company-lookup': [
    ['director discovery, and top-of-funnel France due diligence', 'director discovery, and French company due diligence'],
    ['Treat missing depth as', 'Treat a missing item as'],
    [/\*\*Want the upstream feeds directly\?\*\*[^\n]*This DINUM API is the convenient key-free aggregation of both\./,
      '**Upstream sources.** This API aggregates two official registers that also have their own APIs, each needing a free key: the **INSEE Sirene API** (`api.insee.fr`) for establishment-level data, and the **INPI RNE API** (`registre-national-entreprises.inpi.fr`) for legal, beneficial-owner and filed-document data. This skill uses neither.'],
  ],
  'brazil-cnpj': [
    TAG_GOV,
    ['verifying Brazilian companies against the official register.', "verifying Brazilian companies against the federal tax authority's open data."],
    [' - all from Receita Federal open data, not a commercial aggregator.', ' - all from Receita Federal open data, served by two community-run APIs.'],
    ['All three expose one operation', 'Both expose one operation'],
    ['(no auth header on any of them;', '(no auth header on either;'],
    [' For a name that must reflect today, note the lag.', ' Tell the user about the lag when the answer has to reflect today.'],
  ],
  'world-bank-contracts': [
    ['then resolve it to a legal entity via the registry skills before asserting', 'then confirm which legal entity it is before asserting'],
    ['The World Bank Search API is free and keyless; to resolve the winning company it routes to the free registry skills.', 'The World Bank Search API is free and keyless.'],
    [', then route to the registry skills to resolve the winning company.', '.'],
    ['-> take supp_name + supplier_countryshortname -> the registry skills to confirm the entity', '-> to verify a supplier as a legal entity, use the national skill for its country where this plugin has one'],
    ['There is no per-request key or log API; the service is fair-use with per-IP throttling only, so keep request rates reasonable and paginate rather than hammering.', 'The service is fair-use: keep request rates low and paginate.'],
    TAG_GOV,
  ],
  'thailand-dbd': [
    // the GDX service needs a registered key and belongs to another agency: named as the holder, not used
    [/\*\*Optional richer path \(free registration\)\.\*\*[^\n]*that the keyless OpenAPI does not expose\./,
      '**Not in this API.** Name search, shareholders and financials are held by the government GDX service (`api.egov.go.th`), which needs a registered key. This skill does not use it.'],
    [' · `https://api.egov.go.th/ws/dbd/juristic/v4` (free GDX key, richer).', '.'],
    [/^\| 3 \| Name search \/ shareholders \/ financials \|[^\n]*\n/m, ''],
    ['(name -> ID needs the GDX v4 name search or the opendata CSVs; the public OpenAPI has none)', '(name -> ID needs the opendata CSVs; the public OpenAPI has no name search)'],
    [' Ownership needs the GDX `v4` path (shareholders) - and even that is not a full UBO feed.', ' Ownership is not available through this skill.'],
    ['name-to-ID resolution needs the GDX `v4` name search (free key) or the `opendata.dbd.go.th` bulk CSVs.', 'name-to-ID resolution needs the `opendata.dbd.go.th` bulk CSVs.'],
    ['(ACRA / BizFile)', '(ACRA)'],
    ['another way first (see gotchas).', 'another way first (see "No name search" below).'],
  ],
  'eu-ted-procurement': [
    ['then resolve it to a legal entity via the registry skills before asserting', 'then confirm which legal entity it is before asserting'],
    ['TED is free and keyless for published notices; to resolve the winning company it routes to the free registry skills.', 'TED is free and keyless for published notices.'],
    [', then route to the registry skills to resolve the winning company.', '.'],
    [/5\. Resolve the winner\n\s+take organisation-name \+ country -> the registry skills to confirm the legal entity/,
      '5. If the user wants the winner verified as a legal entity\n   -> use the national skill for its country where this plugin has one'],
    [' as the cheapest first verification step before pulling its registry record.', ' as a first verification step.'],
  ],
  'eu-financial-transparency': [
    [/^(\s+- )free-api$/m, '$1open-data'],
    [/```bash\n# Grab a year's bulk dataset from the open-data catalogue page, then query locally\.\n# \(The catalogue page lists one \.xlsx download per year, 2007-2025\.\)\n#\s+https:\/\/data\.europa\.eu\/data\/datasets\/fts\n```/,
      "Download a year's file from the open-data catalogue page `https://data.europa.eu/data/datasets/fts` (one .xlsx per year, 2007-2025), then query it locally."],
    [/complete the EU funding-flows quartet \(grants \+ tenders \+ lobbying\)\./, 'together these cover grants, tenders and lobbying.'],
  ],
  'sec-edgar-us': [
    ['**403 means the `User-Agent` is the problem.** A `403 Forbidden` on any endpoint almost always means a missing, empty, or non-declarative `User-Agent`. Set it before diagnosing anything else. A sustained `403`/throttle after many calls means you crossed 10 req/s - back off, there is no burst allowance.',
      '**A `403` usually means no `User-Agent` was declared.** The SEC answers `403 Forbidden` when the header is missing or empty. If it persists with the contact the user gave, or appears after many calls (the limit is 10 requests per second), stop and tell the user.'],
    ['export SEC_UA="registry-lookups-plugin admin@example.com"', 'export SEC_UA="<company or app name> <contact e-mail>"   # ask the user for both'],
    [' A missing or empty `User-Agent` returns `403 Forbidden`.', ' Ask the user which name and contact e-mail to declare; never make one up. A missing or empty `User-Agent` returns `403 Forbidden`.'],
  ],
  'dominican-republic-rnc': [
    ['(Compania, Nunez, Peluqueria)', '(Compañía, Núñez, Peluquería)'],
    [' - no key, no login, no captcha.', ' - no key, no login.'],
    [' - no API key, no login, no captcha.', ' - no API key, no login.'],
    ['No pagination, no per-lookup rate limit once you have the file.', 'No pagination: once you have the file, every lookup is local.'],
    ['None. No API key, no registration, no auth, no captcha. **One caveat:** the download endpoint sometimes refuses scripted downloads (`403`). If it does, ask the user to download the ZIP in their browser from the URL below and give you the local file - do not try to get around the refusal.',
      'None. No API key, no registration, no auth. **One caveat:** the server sometimes answers `403`. If it does, stop: do not retry and do not try another route. Tell the user; they can get the file from DGII themselves and give you the local path.'],
    [' If the server answers `403`, ask the user to download it in a browser and give you the file.', ' If the server answers `403`, stop and tell the user (see Authentication).'],
    ["- **Avoid the web consulta - use the bulk file.** DGII's online RNC lookup page carries a captcha. Do not scrape it. The bulk padron gives full coverage at zero cost.",
      "- **Use the bulk file, not the web consulta.** DGII's online RNC lookup page is made for people, not for automated queries. Do not query it. The bulk padron gives full coverage."],
    [' For ownership, that is a separate data problem.', ''],
  ],
  'us-federal-awards': [
    ["USAspending is free and keyless; to resolve the recipient's corporate record it routes to the free registry skills.", 'USAspending is free and keyless.'],
    [", then route to the registry skills to resolve the recipient's corporate record.", '.'],
    [/5\. Resolve the recipient's corporate record\n\s+take Recipient Name \+ UEI -> the registry skills to confirm the legal entity/,
      '5. If the user wants the recipient verified as a legal entity\n   -> `sec-edgar-us` covers SEC filers only; otherwise say this plugin does not cover it'],
    // the workflow sends Claude to "award detail"; give it the endpoint
    [/^(\| 3 \| Recipient profile \|[^\n]*\n)/m, '$1| 4 | Award detail | `GET /awards/{generated_internal_id}/` | the full record of one award: canonical type, terms, period |\n'],
  ],
  'eu-transparency-register': [
    [/^(\s+- )free-api$/m, '$1open-data'],
  ],
  'latvia-company-registry': [
    [' The portal sits behind Cloudflare, so rapid repeated calls can draw an occasional `403` - back off and retry, do not hammer.', ' Keep calls slow. If the portal answers `403`, stop and tell the user.'],
    [' The portal is behind Cloudflare, so an occasional `403` on rapid repeat calls means back off, not that the data is gone.', ' A `403` means the portal is refusing the calls, not that the data is gone: stop and tell the user.'],
  ],
  // where the open dataset stops, say who holds the rest; do not send Claude to a charged service
  'singapore-acra': [
    ["-> if the check needs them, escalate to ACRA's BizFile Business Profile service", '-> if the check needs them, say so: ACRA holds them (BizFile), not this dataset'],
    [" For that depth you must use ACRA's BizFile Business Profile service.", ' ACRA holds them in BizFile, which this skill does not cover.'],
  ],
  'hong-kong-companies': [
    ["-> if the check needs them, escalate to ICRIS, the Companies Registry's own search service", '-> if the check needs them, say so: the Companies Registry holds them (ICRIS), not this dataset'],
    ["'is this HK company live', 'ICRIS', ", "'is this HK company live', "],
    ['- "is this HK company live or dissolved"', '- "is this HK company live"'],
    [' For an exact status you must use ICRIS.', ' The exact status is in ICRIS, which this skill does not cover.'],
  ],
};

// Returns the edited text and the edits that did not match (as short labels).
export function applyPluginEdits(skill, text) {
  const missing = [];
  let out = text;
  for (const [from, to] of SKILL_EDITS[skill] || []) {
    const found = typeof from === 'string' ? out.includes(from) : from.test(out);
    if (!found) { missing.push(String(from).slice(0, 70)); continue; }
    out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
  }
  for (const [re, to] of GLOBAL_EDITS) out = out.replace(re, to);
  // a "## Related skills" section whose bullets were all dropped
  out = out.replace(/\n## Related skills\s*(?=\n## |$)/, '\n');
  return { text: out.replace(/\n{3,}/g, '\n\n').replace(/\n*$/, '\n'), missing };
}

// Canonical skill names -> plugin names, in any text.
export function renameSkills(text) {
  let out = text;
  for (const [from, to] of Object.entries(RENAME)) out = out.split(from).join(to);
  return out;
}
