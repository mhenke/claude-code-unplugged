---
name: github-management
description: "Issue and pull request lifecycle automation scripts"
---

# GitHub Management

This skill contains scripts for automating GitHub issue lifecycles, comments, labels, duplicate detection, and general repository sweep tasks.

These scripts were written for Anthropic's repository. Some target `anthropics/claude-code` directly, require a GitHub Actions event, or post comments. Read the script, verify its repository target and permissions, and get the user's approval before running it.

## Available Scripts

The following scripts are located in the `scripts/` directory:
- `auto-close-duplicates.ts`: Copied from repository scripts.
- `backfill-duplicate-comments.ts`: Copied from repository scripts.
- `comment-on-duplicates.sh`: Copied from repository scripts.
- `edit-issue-labels.sh`: Copied from repository scripts.
- `gh.sh`: Copied from repository scripts.
- `issue-lifecycle.ts`: Copied from repository scripts.
- `lifecycle-comment.ts`: Copied from repository scripts.
- `sweep.ts`: Copied from repository scripts.


## Execution Guidelines
From the workspace root, set `SKILL_DIR` to the installed github-management skill directory. Run a script only after checking its requirements and target:
- For TypeScript files: `npx tsx "$SKILL_DIR/scripts/<script-name>.ts"`
- For Shell files: `bash "$SKILL_DIR/scripts/<script-name>.sh"`
