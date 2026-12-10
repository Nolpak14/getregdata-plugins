# getregdata registry lookups

Free company lookups for Claude from official public registers and other open public sources. There is nothing to set up: no API key, no account, no MCP server. Ask Claude something like "check this Polish NIP", "who sits on the board of Czech company 00177041" or "is this EU VAT number valid", and the matching skill tells Claude which public source to use and how to read the answer. Most skills call a keyless public API; a few download a public file and search it in your session.

## What it covers

| Skill | Source | What you get |
|---|---|---|
| `poland-company-registry` | KRS open API + Ministry of Finance VAT white list | Court-register extract, board and representation rule, filing dates of annual statements, VAT status, registered bank accounts |
| `czech-company-registry` | ARES (Ministry of Finance) | Identity by IČO, statutory body by name, shareholders, capital; search by city and NACE |
| `norway-company-registry` | Brønnøysundregistrene | Company profile, board and officers, bankruptcy flags |
| `finland-company-registry` | PRH open data | Company profile, business ID, trade-register status, financial statements where filed digitally |
| `france-company-lookup` | recherche-entreprises.api.gouv.fr | Companies by name, SIREN or director |
| `latvia-company-registry` | data.gov.lv | Companies, officers and beneficial owners |
| `lithuania-company-registry` | Registrų centras open data (data.gov.lt) | Companies by name or code |
| `romania-company-registry` | ANAF, ONRC open data (data.gov.ro) | Companies by CUI, VAT status, legal representatives |
| `brazil-cnpj` | Receita Federal open data, served by BrasilAPI and minhareceita.org | Companies by CNPJ with the partner list |
| `costa-rica-hacienda` | Ministerio de Hacienda | Taxpayer status and activities by cédula jurídica |
| `dominican-republic-rnc` | DGII taxpayer file | Companies by RNC or name |
| `hong-kong-companies` | Companies Registry open data (data.gov.hk) | Live local companies by name |
| `israel-companies-registry` | data.gov.il | Companies by name or number |
| `singapore-acra` | data.gov.sg | Entities by name or UEN |
| `thailand-dbd` | DBD OpenAPI | Companies by juristic ID |
| `sec-edgar-us` | SEC EDGAR | Filings and XBRL financials of US issuers |
| `vies-vat-validation` | EU VIES and EOS | EU VAT and EORI validation |
| `gleif-lei-lookup` | GLEIF | LEI, local registry ID, parent and child entities |
| `sanctions-screening` | OFAC, EU, UK and UN sanctions lists | Sanctions screening of a name or entity |
| `icij-offshore-leaks` | ICIJ Offshore Leaks Database | Offshore Leaks red-flag check (a lead, not proof) |
| `eu-transparency-register` | EU Transparency Register | Whether an organisation lobbies the EU |
| `eu-financial-transparency` | EU Financial Transparency System | EU grants and direct funding received |
| `eu-ted-procurement` | EU TED | EU tenders and contract awards |
| `us-federal-awards` | USAspending | US federal contracts and grants |
| `world-bank-contracts` | World Bank | World Bank-financed contract awards |

## How it works

The skills are instructions only. Claude contacts the source named in each skill from your session; nothing is routed through getregdata. Each skill also explains the limits of its source - for example that the Polish KRS extract masks board members' names, or that a VIES "invalid" can be a temporary member-state outage. Where a source does not carry something, the skill says so, so Claude reports the gap instead of guessing.

## Install

In Claude Code:

```
/plugin marketplace add Nolpak14/getregdata-plugins
/plugin install getregdata-registry-lookups@getregdata-plugins
```

## Publisher, sources and disclosures

- **Publisher.** getregdata (getregdata.com). The plugin is free and MIT-licensed.
- **No promotion.** The skills contain no advertising, sponsored content, affiliate links or product recommendations, the publisher's own products included.
- **No executable components.** The plugin has no hooks, scripts or MCP servers. It is a manifest, this README, a licence, an icon and 25 instruction files. The instruction files contain example curl commands and one short Python snippet, which Claude may run in your session.
- **What is sent, and where.** Requests go from your session to the source in the table above, or to another open-data host of the same body. They carry the name or identifier being looked up. Three skills send more because the source asks for it: `sec-edgar-us` sends a User-Agent with a contact name and e-mail that Claude asks you for (an SEC rule), `gleif-lei-lookup` sends a generic User-Agent, and `vies-vat-validation` sends your own VAT number if you want a consultation number as proof of the check. `sanctions-screening` downloads the EU list with the anonymous token that the EU publishes in its own download link. Nothing is sent to getregdata.
- **Sources that are not a government.** `brazil-cnpj` reads Receita Federal open data through two community services, BrasilAPI and minhareceita.org. `icij-offshore-leaks` reads the database of the International Consortium of Investigative Journalists. `gleif-lei-lookup` uses GLEIF's API, `world-bank-contracts` the World Bank's, and `sanctions-screening` includes the United Nations Security Council list.
- **What a skill adds to an answer.** Skills ask Claude to say which source it used and what that source does not cover. `finland-company-registry` asks for a credit to PRH, which the data licence requires. `icij-offshore-leaks` asks Claude to credit ICIJ and repeat ICIJ's own disclaimer that a match does not imply wrongdoing. Where another source's licence requires attribution, Claude may credit that source.
- **Where open data stops.** When a source lacks something, a skill may name the public body or service that holds it, so Claude can say where the data lives - for example ACRA BizFile (Singapore), ICRIS (Hong Kong), Registro Nacional (Costa Rica), ONRC RECOM (Romania), Registrų centras (Lithuania), the government GDX service (Thailand), INSEE and INPI (France), ISIR (Czechia), eKRS, KRZ and MSiG (Poland). These are services of public authorities, some of them charged for, and the skills do not use them. None belongs to getregdata, and getregdata is not affiliated with any of them.

Source: [github.com/Nolpak14/getregdata-plugins](https://github.com/Nolpak14/getregdata-plugins).

## License

MIT. The data comes from each source under its own terms of use; each skill names its source.
