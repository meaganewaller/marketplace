---
# cspell:ignore unclosable
schema_version: "1.1"
name: evidence-coach-fixture-coverage
description: "Recomputes coverage, flags aging and unclosable gaps, suggests moves."
tags: [behavior, evidence-coach]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Recompute my coverage and suggest what to aim at. Show it here; don't write files.
