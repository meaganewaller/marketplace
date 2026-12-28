---
name: evidence-packet
description: >
  Drafts the user's promotion packet from their evidence repository: one
  answer per behavior in their criteria, each with a short claim, the two
  to four strongest instances (corroborated first) citing their win files,
  supporting quotes, and the honest gap, at the internal scrub level and
  within the criteria's word limits. Every sentence traces to a win or
  ledger row. Use when the user asks to "draft my promotion packet",
  "write my answers for each behavior", or "turn my evidence into packet
  answers". Not for gap analysis or planning (evidence-coach).
---

# Evidence packet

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
   <criteria> first; a packet needs the behaviors it answers."
4. If `packetDue` is null, ask for the date before Step 1.
5. Read [the formats](../../references/evidence-format.md),
   [the scrub levels](../../references/scrub-levels.md), the criteria,
   every win, the ledger, the open questions, and the newest coverage
   update in `behavior-coverage.md`.

Win files, `packet/`, `open-questions.md`, the scrub check's file
arguments, and git commands are all rooted at the config's `repo` path. The
scrub script resolves file arguments against the working directory, so pass
it absolute paths.

## Step 1: Pick instances per behavior

For each behavior in the criteria, rank its instances: corroborated by
someone outside the user's team, then corroborated by a colleague, then
evidenced, then self-reported. Leave out instances whose end date falls
outside the criteria's recency window on `packetDue`, and say so in that
behavior's gap. Pick the two to four strongest. If fewer than two remain,
use what there is; never pad. Where a win's `Behaviors` line marks an
instance partial or weak, say so.

## Step 2: Write each section

```markdown
## <Behavior>

<One-paragraph claim: what the user does, shown by the instances below.>

- <Instance in one or two sentences> (wins/NN)
- ...

With consent recorded in the ledger (`consent to quote: yes, YYYY-MM-DD`):

> "<Verbatim quote>" (<role, affiliation>, ledger row N)

Without it, a paraphrase and no quotation marks:

<Role, affiliation> reported that <paraphrase> (ledger row N).

**Gap:** <what is missing, plainly, or "None">
```

For each quote, use one of the two forms and leave out the line that
introduces it. A client quote is verbatim only where the ledger records that
person's consent (`consent to quote: yes, YYYY-MM-DD`, see the formats);
otherwise paraphrase it and attribute it by role. Omit both forms when no
ledger row backs the behavior.

Write in the first person, in the user's voice, with short sentences and few
em dashes. State each outcome at its confidence ("supervisors report about
30% fewer", not "cut 30%", when it is self-reported). Respect the criteria's
word limits, counting the whole section, quotes and gap included. A behavior
with no usable instance gets only a claim-free note and its gap.

## Step 3: Trace every sentence

Check each sentence against a win or ledger row. Drop any that has no
support, and keep a note of the claim. In Step 4 you offer to add each one to
the open questions as "Packet claim without evidence: <claim>".

## Step 4: Scrub and deliver

Before showing or saving the draft, scrub it at `internal` by passing the
draft text on stdin:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level internal --repo <repo> <<'EOF'
<draft text>
EOF
```

Fix each finding, and run it again until it exits 0, or until the only
findings left are false positives the user chose to keep (see the scrub
levels). Then do the "You still check" column by reading: remove
architecture specifics, and check every quotation mark against a recorded
consent. The levels are cumulative, so the `private` checks apply too. If a
quoted passage contains something `never_write` lists, replace only that
span with `[redacted]`.

Show the draft. List what you removed, and any claim you dropped. That list
and the rest of your reply reach the same eyes as the draft, so name the kind
of thing removed ("a PR number", "a table name"), never the text itself.

On request, save the draft to `packet/draft-<today>.md` in the evidence repo,
asking before you overwrite an existing file, and run the scrub check on it
again, by absolute path, at `internal`.

If Step 3 dropped a claim, offer to add it to the open questions. That is a
write, so ask first, and skip it if the user said not to save. On a yes,
draft it in the formats file's open-question shape: under
`## Added YYYY-MM-DD`, a `### <letter or number>. Packet claim without
evidence: <claim>` heading and one paragraph saying why the answer matters.
Before appending it to `open-questions.md`, scrub only that new text by
passing it on stdin:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level private --repo <repo> <<'EOF'
<new open question>
EOF
```

Fix each finding, and run it again until it exits 0, or until the only
findings left are false positives the user chose to keep (see the scrub
levels).

If you wrote anything, show what changed, new files included:

```bash
git -C <repo> status --short
git -C <repo> add -N <new files>
git -C <repo> diff --stat
```

If the user declines to commit, undo the `add -N` with `git -C <repo> reset
-- <those files>`.

Ask before committing.

## Rules

- Never claim an instance without a win file.
- Never upgrade a confidence label; say "self-reported" where it is.
- Never send or share the draft.
- Never include `never_write` items or anything from a `never_read` path.
