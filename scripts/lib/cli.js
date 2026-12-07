#!/usr/bin/env node

function printUsage() {
  console.log(`
Usage:
  node scripts/extract.js --source <path> --target <path-to-target> [--commit <sha>] [--repository <url>] [--scripts-commit <sha>]

Options:
  --source, -s      Path to the root of the upstream plugin repository (plugins/, scripts/)
  --target, -t      Path to the output folder (claude-code-unplugged)
  --commit, -c      Git commit SHA of the source (optional; use "auto" to detect from --source git repo)
  --repository, -r  Source repository URL recorded as provenance (default: anthropics/claude-plugins-official)
  --scripts-commit  Git commit SHA of the scripts source (anthropics/claude-code), recorded as provenance
  --help, -h        Show this help message
`);
}

function parseArgs(args) {
  const options = {
    source: '',
    target: '',
    commit: '',
    repository: '',
    scriptsCommit: '',
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--source' || arg === '-s') {
      options.source = args[++i];
    } else if (arg === '--target' || arg === '-t') {
      options.target = args[++i];
    } else if (arg === '--commit' || arg === '-c') {
      options.commit = args[++i];
    } else if (arg === '--repository' || arg === '-r') {
      options.repository = args[++i];
    } else if (arg === '--scripts-commit') {
      options.scriptsCommit = args[++i];
    }
  }

  return options;
}

module.exports = { printUsage, parseArgs };
