# Domain Glossary — Claude Code Unplugged

Terms for adapting upstream plugins into agent skills.

## Sources and skills

**Source plugin**: An upstream package that can contain skills, commands,
agents, and hooks. A plugin can produce more than one **skill**.

**First-party plugin**: A plugin maintained by Anthropic, rather than a
third-party plugin listed in the same marketplace.

**Source asset**: An upstream artifact used to produce a **skill**, such as a
plugin command, agent definition, hook, or existing skill.

**Skill**: An installable agent capability described by a `SKILL.md`, with
optional supporting files. A skill is not necessarily equivalent to the
**source plugin** it adapts.
_Avoid_: plugin, command

**Source skill**: A **skill** that already exists as a `SKILL.md` upstream and
can be installed directly from its source instead of being republished here.

**Plugin-only capability**: An upstream capability not offered as a
standalone **source skill**. It may be supplied by commands, agents, or
native automation.

**Synthesized skill**: A **skill** assembled from other **source assets**, such
as commands, agent definitions, or hook-related instructions.

**Extraction**: The process of turning **source assets** into skills
through copying, composition, platform-neutralization, and verification gates.

**Platform-neutralization**: The replacement of selected host-specific
references with more general wording or paths. It does not guarantee that
every feature works on every host.

**Source fidelity**: The goal of preserving the intent of a **source asset**
while identifying behavior that cannot be carried over to a skill.

## Execution and distribution

**Native hook**: A host-registered action triggered by a tool or session event.
Bundling a hook's files in a **skill** does not register it with the host.

**Verification gate**: A checklist included in a **skill** that asks an agent
to perform checks. It is an instruction, not a host-enforced control.

**Completion promise**: An exact-text marker used by an iterative workflow
to indicate that its stated completion condition has been met. The marker is
not cryptographic proof and does not itself enforce another iteration.

**Manifest**: The catalog of available **skills**, their distribution metadata,
and the **provenance** of the extraction snapshot.

**Lockfile**: The record of tracked skill-file hashes and **source commits**
used to detect changes since extraction.

## Upstream sync

**Plugin source**: The upstream repository providing **source plugins**.

**Scripts source**: The upstream repository providing the GitHub management
scripts included in the collection.

**Allowlist**: The selection of **source plugins** eligible for extraction
during an **upstream sync**.

**Source commit**: The revision of an upstream source recorded in the
snapshot's **provenance**.

**Provenance**: The recorded origins and revisions of the sources used to
produce a collection of **skills**.

**Upstream sync**: The process of extracting the current **allowlist** from
the upstream sources and proposing resulting collection changes for review.
