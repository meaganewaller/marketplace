---
name: evidence-writeup
description: >
  Turns one or more wins from the user's promotion evidence repository
  into a shareable artifact for one audience (internal to their employer,
  public, or the client): a case study, decision record, talk outline,
  blog draft, or client doc, scrubbed to that audience's level. Use when
  the user asks to "turn this work into a case study", "write a talk
  outline", "draft a blog post about", "write this up for the client",
  or "make a decision record from". Not for recording work
  (evidence-mine) or packet answers (evidence-packet).
---

# Evidence write-up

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
3. Confirm three inputs, asking only for what is missing: which wins, the
   audience (`internal`, `public`, `client`), and the form (case study,
   decision record, talk outline, blog draft, client doc).
4. Read [the formats](../../references/evidence-format.md),
   [the scrub levels](../../references/scrub-levels.md), the chosen win
   files, their ledger rows, and the criteria if present.

Win files, `writeups/`, `open-questions.md`, the scrub check's file
arguments, and git commands are all rooted at the config's `repo` path. The
scrub script resolves file arguments against the working directory, so pass
it absolute paths.

## Step 1: Frame around judgment

Whatever the form, the reader should come away knowing:

1. the problem and why it mattered;
2. the constraints;
3. the options weighed;
4. the decision and its limits;
5. the outcome, stated at its confidence ("supervisors report about
   30% fewer", not "cut 30%", when it is self-reported);
6. what generalizes beyond this client.

Forms: a case study follows that order in prose; a decision record uses
Context, Options, Decision, Consequences; a talk outline is a title, a
one-line promise, and five to seven sections with the point of each; a
blog draft opens with the problem a reader would recognize; a client doc
leads with what the reader can now do or decide.

## Step 2: Write in the user's voice

Use only what the win files and ledger support. Add no claim, figure, or
quote they lack. If the piece needs one, ask for it in a list of questions
at the end of your reply to the user, never inside the artifact. Write
plainly: short sentences, no filler, few em dashes, and the
client's own spelling of its name wherever the audience may see it.

## Step 3: Scrub at the audience's level

Before showing or saving the draft, run the scrub check at the audience's
level by passing the draft text on stdin:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.ts" --level <audience> --repo <repo> <<'EOF'
<draft text>
EOF
```

Fix each finding, and run it again until it exits 0, or until the only
findings left are false positives the user chose to keep (see the scrub
levels). Then do the "You still check" column by reading.

The levels are cumulative:

- At `internal` and at `public`, paraphrase client quotes and attribute them
  by role unless the ledger records consent (`consent to quote: yes,
  YYYY-MM-DD`, see the formats), and remove architecture specifics.
- At `public`, also describe the client generically and end the draft with
  the sign-off checklist.
- If a quoted passage contains something `never_write` lists, replace only
  that span with `[redacted]`. Everything else follows the audience's level.

List what you removed. That list, any questions, and the rest of your reply
reach the same eyes as the draft, so at `internal` and `public` name the
kind of thing removed ("client name", "a PR number"), never the text
itself.

## Step 4: Deliver

Show the draft. If the user wants it saved, write
`writeups/<today>-<slug>.<audience>.md` in the evidence repo and run the
scrub check on it again, by absolute path, at the same level. Offer a
Google Doc only for a client doc, and only create it when asked.

Then offer to add an open question to the evidence repo: "Shared <title>?
With whom? Any response?", so a later mining run can record it. That is a
write, so ask first, and skip it if the user said not to save. On a yes,
draft it in the formats file's open-question shape: under
`## Added YYYY-MM-DD`, a `### <letter or number>. <question>` heading and one
paragraph saying why the answer matters. Before appending it to
`open-questions.md`, scrub only that new text by passing it on stdin:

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

- Never publish, post, or send.
- Never include `never_write` items or anything from a `never_read` path.
