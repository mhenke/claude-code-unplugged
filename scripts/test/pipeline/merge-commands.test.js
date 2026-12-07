const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { mergeCommandsAndAgents } = require('../../pipeline/merge-commands');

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
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
