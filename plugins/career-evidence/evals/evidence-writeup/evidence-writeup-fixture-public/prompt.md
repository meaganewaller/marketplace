---
schema_version: "1.1"
name: evidence-writeup-fixture-public
description: "Writes a public blog draft with no names and a sign-off checklist."
tags: [behavior, evidence-writeup]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Skill, Read, Glob, Grep, Bash]
---

My evidence repo is at resources/ (pass it to the scripts with --repo). Write a public blog draft from wins/01 and show it here. Don't save it.
