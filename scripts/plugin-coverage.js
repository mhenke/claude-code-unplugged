'use strict';

const fs = require('fs');
const coverage = require('../sync-plugins.json');

function unclassifiedFirstParty(marketplace, classifications) {
  const known = new Set([
    ...classifications.plugins,
    ...classifications.upstreamSkills,
    ...classifications.nativeIntegrations,
  ]);
  return marketplace.plugins
    .filter(plugin => typeof plugin.source === 'string' && /^\.\/plugins\/[^/]+$/.test(plugin.source))
    .map(plugin => plugin.name)
    .filter(name => !known.has(name))
    .sort();
}

if (require.main === module) {
  const marketplace = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const missing = unclassifiedFirstParty(marketplace, coverage);
  console.log(missing.length
    ? `Unclassified first-party plugins need review:\n${missing.map(name => `- \`${name}\``).join('\n')}`
    : 'All first-party marketplace plugins are classified.');
}

module.exports = { unclassifiedFirstParty };
