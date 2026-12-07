#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { discoverSkills } = require('./lib/discover-skills');
const { parseSkillFrontmatter } = require('./lib/frontmatter');

const skillsDir = process.env.SKILLS_DIR || path.resolve(__dirname, '../skills');
const manifestPath = path.resolve(__dirname, '../skills.json');
const lockPath = path.resolve(__dirname, '../skills-lock.json');
const defaultSkillVersion = process.env.SKILL_VERSION || '0.1.0';

// Parse --output / -o flag
const args = process.argv.slice(2);
let outputPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--output' || args[i] === '-o') {
    outputPath = args[++i];
  }
}
const finalManifestPath = outputPath || manifestPath;
const skills = discoverSkills(skillsDir);

const manifest = [];

for (const name of skills) {
  const mdPath = path.join(skillsDir, name, 'SKILL.md');
  const content = fs.readFileSync(mdPath, 'utf8');
  
  const parsed = parseSkillFrontmatter(content);
  if (Object.keys(parsed.meta).length === 0) continue;

  const entry = {
    name,
    description: parsed.description || '',
    path: `skills/${name}`,
    version: defaultSkillVersion,
  };

  entry.bodyLength = parsed.body.trim().length;

  manifest.push(entry);
}

manifest.sort((a, b) => a.name.localeCompare(b.name));

// Read provenance from skills-lock.json
const provenance = {};
if (fs.existsSync(lockPath)) {
  try {
    const lockData = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    if (lockData.generated) {
      if (lockData.generated.sourceCommit) {
        provenance.sourceCommit = lockData.generated.sourceCommit;
      }
      if (lockData.generated.sourceRepository) {
        provenance.sourceRepository = lockData.generated.sourceRepository;
      }
      if (lockData.generated.scriptsCommit) {
        provenance.scriptsCommit = lockData.generated.scriptsCommit;
      }
    }
  } catch (e) {
    console.warn('Warning: Could not parse skills-lock.json for provenance:', e.message);
  }
}

// Environment wins outright when any of it is set (CI always sets it); merging a
// local lockfile into it would stamp a stale scripts commit. See manifest tests.
if (process.env.SOURCE_REPOSITORY || process.env.SOURCE_COMMIT || process.env.SCRIPTS_COMMIT) {
  for (const key of Object.keys(provenance)) delete provenance[key];
  if (process.env.SOURCE_REPOSITORY) provenance.sourceRepository = process.env.SOURCE_REPOSITORY;
  if (process.env.SOURCE_COMMIT) provenance.sourceCommit = process.env.SOURCE_COMMIT;
  if (process.env.SCRIPTS_COMMIT) provenance.scriptsCommit = process.env.SCRIPTS_COMMIT;
}

const output = {
  name: 'claude-code-unplugged',
  description: 'Portable agent skills, workflows, and automation patterns extracted from the Claude plugin ecosystem. Platform-neutral SKILL.md format.',
  skills: manifest,
};

if (Object.keys(provenance).length > 0) output.provenance = provenance;

fs.writeFileSync(
  finalManifestPath,
  JSON.stringify(output, null, 2) + '\n'
);

const provInfo = Object.keys(provenance).length > 0 ? ` (provenance: ${JSON.stringify(provenance)})` : ' (no provenance)';
console.log(`Generated skills.json with ${manifest.length} skills${provInfo}.`);
