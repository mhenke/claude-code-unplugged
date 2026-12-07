const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { processSecurityGuidance } = require('../../pipeline/security-guidance');

describe('security-guidance.js processSecurityGuidance', () => {
  let tmpDir;
  let skillsDestDir;

  before(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'security-guidance-test-'));
    skillsDestDir = path.join(tmpDir, 'skills');
    fs.mkdirSync(skillsDestDir, { recursive: true });

    const pluginDir = path.join(tmpDir, 'plugins', 'security-guidance');
    fs.mkdirSync(path.join(pluginDir, 'hooks'), { recursive: true });
    fs.mkdirSync(path.join(pluginDir, '.claude-plugin'), { recursive: true });
    fs.writeFileSync(
      path.join(pluginDir, 'README.md'),
      '# security-guidance\n\nMarketplace ships enabled by default. Hooks fire automatically on every edit.\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(pluginDir, '.claude-plugin', 'plugin.json'),
      '{"name":"security-guidance"}',
      'utf8'
    );
    fs.writeFileSync(path.join(pluginDir, 'hooks', 'security_reminder_hook.py'), '# helper\n', 'utf8');
    fs.writeFileSync(path.join(pluginDir, 'hooks', 'patterns.py'), '# rules\n', 'utf8');
    fs.writeFileSync(path.join(pluginDir, 'hooks', 'hooks.json'), '{"hooks":{}}', 'utf8');

    processSecurityGuidance(tmpDir, skillsDestDir);
  });

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function readSkill() {
    return fs.readFileSync(path.join(skillsDestDir, 'security-guidance', 'SKILL.md'), 'utf8');
  }

  it('does not promise automatic hook protection or embed the upstream README', () => {
    const md = readSkill();
    assert.doesNotMatch(md, /ships enabled by default/i);
    assert.doesNotMatch(md, /hooks fire automatically/i);
    assert.doesNotMatch(md, /automatically (installs?|registers?|runs?)/i);
    assert.doesNotMatch(md, /LLM diff security reviews/i);
    assert.match(md, /does not install, register, or trigger any hook/i);
    assert.match(md, /github\.com\/anthropics\/claude-plugins-official\/tree\/main\/plugins\/security-guidance/);
  });

  it('documents the hook stdin contract and warns that a bare invocation scans nothing', () => {
    const md = readSkill();
    assert.match(md, /reads exactly one JSON event from stdin/i);
    assert.match(md, /\| ENABLE_CODE_SECURITY_REVIEW=0 python3 "\$SKILL_DIR\/scripts\/security_reminder_hook\.py"/);
    assert.doesNotMatch(md, /^\s*python3 scripts\/security_reminder_hook\.py\s*$/m);
    assert.match(md, /without scanning anything/i);
  });

  it('keeps the pattern scanner but ships no hook registration', () => {
    const skillDir = path.join(skillsDestDir, 'security-guidance');
    assert.ok(fs.existsSync(path.join(skillDir, 'scripts', 'security_reminder_hook.py')));
    assert.ok(fs.existsSync(path.join(skillDir, 'scripts', 'patterns.py')));
    assert.ok(!fs.existsSync(path.join(skillDir, 'scripts', 'hooks.json')));
    assert.ok(!fs.existsSync(path.join(skillDir, 'scripts', 'hook-config.json')));
  });

  it('preserves the mandatory verification gate and actionable review guidance', () => {
    const md = readSkill();
    assert.match(md, /<verification_gate>/);
    assert.match(md, /secrets.*PASS\/FAIL/);
    assert.match(md, /hardcoded API keys/i);
    assert.match(md, /injection/i);
    assert.match(md, /path traversal/i);
    assert.match(md, /not a guarantee/i);
    assert.match(md, /not treat a clean run as a security sign-off/i);
  });

  it('skips a missing plugin without throwing', () => {
    const missing = path.join(tmpDir, 'no-plugins');
    fs.mkdirSync(missing, { recursive: true });
    assert.doesNotThrow(() => processSecurityGuidance(missing, skillsDestDir));
  });
});
