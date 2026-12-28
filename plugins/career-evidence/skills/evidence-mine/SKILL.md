---
name: evidence-mine
description: >
  Mines a date range of the user's client work (pull requests, reviews
  given and received, tickets, chat messages and replies, documents) into
  their private promotion evidence repository: new win files, verbatim
  corroboration-ledger rows, open questions, and backlog candidates, all
  scrubbed to the repo's confidentiality rules. Use whenever the user asks
  to "mine my evidence", "catch up my evidence", "record what I did",
  "add this to my promotion evidence", or "mine the last two weeks", even
  if they never say promotion. Not for gap analysis (evidence-coach),
  shareable write-ups (evidence-writeup), or packet answers
  (evidence-packet).
---

# Evidence mine

Records what happened. It never judges coverage; `evidence-coach` does.

## Before anything

1. Load the config. If the user named the evidence repo, pass it:

   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/config.ts" [--repo <dir>]
   ```

   On exit 1, show the message and stop.
2. Read [the formats](../../references/evidence-format.md) and
   [the scrub levels](../../references/scrub-levels.md).
3. Note `neverRead`. Never open those paths with any tool, Bash included
   (`cat`, `grep`, `find`, `head`). A hook blocks Read, Grep, and Glob on
   them only when `CAREER_EVIDENCE_REPO` points at this repo, or is unset
   and the session's working directory is inside it. If the user passed the
   repo with `--repo` from elsewhere, nothing blocks: the rule is entirely
   yours to keep, so suggest they set `CAREER_EVIDENCE_REPO`. If a source
   links into one, record that a link exists and nothing else.
4. Note `criteriaPresent`. If false, map behaviors as "unmapped (criteria
   file missing)" and say so at the end.
5. The range is `since` to today unless the user gave one. Narrow to a
   topic if they asked.

`wins/` and the other evidence files, the scrub check's file arguments, and
git commands are all rooted at the config's `repo` path. The scrub script
resolves file arguments against the working directory, so pass it absolute
paths.

## Step 1: Gather with a subagent

Dispatch one general-purpose subagent. Give it this brief, filled in:

```text
Collect the user's work from <start> to <end> for a private promotion
evidence repo. <If fixtureSources: Read only the JSON files in
<fixtureSources>. Call no connector or MCP tool.> <Else: Use these
sources: <sources from config>.>

Collect: pull requests the user authored (number, title, merged date,
linked tickets, review comments by others with author, affiliation, and
exact words); reviews the user gave (PR number, author, date, one-line
summary); tickets the user created, was assigned, or commented on (ID,
title, dates); the user's chat messages plus replies and mentions about
their work (exact words, author, role, affiliation, date, and the kind of
place: DM, group DM, channel thread; never the channel name); documents
the user owns (title, date, one-line purpose).

Never open these paths, by any tool: <neverRead>. If a source links to
one, report only that a link exists.
Remove from everything you return: class, method, table, and flag names;
file paths; commit SHAs; branch names; email addresses; chat user IDs;
schema and infrastructure figures; customer or end-user identifiers; and
<never_write entries>.
Allowed: PR numbers, ticket IDs, short error IDs, people's names, verbatim
quotes, aggregate counts.
If a quote contains something to remove, replace only that span with
[redacted], keep every other word exact, and say in the summary that it was
redacted.
Return a JSON list of findings: { kind, ref, date, title, summary,
people: [{ name, role, affiliation }], quote?: exact words }.
Return findings only, no commentary.
```

## Step 2: Group into candidate wins

- A win is one outcome, not one PR. Several PRs and tickets toward one
  outcome are one win. A later use of the same work with a different
  outcome is its own win.
- Duplicates: grep `wins/` for each candidate's PR numbers and ticket IDs.
  If one win file already cites all of them, drop the candidate and say
  "already in wins/NN". If it cites some, propose an `## Update` section
  on that file instead of a new win.
- Behaviors: use only names from the criteria file. Say why each fits in
  one clause.
- Confidence: use the labels exactly as defined. A user's own account is
  `SELF-REPORTED` even when it sounds certain.
- Honest negatives: rework, change requests, reverts, and corrective
  feedback go with the win they belong to.
- Quotes from people other than the user become ledger rows.
- Measured or repeated problems the client has not contracted for become
  backlog candidates.

## Step 3: Show the list and stop

Show a table: number, title, dates, refs, likely behaviors, confidence,
and what it rests on. Under it: "Ledger rows: N", "Open questions: N",
"Backlog candidates: N", and any "already in wins/NN" drops. Ask the user
to merge, split, drop, or rename. Write nothing until they approve. If
this session cannot write files, stop here.

## Step 4: Write

After approval, write in the formats file's shapes:

- one `wins/NN-slug.md` per approved candidate, or an `## Update` section
  on an existing win;
- ledger rows, quotes verbatim;
- an `## Added YYYY-MM-DD` tier in `open-questions.md` for every
  `SELF-REPORTED` or `NEEDS CONFIRMATION` claim;
- backlog files and readiness rows;
- an `## Update YYYY-MM-DD` section in the README.

Do not edit `behavior-coverage.md`.

## Step 5: Scrub, then show the diff

Run the scrub check at `private` on every file you changed, by absolute
path:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level private [--repo <dir>] <file>...
```

Fix each finding on a line this run added, and run it again until only
findings on lines that were there before remain (none means exit 0), or
until the only findings left are false positives the user chose to keep (see
the scrub levels). Report those to the user; do not rewrite them. Then do
the "You still check" column by reading what you added, and list what you
removed.

Show what changed, new files included:

```bash
git -C <repo> status --short
git -C <repo> add -N <new files>
git -C <repo> diff --stat
```

If the user declines to commit, undo the `add -N` with `git -C <repo> reset
-- <those files>`.

Add a short summary, then ask two separate questions: commit these changes?
Move `since` in `career.yml` to <end date>? Do neither without a yes.
Commit as `evidence: mine <start> to <end>`.

## Rules

- Never raise a confidence label without the artifact behind it.
- Never present a paraphrase as a quote.
- If a quote contains something `never_write` lists, or anything else
  removed at `private`, replace only that span with `[redacted]`, keep every
  other word exact, and note that it was redacted.
- Never record anything `never_write` lists.
- Never send, post, or share anything.
- After writing, offer `evidence-coach` to recompute coverage.
