# Educational edition source review — October 14, 2026

## Source handling

Official CMS, CDC/NCHS and AMA pages were consulted for the new teaching content. Lessons distinguish code-set conventions, national Medicare policy/education and local contractor guidance. Local interpretations from the personal “spicy” library were not imported as authoritative educational rules.

The downloaded FY 2027 CMS description file supplies all diagnosis search results. The exact download and its hashes are retained in `sources/`; the transformation adds the conventional decimal and preserves each description. This validates provenance and description fidelity, not assignment of a diagnosis to a patient.

## Material findings

| Inherited issue | Educational-edition handling |
|---|---|
| M72.2 used as a combined plantar-fasciitis / fibromatosis shortcut | Uses FY 2027 descriptions; teaches separate M67.A0x fasciitis and M72.2x fibromatosis entries. |
| L89.616 / L89.626 labeled unstageable | Uses official descriptions distinguishing deep tissue damage from L89.610 / L89.620 unstageable ulcers. |
| I87.31x described as without complications; I87.33x as ulcer alone | Uses the actual FY 2027 descriptions. No inherited condition-to-code grouping is used. |
| Broad Q-modifier / systemic-condition rules for nail care | Separates systemic disease, symptomatic mycotic nails and the NCD LOPS pathway. |
| “60 days” presented too broadly | Identifies the WPS local article as the source; does not treat it as a rule for every payer or service. |
| Procedure pairings lacked provenance | Kept only in the labeled legacy archive. New lessons explain reporting questions with linked sources. |
| E/M shortcut could imply a prescription independently sets the visit level | Explains and tests the two-of-three MDM rule, with independent element classification required. |

## Review still requiring human judgment

The original examples and summaries are editorial drafts for Peter Sorensen, DPM. They have not received an independent certified-coder or payer review. Before public release, review their clinical framing, local scope and current source text. No claims, patient records, payer systems or live billing data were used to validate outcomes.

The app deliberately does not claim live NCCI/MUE validation, automatic policy updates, comprehensive CPT coverage, reimbursement prediction, course accreditation or payer endorsement. These are product boundaries, not hidden implementations.
