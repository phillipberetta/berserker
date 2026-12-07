# BERSERKER

**Usability and access-to-justice tools for borrower rights, account reconciliation, evidence review and authorized handoff.**

[KUSANAGI](https://github.com/phillipberetta/kusanagi) is the public factfinding layer; BERSERKER is the separate usability layer. Neither changes the truth status of evidence or authorizes legal action.

## First implementation — 0.1
Open index.html locally. Import a KUSANAGI ledger, select a finding, distinguish its documented observation from inference, add a user chronology and requested correction, and export a draft review packet with an optional SHA-256 manifest. No network request, persistence, account access or filing is built into the page. The example is explicitly fictional. See [handoff contract](docs/handoff.md).

Run node test.js (optionally pass a local KUSANAGI seed.json). The deterministic import/packet logic has passed eight connector-side checks against the current public seed; the browser UI is not yet tested.

Next: account-ledger reconciliation using actual documented histories, accessible deadline and authority routing, evidence-to-claim mapping, reviewable draft submissions, and independently evaluated integrations. Keep all private inputs off public GitHub. No deployment or paid service has been authorized. Original armor specification was not recovered; this is a new reconstruction.
