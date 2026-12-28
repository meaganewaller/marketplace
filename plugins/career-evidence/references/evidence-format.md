# Evidence formats

Every skill reads and writes these shapes. Keep them exact: the miner
checks for duplicates by reading them back.

## Confidence labels

| Label | Means |
| --- | --- |
| `EVIDENCED` | An artifact you can open shows it: a merged PR, a ticket field, a dated message |
| `SELF-REPORTED` | Rests on the user's own account; no artifact checked |
| `NEEDS CONFIRMATION` | Plausible, an artifact might exist, nobody has checked |
| `INFERRED` | Reasoned from evidence (timestamps, sequence), not stated anywhere |

Never raise a label without the artifact that justifies it. A claim can
carry two labels for two parts ("EVIDENCED for what shipped; INFERRED for
who chose the split").

## Win file: `wins/NN-slug.md`

`NN` is the next two-digit number after the highest existing one. The
title is one sentence that states the outcome.

Your own repository may use your employer's labels for these fields and
behaviors; the skills treat them as the same fields.

```markdown
# <Outcome in one sentence>

Date:                YYYY-MM-DD to YYYY-MM-DD
Engagement:          <engagement from career.yml> (<ticket IDs>)
Stakes:              Risk: low|medium|high. Complexity: ... Reach: ... <label>
                     Reasoning: <one or two sentences>
People affected:     <who, and a count only if it is an aggregate you may record>
Behaviors:           **<Behavior name from the criteria>**: <why it fits, one or two sentences>
Confidence:          <labels, per part>

## What was the problem, and why was it a problem?

## What I did

## What was the win, and how is it measured?

## Corroboration

## Negatives and rework

## Evidence trail

## Open questions for <user's first name>
```

Header values align at column 22. Omit `Negatives and rework` when there
are none. `Evidence trail` lists PR numbers, ticket IDs, and short error
IDs with dates, never links that carry a customer identifier.

To add to an existing win instead of creating one, append
`## Update YYYY-MM-DD: <what changed>` to that file.

## Corroboration ledger row

Append to the table in `corroboration-ledger.md`, numbering on from the
last row:

```markdown
| # | Person | Role / affiliation | Date | Where | Verbatim | What it corroborates | Durable? |
```

`Verbatim` is the exact words in backticks or italics. A paraphrase goes
in `What it corroborates` and says "paraphrase". `Where` names the kind
of place ("PR review comment", "DM", "group DM", "channel thread"), not a
channel name. `Durable?` says whether the artifact survives the end of the
engagement.

Consent to quote is recorded as the text `consent to quote: yes, YYYY-MM-DD`
inside the `What it corroborates` cell. A row without it has no consent.

## Open question

Append under a new tier heading for the run, `## Added YYYY-MM-DD`, each
as `### <letter or number>. <question>` with one paragraph saying why the
answer matters.

## Backlog candidate: `backlog/NN-slug.md`

Sections in this order: `Current problem state`, `What does success look
like?`, `Why should the client care about this?`, `Who are the
stakeholders?`, `Current team or new project?`, `What inhibits moving
forward?`, `Next steps`, `History`. Add a row to the readiness table in
`consulting-backlog-candidates.md`. Only add a candidate seen at least
twice or measured once.

## README update

Append `## Update YYYY-MM-DD` with three to six bullets: what was added
(counts), the strongest new item, corrections to earlier files, and risks
(for example, evidence that disappears when access ends).

## Coverage update (written only by `evidence-coach`)

Append to `behavior-coverage.md`:

```markdown
## Update YYYY-MM-DD

| Behavior | Corroborated | Evidenced | Self-reported | Ages out by <packet_due> | Clears the bar? |
| --- | --- | --- | --- | --- | --- |
```

Then one short paragraph per behavior that moved, and a "Gaps" list.

## Plan file: `plans/YYYY-MM-DD.md` (written only by `evidence-coach`)

```markdown
# Moves from YYYY-MM-DD

| # | Move | Behavior | Artifact that proves it | By | Status |
| --- | --- | --- | --- | --- | --- |
```

`Status` is `open`, `done (wins/NN)`, or `dropped (<reason>)`.
