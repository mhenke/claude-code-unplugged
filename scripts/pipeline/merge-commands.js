/**
 * Pipeline: Merge Commands and Agents
 * Merges plugin commands/ and agents/ directories into unified skill SKILL.md files,
 * replacing platform-specific syntax with neutral equivalents.
 */

const fs = require('fs');
const path = require('path');
const { parseSkillFrontmatter } = require('../lib/frontmatter');
const { cleanAndNeutralize, renamePath } = require('../lib/platform');
const { writeSkillMd } = require('../lib/skill-md');
const { copyRecursiveSync } = require('../lib/files');

const UPSTREAM_REPO_URL = 'https://github.com/anthropics/claude-plugins-official';
const UPSTREAM_RAW_URL = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main';
const UPSTREAM_SOURCE_DIRS = { 'ralph-wiggum': 'ralph-loop' };
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif']);

/**
 * Rewrite relative links and image sources in an upstream README to absolute
 * official upstream repository URLs, so the overview keeps pointing at the
 * source assets and documents that are not bundled with the skill.
 *
 * @param {string} markdown    README content
 * @param {string} pluginName  Plugin name in the local (mapped) source tree
 * @param {string} localPluginDir  Local plugin directory, used to tell files from directories
 */
function absolutizeReadmeReferences(markdown, pluginName, localPluginDir) {
  const sourceRepoPath = `plugins/${UPSTREAM_SOURCE_DIRS[pluginName] || pluginName}`;

  const toUrl = (reference) => {
    if (!reference || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(reference) || reference.startsWith('#')) return reference;
    const [target, ...rest] = reference.split(/(?=[#?])/);
    const suffix = rest.join('');
    if (!target) return reference;
    const resolved = path.posix.normalize(path.posix.join(sourceRepoPath, target));
    if (IMAGE_EXTENSIONS.has(path.posix.extname(target).toLowerCase())) {
      return `${UPSTREAM_RAW_URL}/${resolved}${suffix}`;
    }
    // A file gets a blob URL, a directory (or unknown target) gets a tree URL.
    const localPath = localPluginDir && path.join(localPluginDir, target);
    const isFile = localPath && fs.existsSync(localPath) && fs.statSync(localPath).isFile();
    return `${UPSTREAM_REPO_URL}/${isFile ? 'blob' : 'tree'}/main/${resolved}${suffix}`;
  };

  const rewriteOutsideFences = (text) => text
    .split(/(^```[\s\S]*?^```$)/m)
    .map((chunk, index) => (index % 2 === 1 ? chunk : chunk
      .replace(/(<img\b[^>]*?\bsrc=")([^"]+)(")/g, (_, pre, url, post) => `${pre}${toUrl(url)}${post}`)
      .replace(/(\]\()([^)\s]+)(\s+"[^"]*")?(\))/g, (_, open, url, title = '', close) => `${open}${toUrl(url)}${title}${close}`)))
    .join('');

  return rewriteOutsideFences(markdown);
}

const mergedSkillsConfig = [
  { plugin: 'commit-commands', skill: 'commit-commands', title: 'Commit Workflows', defaultDesc: 'Git commit and repository workflows' },
  { plugin: 'code-review', skill: 'code-review', title: 'Code Reviewer', defaultDesc: 'Automated PR and code reviewer guidelines' },
  { plugin: 'feature-dev', skill: 'feature-dev', title: 'Feature Development', defaultDesc: 'Guided feature development workflow' },
  { plugin: 'pr-review-toolkit', skill: 'pr-review-toolkit', title: 'PR Review Toolkit', defaultDesc: 'Comprehensive code review toolkit' },
  { plugin: 'agent-sdk-dev', skill: 'agent-sdk-dev', title: 'Agent SDK Development', defaultDesc: 'Help developers build Agent SDK applications' },
  { plugin: 'plugin-dev', skill: 'plugin-dev', title: 'Plugin Development Helpers', defaultDesc: 'Development assistance for creating CLI plugins' },
  { plugin: 'hookify', skill: 'hookify', title: 'Hookify Extensions', defaultDesc: 'Extensible user-configured prompt hooks' },
  { plugin: 'ralph-wiggum', skill: 'ralph-wiggum', title: 'Ralph Feedback Loop', defaultDesc: 'Iterative feedback loop commands' },
  { plugin: 'code-simplifier', skill: 'code-simplifier', title: 'Code Simplifier', defaultDesc: 'Code simplification persona focused on clarity, consistency, and maintainability' },
  { plugin: 'mcp-tunnels', skill: 'mcp-tunnels', title: 'MCP Tunnels', defaultDesc: 'Connect Claude to a private MCP server through an Anthropic MCP tunnel' },
  { plugin: 'claude-md-management', skill: 'claude-md-management', title: 'CLAUDE.md Management', defaultDesc: 'Maintain and improve CLAUDE.md files with session learnings' },
  { plugin: 'champion-kit', skill: 'champion-kit', title: 'Champion Kit', defaultDesc: 'Champion workflows for hackathons, office hours, adoption steps, and maturity reports' },
  { plugin: 'math-proof', skill: 'math-proof', title: 'Math Proof', defaultDesc: 'Structured multi-agent workflow for hard mathematics problems', readmeStyle: 'reference' },
];

/**
 * Merge commands and agents from plugins into unified skills.
 *
 * @param {string} sourcePath    Path to the source repository root
 * @param {string} skillsDestDir Path to the destination skills directory
 */
function mergeCommandsAndAgents(sourcePath, skillsDestDir) {
  const pluginsDir = path.join(sourcePath, 'plugins');
  for (const config of mergedSkillsConfig) {
    const pluginPath = path.join(pluginsDir, config.plugin);
    if (!fs.existsSync(pluginPath)) {
      console.log(`Skipping missing plugin: ${config.plugin}`);
      continue;
    }

    console.log(`Merging commands and agents for skill: ${config.skill}`);
    const destSkillDir = path.join(skillsDestDir, config.skill);
    fs.mkdirSync(destSkillDir, { recursive: true });

    let body = `# ${config.title}\n\n`;
    const hasHooks = fs.existsSync(path.join(pluginPath, 'hooks'));
    const agentsPath = path.join(pluginPath, 'agents');
    const hasAgents = fs.existsSync(agentsPath) && fs.statSync(agentsPath).isDirectory();
    const notices = [];
    if (hasHooks) {
      notices.push(`Installing this skill does not register the upstream plugin's hooks. Automatic tool or session actions described below require a compatible host and separate hook setup; do not assume they run when the skill is installed. The upstream plugin overview is reference material, not a guarantee of host behavior.`);
      if (config.plugin === 'hookify' || config.plugin === 'ralph-wiggum') {
        notices.push('The bundled hook configuration uses `$PLUGIN_ROOT` for this skill directory. Set it to the absolute skill directory and adapt and register the configuration with a compatible host; copying the file alone does not activate it.');
      }
    }
    if (hasAgents) {
      notices.push(`> **Installing this skill does not register the upstream plugin's subagents.** It also does not enforce the tool restrictions those agent definitions declare. The personas below are reference instructions: apply them yourself in the current session or add them to your host's own agent configuration. Plugin-specific agent names and launch instructions mentioned in the material below may require host-specific setup before they exist.`);
    }
    notices.push(`Installing this skill does not register upstream plugin slash commands. Any command descriptions or plugin-specific invocation syntax below is reference material, not a promise that those commands exist here.`);
    body += `## Using this skill\n\n${notices.join('\n\n')}\n\n`;

    const upstreamSkillsDir = path.join(pluginPath, 'skills');
    if (fs.existsSync(upstreamSkillsDir)) {
      const sourceRepoPath = `plugins/${UPSTREAM_SOURCE_DIRS[config.plugin] || config.plugin}`;
      const upstreamSkills = [];
      for (const entry of fs.readdirSync(upstreamSkillsDir).sort()) {
        const skillFile = path.join(upstreamSkillsDir, entry, 'SKILL.md');
        if (!fs.existsSync(skillFile)) continue;
        const name = parseSkillFrontmatter(fs.readFileSync(skillFile, 'utf8')).name || entry;
        const label = name === entry ? `- \`${name}\`` : `- \`${name}\` (source directory \`${entry}\`)`;
        upstreamSkills.push(`${label} — [instructions](${UPSTREAM_REPO_URL}/blob/main/${sourceRepoPath}/skills/${entry}/SKILL.md)`);
      }
      if (upstreamSkills.length) {
        body += `## Related upstream skills\n\nThese skills are available separately from [the official upstream repository](https://github.com/anthropics/claude-plugins-official) and are not bundled here. Install the ones you need using their upstream names:\n\n${upstreamSkills.join('\n')}\n\n`;
      }
    }

    // Try reading README.md of the plugin
    const readmePath = path.join(pluginPath, 'README.md');
    if (fs.existsSync(readmePath)) {
      const readme = fs.readFileSync(readmePath, 'utf8');
      if (config.readmeStyle === 'reference') {
        // Its README is operational guidance for the upstream plugin's own
        // skills, so embed only a pointer: hosting setup, costs and security
        // notes stay with the source instead of being neutralized into fiction.
        const upstreamRepoPath = `plugins/${UPSTREAM_SOURCE_DIRS[config.plugin] || config.plugin}`;
        body += `## Upstream plugin overview (reference)\n\nThe upstream README is the authoritative guide and is not reproduced here, because it is written for the plugin's own invocation and skills. It covers source-host installation and environment setup, output limits, and cost and security guidance. Read it at [${upstreamRepoPath}/README.md](${UPSTREAM_REPO_URL}/blob/main/${upstreamRepoPath}/README.md).\n\n`;
      } else {
        body += `## ${hasHooks ? 'Upstream plugin overview (reference)' : 'Overview'}\n\n${absolutizeReadmeReferences(readme.trim(), config.plugin, pluginPath)}\n\n`;
      }
    } else {
      body += `${config.defaultDesc}.\n\n`;
    }

    // Try merging commands
    const commandsPath = path.join(pluginPath, 'commands');
    if (fs.existsSync(commandsPath) && fs.statSync(commandsPath).isDirectory()) {
      body += `## Commands / Workflows\n\n`;
      const files = fs.readdirSync(commandsPath).filter(f => f.endsWith('.md'));
      for (const file of files) {
        const fileContent = fs.readFileSync(path.join(commandsPath, file), 'utf8');
        const parsed = parseSkillFrontmatter(fileContent);
        let commandBody = parsed.body;
        const name = path.basename(file, '.md');
        const desc = parsed.description || 'No description provided.';

        body += `### Command: \`/${name}\`\n`;
        body += `*Description*: ${desc}\n\n`;
        body += `${commandBody.trim()}\n\n---\n\n`;
      }
    }

    // Try merging agents
    if (hasAgents) {
      body += `## Specialized Subagent Personas\n\n`;
      const files = fs.readdirSync(agentsPath).filter(f => f.endsWith('.md'));
      for (const file of files) {
        const fileContent = fs.readFileSync(path.join(agentsPath, file), 'utf8');
        const parsed = parseSkillFrontmatter(fileContent);
        let agentBody = parsed.body;
        const name = parsed.name || path.basename(file, '.md');
        const desc = parsed.description || 'Specialized development subagent.';

        body += `### Persona: \`${name}\`\n`;
        body += `*Description*: ${desc}\n\n`;
        body += `${agentBody.trim()}\n\n---\n\n`;
      }
    }

    // Write merged file
    writeSkillMd(destSkillDir, config.skill, config.defaultDesc, body);

    // If ralph-wiggum, copy its scripts folder and hooks folder as helper scripts
    if (config.plugin === 'ralph-wiggum') {
      const scriptSrc = path.join(pluginPath, 'scripts');
      if (fs.existsSync(scriptSrc)) {
        copyRecursiveSync(scriptSrc, path.join(destSkillDir, 'scripts'), {
          mapDest: (destPath) => renamePath(destPath),
          transform: (content) => cleanAndNeutralize(content, { skillName: config.skill }),
        });
      }
      const hooksSrc = path.join(pluginPath, 'hooks');
      if (fs.existsSync(hooksSrc)) {
        copyRecursiveSync(hooksSrc, path.join(destSkillDir, 'scripts'), {
          mapDest: (destPath) => renamePath(destPath),
          transform: (content) => cleanAndNeutralize(content, { skillName: config.skill }),
        });
      }
    }

    // If hookify, copy hooks/, core/, and examples/ as helper scripts/examples
    if (config.plugin === 'hookify') {
      const hooksSrc = path.join(pluginPath, 'hooks');
      if (fs.existsSync(hooksSrc)) {
        copyRecursiveSync(hooksSrc, path.join(destSkillDir, 'scripts'), {
          mapDest: (destPath) => renamePath(destPath),
          transform: (content) => cleanAndNeutralize(content, { skillName: config.skill }),
        });
      }
      const coreSrc = path.join(pluginPath, 'core');
      if (fs.existsSync(coreSrc)) {
        copyRecursiveSync(coreSrc, path.join(destSkillDir, 'scripts', 'core'), {
          mapDest: (destPath) => renamePath(destPath),
          transform: (content) => cleanAndNeutralize(content, { skillName: config.skill }),
        });
      }
      const examplesSrc = path.join(pluginPath, 'examples');
      if (fs.existsSync(examplesSrc)) {
        copyRecursiveSync(examplesSrc, path.join(destSkillDir, 'examples'), {
          mapDest: (destPath) => renamePath(destPath),
          transform: (content) => cleanAndNeutralize(content, { skillName: config.skill }),
        });
      }
    }
  }
}

module.exports = { mergeCommandsAndAgents };
