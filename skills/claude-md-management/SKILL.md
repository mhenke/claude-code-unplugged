---
name: claude-md-management
description: "Maintain and improve CLAUDE.md files with session learnings"
---

# CLAUDE.md Management

## Using this skill

Installing this skill does not register upstream plugin slash commands. Any command descriptions or plugin-specific invocation syntax below is reference material, not a promise that those commands exist here.

## Related upstream skills

These skills are available separately from [the official upstream repository](https://github.com/anthropics/claude-plugins-official) and are not bundled here. Install the ones you need using their upstream names:

- `claude-md-improver` — [instructions](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/claude-md-management/skills/claude-md-improver/SKILL.md)

## Overview

# CLAUDE.md Management Plugin

Tools to maintain and improve CLAUDE.md files - audit quality, capture session learnings, and keep project memory current.

## What It Does

Two complementary tools for different purposes:

| | claude-md-improver (skill) | /revise-claude-md (command) |
|---|---|---|
| **Purpose** | Keep CLAUDE.md aligned with codebase | Capture session learnings |
| **Triggered by** | Codebase changes | End of session |
| **Use when** | Periodic maintenance | Session revealed missing context |

## Usage

### Skill: claude-md-improver

Audits CLAUDE.md files against current codebase state:

```
"audit my CLAUDE.md files"
"check if my CLAUDE.md is up to date"
```

<img src="https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/claude-md-management/claude-md-improver-example.png" alt="CLAUDE.md improver showing quality scores and recommended updates" width="600">

### Command: /revise-claude-md

Captures learnings from the current session:

```
/revise-claude-md
```

<img src="https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/claude-md-management/revise-claude-md-example.png" alt="Revise command capturing session learnings into CLAUDE.md" width="600">

## Author

Isabella He (isabella@anthropic.com)

## Commands / Workflows

### Command: `/revise-claude-md`
*Description*: Update CLAUDE.md with learnings from this session

Review this session for learnings about working with coding assistant in this codebase. Update CLAUDE.md with context that would help future Claude sessions be more effective.

## Step 1: Reflect

What context was missing that would have helped Claude work more effectively?
- Bash commands that were used or discovered
- Code style patterns followed
- Testing approaches that worked
- Environment/configuration quirks
- Warnings or gotchas encountered

## Step 2: Find CLAUDE.md Files

```bash
find . -name "CLAUDE.md" -o -name ".agent.local.md" 2>/dev/null | head -20
```

Decide where each addition belongs:
- `CLAUDE.md` - Team-shared (checked into git)
- `.agent.local.md` - Personal/local only (gitignored)

## Step 3: Draft Additions

**Keep it concise** - one line per concept. CLAUDE.md is part of the prompt, so brevity matters.

Format: `<command or pattern>` - `<brief description>`

Avoid:
- Verbose explanations
- Obvious information
- One-off fixes unlikely to recur

## Step 4: Show Proposed Changes

For each addition:

```
### Update: ./CLAUDE.md

**Why:** [one-line reason]

\`\`\`diff
+ [the addition - keep it brief]
\`\`\`
```

## Step 5: Apply with Approval

Ask if the user wants to apply the changes. Only edit files they approve.

---
