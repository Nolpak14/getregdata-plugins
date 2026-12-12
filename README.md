# getregdata Claude plugins

Claude plugins for official business-registry data, packaged for the Claude plugin directory and for Claude Code's `/plugin` command.

| Plugin | What it does | Needs |
|---|---|---|
| [`getregdata-registry-lookups`](https://github.com/Nolpak14/registry-lookups) | Free company lookups from official public registers and other open public sources - Poland (KRS, VAT white list), Czechia (ARES), Norway, Finland, France, the Baltics, Latin America and Asia, plus EU VAT validation, LEI resolution, sanctions screening and public-procurement awards | Nothing - no key, no account |

Install in Claude Code:

```
/plugin marketplace add Nolpak14/getregdata-plugins
/plugin install getregdata-registry-lookups@getregdata-plugins
```

## Where the skills live

The skills are written and maintained in [Nolpak14/getregdata](https://github.com/Nolpak14/getregdata), and packaged here for the Claude plugin directory. This repo only packages them: `scripts/sync.mjs` copies the listed skills into each plugin repo (registry-lookups: [Nolpak14/registry-lookups](https://github.com/Nolpak14/registry-lookups), checked out next to this repo) in their directory build (`scripts/transform.mjs` and `scripts/plugin-edits.mjs` leave out everything that is not about the open source itself, and the sync fails when such wording remains), and `node scripts/sync.mjs --check` fails when a copy has drifted from the source. Edit skills there, not here.

## License

MIT
