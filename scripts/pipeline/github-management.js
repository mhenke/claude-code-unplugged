/**
 * Pipeline: GitHub Management Skill
 * Packages repository scripts (GitHub issue/PR lifecycle automation)
 * into a portable skill.
 */

const fs = require('fs');
const path = require('path');
const { writeSkillMd } = require('../lib/skill-md');
const { copyRecursiveSync } = require('../lib/files');

/**
 * Process GitHub management scripts into a skill.
 *
 * @param {string} sourcePath    Path to the source repository root
 * @param {string} skillsDestDir Path to the destination skills directory
 */
function processGitHubManagement(sourcePath, skillsDestDir) {
  const sourceScriptsDir = path.join(sourcePath, 'scripts');
  if (!fs.existsSync(sourceScriptsDir) || !fs.statSync(sourceScriptsDir).isDirectory()) {
    console.log('Skipping missing scripts directory for github-management.');
    return;
  }

  const destMgmtDir = path.join(skillsDestDir, 'github-management');
  const destMgmtScripts = path.join(destMgmtDir, 'scripts');
  fs.mkdirSync(destMgmtScripts, { recursive: true });

  const scriptFiles = fs.readdirSync(sourceScriptsDir);
  let listContent = '';
  for (const file of scriptFiles) {
    copyRecursiveSync(path.join(sourceScriptsDir, file), path.join(destMgmtScripts, file));
    listContent += `- \`${file}\`: Copied from repository scripts.\n`;
  }
  console.log(`Copied ${scriptFiles.length} GitHub script utilities.`);

  const mgmtBody = `# GitHub Management

This skill contains scripts for automating GitHub issue lifecycles, comments, labels, duplicate detection, and general repository sweep tasks.

These scripts were written for Anthropic's repository. Some target \`anthropics/claude-code\` directly, require a GitHub Actions event, or post comments. Read the script, verify its repository target and permissions, and get the user's approval before running it.

## Available Scripts

The following scripts are located in the \`scripts/\` directory:
${listContent}

## Execution Guidelines
From the workspace root, set \`SKILL_DIR\` to the installed github-management skill directory. Run a script only after checking its requirements and target:
- For TypeScript files: \`npx tsx "$SKILL_DIR/scripts/<script-name>.ts"\`
- For Shell files: \`bash "$SKILL_DIR/scripts/<script-name>.sh"\`
`;

  writeSkillMd(destMgmtDir, 'github-management', 'Issue and pull request lifecycle automation scripts', mgmtBody);
}

module.exports = { processGitHubManagement };
