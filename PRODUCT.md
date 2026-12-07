# Product — claude-code-unplugged

## Product

Installable agent skills adapted from Claude Code plugins. The goal is to
cover plugin capabilities not already published as upstream skills. Today,
12 skills are synthesized from commands, agents, hook scripts, and
documentation and packaged as standard `SKILL.md` directories. Distributed
via `npx skills add`. The extraction tools have zero npm dependencies.

This is not the official plugin distribution, not a drop-in replacement for
it, and not a complete mirror. Skills the official repository already ships
directly are intentionally excluded: install those upstream. Native Claude
Code features — slash commands, subagents, and hooks that actually fire —
require the official plugin; a skill install does not register hooks.
`github-management` is the exception in kind: it is packaged from scripts in
Anthropic's `claude-code` repository, not from an official plugin.

**Target audience:** Developers using AI coding assistants (Cursor, Copilot,
Gemini CLI, VS Code, Codex, and similar) who want Claude Code's workflows and
review prompts as skills. Secondary audience: Claude Code users who want
command, agent, and hook guidance as loadable skill text, and plugin authors
who want worked examples of structured agent instructions. Users who only want
the official skills unchanged should use
`npx skills add anthropics/claude-plugins-official`; users who want native
plugin behavior should install the official plugin from the marketplace.

## Register

**Product.** The adaptation and its extraction/validation pipeline are
the primary surface. The landing page (GitHub Pages) is secondary — it serves
the product, not the other way around. The existing DESIGN.md is a source
artifact (Anthropic/Claude.com's visual system), not this project's own design
system.

## Design Principles

1. **Coverage without duplication** — Adapt plugin capabilities that are not
   already available as standalone upstream skills. Expand coverage without
   claiming that skill instructions reproduce host-specific behavior.
2. **Familiarity** — The tool should disappear into the task. Follow
   established conventions for CLIs, Markdown, YAML frontmatter, and
   npm-style distribution. Users should not need to learn a new mental model.
3. **Honest adaptation** — Platform-neutrality edits change wording
   (`Claude Code` → `coding assistant`, `.claude/` → `.agent/`) and merge
   plugin assets into skill bodies. That is a translation, not an equivalent
   runtime: host behavior and model behavior are not guaranteed to match
   upstream.
4. **Automation stays with the plugin** — Copying a hook config or hook
   script into a skill does not register it with a host. Hook-dependent
   features (security-guidance reviews, ralph-wiggum's loop, hookify rules)
   must be documented as guidance plus optional manual runs, never as
   automatic protection.
5. **Simplicity** — Zero npm dependencies. Pure Node.js (CommonJS), vanilla
   JS, Markdown. Every addition must earn its complexity. The distribution
   channel is the GitHub repo itself — no build step, no registry.
6. **Discoverability** — Skills are easy to find, understand, and install.
   `skills.json` is the catalog; frontmatter (name + description) is the
   label. The README maps what this repository carries, what it deliberately
   does not, and where to get the rest.
7. **Verifiability** — Every skill passes deterministic validation. Tests
   enforce platform-neutrality, frontmatter correctness, and structural
   integrity. Verification gates inject quality checklists into high-severity
   skills.
8. **Provenance** — Every skill carries its origin (source repo, commit,
   version) so users know where it came from and can trace it back. Version
   and source metadata live in `skills.json`, not frontmatter.

## Scope Boundaries

- **Included:** twelve adapted skills — feature-dev, code-review,
  commit-commands, pr-review-toolkit, explanatory-output-style,
  learning-output-style, ralph-wiggum, security-guidance, github-management,
  plugin-dev, hookify, agent-sdk-dev.
- **Excluded by design:** skills already available directly from
  `anthropics/claude-plugins-official` — agent-development, command-development,
  frontend-design, hook-development, mcp-integration, plugin-settings,
  plugin-structure, skill-development, and writing-rules (upstream name:
  writing-hookify-rules).
- **Partial by design:** `plugin-dev` is an overview whose component guidance
  lives in the upstream component skills, and `hookify` points at the upstream
  rule-authoring skill. Users who want the full toolkit install those from the
  official repository; they are not bundled here and are not auto-installed.
- **Separate utility:** `github-management` is packaged from scripts in
  Anthropic's `claude-code` repository, not from an official plugin.
- **Out of scope:** claiming cross-harness equivalence, auto-installing hooks,
  removing previously installed copies, or providing native Claude Code
  commands and agents without the official plugin.

## Visual Identity Constraints

No visual identity — this is a CLI tool composed of Markdown files and
JavaScript scripts. The only visual surface is the landing page
(`docs/index.html`), which follows neutral, developer-friendly design.

- No brand colors, logos, or iconography defined. The project does not have
  (and does not need) a visual brand.
- If the landing page is redesigned, it should follow product register
  conventions: restrained, utility-focused, developer-audience appropriate.
- Existing DESIGN.md is a preserved source artifact — not a design system to
  follow or extend.
- The project is unaffiliated with Anthropic; copy must not imply endorsement
  or official status.
