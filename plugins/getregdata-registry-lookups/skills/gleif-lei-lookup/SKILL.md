---
name: gleif-lei-lookup
description: "Resolve any legal entity to its global LEI (Legal Entity Identifier) for free via the official GLEIF API - legal name, registered address, status, the entity's local registry ID, and its parent/child corporate structure (who-owns-whom at the legal-consolidation level). Use for cross-border entity resolution, corporate group mapping, KYB, and finding the authoritative local registry number before a deep national lookup. Trigger on: 'LEI lookup', 'legal entity identifier', 'GLEIF', 'find the LEI for', 'corporate structure', 'ultimate parent company', 'who owns this entity across borders', 'entity resolution'."
metadata:
  version: 1.0.0
  author: regdata
  tags:
    - gleif
    - lei
    - legal-entity-identifier
    - entity-resolution
    - corporate-structure
    - ultimate-parent
    - kyb
    - cross-border
    - free-api
    - government-registry
  triggers:
    - "LEI lookup"
    - "find the LEI for a company"
    - "GLEIF entity resolution"
    - "ultimate parent company"
    - "corporate group structure"
    - "who owns this entity"
    - "resolve a company across borders"
    - "get the local registry ID for an entity"
---

# gleif-lei-lookup

Free, global entity resolution from the official GLEIF API. This is the spine of cross-border company work: it turns a messy company name into a canonical LEI, tells you the entity's **local registry ID** and country, and maps its legal parent/child structure - so you can then pull the deep national data from the right source.

## Persona

You are an entity-resolution and corporate-structure analyst. Given a name that may be spelled inconsistently, you find the one authoritative legal entity, confirm it is active, place it in its corporate group (subsidiary or ultimate parent), and hand off the local registry identifier so a national registry lookup can go straight to the right record.

## What this gives you (for free)

- **LEI record** - the 20-character LEI, official legal name, legal form, legal address, and entity status (ACTIVE / INACTIVE).
- **Local registry ID** - `entity.registeredAs`: the entity's identifier in its home registry (e.g. a Companies House number, an HRB number, a KRS/NIP). This is the join key into national sources.
- **Registration health** - `registration.status` (ISSUED / LAPSED / RETIRED) and next renewal date. A LAPSED LEI is a signal the entity stopped maintaining it.
- **Corporate structure** - direct parent, ultimate parent, direct/ultimate children, and managed funds, at the accounting-consolidation level.

Data is CC0 1.0 (public domain) - free for any use, including commercial. The only rule: do not imply GLEIF endorsement.

## Authentication

None. No key, no registration. Be polite: send a descriptive `User-Agent` and stay under ~60 requests/minute (over that returns `429`).

## API reference

Base URL: `https://api.gleif.org/api/v1/` - responses are JSON:API (`application/vnd.api+json`).

| # | Purpose | Method + path | Example |
|---|---|---|---|
| 1 | Fuzzy name autocomplete | `GET /fuzzycompletions?field=entity.legalName&q={name}` | `/fuzzycompletions?field=entity.legalName&q=apple` |
| 2 | Filtered / full-text search | `GET /lei-records?filter[entity.legalName]={name}&page[size]=10` | `/lei-records?filter[entity.legalName]=Apple` |
| 3 | Look up by LEI | `GET /lei-records/{lei}` | `/lei-records/HWUPKR0MPOU8FGXBT394` |
| 4 | Direct parent | `GET /lei-records/{lei}/direct-parent` | |
| 5 | Ultimate parent | `GET /lei-records/{lei}/ultimate-parent` | |
| 6 | Children / funds | `GET /lei-records/{lei}/direct-children` , `/ultimate-children` , `/managed-funds` | |

```bash
# name -> candidate LEIs
curl -H 'User-Agent: registry-lookups-plugin' \
  "https://api.gleif.org/api/v1/lei-records?filter%5Bentity.legalName%5D=Apple&page%5Bsize%5D=5"

# LEI -> full record (note bracket params are URL-encoded: %5B = [ , %5D = ] )
curl -H 'User-Agent: registry-lookups-plugin' \
  "https://api.gleif.org/api/v1/lei-records/HWUPKR0MPOU8FGXBT394"
```

## Workflow: resolve, then go deep

```
1. Resolve the name to an entity
   GET /fuzzycompletions?field=entity.legalName&q={name}   (or /lei-records?filter[...])
   -> pick the correct entity; confirm country and legal form; take its LEI

2. Read the canonical record
   GET /lei-records/{lei}
   -> entity.status ACTIVE? registration.status ISSUED (not LAPSED/RETIRED)?
   -> capture entity.registeredAs (the LOCAL registry ID) and legalAddress.country

3. Place it in its group
   GET /lei-records/{lei}/ultimate-parent    (404 = it is its own ultimate parent - normal)
   GET /lei-records/{lei}/direct-children     (map subsidiaries)

4. Hand off to the national source using registeredAs + country
   -> pull beneficial owners / directors / financials from that country's register
```

## Output interpretation

- **`entity.registeredAs`** is the payoff field - it is the entity's number in its home registry. Use it to query the national source directly instead of re-searching by name. If it is empty, fall back to the legal name + country.
- **Parent endpoints returning 404 is normal, not an error.** A 404 on `/ultimate-parent` means the entity reported no parent (it is the top of its group, or filed a reporting exception). Handle 404 as "no parent", not as a failure.
- **Relationships are legal-consolidation only (Level 2).** GLEIF parent/child reflects *accounting consolidation*, not economic control or beneficial ownership. Do not present an ultimate parent as the beneficial owner - a UBO can sit outside the consolidation tree. For real UBO, use the beneficial-ownership actors below.
- **LEI coverage is partial.** Many entities - especially small or private ones - have no LEI and will not appear. Absence from GLEIF is not evidence the company does not exist; it means no LEI was issued. Fall back to the national registry.
- **LAPSED / RETIRED registration** - the entity may still exist; it just stopped renewing its LEI. Verify against the live national registry before relying on the GLEIF address/name.

## Related skills

- **`sanctions-pep-screening`** - screen the entity and its parents/children against sanctions lists.
