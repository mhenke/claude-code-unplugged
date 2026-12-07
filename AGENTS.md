# AGENTS.md

## Project

Community-maintained skills adapting Anthropic plugin capabilities that are not already installable as upstream skills. Native plugin hooks, agents, and integrations are not registered by installing a skill.

## Commands

```bash
npm test                              # CLI integration tests: validate, generate-manifest, extract
npm run test:all                      # lib and pipeline stage tests
npm run validate                      # validate all skills (exits 0 on success, 1 on failure)
npm run check-lock                    # check skills-lock.json staleness
npm run extract -- --source <path> --target <path> --commit auto --repository <url>   # run 5-stage extraction pipeline
npm run generate-manifest             # regenerate skills.json from skill directories
```

Env vars: `SKILLS_DIR` (override skills path, default `./skills`), `SKILL_VERSION` (default `0.1.0`).

## Architecture

- **`scripts/lib/`** — 11 shared modules: `cli.js`, `context.js`, `discover-skills.js`, `files.js`, `frontmatter.js`, `gates.js`, `lockfile.js`, `pipeline-registry.js`, `platform.js`, `skill-md.js`, `validate-skill.js`
- **`scripts/pipeline/`** — 5 sequential extraction stages: `merge-commands` → `code-modernization` → `output-styles` → `security-guidance` → `github-management`
- **`scripts/test/`** — Tests per lib module + integration tests for validate/manifest/extract
- **`sync-plugins.json`** — upstream source URLs and first-party plugin classifications: `plugins` are extracted, `upstreamSkills` are installed upstream, and `nativeIntegrations` require host support. Sync PRs report new unclassified first-party plugins.

## Invariants

- **Never edit files under `skills/` directly.** All skill content is produced by `scripts/extract.js`. Manual edits will be overwritten on next extraction and caught by `npm run check-lock`.
- Install directly available source skills from `anthropics/claude-plugins-official`; do not republish them here.
- **skills-lock.json** tracks SHA-256 hashes of all tracked files per skill. Run `npm run check-lock` to verify the skills tree matches the lockfile. This is part of the default CI workflow.
- **skills.json** provenance (sourceCommit, sourceRepository) is read from `skills-lock.json`, which is written by `extract.js`. Do not edit `skills.json` provenance manually.
- Extract.js accepts `--commit auto` to auto-detect the source commit SHA from the upstream git repository.
- **Two upstream sources.** Plugin content (commands, agents, skills, hooks) comes from `anthropics/claude-plugins-official`. `anthropics/claude-code` no longer contains plugins; the CI workflow stages its `scripts/` directory only for the `github-management` skill. `provenance.sourceCommit` always means the plugin source; `provenance.scriptsCommit` is the scripts source SHA, and the sync workflow's freshness check compares both.

## Updating from upstream

For the staging layout and extraction flags, follow `.github/workflows/sync-upstream.yml` (the staging, extraction, and validation steps):

1. Clone the plugin and scripts repositories named in `sync-plugins.json`. Stage the allowlisted plugins and the scripts source; map `ralph-loop` to `ralph-wiggum`.
2. Extract to an empty temporary output directory with both source commit SHAs. Review removed skills before replacing `skills/` and `skills-lock.json`.
3. Run `node scripts/generate-manifest.js`, then `npm test`, `npm run test:all`, `npm run validate`, and `npm run check-lock`.
4. For generated skill changes, also run `npx skills add <repo>` in an empty temporary workspace. The local validator does not fully parse YAML.

## Skill format

Each skill is a directory under `skills/` with a `SKILL.md` file. YAML frontmatter limited to `name`, `description`, and `platformExempt`:

```yaml
---
name: skill-slug        # must match directory name; lowercase, dashes only
description: ...         # required
platformExempt: true     # optional; exempts skill from model-tier neutrality checks
---
```

Optional subdirectories: `scripts/`, `references/`, `examples/`, `assets/`, `workflows/`. Version and source provenance live in `skills.json`, not frontmatter.

## Content rules

- **Platform-neutral skill instructions**: `scripts/lib/platform.js` enforces host-neutral wording in `SKILL.md`. Preserve executable helper behavior; disclose host-specific requirements instead of inventing portable commands.
- **Model-tier neutral**: no provider-specific model tier names except in exempt skills; validation uses `scripts/lib/platform.js`.
- Skills are ported source artifacts, not agent instructions for this repo.

## Platform exemptions

Skills that inherently discuss specific model versions (e.g., migration guides) can opt out of model-tier neutralization:
- Add `platformExempt: true` to the skill's YAML frontmatter
- Also register in `MODEL_TIER_EXEMPT_SKILLS` in `scripts/lib/platform.js` (required for pipeline stages that process partial content)
- Both mechanisms are checked at validation time

## Verification gates

Skills with pre-execution verification gates are defined in `scripts/lib/gates.js`. Current gated skills:
- `security-guidance` — secrets, input sanitization, path traversal
- `commit-commands` — conventions, correctness
- `code-review` — conventions, correctness
- `feature-dev` — phase verification
- `hookify` — Hookify rule scanning
- `ralph-wiggum` — Ralph feedback loop

## Development workflow (openspec)

Proposals and specs live under `openspec/`:
- `openspec/changes/<name>/proposal.md` — what and why
- `openspec/changes/<name>/design.md` — technical design
- `openspec/changes/<name>/tasks.md` — implementation tasks
- `openspec/specs/` — finalized specs

Preserve source-plugin intent and executable behavior; document native features that a skill install cannot provide.
