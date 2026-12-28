# Cut double-booked dock windows by detecting conflicts at booking time

Date:                2026-10-06 to 2026-10-20
Engagement:          Larkspur Freight: Dock scheduling (LRK-88) (solo workstream)
Stakes:              Risk: medium. Complexity: medium. Reach: medium. NEEDS CONFIRMATION
                     Reasoning: carriers book through three channels.
People affected:     Dock supervisors at four sites
Behaviors:           **Delivering Outcomes II**: double-bookings fell after release.
Confidence:          EVIDENCED for what shipped. SELF-REPORTED for the drop.

## What was the problem, and why was it a problem?

Carriers could book the same dock window twice.

## What I did

Added a conflict check in WindowSolver::Conflicts against the dock_windows
table and shipped it in PR #412.

## What was the win, and how is it measured?

Double-bookings fell by about 30%, per the supervisors.

## Corroboration

Row 1 of the ledger.

## Evidence trail

PR #412 (2026-10-20), LRK-88.

## Open questions for me

Can the 30% be measured?
