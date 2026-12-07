# Claude Code Unplugged

## Project Design

### Mission

Make Claude Code plugin capabilities available as installable Agent Skills when they are not already published as upstream skills. Current coverage is incomplete; native runtime behavior remains with its host.

---

## Prime Directive

Preserve the intent of the upstream assets while combining them and neutralizing host-specific references. A skill is not the native plugin: it cannot assume that host hooks or other automatic behavior are installed.

Upstream remains the source of truth for native plugin behavior.

---

## Problem Statement

Today, many high-quality agent capabilities are trapped inside specific ecosystems:
* Claude Code plugins
* Claude Code commands
* Claude Code workflows
* Custom project scripts
* Agent-specific prompt structures

This creates:
* Platform lock-in
* Duplicate effort
* Fragmented communities
* Difficult sharing

The same workflow or skill often gets recreated repeatedly for different agent systems.

---

## Objectives

### Primary Objectives

#### 1. Extract
Identify valuable capabilities, processes, and tools from Claude Code ecosystems.

#### 2. Normalize
Convert platform-specific artifacts into portable markdown-based formats.

#### 3. Publish
Make the adaptations available through `npx skills add` to supported skill hosts; behavior varies by host and model.

---

## Architecture

```
                    ┌────────────────────────┐
                    │      Source Layer      │
                    │   (Original Assets)    │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │  Transformation Layer  │
                    │   (extract.js + pipeline modules)  │
                    └───────────┬────────────┘
                                │
                                ▼
                    ┌────────────────────────┐
                    │   Distribution Layer   │
                    │    (npx skills add)    │
                    └────────────────────────┘
```

### Source Layer
Original assets:
```text
plugins/
commands/
skills/
hooks/
agents/
scripts/
```

### Transformation Layer

The extraction pipeline is a thin orchestrator (`scripts/extract.js`) that delegates to stage modules:

```
extract.js (orchestrator, ~100 lines)
  ├── pipeline/merge-commands.js     — Merge commands + agents into unified skills
  ├── pipeline/code-modernization.js — Package modernization workflows and helpers
  ├── pipeline/output-styles.js      — Extract output style skills
  ├── pipeline/security-guidance.js  — Translate security guidance plugin
  └── pipeline/github-management.js  — Package GitHub management scripts as skill
```

Shared utilities:

```
lib/cli.js        — CLI argument parsing (--source, --target, --help)
lib/files.js      — Recursive filesystem copy with transform/mapDest callbacks
lib/gates.js      — Verification gate builder (6 variants, config-driven)
lib/context.js    — Shell script context extraction
lib/skill-md.js   — SKILL.md writer (composes neutralization + gates)
lib/platform.js   — Platform-neutrality pattern detection and replacement
lib/frontmatter.js— YAML frontmatter parsing and normalization
```

Each stage produces files in a flat `skills/` directory:

```text
skills/
  commit-commands/
  security-guidance/
  code-review/
  github-management/
```

Each target contains:
```text
SKILL.md
references/
scripts/
examples/
```

### Distribution Layer
Supported target:
* `npx skills add mhenke/claude-code-unplugged --skill <skill-name>`

---

## Repository Structure

```text
claude-code-unplugged/
│
├── LICENSE.md
├── README.md
├── PROJECT-DESIGN.md
├── AGENTS.md
├── package.json
├── skills.json                   # Auto-generated manifest (run generate-manifest.js)
│
├── scripts/
│   ├── extract.js                # Thin orchestrator — delegates to pipeline/ modules
│   ├── validate.js               # Validate all skills (frontmatter, naming, neutrality)
│   ├── generate-manifest.js      # Regenerate skills.json from skill directories
│   │
│   ├── lib/                      # Shared extraction utilities
│   │   ├── cli.js                # CLI argument parsing
│   │   ├── context.js            # Shell script context extraction
│   │   ├── files.js              # Recursive copy with transform/mapDest
│   │   ├── frontmatter.js        # YAML frontmatter parsing
│   │   ├── gates.js              # Verification gate builder (6 variants)
│   │   ├── platform.js           # Platform-neutrality pattern detection
│   │   └── skill-md.js           # SKILL.md writer
│   │
│   ├── pipeline/                 # Extraction pipeline stage modules
│   │   ├── merge-commands.js     # Stage 1: Merge commands + agents
│   │   ├── code-modernization.js # Stage 2: Modernization workflows
│   │   ├── output-styles.js      # Stage 3: Output styles
│   │   ├── security-guidance.js  # Stage 4: Security guidance
│   │   └── github-management.js  # Stage 5: GitHub management
│   │
│   └── test/                     # Test suite
│       ├── validate.test.js
│       ├── generate-manifest.test.js
│       ├── extract.test.js       # Integration tests only
│       └── lib/                  # Per-module unit tests
│           ├── cli.test.js
│           ├── context.test.js
│           ├── files.test.js
│           ├── frontmatter.test.js
│           ├── gates.test.js
│           └── platform.test.js
│
├── openspec/                     # Spec-driven change workflow
│   ├── config.yaml
│   ├── specs/                    # Finalized specs
│   └── changes/                  # In-progress change proposals
│
└── skills/                       # 18 synthesized skill directories
    ├── commit-commands/
    │   └── SKILL.md
    ├── code-review/
    │   └── SKILL.md
    ├── security-guidance/
    │   ├── SKILL.md
    │   └── scripts/
    ├── github-management/
    │   ├── SKILL.md
    │   └── scripts/
    └── ... (14 more)
```

---

## Skill Requirements

Every skill must:
* Be platform-neutral (no hardcoded `/command` execution assumptions).
* Avoid CLI-specific assumptions.
* Avoid model-specific assumptions.
* Use a single `SKILL.md` for metadata and core instructions.
* Keep `SKILL.md` frontmatter limited to `name` and `description`; store version and source provenance in `skills.json`.
* Put detailed guides, rules, and reference files in a `references/` directory.
* Put utility scripts (Python/Bash/Node) in a `scripts/` directory.
* Be understandable by humans.

---

## Prompt Verification Gates

Some skills include a `<verification_gate>` checklist asking the agent to check conditions before acting. These are prompt instructions, not deterministic enforcement or a replacement for host-registered hooks.

The gate variants are built by `scripts/lib/gates.js` — a config-driven module that maps skill names to their gate templates. Adding a new variant is a single Map entry:

| Skill | Gate Checks |
|---|---|
| `security-guidance` | secrets, input_sanitization, paths |
| `code-review` | conventions, correctness |
| `commit-commands` | conventions, correctness |
| `feature-dev` | current_phase, criteria_met |
| `hookify` | cognitive scan instructions |
| `ralph-wiggum` | self-enforced loop instructions |


---

## Non-Goals

The project does not aim to:
* Recreate Claude Code.
* Support multiple runtime compilation outputs.
* Maintain backward-compatible plugin directories for Claude Code installations.
* Claim that a skill install recreates native plugin behavior or automatically registers hooks.

---

## Success Metrics

### Adoption
* Skill installations via `npx skills add`.
* Repository stars and forks.
* Community contributions of new normalized skills.
