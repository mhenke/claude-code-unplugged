/**
 * Pipeline: Security Guidance
 * Packages the security-guidance plugin as an on-demand portable skill: a
 * review checklist plus the plugin's own pattern scanner. Host hook
 * registration is intentionally not shipped, so the generated skill must not
 * claim the native plugin's automatic warnings or LLM reviews.
 */

const fs = require('fs');
const path = require('path');
const { cleanAndNeutralize, renamePath } = require('../lib/platform');
const { writeSkillMd } = require('../lib/skill-md');
const { copyRecursiveSync } = require('../lib/files');

/**
 * Process the security-guidance plugin into a skill.
 *
 * @param {string} sourcePath    Path to the source repository root
 * @param {string} skillsDestDir Path to the destination skills directory
 */
function processSecurityGuidance(sourcePath, skillsDestDir) {
  const pluginsDir = path.join(sourcePath, 'plugins');
  const secPath = path.join(pluginsDir, 'security-guidance');
  if (!fs.existsSync(secPath)) {
    console.log('Skipping missing plugin: security-guidance');
    return;
  }

  const destSecDir = path.join(skillsDestDir, 'security-guidance');
  fs.mkdirSync(destSecDir, { recursive: true });

  // Copy .claude-plugin/plugin.json for internal python script version checking
  const pluginJsonSrc = path.join(secPath, '.claude-plugin', 'plugin.json');
  if (fs.existsSync(pluginJsonSrc)) {
    const destPluginJsonDir = path.join(destSecDir, '.claude-plugin');
    fs.mkdirSync(destPluginJsonDir, { recursive: true });
    copyRecursiveSync(pluginJsonSrc, path.join(destPluginJsonDir, 'plugin.json'), {
      mapDest: (destPath) => renamePath(destPath),
      transform: (content) => cleanAndNeutralize(content, { skillName: 'security-guidance' }),
    });
    console.log('Copied security-guidance .claude-plugin/plugin.json for script compatibility.');
  }

  // Copy the python/bash helper scripts. The host hook registration is
  // deliberately not copied: this distribution installs skills, not plugins,
  // and nothing would register it.
  const hooksSrc = path.join(secPath, 'hooks');
  if (fs.existsSync(hooksSrc)) {
    const destScriptsDir = path.join(destSecDir, 'scripts');
    fs.mkdirSync(destScriptsDir, { recursive: true });

    const files = fs.readdirSync(hooksSrc);
    for (const file of files) {
      if (file !== 'hooks.json') {
        copyRecursiveSync(path.join(hooksSrc, file), path.join(destScriptsDir, file), {
          mapDest: (destPath) => renamePath(destPath),
          transform: (content) => cleanAndNeutralize(content, { skillName: 'security-guidance' }),
        });
      }
    }
    console.log('Copied security helper scripts to scripts/ directory.');
  }

  // The upstream README is intentionally not embedded: it documents a native
  // plugin whose hooks fire automatically, which is not what this skill is.
  const secBody = `# Security Guidance

On-demand security review for code you are writing: a checklist plus a bundled pattern scanner you run against the exact content you changed. This skill does not install, register, or trigger any hook or background review.

## Scope of this portable skill

Upstream \`security-guidance\` is a native plugin. Its host hook configuration registers hooks that fire on edits, on prompts, on git commit/push, and when a turn ends, and it calls a model for diff and commit reviews. This distribution copies the plugin's helper scripts under \`scripts/\` for fidelity, but ships no hook registration and no credentials, so nothing runs unless you invoke it.

For the automatic pattern warnings, diff review, and commit review, install and use the official plugin:
[security-guidance](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/security-guidance).

## Review checklist

Before you finish a change, inspect the diff for these classes and fix or justify each hit:

- **Secrets**: hardcoded API keys, passwords, tokens, private keys, committed \`.env\` values.
- **Injection**: SQL/ORM queries built by string concatenation; shell commands built from input (\`os.system\`, \`subprocess(..., shell=True)\`, \`exec\`); \`eval\` or \`new Function\`.
- **XSS and HTML sinks**: \`innerHTML\`, \`dangerouslySetInnerHTML\`, \`document.write\`, unescaped interpolation into HTML.
- **Deserialization**: \`pickle.load\`/\`pickle.loads\`, \`yaml.load\`/\`yaml.unsafe_load\`/\`yaml.full_load\` (use \`safe_load\`), \`torch.load(weights_only=False)\`, native unserialize on untrusted data.
- **Paths**: input joined into filesystem paths without normalization or allowlisting (traversal, archive slip), \`open()\` on a request-controlled name.
- **Auth and access control**: missing server-side authorization, object IDs trusted from the client (IDOR), auth bypass in new routes/handlers, overly broad CORS or cookie flags.
- **SSRF**: server-side requests to user-supplied URLs without scheme/host allowlisting; redirects followed into private ranges.
- **Cryptography**: home-grown crypto, ECB mode, static IVs, non-cryptographic randomness for tokens, MD5/SHA-1 for passwords.
- **Runtime toggles**: debug mode, disabled TLS verification, wildcard permissions, world-writable files.
- **Logging and privacy**: secrets or personal data written to logs.

For each item you cannot fix, record why it is safe (constant input, server-side allowlist, already authenticated) in the change or the review output.

## Running the bundled pattern scanner

\`scripts/security_reminder_hook.py\` is the plugin's hook entry point: it reads exactly one JSON event from stdin and writes a JSON result to stdout. It is not a file-path CLI, and with no stdin it exits 0 without scanning anything — a bare \`python3 scripts/security_reminder_hook.py\` proves nothing.

From the project root, set \`SKILL_DIR\` to the installed security-guidance skill directory and \`FILE\` to the file to review. Then send its current contents as a Write-shaped event:

\`\`\`bash
FILE=src/app.py
python3 - "$FILE" <<'PY' | ENABLE_CODE_SECURITY_REVIEW=0 python3 "$SKILL_DIR/scripts/security_reminder_hook.py"
import json, sys, uuid
path = sys.argv[1]
print(json.dumps({
    "session_id": "manual-review-" + uuid.uuid4().hex,
    "hook_event_name": "PostToolUse",
    "tool_name": "Write",
    "tool_input": {"file_path": path, "content": open(path, encoding="utf-8").read()},
    "cwd": ".",
}))
PY
\`\`\`

For a single edit, send only the added text: set \`"tool_name": "Edit"\` and \`"tool_input"\` to \`{"file_path": path, "new_string": "<added lines>"}\`.

When a warning is emitted, stdout is a JSON object whose \`hookSpecificOutput.additionalContext\` holds its text. No output means no warning was emitted, not that the code is secure: rules may be disabled, filtered, or unable to detect the problem. Exit status is 0 either way. Requires Python 3.8+.

The rules cover, among others: hardcoded secrets and credentials, SQL and shell injection, raw \`innerHTML\`, unsafe \`yaml\`/\`pickle\` deserialization, unsafe \`torch.load\`, path traversal, weak crypto, and insecure session settings.

## Limits

- Pattern warnings only see the content you pass. Cross-file data flow (IDOR, auth bypass, SSRF across modules) needs human review or the plugin's agentic commit reviewer.
- The LLM diff review on turn end, the commit/push review, session baselines, and org policy files are driven by the plugin's registered hooks and are not active here. The bundled modules for them are copies, not a working install.
- This is best-effort assistive tooling, not a guarantee: expect misses and false positives, and do not treat a clean run as a security sign-off. Keep human review, SAST/DAST, dependency scanning, and pen-testing.
- The example disables model reviews and SDK bootstrap; it runs local pattern matching and can write local session state.
`;

  writeSkillMd(destSecDir, 'security-guidance', 'On-demand security review checklist and pattern scanner for edited code', secBody);
}

module.exports = { processSecurityGuidance };
