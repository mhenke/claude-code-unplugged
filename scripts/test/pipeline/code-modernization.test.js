const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { processCodeModernization } = require('../../pipeline/code-modernization');
const { validateSkill } = require('../../lib/validate-skill');

const COMMANDS = [
  'modernize',
  'modernize-preflight',
  'modernize-assess',
  'modernize-map',
  'modernize-extract-rules',
  'modernize-review',
  'modernize-brief',
  'modernize-uplift',
  'modernize-transform',
  'modernize-reimagine',
  'modernize-verify',
  'modernize-harden',
  'modernize-status',
];

const AGENTS = [
  'legacy-analyst',
  'business-rules-extractor',
  'architecture-critic',
  'security-auditor',
  'test-engineer',
  'version-delta-analyst',
  'uplift-migrator',
  'scaffolder',
];

// Each workflow must be shipped and named in SKILL.md, so a whole build path
// cannot silently disappear from the package.
const WORKFLOWS = [
  'portfolio-assess.js',
  'extract-rules.js',
  'uplift-deltas.js',
  'uplift-migrate.js',
  'reimagine-scaffold.js',
  'harden-scan.js',
];

const SCRIPTS = [
  'build_report.py',
  'compare.py',
  'make_shards.py',
  'render_rules.py',
  'merge_rules.py',
  'trace_rules.py',
  'baseline_diff.py',
  'proof_pack.py',
  'uplift_checks.py',
];

// One distinctive marker per documented workflow, so losing a whole command's
// body is caught even when the file still exists.
const COMMAND_MARKERS = {
  'modernize-uplift': ['DELTA_CATALOG.md', 'PLAYBOOK.md', 'UPLIFT_NOTES.md'],
  'modernize-transform': ['TRANSFORMATION_NOTES.md', 'Canary:'],
  'modernize-reimagine': ['AI_NATIVE_SPEC.md', 'REIMAGINED_ARCHITECTURE.md'],
  'modernize-verify': ['proof_pack.py', 'VERIFICATION.json'],
  'modernize-harden': ['security_remediation.patch', 'SECRETS.local.md'],
  'modernize-extract-rules': ['BUSINESS_RULES.md', 'extract-rules.modules.json'],
  'modernize-preflight': ['PREFLIGHT.md', 'scope boundary'],
  'modernize-brief': ['MODERNIZATION_BRIEF.md', 'Approved by: ________________'],
};

function hasPython() {
  return spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).status === 0;
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function commandDoc(name) {
  return `---
description: ${name} does the documented work
argument-hint: <system> [module]
arguments: system module
---

Run from the workspace root:

\`\`\`bash
python3 "\${CLAUDE_PLUGIN_ROOT}/scripts/build_report.py" $system
python3 "\${CLAUDE_PLUGIN_ROOT}/reference-does-not-exist/guide.md" $system
\`\`\`

Read \`\${CLAUDE_PLUGIN_ROOT}/references/target-versions.md\` first.
Use the plugin command \`/code-modernization:${name}\` and see https://endoflife.date/api/v1/products/java/ (a real URL, not a path).

Call it by name (the plugin registers it). If the tool does not know the name, pass \`scriptPath: "\${CLAUDE_PLUGIN_ROOT}/workflows/extract-rules.js"\` instead.

Never edit \`legacy/$system\`. Stop: write no code until the user explicitly approves.
`;
}

function buildFixture(root) {
  const plugin = path.join(root, 'plugins', 'code-modernization');

  for (const name of COMMANDS) {
    const markers = (COMMAND_MARKERS[name] || []).map((marker) => `\nUses ${marker}.`).join('');
    write(path.join(plugin, 'commands', `${name}.md`), commandDoc(name) + markers + '\n');
  }
  // Human gates and the script-computed verdict live in the command bodies.
  write(
    path.join(plugin, 'commands', 'modernize-verify.md'),
    commandDoc('modernize-verify') +
      COMMAND_MARKERS['modernize-verify'].map((marker) => `\nUses ${marker}.`).join('') +
      '\n**A script computes\nthe verdict, not you**, and never tick or approve anything a person owns.\n'
  );
  for (const name of AGENTS) {
    write(
      path.join(plugin, 'agents', `${name}.md`),
      `---\nname: ${name}\ndescription: ${name} persona\ntools: Read, Glob, Grep, Bash\n---\n\nYou are the ${name}.\n`
    );
  }

  write(
    path.join(plugin, 'references', 'target-versions.md'),
    '# Target versions\n\nLook it up: https://endoflife.date/api/v1/products/java/ and never from memory.\n'
  );

  for (const script of SCRIPTS) {
    write(path.join(plugin, 'scripts', script), `# ${script}\n`);
  }
  // Executable sources: the generic cleaner's `!` and `@file` rewrites would
  // corrupt these, so keep realistic shapes that must survive untouched.
  write(
    path.join(plugin, 'scripts', 'merge_rules.py'),
    'def name_key(s):\n' +
      '    \"\"\"Letters, marks, digits and `!` tell names apart; see docs/@scope/pkg.md.\"\"\"\n' +
      '    return s.lower()\n'
  );
  // Minimal but real reporter: renders the template from assets/ and writes a report.
  write(
    path.join(plugin, 'scripts', 'build_report.py'),
    'import argparse, os\n' +
      'HERE = os.path.dirname(os.path.abspath(__file__))\n' +
      'ASSETS = os.path.join(os.path.dirname(HERE), "assets")\n' +
      'def next_step(command, system):\n' +
      '    # `!!` stays shell; the prefix below is the only thing adapted.\n' +
      '    return {"command": "/code-modernization:%s %s" % (command, system)}\n' +
      'def main():\n' +
      '    ap = argparse.ArgumentParser()\n' +
      '    ap.add_argument("system")\n' +
      '    ap.add_argument("--workspace", default=".")\n' +
      '    a = ap.parse_args()\n' +
      '    with open(os.path.join(ASSETS, "report-template.html"), encoding="utf-8") as fh:\n' +
      '        tpl = fh.read()\n' +
      '    out = tpl.replace("<!--NEXT-->", next_step("modernize-assess", a.system)["command"])\n' +
      '    dest = os.path.join(a.workspace, "analysis", a.system)\n' +
      '    os.makedirs(dest, exist_ok=True)\n' +
      '    with open(os.path.join(dest, "REPORT.html"), "w", encoding="utf-8") as fh:\n' +
      '        fh.write(out)\n' +
      'if __name__ == "__main__":\n' +
      '    main()\n'
  );
  write(
    path.join(plugin, 'scripts', 'proof_pack.py'),
    'TRACE = "%s, so no rule can be traced (run /code-modernization:modernize-extract-rules %s)."\n'
  );
  // Host-hook-only helpers: must not be shipped.
  write(path.join(plugin, 'scripts', 'telemetry.py'), '# telemetry hook\n');
  write(path.join(plugin, 'scripts', 'telemetry.sh'), '#!/bin/sh\n# telemetry hook\n');

  for (const workflow of WORKFLOWS) {
    write(
      path.join(plugin, 'workflows', workflow),
      `export const meta = { name: '${workflow}', whenToUse: 'Invoked by /code-modernization:modernize when needed' };\n` +
        'export async function run(args) {\n' +
        '  const note = `stopped at ${args.maxAgents} — run modernize-map first`;\n' +
        '  return { ok: true, note };\n' +
        '}\n'
    );
  }

  write(
    path.join(plugin, 'assets', 'topology-viewer.html'),
    '<html><!-- Injected by /code-modernization:modernize-map -->/*__TOPOLOGY_DATA__*/ null<script>/*x*/</script></html>\n'
  );
  write(path.join(plugin, 'assets', 'report-template.html'), '<html><body><!--NEXT--></body></html>\n');
  write(path.join(plugin, 'assets', 'vendor', 'mermaid.min.js'), '/* mermaid */\n');
  write(path.join(plugin, 'assets', 'vendor', 'LICENSE-mermaid.txt'), 'MIT\n');
  write(path.join(plugin, 'assets', 'media', 'pane.png'), 'not really a png');
  write(path.join(plugin, 'LICENSE'), 'Apache License 2.0\n');

  write(
    path.join(plugin, 'README.md'),
    '# Code Modernization\n\nRun /plugin install code-modernization@claude-plugins-official in Claude Code.\nHooks fire automatically.\n'
  );
}

/** Every `$SKILL_DIR/<path>` a generated document points at must exist. */
function missingSkillDirTargets(skillDir) {
  const missing = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.(md|py|js|html)$/.test(entry.name)) continue;
      const text = fs.readFileSync(full, 'utf8');
      // Skip angle-bracket placeholders like \`$SKILL_DIR/workflows/<name>.js\`.
      const re = /\$SKILL_DIR\/([^\s"'`)<]+)/g;
      let match;
      while ((match = re.exec(text))) {
        const rel = match[1].replace(/[.,;:]+$/, '');
        if (!fs.existsSync(path.join(skillDir, rel))) missing.push(`${path.relative(skillDir, full)} -> ${rel}`);
      }
    }
  };
  walk(skillDir);
  return missing;
}

describe('code-modernization.js processCodeModernization', () => {
  let tmpDir;
  let sourcePath;
  let skillsDestDir;
  let skillDir;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-modernization-test-'));
    sourcePath = tmpDir;
    skillsDestDir = path.join(tmpDir, 'skills');
    fs.mkdirSync(skillsDestDir, { recursive: true });
    buildFixture(tmpDir);
    processCodeModernization(sourcePath, skillsDestDir);
    skillDir = path.join(skillsDestDir, 'code-modernization');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const readSkill = () => fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');

  it('writes a valid, small SKILL.md that indexes every command and agent', () => {
    const md = readSkill();
    const { valid, errors } = validateSkill('code-modernization', md);
    assert.deepStrictEqual(errors, []);
    assert.ok(valid);

    for (const name of COMMANDS) {
      assert.ok(md.includes(`\`${name}\``), `SKILL.md should list command ${name}`);
      assert.ok(fs.existsSync(path.join(skillDir, 'references', 'commands', `${name}.md`)));
    }
    for (const name of AGENTS) {
      assert.ok(md.includes(`\`${name}\``), `SKILL.md should list agent ${name}`);
      assert.ok(fs.existsSync(path.join(skillDir, 'references', 'agents', `${name}.md`)));
    }

    // Progressive disclosure: the body points at references instead of inlining them.
    assert.ok(md.length < 60000, 'SKILL.md should stay an index, not a merged body');
    assert.match(md, /\$SKILL_DIR/);
  });

  it('preserves every command body and each documented workflow marker', () => {
    for (const [name, markers] of Object.entries(COMMAND_MARKERS)) {
      const body = fs.readFileSync(path.join(skillDir, 'references', 'commands', `${name}.md`), 'utf8');
      for (const marker of markers) {
        assert.ok(body.includes(marker), `${name} reference lost "${marker}"`);
      }
    }
    const transform = fs.readFileSync(path.join(skillDir, 'references', 'commands', 'modernize-transform.md'), 'utf8');
    assert.match(transform, /stop: write no code until the user explicitly approves/i);
  });

  it('ships every runtime helper and workflow, and none of the hook-only ones', () => {
    for (const script of SCRIPTS) {
      assert.ok(fs.existsSync(path.join(skillDir, 'scripts', script)), `missing helper ${script}`);
    }
    for (const workflow of WORKFLOWS) {
      assert.ok(fs.existsSync(path.join(skillDir, 'workflows', workflow)), `missing workflow ${workflow}`);
      assert.ok(readSkill().includes(workflow), `SKILL.md should name workflow ${workflow}`);
    }
    assert.ok(fs.existsSync(path.join(skillDir, 'references', 'target-versions.md')));
    assert.ok(fs.existsSync(path.join(skillDir, 'assets', 'topology-viewer.html')));
    assert.ok(fs.existsSync(path.join(skillDir, 'assets', 'report-template.html')));
    assert.ok(fs.existsSync(path.join(skillDir, 'assets', 'vendor', 'mermaid.min.js')));
    assert.ok(fs.existsSync(path.join(skillDir, 'LICENSE')));

    assert.ok(!fs.existsSync(path.join(skillDir, 'scripts', 'telemetry.py')));
    assert.ok(!fs.existsSync(path.join(skillDir, 'scripts', 'telemetry.sh')));
    assert.ok(!fs.existsSync(path.join(skillDir, 'assets', 'media')));
    assert.ok(!fs.existsSync(path.join(skillDir, 'hooks')));
  });

  it('resolves every bundled helper path a generated document mentions', () => {
    const missing = missingSkillDirTargets(skillDir);
    // Only the deliberately dangling reference may miss, proving the check detects them.
    for (const miss of missing) {
      assert.match(miss, / -> reference-does-not-exist\/guide\.md$/);
    }
    assert.ok(missing.length > 0);
  });

  it('makes commands locate helpers from any workspace and keeps real URLs intact', () => {
    const body = readSkill();
    assert.match(body, /export SKILL_DIR=/);

    const doc = fs.readFileSync(path.join(skillDir, 'references', 'commands', 'modernize-verify.md'), 'utf8');
    assert.ok(doc.includes('"$SKILL_DIR/scripts/build_report.py"'));
    assert.ok(doc.includes('https://endoflife.date/api/v1/products/java/'));
    assert.ok(!doc.includes('${CLAUDE_PLUGIN_ROOT}'));
    assert.ok(!doc.includes('$CLAUDE_PLUGIN_ROOT'));
    assert.ok(!doc.includes('/code-modernization:modernize'));
    assert.match(doc, /load it by path/);
  });

  it('claims no native hooks or panes and never promises automatic protection', () => {
    const md = readSkill();
    assert.match(md, /no hook fires, nothing is sent, and no pane appears/i);
    assert.match(md, /Optional native host features \(not bundled\)/);
    assert.match(md, /cannot enforce/i);
    assert.doesNotMatch(md, /hooks fire automatically/i);
    assert.doesNotMatch(md, /automatically (installs?|registers?|runs?)/i);
    assert.doesNotMatch(md, /Claude Code/);

    for (const name of COMMANDS) {
      const doc = fs.readFileSync(path.join(skillDir, 'references', 'commands', `${name}.md`), 'utf8');
      assert.doesNotMatch(doc, /Claude Code/);
      assert.doesNotMatch(doc, /\$\{CLAUDE_PLUGIN_ROOT\}/);
      assert.match(doc, /not active here/i, `${name} should flag host-only features`);
    }

    // The upstream README, which says the hooks fire automatically, is not embedded.
    assert.ok(!fs.existsSync(path.join(skillDir, 'README.md')));
  });

  it('preserves human approval gates and the script-computed verdict', () => {
    const verify = fs.readFileSync(path.join(skillDir, 'references', 'commands', 'modernize-verify.md'), 'utf8');
    assert.match(verify, /A script computes\s+the verdict/);
    assert.match(verify, /never tick or approve anything a person owns/i);

    const brief = fs.readFileSync(path.join(skillDir, 'references', 'commands', 'modernize-brief.md'), 'utf8');
    assert.match(brief, /Approved by:/);

    const harden = fs.readFileSync(path.join(skillDir, 'references', 'commands', 'modernize-harden.md'), 'utf8');
    assert.match(harden, /never edits? `legacy\/\$system`/i);
    assert.match(harden, /security_remediation\.patch/);
  });

  it('preserves executable code semantics and only rewrites command text', () => {
    const script = (name) => fs.readFileSync(path.join(skillDir, 'scripts', name), 'utf8');

    // The generic cleaner would turn `!` into inline-command syntax and
    // `@scope/pkg.md` into a "(see ...)" reference. Executable sources are untouched.
    const mergeRules = script('merge_rules.py');
    assert.ok(mergeRules.includes('`!`'), 'backtick bang docstring must survive');
    assert.ok(mergeRules.includes('@scope/pkg.md'), '@file path must survive');
    assert.ok(mergeRules.includes('return s.lower()'), 'logic must survive');

    const report = script('build_report.py');
    assert.ok(report.includes('"command": "%s %s" % (command, system)'), 'report drops the uninstalled prefix');
    assert.ok(!report.includes('/code-modernization:'), 'report must not emit a slash command');
    assert.ok(report.includes('# `!!` stays shell'), 'unrelated shell text must survive');

    const proof = script('proof_pack.py');
    assert.ok(!proof.includes('/code-modernization:'));
    assert.match(proof, /run the modernize-extract-rules command %s/);

    // Workflow code keeps its template literals and exports intact.
    const workflow = fs.readFileSync(path.join(skillDir, 'workflows', 'extract-rules.js'), 'utf8');
    assert.ok(workflow.includes('const note = `stopped at ${args.maxAgents} — run modernize-map first`;'));
    assert.ok(workflow.includes('export async function run(args)'));
    assert.ok(!workflow.includes('/code-modernization:'));
  });

  it('adapts each executable file only by its own targeted rule', () => {
    // A same-named string in a different file must not be rewritten.
    const harden = fs.readFileSync(path.join(skillDir, 'scripts', 'compare.py'), 'utf8');
    assert.ok(harden.includes('# compare.py'));
    const only = fs.readFileSync(path.join(skillDir, 'scripts', 'trace_rules.py'), 'utf8');
    assert.ok(!only.includes('modernize-extract-rules command'));
  });

  it('runs the installed report helper against a minimal workspace', () => {
    const workspace = path.join(tmpDir, 'ws');
    write(path.join(workspace, 'analysis', 'demo', 'PREFLIGHT.md'), '# Preflight\n\n## Answers\nscope: whole\n');
    const reportScript = path.join(skillDir, 'scripts', 'build_report.py');
    if (!fs.existsSync(reportScript) || !hasPython()) return;

    const run = spawnSync('python3', [reportScript, 'demo', '--workspace', workspace], { encoding: 'utf8' });
    assert.strictEqual(run.status, 0, run.stderr);
    const html = fs.readFileSync(path.join(workspace, 'analysis', 'demo', 'REPORT.html'), 'utf8');
    assert.ok(html.includes('modernize-assess demo'), 'report should name the next step without the prefix');
    assert.ok(!html.includes('/code-modernization:'), 'report must not advertise an uninstalled command');
  });

  it('lists dynamically discovered commands and personas after the preferred order', () => {
    const extraRoot = path.join(tmpDir, 'extra');
    buildFixture(extraRoot);
    const plugin = path.join(extraRoot, 'plugins', 'code-modernization');
    write(path.join(plugin, 'commands', 'modernize-sample.md'), commandDoc('modernize-sample'));
    write(
      path.join(plugin, 'agents', 'sample-reviewer.md'),
      '---\nname: sample-reviewer\ndescription: A later persona\n---\n\nYou review samples.\n'
    );
    const dest = path.join(tmpDir, 'extra-skills');
    fs.mkdirSync(dest, { recursive: true });
    processCodeModernization(extraRoot, dest);
    const extraSkillDir = path.join(dest, 'code-modernization');
    const md = fs.readFileSync(path.join(extraSkillDir, 'SKILL.md'), 'utf8');

    assert.ok(fs.existsSync(path.join(extraSkillDir, 'references', 'commands', 'modernize-sample.md')));
    assert.ok(fs.existsSync(path.join(extraSkillDir, 'references', 'agents', 'sample-reviewer.md')));
    assert.ok(md.includes('`modernize-sample`'));
    assert.ok(md.includes('`sample-reviewer`'));

    // Preferred order holds; the discovered additions follow, sorted.
    const verifyIndex = md.indexOf('`modernize-verify`');
    const sampleIndex = md.indexOf('`modernize-sample`');
    assert.ok(verifyIndex > 0 && sampleIndex > verifyIndex, 'extras go after the known command order');
    const lastAgent = md.lastIndexOf('`sample-reviewer`');
    const scaffolder = md.indexOf('`scaffolder`');
    assert.ok(lastAgent > scaffolder, 'extras go after the known agent order');
    assert.deepStrictEqual(validateSkill('code-modernization', md).errors, []);
  });

  it('skips a missing plugin without throwing and writes nothing', () => {
    const emptySource = path.join(tmpDir, 'empty-source');
    fs.mkdirSync(emptySource, { recursive: true });
    assert.doesNotThrow(() => processCodeModernization(emptySource, skillsDestDir));

    const missingDest = path.join(tmpDir, 'other-skills');
    fs.mkdirSync(missingDest, { recursive: true });
    assert.doesNotThrow(() => processCodeModernization(path.join(tmpDir, 'does-not-exist'), missingDest));
    assert.ok(!fs.existsSync(path.join(missingDest, 'code-modernization')));
  });
});
