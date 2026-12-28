# Scrub levels

Run the script before saving or showing any text. Pass files by absolute
path, or draft text on stdin:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level <level> [--repo <dir>] <file>...
... | bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level <level> --repo <repo>
```

Fix the findings on text this run wrote, and run it again. Report findings
on lines that were there before; do not rewrite them. The user may
explicitly keep a finding that is a false positive (examples: `Node.js`,
`UTF-8`, `ISO-8601`, a dated file name); say so in your summary. That
exception never covers `never_write` or `never_read` content. You are done
when it exits 0, or the only findings left are pre-existing lines or kept
false positives.

Then do the checks the script cannot (last column), and tell the user
what you removed, as a short list.

| Level | Used for | Script rules | You still check |
| --- | --- | --- | --- |
| `private` | the evidence repo | `email`, `file-path`, `branch-name`, `commit-sha`, `chat-user-id`, `code-namespace`, `snake-identifier`, `screaming-snake`, `never-write:*` | method, table, and flag names written in other shapes; schema and infrastructure figures; prose `never_write` rules |
| `internal` | employer readers | private + `pr-number`, `ticket-id`, `error-short-id` | architecture specifics; verbatim client quotes without the person's consent (paraphrase and attribute by role) |
| `public` | blog, talk | internal + `name:<client>`, `name:<person>` | any identifying detail (city, product name, distinctive numbers); describe the client generically ("a freight logistics company") |
| `client` | the client's own readers | `email`, `chat-user-id`, `never-write:*` | personal data; prose `never_write` rules |

Allowed at `private`: PR numbers, ticket IDs, short error IDs, people's
names, verbatim quotes, aggregate counts.

Allowed at `internal`: the client's name, people's roles, the shape of the
problem, outcomes as percentages.

Public output always ends with this checklist:

```markdown
Before publishing:
- [ ] Client sign-off received (who, date)
- [ ] Everyone named or quoted has agreed
- [ ] Every figure is approved for publication
```

`never_write` and `never_read` from `career.yml` apply at every level.
If career.yml is not valid YAML, or never_read is not a list of paths, the
hook blocks Read, Grep, and Glob until it is fixed.
