# Changelog

All notable changes to the Marble Skill Taxonomy dataset are documented here.
Dataset releases are versioned independently of the taxonomy `version` field
(the underlying taxonomy is `v1`).

## [Unreleased]

- Add the Russian federal work programme for primary Mathematics (`ru-frp-2023`, классы 1–4) as a standards source: 77 content-element records from «Содержание обучения» with verbatim Russian text, sentence split, the Ministry's кодификатор numbering and English glosses, bringing the catalogue to 22 sources / 8,798 standards/source-position records. Full text under Civil Code Art. 1259(6) (official documents); reasoning, code scheme and attribution notice in PROVENANCE.md; reproducible parser and source hashes in [ru-frp-2023-json](https://github.com/YKnowMe/ru-frp-2023-json). Standards only: no topics, alignments or prerequisite edges are changed.

- Publish 3,733 scoped alignment contexts: 571 global, 50 framework and 3,112 jurisdiction contexts, retaining exact age bands and all 7,048 existing known topic–standard pairs. Add 14 reviewed primary associations on six existing English topics (7,062 total), with no new topics, claim changes or prerequisite changes. Record explicit dispositions for 41 unresolved legacy occurrences and preserve 95 jurisdiction age-only contexts. Add public local artifact generation and CI; research content and original export timestamps remain unchanged. See the [baseline decisions and limits](reports/scoped-alignment-baseline-2026-11-04.md). No live DB or authority cutover is implied.

- Map Ontario Grade 6 Language with 313 links across 168 topics: reuse 165 existing topics, add three focused whole claims, correct suffix evidence and add one hard plus seven soft prerequisites. Preserve old topic IDs, links and dependencies; retain 55 Full / 4 Partial specific expectations and explicit resource/performance conditions. Refresh the verified staging export (1,861 topics / 4,003 dependencies / 7,048 published links), preserve research records and publish the [code-by-code review](reports/ontario-grade6-language-2026-11-02.md).

- Map Ontario Grade 5 Language with 306 links on 161 existing topics and no additions. Preserve complete mastery claims; soften four unnecessary prerequisites and add the genuine sentence-combining core. Record 55 Full / 4 Partial specific expectations, preserve resource/performance conditions, and publish the [code-by-code review](reports/ontario-grade5-language-2026-11-02.md).

- Map Ontario Grade 7 Mathematics after auditing 52 specific and 12 overall expectations: 252 pairs on 171 existing topics and two spatial additions (solid symmetry and perspective drawing). Reuse existing square roots, repair two prerequisite gates and preserve old content, pairs, learner state and research. Refresh the verified staging export (1,852 topics / 3,979 edges); publish the [code-by-code report](reports/ontario-grade7-mathematics-2026-10-27.md).

- Map Ontario Grade 6 Mathematics after auditing 51 specific and 12 overall expectations: 244 pairs on 173 existing topics and five additions (two procedures, one focused extraction, two financial-content claims). Preserve all old topic bodies, pairs, learner records and research; repair three prerequisite gates. Refresh the verified staging export (1,850 topics / 3,967 edges); publish the [code-by-code report](reports/ontario-grade6-mathematics-2026-10-27.md).

- Map Ontario Grade 5 Mathematics after auditing 51 specific and 12 overall expectations: 190 pairs on 145 existing topics and three additions (stacked bars, tax categories/collectors, focused orthographic views). Preserve every old mastery body, curriculum pair, learner record and research record; repair unnecessary prerequisites. Refresh the verified staging export (1,845 topics / 3,941 edges); publish the [code-by-code report](reports/ontario-grade5-mathematics-2026-10-24.md).

- Map Ontario Grade 4 Mathematics after auditing 48 specific and 12 overall expectations: 186 pairs on 126 existing topics and four new claims (two gaps, two focused extractions). Repair unnecessary prerequisites and add eight source-backed foundation components. Preserve old topic bodies, all old pairs, learner records and research. Refresh the verified staging export (1,842 topics / 3,919 edges); publish the [code-by-code report](reports/ontario-grade4-mathematics-2026-10-24.md).

- Map Ontario Grade 3 Mathematics onto 114 existing topics with 155 topic-code pairs after auditing 46 specific and 12 overall expectations. Add no topics; extend the existing congruence concept to 3D matching, repair unnecessary prerequisite gates and add two source-backed foundation alignments. Preserve all old pairs, learner records and research. Refresh the verified staging export (1,838 topics / 3,887 edges); publish the [code-by-code report](reports/ontario-grade3-mathematics-2026-10-23.md).

- Map Ontario Grade 2 Mathematics after a reuse-first audit of 39 specific and 12 overall expectations. Add four focused elementary claims extracted from broader topics and one concurrent-code skill; clarify three existing evidence items and repair unnecessary prerequisite gates. Preserve all existing curriculum pairs, learner records and research. Refresh the verified staging export (1,838 topics / 3,878 edges); publish the [code-by-code report](reports/ontario-grade2-mathematics-2026-10-23.md).

- Complete the Australian retrospective cleanup: retire 106 of 314 additions, retain 208 with focused claims, and add seven missing focused skills/procedures (net 99 fewer topics than the audited 1,932-topic staging baseline). Redistribute clauses before retiring IDs; publish flattened destinations, all 314 + 14 decisions and nine source-issue closures. Correct weak associations and replace blanket Full claims with current mappings and explicit review limits. Preserve observed learner data and history; reconcile only the 52 explicitly approved inherited estimates. Refresh the verified staging projection (1,833 topics / 3,846 edges), derived centrality, research binding and checksums.
- Include the previously ingested Ontario elementary catalogue: nine official documents / 3,862 expectations, bringing the catalogue to 17 sources / 7,743 expectations. Ontario exports codes and official links only. Grade 1 Mathematics authoring remains a focused pass; catalogue availability is not a whole-curriculum coverage claim.

Earlier entries below are historical authoring snapshots. Their Australian Full labels are superseded by the current mapping reports and the explicit review limits above.


- Correct three existing nutrition teaching-research records to distinguish food groups from nutrients across teaching text, activities, representations and assessment; align balanced-plate activities with healthy-eating guides and keep citation links consistent. Update canonical source records and the public projection together, retaining identities and coverage counts.

- Complete Australian Foundation–Year 6 Design and Technologies coverage: all 29 standards Full, with 111 alignments across 78 topics. Add 30 topics and 89 prerequisites within existing Science, Life Skills and Geography subjects, including shared Design & Technology and Food & Cooking domains. Correct food-group versus nutrient terminology in three existing nutrition topics, and qualify two overstated claims. All 593 content descriptions in the agreed seven-area scope are now Full; publish a verified scope summary. PE, Arts, Languages, elaborations and achievement standards remain excluded. Preserve existing IDs, curriculum links, prerequisites and teaching-research records; refresh centrality, coverage and checksums.

- Complete Australian Foundation–Year 6 Digital Technologies coverage: all 38 standards Full, with 93 alignments across 74 topics. Add 38 Computing topics and 98 prerequisites; introduce six shared domains and move three existing general Computing topics out of Artificial Intelligence without changing their IDs or content. Reuse Mathematics algorithms, English digital creation and research, and existing design, privacy and citizenship topics. Preserve existing curriculum links, prerequisites and teaching-research records; refresh centrality, coverage and checksums.

- Complete the selected Australian Foundation–Year 6 Health strand: all 32 Personal, social and community health standards Full, with 117 alignments across 79 topics. Add 25 topics and 62 prerequisites within existing subjects, reuse two HASS-authored topics, and extend an existing discrimination topic with an implemented inclusion action. Review body-safety and online-reporting wording. Preserve all existing IDs, curriculum links, prerequisite edges and teaching-research records; refresh centrality, coverage and dataset checksums. PE remains excluded.

- Complete Australian Foundation–Year 6 HASS coverage: all 89 standards Full, with 210 alignments across 124 topics. Add 54 topics across shared subjects, introduce Geography with reusable domains, extend two existing Historical Thinking topics instead of duplicating them, and move three map topics from Mathematics to Geography while preserving their curriculum links. Separate bundled timeline/map and day/symbol/festival requirements. Publish the cross-country authoring policy and decision review. Preserve existing topic IDs, curriculum links, prerequisite edges and teaching-research records; refresh centrality, research coverage and dataset checksums.

- Fill the Australian Foundation–Year 6 Science gaps with 24 new topics and 63 prerequisite links, including safe investigations, comparisons of predictions and findings, observations and models, properties of materials, heat, changing landforms, habitat conditions, planetary patterns and seasons. The reviewed Science report now marks all 77 standards Full, with 245 alignments across 131 topics. Add a digital-observation link from the existing Mathematics data topic; preserve existing topic content, curriculum links and prerequisite edges. Refresh derived centrality, research coverage and dataset checksums; teaching-research records are unchanged.

- Fill the Australian Foundation–Year 6 English gaps with 82 new topics and 193 prerequisite links, including Australian and First Nations literature, phoneme manipulation, digital navigation, multimodal creation, comprehension, handwriting and presentations. The reviewed English report now marks all 189 standards Full, with 630 links across 267 topics. Shared learning brings Science to 46 Full / 30 Partial / 1 Missing and Digital Technologies to 6 / 20 / 12. Preserve existing topic content, curriculum links and prerequisite edges; refresh derived centrality, research coverage and dataset checksums. Teaching-research records are unchanged.

- Add explicit eighths-of-events learning to the Year 2 fractions-of-time topic, with a 16-minute activity split into eight equal 2-minute parts and a prerequisite on eighths. Clarify the $7 virtual-payment task as a $5 note plus a $2 coin. Mathematics coverage remains 139 Full; refresh graph centrality and dataset checksums.

- Fill the documented Australian Foundation–Year 6 Mathematics gaps with 61 new topics and 149 prerequisite links, including virtual manipulatives, Australian currency, algorithms, digital tools, geometry and statistical investigations. The reviewed Mathematics report now marks all 139 standards Full, with 442 links across 325 topics. Shared learning also closes three Digital Technologies and two Science standards and adds HASS map coverage. Replace five pounds-based Australian maths links with Australian-currency coverage; preserve all non-Australian links and existing topic content. Refresh derived centrality, research coverage for the new topics and dataset checksums; teaching-research records are unchanged.

- Align Australian Foundation–Year 6 Design and Technologies with 79 links across 48 existing topics. Publish a code-by-code audit of all 29 standards: 3 fully covered, 26 partly covered and 0 missing. Preserve existing curriculum links, topic content and prerequisite edges; refresh approximate age spans and the teaching-research topic-file binding.

- Align Australian Foundation–Year 6 Digital Technologies with 47 links across 30 existing topics. Publish a code-by-code audit of all 38 standards: 2 fully covered, 23 partly covered and 13 missing. Preserve existing curriculum links and topic content; correct two prerequisite directions around Foundation pictograms, refresh derived centrality and approximate age spans, and update the teaching-research topic-file binding.

- Align selected Australian Foundation–Year 6 Health content with 84 links across 52 existing topics. Review all 32 Personal, social and community health standards: 11 fully covered, 19 partly covered and 2 missing. Exclude the 27 PE standards. Preserve existing curriculum links, topic content and prerequisite edges; refresh approximate age spans and the teaching-research topic-file binding.

- Align Australian Foundation–Year 6 HASS with 144 links across 66 existing topics. Publish a code-by-code audit of all 89 standards: 39 fully covered, 23 partly covered and 27 missing. Preserve existing curriculum links, topic content and prerequisite edges; refresh approximate age spans and the teaching-research topic-file binding.

- Align Australian Foundation–Year 6 Science with 208 links across 103 existing topics. Publish a code-by-code audit of all 77 standards: 43 fully covered, 33 partly covered and 1 missing. Preserve existing curriculum links, topic content and prerequisite edges; refresh approximate age spans and the teaching-research topic-file binding.

- Align Australian Foundation–Year 6 English with 540 links across 185 existing topics. Publish a code-by-code audit of all 189 standards: 110 fully covered, 76 partly covered and 3 missing, with explicit gaps for partial matches. Preserve existing curricula, topic content and prerequisite edges; refresh approximate age spans and the teaching-research topic-file binding.

- Align Australian Foundation–Year 6 Mathematics with 370 links across 266 existing topics, preserving existing curricula and prerequisite edges. Publish a code-by-code audit: 95 standards fully covered, 37 partly covered and 7 missing. Refresh approximate topic age spans and the teaching-research topic-file binding.

- Add 620 Australian Curriculum v9 Foundation–Year 6 content descriptions (`acara-v9`) from Marble's canonical standards catalogue, bringing the total to 8 curricula and 3,881 standards. Correct five Foundation Science inquiry strand assignments and restore six standards missed by the contributor's parser. Retain the existing graph and topic alignments; candidate Australian mappings are not included.
- Correct five later-age prerequisites and two adjacent dependency relationships, replacing later reinforcement with earlier foundational skills.
- Adjust the approximate starting age for Drawing Force Diagrams from 7 to 8 and regenerate graph centrality; retain teaching-research content while refreshing its topic-file checksum binding.
- Remove seven stale Science cluster summaries whose domains contain no topics, leaving 176 clusters.
- Validate that every cluster subject/domain pair exists among topics, with regression coverage for orphaned domains and subject mismatches.
- Add 1,051 teaching-research records for Science (547) and Mathematics (504), joined by stable topic ID, with explicit coverage for the other 540 topics.
- Align research after the chart split: pie-only teaching/assessment, restored earlier line-graph scope, a new construction-and-interpretation record, and corrected downstream assessment recovery routes.
- Publish portable learning guidance with activities, learner actions, feedback and evidence links; retain original pedagogy, assessment and historical source-verification metadata.
- Add teaching-research JSON Schema, cross-file/evidence-link validation, regression checks and a topic-file checksum binding.
- Mark curriculum-text publication omissions inline and by field path; exclude private database IDs, learner data and migration audit artifacts.
- Separate pie-chart and line-graph coverage: retain `mt_bESTSBB0wK` for pie charts and add `mt_HlNSurPVDp` for line graphs.
- Correct the earlier line-graph problem-solving topic's title and description; revise prerequisites and downstream links for the split.
- Restore 330 previously authored curriculum links by normalizing legacy alignment identifiers, including the UK Year 6 chart standard on both chart topics.
- Use discrete/continuous-data presentation as the prerequisite for later grouped-data charts; clarify their pie-chart prerequisite reason.
- Regenerate the canonical export and centrality scores: 1,591 topics and 3,225 dependencies.

## [1.0.0] — 2026-07-08

Initial public release.

### Included
- **1,590 micro-topics** across 8 subjects (`data/topics.json`).
- **3,221 prerequisite dependencies** with `hard`/`soft` strength + reasons (`data/dependencies.json`).
- **7 curricula / 3,261 standards** with 1,859 topic↔standard links (`data/curriculum-standards.json`).
- **183 domain clusters** (`data/clusters.json`).
- JSON Schemas + a dependency-free validator.

### Curriculum text shipped
- **Full text:** UK National Curriculum (OGL v3.0), Common Core ELA + Math (CCSS Public License).
- **Codes only** (verbatim text omitted pending rights clearance): NGSS K-5 + Middle School, C3 Framework, IB PYP PSPE. See [PROVENANCE.md](PROVENANCE.md).

### Excluded
- Semantic embeddings (derived / recomputable).
- All per-child and user data (never published).
