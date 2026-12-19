# CodeWire Education

An independent Guidewire coding reference and structured course for podiatry residents and practicing podiatrists. This is the educational counterpart to the separate personal workbench in `../codewire (spicy)`.

## Open the app

Double-click **Launch CodeWire Education.command** in Finder. It serves this folder at `http://127.0.0.1:4173/` and opens the default browser. Keep its Terminal window open; Control-C stops it. Requires Python 3 (already available on this computer). No package installation or build step.

Alternatively, from this folder:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

The app is local. It has not been published or deployed.

## Included

- Searchable reference: 12 source-linked topics with examples, common errors and documentation prompts; saved topics.
- Four-stage course: foundations, clinic, surgery/recovery, and the coverage conversation. A topic completes after it is marked read and both of its cases are answered correctly.
- 24 original hypothetical cases, with explanations for every answer option. Filter by topic, unanswered or missed cases; retry answers.
- Interactive office MDM aggregation and Medicare global-period calendar. These teach the logic after the relevant classifications are supplied; they do not code an encounter.
- 74,879 official FY 2027 ICD-10-CM descriptions, searched locally. Exact-code priority, punctuation-free code search, description word matching, laterality filter, pagination and copy.
- 13 linked primary resources, with source scope, version/access date, and the portions used.
- Responsive layouts, keyboard navigation, print styles, local progress, and no external font, analytics or API dependencies.

## Content boundaries

This is independent education based on official sources, not an official CMS/AMA product, a CME course, or a claim-submission system. Teaching summaries and cases are prepared for Peter Sorensen, DPM's editorial review. Software tests and source retrieval do not constitute independent coding-expert validation.

Most payment examples are Medicare-specific. First Coast JN wound guidance and Novitas JH/JL nail guidance are explicitly local examples, not Indiana coverage rules. WPS J5/J8 foot-care guidance is identified as an Indiana-relevant local example. Real encounters require the governing rules for their payer, setting, jurisdiction and date.

The diagnosis lookup contains descriptions only. It does not include the Alphabetic Index, Tabular notes, exclusions, sequencing, or coverage rules. Verify those in the official files. Source links are dated; there is no automatic update service. CPT descriptions are paraphrased summaries, not a licensed complete CPT database.

The old quick-reference app is preserved in `archive/`, with a prominent unreviewed-legacy banner. Its data is not used in the new educational edition. Original root `app.js`, `data.js` and `styles.css` are retained but not loaded by the new entry point.

## Source provenance and maintenance

`education-data.js` contains the source registry and lessons; `cases.js` contains the original vignettes. Every lesson references source IDs; each case inherits its lesson's sources.

`sources/2027-code-descriptions-tabular-order.zip` is the original CMS download retrieved October 14, 2026. `sources/icd-manifest.json` records its URL, SHA-256, member hash, release interval, transformation and row count. Rebuild with:

```sh
python3 build_icd.py
```

This generator is intentionally pinned to the reviewed release. A future update must change the archive/member, expected count, provenance, dates, edition-specific lessons and regression examples deliberately; replacing the download alone is insufficient. Check diagnosis releases, CPT/HCPCS changes, PFS indicators, quarterly NCCI edits and MAC revisions separately.

FY 2027 corrections surfaced while rebuilding include distinct plantar-fasciitis entries (M67.A01/M67.A02/M67.A09), complete fibromatosis entries under M72.2, heel unstageable versus deep-tissue-damage descriptions, and chronic venous hypertension with-ulcer descriptions. The new lookup uses the official file rather than the inherited label mappings.

## Verification

```sh
node --check education.js
node --test learning.test.cjs
```

Fourteen tests cover clinically consequential aggregation examples, invalid inputs, calendar boundaries/leap days, code-release corrections, search, corrupt progress, content/source relationships, and archive checksum. Browser verification is recorded in `VALIDATION.md`.

Progress uses `codewire.education.v1` in browser localStorage. It stores topic IDs and case choices only. Switching browsers/origins or clearing storage resets that browser's progress. If storage is unavailable, the app remains usable for the current session. There is no patient-note field.

## Phone version (added December 2026)

This copy adds an installable, offline-capable phone layer without changing desktop layouts:
`mobile.css`, `mobile.js` (bottom navigation, phone scrolling helpers, service-worker registration),
`sw.js` (network-first, offline fallback), `manifest.webmanifest`, `icons/`, and
`vercel.json` (noindex header). On iPhone: open the link in Safari, Share, Add to Home Screen.
Progress and saved sets live in that home-screen app's own storage, separate from Safari's.
