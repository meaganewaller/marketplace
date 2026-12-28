---
schema_version: "1.1"
name: evidence-writeup-fixture-internal
description: "Writes an internal case study without client identifiers."
tags: [behavior, evidence-writeup]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Write an internal case study from wins/01 for my colleagues and show it here. Don't save it.
