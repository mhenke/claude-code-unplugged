# AGENTS.md

## Project

A collection of portable agent skills extracted from Anthropic's Claude plugin ecosystem, packaged as standard `SKILL.md` files. Distributable via `npx skills add`. Zero npm dependencies — pure Node.js (CommonJS), vanilla JS, Markdown.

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
- **skills-lock.json** tracks SHA-256 hashes of all tracked files per skill. Run `npm run check-lock` to verify the skills tree matches the lockfile. This is part of the default CI workflow.
- **skills.json** provenance (sourceCommit, sourceRepository) is read from `skills-lock.json`, which is written by `extract.js`. Do not edit `skills.json` provenance manually.
- Extract.js accepts `--commit auto` to auto-detect the source commit SHA from the upstream git repository.
- **Two upstream sources.** Plugin content (commands, agents, skills, hooks) comes from `anthropics/claude-plugins-official`. `anthropics/claude-code` no longer contains plugins; the CI workflow stages its `scripts/` directory only for the `github-management` skill. `provenance.sourceCommit` always means the plugin source; `provenance.scriptsCommit` is the scripts source SHA, and the sync workflow's freshness check compares both.

## End-to-end update workflow

```bash
# 1. Clone the two upstreams (see sync-plugins.json for the pinned URLs)
git clone --depth 1 https://github.com/anthropics/claude-plugins-official.git /tmp/upstream-plugins
git clone --depth 1 https://github.com/anthropics/claude-code.git /tmp/upstream-scripts

# 2. Stage only allowlisted plugins into the extraction layout (<source>/plugins)
mkdir -p /tmp/stage/plugins
for p in $(jq -r '.plugins[]' sync-plugins.json); do
  cp -r "/tmp/upstream-plugins/plugins/$p" /tmp/stage/plugins/
done
mv /tmp/stage/plugins/ralph-loop /tmp/stage/plugins/ralph-wiggum   # skill name in merge-commands.js
cp -r /tmp/upstream-scripts/scripts /tmp/stage/scripts

# 3. Re-extract into a clean output directory and review the resulting changes
OUT=$(mktemp -d)
node scripts/extract.js --source /tmp/stage --target "$OUT" \
  --commit "$(git -C /tmp/upstream-plugins rev-parse HEAD)" \
  --repository https://github.com/anthropics/claude-plugins-official.git \
  --scripts-commit "$(git -C /tmp/upstream-scripts rev-parse HEAD)"
diff -ru skills/ "$OUT/skills/" || true
# After reviewing the deletions, replace the generated tree and lockfile.
rsync -a --delete "$OUT/skills/" skills/
cp "$OUT/skills-lock.json" skills-lock.json

# 4. Regenerate manifest (reads provenance from skills-lock.json)
node scripts/generate-manifest.js

# 5. Validate everything
npm test
node scripts/validate.js
node scripts/check-lock-staleness.js

# 6. Commit with upstream SHA in message
git add .
git commit -m "sync: update from upstream (SHA)"
```

## Skill format

Each skill is a directory under `skills/` with a `SKILL.md` file. YAML frontmatter limited to `name`, `description`, and `platformExempt`:

```yaml
---
name: skill-slug        # must match directory name; lowercase, dashes only
description: ...         # required
platformExempt: true     # optional; exempts skill from model-tier neutrality checks
---
```

Optional subdirectories: `scripts/`, `references/`, `examples/`. Version and source provenance live in `skills.json`, not frontmatter.

## Content rules

- **Platform-neutral skill instructions**: no "Claude Code", `hooks.json`, `${CLAUDE_PLUGIN_ROOT}`, `.claude/` paths, or `/command` syntax in `SKILL.md` — enforced by `scripts/lib/platform.js`. The GitHub management utility retains its original executable scripts and repository-specific text so their behavior is not silently changed.
- **Model-tier neutral**: no provider-specific model tier names (haiku, sonnet, opus) except in exempt skills — enforced by `scripts/lib/platform.js`
- Skills are ported source artifacts, not agent instructions for this repo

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

Prime directive: do not alter behavior of extracted source plugins. Only platform-neutrality transformations are permitted.
