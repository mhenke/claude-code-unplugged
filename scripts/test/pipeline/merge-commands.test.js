const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { mergeCommandsAndAgents } = require('../../pipeline/merge-commands');

function makePlugin(source, name) {
  const plugin = path.join(source, 'plugins', name);
  fs.mkdirSync(plugin, { recursive: true });
  return plugin;
}

function addAgent(plugin, file, { name, description, tools }) {
  fs.mkdirSync(path.join(plugin, 'agents'), { recursive: true });
  let frontmatter = `---\nname: ${name}\ndescription: ${description}\n`;
  if (tools) frontmatter += `tools: ${tools}\n`;
  frontmatter += '---\n';
  fs.writeFileSync(
    path.join(plugin, 'agents', file),
    `${frontmatter}\nPersona body for ${name}.\n`
  );
}

function addUpstreamSkill(plugin, dir, name) {
  const skillDir = path.join(plugin, 'skills', dir);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), `---\nname: ${name}\ndescription: Upstream ${name}\n---\n`);
}

function readSkill(target, name) {
  return fs.readFileSync(path.join(target, name, 'SKILL.md'), 'utf8');
}

it('distinguishes native hooks and names separately installed upstream skills', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');
    for (const name of ['hookify', 'ralph-wiggum']) {
      const plugin = path.join(source, 'plugins', name);
      fs.mkdirSync(path.join(plugin, 'hooks'), { recursive: true });
      fs.writeFileSync(path.join(plugin, 'README.md'), 'The native plugin runs hooks automatically.');
      fs.writeFileSync(path.join(plugin, 'hooks', 'hooks.json'), '{}');
    }
    const upstreamSkill = path.join(source, 'plugins', 'hookify', 'skills', 'writing-rules');
    fs.mkdirSync(upstreamSkill, { recursive: true });
    fs.writeFileSync(path.join(upstreamSkill, 'SKILL.md'), '---\nname: writing-hookify-rules\ndescription: Write hook rules\n---\n');

    mergeCommandsAndAgents(source, target);

    for (const name of ['hookify', 'ralph-wiggum']) {
      const skill = fs.readFileSync(path.join(target, name, 'SKILL.md'), 'utf8');
      assert.match(skill, /Installing this skill does not register the upstream plugin's hooks/);
      assert.match(skill, /Upstream plugin overview \(reference\)/);
      assert.ok(skill.indexOf('does not register') < skill.indexOf('runs hooks automatically'));
    }
    const hookify = fs.readFileSync(path.join(target, 'hookify', 'SKILL.md'), 'utf8');
    assert.match(hookify, /`writing-hookify-rules` \(source directory `writing-rules`\)/);
    assert.match(hookify, /not bundled here/);
    assert.match(hookify, /does not register upstream plugin slash commands/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('warns that installing a skill does not register or restrict its subagents', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');
    const plugin = makePlugin(source, 'code-simplifier');
    addAgent(plugin, 'code-simplifier.md', {
      name: 'code-simplifier',
      description: 'Simplifies code without changing behavior',
      tools: 'Read, Edit',
    });
    const commandPlugin = makePlugin(source, 'mcp-tunnels');
    fs.mkdirSync(path.join(commandPlugin, 'commands'), { recursive: true });
    fs.writeFileSync(
      path.join(commandPlugin, 'commands', 'create-tunnel.md'),
      '---\ndescription: Create a tunnel\n---\n\nRun the quickstart.\n'
    );

    mergeCommandsAndAgents(source, target);

    const agentSkill = readSkill(target, 'code-simplifier');
    assert.match(agentSkill, /## Specialized Subagent Personas/);
    assert.match(agentSkill, /### Persona: `code-simplifier`/);
    assert.match(agentSkill, /Persona body for code-simplifier\./);
    assert.match(agentSkill, /Installing this skill does not register the upstream plugin's subagents/);
    assert.match(agentSkill, /does not enforce the tool restrictions/);
    assert.match(agentSkill, /may require host-specific setup/);
    assert.ok(
      agentSkill.indexOf('does not register') < agentSkill.indexOf('Persona body for code-simplifier'),
      'the agent notice must precede the persona content'
    );

    const commandSkill = readSkill(target, 'mcp-tunnels');
    assert.match(commandSkill, /### Command: `\/create-tunnel`/);
    assert.match(commandSkill, /Run the quickstart\./);
    assert.doesNotMatch(commandSkill, /subagents/);
    assert.match(commandSkill, /does not register upstream plugin slash commands/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('lists upstream skills for new plugins without copying them', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');

    const mdPlugin = makePlugin(source, 'claude-md-management');
    fs.writeFileSync(path.join(mdPlugin, 'README.md'), 'Manage CLAUDE.md files.');
    fs.mkdirSync(path.join(mdPlugin, 'commands'), { recursive: true });
    fs.writeFileSync(
      path.join(mdPlugin, 'commands', 'revise-claude-md.md'),
      '---\ndescription: Update CLAUDE.md\n---\n\nCapture session learnings.\n'
    );
    addUpstreamSkill(mdPlugin, 'claude-md-improver', 'claude-md-improver');

    const championPlugin = makePlugin(source, 'champion-kit');
    addAgent(championPlugin, 'repo-scout.md', {
      name: 'repo-scout',
      description: 'Read-only evidence gatherer',
      tools: 'Read, Grep, Glob',
    });
    for (const name of ['climb', 'maturity']) addUpstreamSkill(championPlugin, name, name);

    const mathPlugin = makePlugin(source, 'math-proof');
    addAgent(mathPlugin, 'math-proof-judge.md', { name: 'math-proof-judge', description: 'Judge' });
    addAgent(mathPlugin, 'math-proof-worker.md', { name: 'math-proof-worker', description: 'Worker' });
    addAgent(mathPlugin, 'math-proof-worker-deep.md', { name: 'math-proof-worker-deep', description: 'Deep worker' });
    for (const name of ['siege', 'solo']) addUpstreamSkill(mathPlugin, name, name);

    mergeCommandsAndAgents(source, target);

    const md = readSkill(target, 'claude-md-management');
    assert.match(md, /## Related upstream skills/);
    assert.match(md, /- `claude-md-improver`/);
    assert.match(md, /### Command: `\/revise-claude-md`/);
    assert.ok(!fs.existsSync(path.join(target, 'claude-md-management', 'skills')), 'upstream skills must not be copied');
    assert.doesNotMatch(md, /subagents/);

    const champion = readSkill(target, 'champion-kit');
    assert.match(champion, /- `climb`/);
    assert.match(champion, /- `maturity`/);
    assert.match(champion, /### Persona: `repo-scout`/);
    assert.match(champion, /does not register the upstream plugin's subagents/);
    assert.ok(champion.includes('[instructions](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/champion-kit/skills/climb/SKILL.md)'));
    assert.ok(!fs.existsSync(path.join(target, 'champion-kit', 'skills')));

    const math = readSkill(target, 'math-proof');
    assert.match(math, /- `siege`/);
    assert.match(math, /- `solo`/);
    for (const persona of ['math-proof-judge', 'math-proof-worker', 'math-proof-worker-deep']) {
      assert.match(math, new RegExp(`### Persona: \\\`${persona}\\\``));
    }
    assert.ok(!fs.existsSync(path.join(target, 'math-proof', 'skills')));
    assert.ok(!fs.existsSync(path.join(target, 'siege')));
    assert.ok(!fs.existsSync(path.join(target, 'solo')));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('links math-proof upstream skills and docs instead of copying its operational README', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');

    const mathPlugin = makePlugin(source, 'math-proof');
    fs.writeFileSync(path.join(mathPlugin, 'README.md'), [
      '# math-proof',
      '',
      'Do this yourself:',
      '',
      '```',
      'claude --model claude-opus-5-5 --effort high',
      'claude -p "/math-proof:siege problem.md" --dangerously-skip-permissions',
      '```',
      '',
      'Add an "env" block to `.claude/settings.json`, with a four-hour stall timeout.',
      '![How a siege run unfolds](assets/how-a-run-unfolds.png)',
      '',
    ].join('\n'));
    addAgent(mathPlugin, 'math-proof-judge.md', { name: 'math-proof-judge', description: 'Judge' });
    addUpstreamSkill(mathPlugin, 'solo', 'solo');
    addUpstreamSkill(mathPlugin, 'siege', 'siege');

    const mdPlugin = makePlugin(source, 'claude-md-management');
    fs.writeFileSync(path.join(mdPlugin, 'README.md'), [
      '# CLAUDE.md Management',
      '',
      '<img src="claude-md-improver-example.png" alt="Improver" width="600">',
    ].join('\n'));

    mergeCommandsAndAgents(source, target);

    const math = readSkill(target, 'math-proof');
    const blob = 'https://github.com/anthropics/claude-plugins-official/blob/main/plugins/math-proof';
    assert.match(math, /## Upstream plugin overview \(reference\)/);
    assert.ok(math.includes(`[plugins/math-proof/README.md](${blob}/README.md)`));
    assert.match(math, /source-host installation and environment setup, output limits, and cost and security guidance/);
    assert.ok(math.includes(`- \`solo\` — [instructions](${blob}/skills/solo/SKILL.md)`));
    assert.ok(math.includes(`- \`siege\` — [instructions](${blob}/skills/siege/SKILL.md)`));

    // The README's operational examples must not appear as portable commands.
    assert.ok(!math.includes('claude --model'));
    assert.ok(!math.includes('--dangerously-skip-permissions'));
    assert.ok(!math.includes('assistant --model'));
    assert.ok(!math.includes('.agent/settings.json'));
    assert.ok(!math.includes('claude-opus'));
    assert.match(math, /### Persona: `math-proof-judge`/);

    assert.ok(!fs.existsSync(path.join(target, 'math-proof', 'skills')));
    assert.ok(!fs.existsSync(path.join(target, 'solo')));
    assert.ok(!fs.existsSync(path.join(target, 'siege')));

    // Relative assets in a reproduced overview still resolve to the upstream source.
    const md = readSkill(target, 'claude-md-management');
    const raw = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/claude-md-management';
    assert.ok(md.includes(`<img src="${raw}/claude-md-improver-example.png" alt="Improver" width="600">`));

    const ralphPlugin = makePlugin(source, 'ralph-wiggum');
    fs.writeFileSync(path.join(ralphPlugin, 'README.md'), 'See [scripts](scripts/).');
    mergeCommandsAndAgents(source, target);
    assert.ok(readSkill(target, 'ralph-wiggum').includes(
      '[scripts](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/ralph-loop/scripts/)'
    ));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('rewrites relative README links and images and leaves absolute links alone', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');

    const plugin = makePlugin(source, 'champion-kit');
    fs.mkdirSync(path.join(plugin, 'docs'));
    fs.writeFileSync(path.join(plugin, 'docs', 'guide.md'), '# guide\n');
    fs.writeFileSync(path.join(plugin, 'screenshot.png'), 'png');
    fs.writeFileSync(path.join(plugin, 'README.md'), [
      '# champion-kit',
      '',
      '![shot](screenshot.png)',
      '',
      'Read [the guide](docs/guide.md), [the docs folder](docs/).',
      'Keep [absolute](https://example.com/docs) and [anchors](#install).',
      '',
      '```md',
      '[fence](not-rewritten.md)',
      '```',
      '',
    ].join('\n'));

    mergeCommandsAndAgents(source, target);

    const skill = readSkill(target, 'champion-kit');
    const raw = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/champion-kit';
    const repo = 'https://github.com/anthropics/claude-plugins-official';
    assert.ok(skill.includes(`![shot](${raw}/screenshot.png)`));
    assert.ok(skill.includes(`[the guide](${repo}/blob/main/plugins/champion-kit/docs/guide.md)`));
    assert.ok(skill.includes(`[the docs folder](${repo}/tree/main/plugins/champion-kit/docs/)`));
    assert.match(skill, /\[absolute\]\(https:\/\/example\.com\/docs\)/);
    assert.match(skill, /\[anchors\]\(#install\)/);
    assert.match(skill, /\[fence\]\(not-rewritten\.md\)/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('keeps bundled hook commands executable with the configured skill root', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');
    const plugin = makePlugin(source, 'ralph-wiggum');
    fs.mkdirSync(path.join(plugin, 'hooks'), { recursive: true });
    fs.writeFileSync(path.join(plugin, 'hooks', 'hooks.json'), JSON.stringify({
      hooks: { Stop: [{ hooks: [{ command: 'bash "${CLAUDE_PLUGIN_ROOT}/hooks/stop-hook.sh"' }] }] },
    }));
    fs.writeFileSync(path.join(plugin, 'hooks', 'stop-hook.sh'), 'printf "hook ran"\n');

    mergeCommandsAndAgents(source, target);

    const skillDir = path.join(target, 'ralph-wiggum');
    const config = JSON.parse(fs.readFileSync(path.join(skillDir, 'scripts', 'hook-config.json'), 'utf8'));
    const command = config.hooks.Stop[0].hooks[0].command;
    const output = execFileSync('sh', ['-c', command], {
      env: { ...process.env, PLUGIN_ROOT: skillDir },
      encoding: 'utf8',
    });
    assert.strictEqual(output, 'hook ran');
    assert.match(readSkill(target, 'ralph-wiggum'), /Set it to the absolute skill directory/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('keeps the hook warning when an agent-bearing plugin also ships hooks', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-commands-test-'));
  try {
    const source = path.join(root, 'source');
    const target = path.join(root, 'skills');
    const plugin = makePlugin(source, 'hookify');
    fs.mkdirSync(path.join(plugin, 'hooks'), { recursive: true });
    fs.writeFileSync(path.join(plugin, 'README.md'), 'The native plugin runs hooks automatically.');
    fs.writeFileSync(path.join(plugin, 'hooks', 'hooks.json'), '{}');
    addAgent(plugin, 'rule-reviewer.md', { name: 'rule-reviewer', description: 'Reviews hook rules' });

    mergeCommandsAndAgents(source, target);

    const skill = readSkill(target, 'hookify');
    assert.match(skill, /does not register the upstream plugin's hooks/);
    assert.match(skill, /does not register the upstream plugin's subagents/);
    assert.equal(skill.match(/^## Using this skill$/gm).length, 1);
    assert.ok(skill.indexOf('does not register the upstream plugin\'s hooks') < skill.indexOf('subagents'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
