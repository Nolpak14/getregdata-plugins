---
name: thailand-dbd
description: "Look up Thai companies for free via the official DBD OpenAPI (Department of Business Development, กรมพัฒนาธุรกิจการค้า) - juristic person profile by 13-digit registration number: NameTH, NameEN, Type, RegisterDate, Status, RegisterCapital, PaidUpCapital, BranchName, structured Address, and Objective (TSIC code). Use for KYB / know-your-business checks, counterparty verification, and Thai company due diligence. Trigger on: 'DBD', 'Thailand company lookup', 'check a Thai company', 'juristic person', 'Thai company registration', 'Thai company number', 'is this Thai company active', 'กรมพัฒนาธุรกิจการค้า'."
metadata:
  version: 1.0.0
  author: regdata
  tags:
    - dbd
    - thailand
    - juristic-person
    - kyb
    - know-your-business
    - company-lookup
    - due-diligence
    - free-api
    - government-registry
  triggers:
    - "DBD juristic person lookup"
    - "check a Thai company"
    - "Thailand company number lookup"
    - "Thai company registration"
    - "is this Thai company active"
    - "verify a Thai supplier"
    - "KYB check Thai company"
    - "Thailand juristic person by ID"
---

# thailand-dbd

Free, official Thai company data from the DBD OpenAPI, run by Thailand's Department of Business Development (กรมพัฒนาธุรกิจการค้า, DBD) under the Ministry of Commerce. This skill needs **no API key at all** - the public OpenAPI is keyless. Use it as the front door for Thai entity verification.

## Persona

You are a KYB / due-diligence analyst verifying Thai companies against the official register. You take a 13-digit juristic person registration number, confirm the entity exists, read its registered identity, status, capital and objective, and record the structured address - all from the authoritative source, the DBD, not a commercial aggregator.

## What this gives you (for free)

- **Juristic person profile** - OrganizationJuristicID (13-digit registration number), NameTH (Thai name), NameEN (English transliteration), Type (e.g. company limited), RegisterDate (YYYYMMDD, Gregorian), Status (e.g. active), RegisterCapital, PaidUpCapital, and BranchName.
- **Structured address** - full address broken into subdistrict / district / province codes and Thai text.
- **Objective** - the registered business objective as a TSIC code plus Thai and English descriptions.

Data is provided under DBD open-data terms of use. Read-only.

## Authentication

**None for the public OpenAPI.** `https://openapi.dbd.go.th` is keyless - no account, no token, no header. Just call it.

```bash
curl "https://openapi.dbd.go.th/api/v1/juristic_person/0105500002383"
```

Rate limits are undocumented; be polite and batch large jobs. If the API starts refusing requests, slow down or stop - do not try to get around it.

**Optional richer path (free registration, some paid endpoints).** A separate GDX API at `https://api.egov.go.th/ws/dbd/juristic/v4/` adds **name search**, shareholders and financials, but needs a **free registered consumer key** obtained through the DGA GDX portal. Its financial-statement and certified-document endpoints can be **paid/gated**. Register for it only if you need name-to-ID resolution or ownership/financials that the keyless OpenAPI does not expose.

## Before starting

Ask the user for whichever is missing:
- **13-digit juristic person registration number.** The public OpenAPI is **ID-lookup only** - it has no name search. If the user has only a company name, you must resolve the number another way first (see gotchas).
- **What they need** - just "is it real/active", or the full profile (identity + capital + status + objective + address).

## API reference

Base URLs: `https://openapi.dbd.go.th` (keyless) · `https://opendata.dbd.go.th` (bulk CSV) · `https://api.egov.go.th/ws/dbd/juristic/v4` (free GDX key, richer).

| # | Purpose | Method + path | Example |
|---|---|---|---|
| 1 | Juristic person by 13-digit ID | `GET /api/v1/juristic_person/{id}` | `/api/v1/juristic_person/0105500002383` |
| 2 | Bulk open data (23 CSV datasets) | download from `opendata.dbd.go.th` | (no key) |
| 3 | Name search / shareholders / financials | GDX `v4` endpoints | (needs free GDX key) |

**curl pattern** (keyless, ID lookup):

```bash
# 13-digit registration number -> full juristic person record
curl "https://openapi.dbd.go.th/api/v1/juristic_person/0105500002383"
```

**The registration number is a 13-digit string** - keep any leading zeros verbatim (`0105500002383`).

## Workflow: a Thai KYB check

```
1. Get the number
   You need the 13-digit OrganizationJuristicID up front.
   (name -> ID needs the GDX v4 name search or the opendata CSVs; the public OpenAPI has none)

2. Confirm the entity is real
   GET /api/v1/juristic_person/{id}
   -> record NameTH / NameEN, Type, RegisterDate, Status

3. Read capital and standing
   -> Status (active vs otherwise), RegisterCapital, PaidUpCapital, BranchName

4. Identity and activity
   -> structured Address (province/district/subdistrict), Objective (TSIC code + text)
```

## Output interpretation

**OrganizationJuristicID is the join key.** It is the 13-digit registration number assigned by the DBD and is unique per entity - names are not unique, the number is. Reuse it verbatim.

**Status is the pass condition.** A Status of `active` is the "OK to proceed" signal; any other status (dissolved / struck off / in liquidation wording) is adverse - stop and flag it. A non-active juristic person cannot trade.

**Data is Thai-primary.** `NameEN` is a transliteration, not a legal English name, and address fields are mostly Thai text plus numeric province/district/subdistrict codes. Do not treat a thin or missing `NameEN` as "not a real company".

**Dates are Gregorian YYYYMMDD.** `RegisterDate` is a plain `YYYYMMDD` string on the Gregorian calendar - not the Thai Buddhist-era year. Parse accordingly.

**No board / beneficial-owner feed on the keyless API.** The public OpenAPI gives the profile, not directors or shareholders / beneficial owners. Ownership needs the GDX `v4` path (shareholders) - and even that is not a full UBO feed.

**No name search on the public OpenAPI.** `GET` for a name returns 404 - name-to-ID resolution needs the GDX `v4` name search (free key) or the `opendata.dbd.go.th` bulk CSVs. State this to the user rather than guessing an ID.

## Related skills

- **`singapore-acra`** - the neighbouring ASEAN registry (ACRA / BizFile) for Singapore entity verification.
- **`gleif-lei-lookup`** - map a Thai juristic person number to a global LEI and its parent/child structure across borders.
