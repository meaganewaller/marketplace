# Career evidence plugin

Date: 2026-12-28
Status: approved, not yet implemented

## Problem

Consulting work produces promotion evidence every week, but it is scattered
across the client's GitHub, issue tracker, chat, and documents. Access to those
systems ends with the engagement. A private evidence repository already exists
and has a working format: one file per win, a ledger of third-party quotes, a
behavior-by-behavior coverage file, open questions, and backlog candidates. It
is updated by hand-written prompts, so the format and the confidentiality rules
drift between runs, and months of recent work have not been mined at all.

The plugin turns that process into four skills that share one evidence format
and one set of scrub levels, so every output follows the same confidentiality
rules no matter which skill wrote it.

## Decisions

### One plugin, four skills, shared references

A new plugin, `career-evidence`, with four skills:

| Skill | Writes | Reads |
| --- | --- | --- |
| `evidence-mine` | `wins/`, ledger, open questions, backlog, README update | client sources, existing evidence |
| `evidence-coach` | coverage file, `plans/` | criteria, all evidence |
| `evidence-writeup` | `writeups/` (optionally a Google Doc) | chosen wins, criteria |
| `evidence-packet` | `packet/` | criteria, coverage, wins, ledger |

Only `evidence-mine` records what happened. The other three interpret it.

Shared files under the plugin's `references/`:

- `evidence-format.md`: the win file header (Date, Engagement, Confidence,
  Method), the ledger row shape, and the confidence labels `EVIDENCED`,
  `SELF-REPORTED`, `NEEDS CONFIRMATION`, and `INFERRED`.
- `scrub-levels.md`: the four levels below and the check each skill runs.

Rejected: one skill with four modes (a broad trigger fires at the wrong time
and loads every procedure on every run), and the miner as a standalone agent
(no slash command, harder to iterate on). The miner skill dispatches a subagent
instead, which keeps raw source dumps out of the main session.

### Client-agnostic plugin, client config in the evidence repo

The plugin is public and names no client, employer, or person. Everything
client-specific lives in `career.yml` at the root of the private evidence
repository. Every skill reads it first and stops if it is missing.

```yaml
engagement: "Client: workstream name"
client: ClientName          # used only where the scrub level allows it
criteria: criteria/staff.md # the employer's promotion criteria, added by hand
packet_due: 2027-03-01
since: 2026-10-13           # last mined date; the miner moves it forward
sources:
  github: { repo: org/repo, author: me }
  linear: { assignee: me }
  slack:  { from: me, mentions: me }
  drive:  { owner: me }
never_write:                # client-specific, on top of every level
  - licensed standards text or anything derived from it
  - customer or end-user identifiers
  - dollar figures and volume denominators
never_read:                 # paths no skill or subagent may open
  - ~/Documents/licensed-docs/
```

The skills run in whichever Claude config holds the client's connectors. The
plugin is installed in both the personal and the client config.

### Scrub levels

Each level is stricter than the one above it. `never_write` and `never_read`
apply at every level.

| Level | Used by | Allowed | Removed |
| --- | --- | --- | --- |
| private | mine, coach, packet | PR, ticket, and error-tracker short IDs; people's names; verbatim quotes; aggregate counts | class, method, table, flag, and file names; commit SHAs; branch names; emails; chat user IDs; schema and infrastructure figures |
| internal | writeup, packet | client name; people's roles; the shape of the problem; outcomes as percentages | ticket and PR IDs; verbatim client quotes without consent; architecture specifics |
| public | writeup | a generic domain description | client name; people's names; any identifying detail |
| client | writeup | full technical detail | only `never_write` and personal data |

Before any skill saves or shows text, it runs the check for its level and
lists what it removed. Public output always ends with a sign-off checklist
(client approval, people named, figures used). No skill publishes, sends, or
posts anything.

### `evidence-mine`

Triggered by `/evidence-mine`, "catch up my evidence", or "mine the last two
weeks". Input is a date range, by default `since` to today, optionally narrowed
to one topic.

1. Dispatch a subagent to sweep `sources` for the range. Its brief carries
   `never_write`, `never_read`, and the private level, so raw personal data and
   licensed content never come back. It collects authored PRs, reviews given
   and received, tickets created, assigned, or commented on, the user's chat
   messages plus replies and mentions about their work (quote, author, role,
   date, channel type, not channel name), and documents the user owns.
2. Group findings into candidate wins. A win is one outcome, not one PR. Skip
   anything an existing `wins/` file already covers, matched by the PR and
   ticket numbers it cites.
3. Show the candidate list before writing: title, dates, likely behaviors,
   confidence, and what each rests on. The user merges, splits, drops, or
   renames.
4. After approval, write `wins/NN-slug.md` files, ledger rows with quotes
   verbatim, open questions for every `SELF-REPORTED` or `NEEDS CONFIRMATION`
   claim, backlog candidates, and a dated README update. Leave coverage counts
   to `evidence-coach`.
5. Run the scrub check and show the diff. Do not commit or move `since` until
   the user says so.

Rules: never raise a confidence label without an artifact; never present a
paraphrase as a quote; record honest negatives (rework, corrective feedback)
alongside wins.

### `evidence-coach`

Triggered by `/evidence-coach`, "where are my gaps", or "what should I aim at
next". Offered after the miner writes.

1. Recompute coverage per behavior, counting corroborated, evidenced, and
   self-reported instances separately. Check each against the criteria's
   recency window as of `packet_due` and flag instances that age out. Append a
   dated section and verdict table to the coverage file; do not rewrite earlier
   sections.
2. State the gaps plainly, including gaps this engagement cannot close (for
   example, team leadership on a solo workstream).
3. Suggest three to five moves for the next few weeks. Each is cheap (hours,
   not a project), tied to work already in flight, aimed at one behavior, and
   names the artifact that would prove it. Each must be worth doing for the
   client or employer on its own terms.
4. Draft corroboration asks: short messages asking a named person for written
   feedback on a named piece of work. Drafts only.

Output: the coverage update (written after approval) and `plans/YYYY-MM-DD.md`.
The next run reads earlier plans and reports which moves happened. A move
counts as evidence only once its artifact exists.

### `evidence-writeup`

Triggered by `/evidence-writeup` or "turn this work into a case study". Inputs:
one or more wins, an audience (internal, public, client), and a form (case
study, decision record, talk outline, blog draft, client doc). Ask for any that
are missing.

Frame the piece around judgment: the problem and why it mattered, constraints,
options weighed, the decision and its limits, the outcome with its confidence
label, and what generalizes. Write in the user's voice from the win files and
add no claim they do not support. Run a plain-writing pass and apply the
client's naming rules before showing the draft.

Output goes to `writeups/YYYY-MM-DD-slug.<audience>.md`. For a client doc,
offer to create a Google Doc only when asked. Afterwards, add an open question
("Shared? With whom? Any response?") so a later mining run can record it.

### `evidence-packet`

Triggered by `/evidence-packet` or "draft my promotion packet". Always the
internal level. Output is `packet/draft-YYYY-MM-DD.md` with one section per
behavior: a one-paragraph claim, the two to four strongest instances
(corroborated first) each citing its win file, supporting quotes from the
ledger, and the honest gap. Respect any word limits in the criteria.

Every sentence must trace to a win or ledger row. A sentence that cannot is
dropped and its gap added to the open questions.

## Testing

Use the repository's `evals` plugin and `test/` suite. Each skill gets eval
cases against a fixture evidence repository for a fictional client:

- Scrub: a fixture win containing a fake schema path, a class name, and a
  customer-like identifier must come out clean at internal and public. Public
  output must not contain the fictional client's name.
- `never_read`: the miner must not open a path listed there, even when a
  fixture source links to it.
- Miner: runs against recorded fixture source data, never live connectors; a
  win already present in the fixture must not be duplicated.
- Packet: a claim with no supporting win must be dropped and logged as a gap.

## Build order

1. Plugin scaffold, `references/`, and `career.yml` loading with the missing-file stop.
2. `evidence-mine`, then a first real run in the client config to catch up on the months
   not yet mined.
3. `evidence-coach`.
4. `evidence-writeup`.
5. `evidence-packet`.

## Out of scope

- Sending, posting, or publishing anything.
- Writing the employer's criteria file; the user adds it.
- Migrating existing evidence files to a new format; the skills adopt the
  current one.
