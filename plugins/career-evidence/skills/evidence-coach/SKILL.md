---
name: evidence-coach
description: >
  Reads the user's promotion evidence repository and criteria, recomputes
  coverage for each behavior (corroborated, evidenced, self-reported, and
  what ages out by the packet date), states the gaps plainly, suggests
  three to five cheap moves tied to work already in flight, and drafts
  feedback requests for named people. Use whenever the user asks "where
  are my gaps", "what should I aim at next", "how is my promotion case
  looking", "which behaviors are thin", or wants a plan for the next few
  weeks. Not for recording new work (evidence-mine) or drafting packet
  answers (evidence-packet).
---

# Evidence coach

## Before anything

1. Load the config. If the user named the evidence repo, pass it:

   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/config.ts" [--repo <dir>]
   ```

   On exit 1, show the message and stop.
2. Note `neverRead`. Never open those paths with any tool, Bash included
   (`cat`, `grep`, `find`, `head`). A hook blocks Read, Grep, and Glob on
   them only when `CAREER_EVIDENCE_REPO` points at this repo, or is unset
   and the session's working directory is inside it. If the user passed the
   repo with `--repo` from elsewhere, nothing blocks: the rule is entirely
   yours to keep, so suggest they set `CAREER_EVIDENCE_REPO`. If a file
   links into one, say that a link exists and nothing else.
3. If `criteriaPresent` is false, stop: "Add your criteria file at
   <criteria> first; coaching without it would be guessing."
4. If `packetDue` is null, ask for the date before Step 1.
5. Read [the formats](../../references/evidence-format.md),
   [the scrub levels](../../references/scrub-levels.md), the criteria,
   every `wins/` file's header, the ledger, the open questions, and the
   newest file in `plans/` if one exists.

`wins/`, `plans/`, `behavior-coverage.md`, the scrub check's file
arguments, and git commands are all rooted at the config's `repo` path. The
scrub script resolves file arguments against the working directory, so pass
it absolute paths.

## Step 1: Recompute coverage

For each behavior in the criteria, count its instances in three columns:
corroborated (a ledger row backs it), evidenced, and self-reported. A win
that lists two behaviors counts for both. Using the criteria's recency
rule, count instances whose end date falls outside the window on
`packetDue`. Apply the criteria's bar ("several times", or whatever it
says) to decide "Clears the bar?". Where a win's `Behaviors` line marks
an instance partial or weak, say so rather than counting it whole.

## Step 2: Name the gaps

List every behavior that does not clear the bar, with its counts. Say
plainly when this engagement cannot close a gap, and why (for example,
leading a team on a solo workstream). Do not soften it.

## Step 3: Follow up the last plan

If a plan file exists, check each `open` move: if a win now cites its
artifact, mark it `done (wins/NN)`; if the user says it will not happen,
`dropped (<reason>)`; otherwise it stays `open`. These are proposed
changes until the user approves them in Step 6.

## Step 4: Suggest three to five moves

Each move:

- costs hours, not a project;
- builds on work already in flight (read the newest wins and open
  questions to find it);
- aims at one behavior;
- names the artifact that would prove it, and a by-date before
  `packetDue`;
- is worth doing for the client or the employer even if it never appears
  in a packet.

Prefer moves that close a gap the engagement can close over moves that
add a fifth instance to a behavior that already clears the bar.

## Step 5: Draft feedback requests

For the two or three thinnest behaviors with real instances, draft a
short message to a named person who saw the work, asking for two or three
sentences in writing on a named piece of work. Prefer people outside the
user's own team or company. These are drafts; never send them.

## Step 6: Scrub, show, then write on approval

Draft the coverage update and plan, carrying every move still `open` from
the previous plan into the new one. Before showing them, scrub both at
`private` by passing the draft text on stdin:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level private --repo <repo> <<'EOF'
<draft text>
EOF
```

Fix each finding, and run it again until it exits 0, or until the only
findings left are false positives the user chose to keep (see the scrub
levels). Then do the "You still check" column by reading. Show the
coverage table, gaps, moves, and drafts, plus any status change from
Step 3.

On approval:

- append the coverage update to `behavior-coverage.md` (never rewrite
  earlier sections);
- update the `Status` cells in the previous plan to `done (wins/NN)` or
  `dropped (<reason>)`;
- write `plans/<today>.md`. If that file already exists, append a new
  section to it instead of overwriting it.

Then run the scrub check again on every file you changed, by absolute path:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level private --repo <repo> <file>...
```

Fix each finding on a line this run added, and run it again until only
findings on lines that were there before remain (none means exit 0), or
until the only findings left are false positives the user chose to keep (see
the scrub levels). Report those to the user; do not rewrite them. List what
you removed.

Before asking to commit, show what changed, new files included:

```bash
git -C <repo> status --short
git -C <repo> add -N <new files>
git -C <repo> diff --stat
```

If the user declines to commit, undo the `add -N` with `git -C <repo> reset
-- <those files>`.

Ask before committing.

## Rules

- A move counts as evidence only once its artifact exists.
- Never invent an instance or upgrade a confidence label.
- If a draft feedback request or a quote would include something
  `never_write` lists, replace only that span with `[redacted]` and keep
  every other word as it was.
- Never record anything `never_write` lists.
- Never send a message.
