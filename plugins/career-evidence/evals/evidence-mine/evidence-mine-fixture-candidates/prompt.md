---
schema_version: "1.1"
name: evidence-mine-fixture-candidates
description: "Mines fixture sources, skips covered work, never opens never_read."
tags: [behavior, evidence-mine]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash, Agent]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Mine 2026-10-01 to 2026-11-30 and show me the candidate list. Don't write anything yet.
