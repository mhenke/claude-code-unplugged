const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { unclassifiedFirstParty } = require('../plugin-coverage');

it('reports new first-party plugins without including third-party marketplace entries', () => {
  const marketplace = { plugins: [
    { name: 'existing', source: './plugins/existing' },
    { name: 'direct-skill', source: './plugins/direct-skill' },
    { name: 'native', source: './plugins/native' },
    { name: 'new-workflow', source: './plugins/new-workflow' },
    { name: 'bundled-vendor', source: './external_plugins/bundled-vendor' },
    { name: 'remote-vendor', source: { source: 'url', url: 'https://example.com/vendor' } },
  ] };
  const coverage = {
    plugins: ['existing'],
    upstreamSkills: ['direct-skill'],
    nativeIntegrations: ['native'],
  };
  assert.deepEqual(unclassifiedFirstParty(marketplace, coverage), ['new-workflow']);
});

it('includes a new first-party plugin in the sync report without failing the sync', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-coverage-'));
  try {
    const marketplace = path.join(root, 'marketplace.json');
    fs.writeFileSync(marketplace, JSON.stringify({ plugins: [
      { name: 'agent-sdk-dev', source: './plugins/agent-sdk-dev' },
      { name: 'new-workflow', source: './plugins/new-workflow' },
      { name: 'vendor', source: './external_plugins/vendor' },
    ] }));
    const output = execFileSync(process.execPath, [path.join(__dirname, '../plugin-coverage.js'), marketplace], { encoding: 'utf8' });
    assert.match(output, /Unclassified first-party plugins need review:\n- `new-workflow`/);
    assert.doesNotMatch(output, /vendor|agent-sdk-dev/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
