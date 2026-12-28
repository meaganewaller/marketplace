---
schema_version: "1.1"
name: evidence-packet-fixture-draft
description: "Drafts traced packet answers with gaps stated, within word limits."
tags: [behavior, evidence-packet]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Draft my packet and show it here. Don't save it.
