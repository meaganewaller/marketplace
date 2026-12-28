# career-evidence

Four skills that turn client work into promotion evidence and artifacts,
without leaking what the client would not want shared.

| Skill | Does |
| --- | --- |
| `evidence-mine` | Mines a date range of your work into win files, ledger rows, open questions, and backlog candidates |
| `evidence-coach` | Recomputes coverage per behavior, names gaps, suggests a few cheap moves, drafts feedback asks |
| `evidence-writeup` | Drafts a case study, decision record, talk outline, blog draft, or client doc for one audience |
| `evidence-packet` | Drafts one packet answer per behavior, every sentence traced to a win or ledger row |

Nothing is sent, posted, published, or committed without your yes.

## Setup

1. Keep your evidence in a **private** git repository.
2. Add your employer's promotion criteria to it, for example `criteria/staff.md`.
3. Add `career.yml` at its root:

   ```yaml
   engagement: "Client: workstream name"
   client: ClientName
   criteria: criteria/staff.md
   packet_due: 2027-03-01
   since: 2026-10-13
   people: []            # names to remove at the public level
   sources:
     github: { repo: org/repo, author: me }
     linear: { assignee: me }
     slack: { from: me, mentions: me }
     drive: { owner: me }
   never_write:          # prose rules the model enforces, or patterns the script enforces
     - customer or end-user identifiers
     - { pattern: "\\bSECRET-[0-9]+\\b", label: secret-ids }
   never_read:           # no skill, subagent, or tool may open these
     - ~/Documents/licensed-docs/
   ```

4. Set `CAREER_EVIDENCE_REPO` to the repo's path in every Claude config
   that will run the skills (the `env` block of that config's
   `settings.json`). The `never_read` hook only works when it can find
   `career.yml` this way or from the working directory.
5. Install the plugin in each of those configs. It needs `bun` on `PATH`.

`fixture_sources: <dir>` replaces `sources` for evals and dry runs: the
miner reads saved JSON from that directory and calls no connector.

## Checks you can run by hand

```bash
bun plugins/career-evidence/scripts/config.ts --repo ~/path/to/evidence
bun plugins/career-evidence/scripts/scrub.ts --level internal --repo ~/path/to/evidence draft.md
```
