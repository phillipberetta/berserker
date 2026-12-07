# BERSERKER 0.1 — handoff contract

A usability layer for KUSANAGI public-source evidence. This is a new implementation, not a recovered original armor specification.

## Local workflow
1. Open index.html directly in a modern browser. Use the fictional example or download a KUSANAGI JSON ledger and import it explicitly.
2. Read the selected finding and exact source fields. Nulls and missing evidence are preserved. Import rejects duplicate IDs and broken source links.
3. Add only the user chronology and requested correction. Those statements remain separate from research findings and are not validated.
4. Preview the draft, then download JSON and an optional SHA-256 sidecar. Do not publish private notes. The browser does not persist, upload or automatically submit anything.

The packet records the hash of imported raw bytes when Web Crypto is available; the sidecar fingerprints exact exported bytes. Neither is proof of origin, lawful entitlement, completeness, authorship, notice, or performance. File storage, signing, identity, legal review and submission are separate user-controlled operations. Browser downloads remain on disk after clearing the workspace.

## Integration boundary
KUSANAGI is the public factfinding source. BERSERKER consumes explicit local exports and makes no automatic write to KUSANAGI. No backend, telemetry, accounts, Gmail, model API or external service is required. Static hosting may be added separately; do not upload borrower data to a hosted service or enable analytics by default. Replit deployment is not configured.

## Tests
Run node test.js. Optionally supply a local KUSANAGI seed.json path. Current connector-side regression checks against the actual public KUSANAGI seed passed: imports current KUSANAGI seed; preserves observation; preserves null cash flows; separates user notes; rejects duplicate IDs; rejects broken source links; rejects unknown finding; no source mutation. Browser interaction, accessibility review, independent security review and end-to-end evidence delivery have not been tested. No eligibility or deadline calculator and no actual account reconciliation engine are included in this release.
