# BERSERKER 0.2 handoff

## Inputs and scope

| Input | Review unit |
| --- | --- |
| kusanagi/0.1 | Individual finding and linked sources, table, metric, research lane, source, attachment metadata or event |
| kusanagi/spot/0.1 | One dated market observation or the complete policy object |
| kusanagi/evidence/0.1 | Complete evidence document including predecessor references, measurement gaps and calculations |
| kusanagi/slm-bridge/0.1 | Complete historical comparison with both vintages |
| Markdown | Whole memo as inert text. Links and markup do not execute. |
| SHA-256 | Expected fingerprints for named files, checked against exact imported bytes if Web Crypto is available |
| berserker/settings/0.1 | Optional local context labels in a settings array of distinct strings. A label asserts no event. |

A batch accepts up to 1,000 files and 20 MiB of input. A workspace also has a 20 Mi character limit. Use UTF-8 and unique basenames. Exact repeats of a named file are ignored. A conflicting name, malformed envelope, invalid checked reference or digest mismatch rejects the batch. A missing checksum target stays pending. Check the file panel for unavailable hashes. A sidecar identifies authored files only. It cannot authenticate an underlying source, author or date.

Source IDs are scoped to their file. References in extends remain as cited, without silently joining other records. Locators identify the whole file (/) or an array position or property. Structural checks do not certify every nested assertion. JSON numbers use JavaScript precision. Keep originals for exact numeric spellings. Do not combine overlapping discrepancies or treat missing performance as zero.

## Review and time

Selection is manual. A queue position or a local completion mark changes no evidence status and grants no authority. A repeated claim may share a source across settings. Distinguish what circulated, what could be verified at the decision date, and what was corrected or delivered afterward. Enter dates explicitly. These fields are editable notes, with no trusted timestamp or tamper-proof history.

The optional workload comparison uses the same task and human minutes for all contributors. Time saved equals unassisted time less assisted work, review and rework. Retained time also subtracts extra assignments. For example, 60 minus 20 minus 12 leaves 28 minutes. Assigning 20 more minutes leaves eight. Missing inputs leave the affected result unknown. Negative results remain visible. Record who controlled the time, what inputs were permitted and who supplied or approved new material. No permission, benefit or authorship is inferred.

## Output

The browser exports berserker/review-packet/0.2. Only the selected record, its linked sources where applicable, its provenance, workload and separate user additions enter the draft. The optional sidecar fingerprints the exact downloaded JSON including its final newline. The legacy Node packet function remains available for 0.1 callers. Drafts do not round-trip as evidence imports.

Notes, review order and completion state are session-only. Clearing cannot remove downloaded files or the original inputs embedded in a portable edition. No user data is sent to KUSANAGI. Filing, publication, signing and sharing are separate decisions.

## Verification

Against [KUSANAGI 5473c305](https://github.com/phillipberetta/kusanagi/tree/5473c305bd9a6f5e07ad4242dc717885d744ec9f), the snapshot build read 168 files, exposed 199 review units including 162 Markdown memos and matched two supplied checksums. Local Chromium checks covered batch rejection, note isolation, ordering, preview invalidation, signed differences in minutes, inert markup, narrow-screen layout and exact exported file hashes. No independent accessibility or security audit was performed.
