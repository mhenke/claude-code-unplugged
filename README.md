# Claude Code Unplugged

Claude Code plugin capabilities packaged as installable agent skills. The
goal is to cover plugin functionality that is not already published as an
upstream skill. The collection currently contains 12 adaptations assembled
from commands, agents, hook scripts, and documentation, with helper files
where the source carried them.

This is not a drop-in replacement for the official plugins, and not a mirror
of them. Skills that the official repository already ships directly are
deliberately **not** duplicated here: install those from upstream. Native
Claude Code users who want native commands, agents, and hook execution should
install the official plugin; a `SKILL.md` install does not register hooks.

Landing page: https://mhenke.github.io/claude-code-unplugged/

## Who it's for

* Users of Cursor, Copilot, Gemini CLI, VS Code, Codex, and similar harnesses
  who want Claude Code's workflows and review prompts as `SKILL.md` skills.
* Claude Code users who want command, agent, and hook *guidance* available as
  a skill the model can load. The guidance is there; automatic hook execution
  is not.
* Skill and plugin authors who want worked examples of structured agent
  instructions.

If you only want the official skills unchanged, install upstream:
```bash
npx skills add anthropics/claude-plugins-official
```
If you want native Claude Code behavior (slash commands, subagents, hooks
that actually fire), install the official plugin from the marketplace:
```
/plugin install security-guidance@claude-plugins-official
```
See the [official plugin repository](https://github.com/anthropics/claude-plugins-official)
for the current plugin list and instructions.

## Installation

Add the collection to your workspace:
```bash
npx skills add mhenke/claude-code-unplugged
```

This installs each skill's `SKILL.md` directory plus any helper files it
carries. It does not install a Claude Code plugin and does not register hooks
with your assistant.

This collection and the official skills are complementary and can sit side by
side in one workspace: this repository covers adapted workflows, while
upstream covers the direct skills and the native plugin behavior. If both
sources provide a skill with the same name, keep one and remove the other so
the host is not choosing between duplicates.

---

## What's inside

### Workflows
*   [feature-dev](skills/feature-dev/SKILL.md): A 7-phase feature development workflow.
*   [code-review](skills/code-review/SKILL.md): Multi-persona PR and code review guidance.
*   [commit-commands](skills/commit-commands/SKILL.md): Git commit and repository lifecycle workflows.
*   [pr-review-toolkit](skills/pr-review-toolkit/SKILL.md): Review prompts for catching silent failures and other defects.

### Output styles and loops
*   [explanatory-output-style](skills/explanatory-output-style/SKILL.md): An educational output style that adds inline insights.
*   [learning-output-style](skills/learning-output-style/SKILL.md): A collaborative output style focused on learning.
*   [ralph-wiggum](skills/ralph-wiggum/SKILL.md): An iterative feedback loop. The upstream plugin drives it with a Stop hook; this skill carries the loop instructions and helper scripts, not a registered hook.

### Security
*   [security-guidance](skills/security-guidance/SKILL.md): Security review guidance and helper scripts adapted from the security-guidance plugin. The upstream plugin's pattern warnings, Stop-hook diff review, and commit reviewer depend on hooks that only run when the host loads the plugin. Installing this `SKILL.md` does not register those hooks, so do not expect automatic protection; use it as a review prompt or run its scripts yourself. It expects Python 3.8+ for those scripts.

### Plugin development
*   [plugin-dev](skills/plugin-dev/SKILL.md): An overview toolkit for building plugins. Upstream splits this material into separate component skills (`hook-development`, `mcp-integration`, `plugin-structure`, and others); those are **not** bundled here — install them from the official upstream skills (see [below](#not-included-install-these-upstream)).
*   [hookify](skills/hookify/SKILL.md): Guidance and scripts for creating custom prompt hooks, including a Python hook engine. The companion rule-writing skill is upstream-only as `writing-hookify-rules`. Its hook configuration is bundled as a file; no install method here registers it with a host.

### A separate utility
*   [github-management](skills/github-management/SKILL.md): GitHub issue and PR lifecycle scripts. This is **not** from an official plugin — it is packaged from scripts in Anthropic's `claude-code` repository, so it has no upstream plugin install to match. It expects `gh` plus Node/`tsx`.

### SDK development
*   [agent-sdk-dev](skills/agent-sdk-dev/SKILL.md): Agent SDK application guidelines.

---

## Not included: install these upstream

The official repository already ships the following skills, so this project
does not duplicate them:

`agent-development`, `command-development`, `frontend-design`,
`hook-development`, `mcp-integration`, `plugin-settings`, `plugin-structure`,
`skill-development`, and `writing-hookify-rules`.

Install them directly from upstream:
```bash
npx skills add anthropics/claude-plugins-official
```

One naming difference: the official repository's hookify rule-writing skill
is `writing-hookify-rules`, while older references and earlier versions of
this project called it `writing-rules`. That is the same upstream guidance
under its current name.

Two of the 12 skills point at material that lives upstream, so read the
dependency before assuming one install covers everything:

* `plugin-dev` is an overview. Its component guidance — `hook-development`,
  `mcp-integration`, `plugin-structure`, `plugin-settings`,
  `agent-development`, `command-development`, and `skill-development` — is
  upstream-only. Install the official skills alongside it for the full toolkit.
* `hookify` covers the plugin and hook engine. The rule-authoring companion is
  upstream-only as `writing-hookify-rules`.

Earlier versions of this repository bundled the nine skills above as local
direct copies. This repository no longer ships them. Installing from upstream
does not remove copies that are already installed in a workspace: check for
and delete stale local copies yourself, and reinstall from upstream.

## What installs, and what does not

**What you get.** Each skill is a directory with a `SKILL.md` containing YAML
frontmatter and instructions, plus references and scripts where the upstream
source carried them. Most of the twelve skills are instructions only; four
currently bundle helper files, including shell, Python, and TypeScript scripts.

**What you do not get.** Copying a hook config or hook script into a skill
directory does not make your assistant run it. Hosts execute hooks only when
their own plugin/hook system loads them. In particular:

* `hookify` and `ralph-wiggum` ship hook configuration inside their skills,
  but no install method here registers it with a host.
* `security-guidance` ships guidance and helper scripts, but not the plugin's
  hook registration. Its automatic pattern warnings, diff review, and commit
  review do not run from the skill alone.
* Native Claude Code slash commands, agents, and hooks come from installing
  the official plugin, not from these skills.

**Equivalence.** Platform-neutral wording is a deliberate edit: Claude
Code-specific references are replaced with tool-agnostic equivalents (for
example `Claude Code` becomes `coding assistant`, `.claude/` becomes
`.agent/`), and plugin assets are merged into skill bodies. Behavior depends
on the host and the model, and is not guaranteed to match upstream.

**Requirements.** The instructions are plain English, but some bundled helpers
need a runtime: `security-guidance` and `hookify` expect Python 3.8+;
`github-management` expects `gh` and Node/`tsx`; `ralph-wiggum` needs a POSIX
shell for its scripts. Check each skill's own text before relying on its
scripts.

## Verify what loaded

Installing a skill does not mean the host picked it up, and installing a
plugin does not mean its hooks fired. Ask explicitly:

* "List the skills available in this workspace and quote the frontmatter
  description of `security-guidance`."
* "Use the `code-review` skill to review the current diff. Name the files you
  read and the persona you applied."
* "Show the files under `skills/security-guidance/` and tell me whether any
  hook configuration from it is active in this host. If not, do not claim its
  automatic reviews ran."
* "Which of these skills carry executable helper scripts, and what runtimes do
  they need?"

---

## Updating

To update all skills, run:
```bash
npx skills update
```

Check your host's installed skills after updating; updates do not remove old
copies that were installed from a different source.

---

## Philosophy

* We aim to adapt plugin-only capabilities into installable skills without
  duplicating upstream skills or promising native-plugin equivalence.
* We keep native automation with the official plugin. A markdown install can
  carry guidance, not host hook registration.
* We keep the pipeline reproducible and reviewable: extraction and validation
  are scripted, and provenance is recorded per source commit.
* We state the limits instead of hiding them: not every skill is plain
  markdown, not every host behaves the same, and not every upstream feature
  survives the translation.

## Contributing

Skills are generated from upstream sources, never edited by hand. See
[AGENTS.md](AGENTS.md) for the clean extraction, manifest, and lockfile
workflow. The extracted plugins are listed in `sync-plugins.json`.

---

*Disclaimer: This repository is a community-driven project. It is not
affiliated with, endorsed by, or maintained by Anthropic. Claude Code and the
official plugins belong to Anthropic.*
