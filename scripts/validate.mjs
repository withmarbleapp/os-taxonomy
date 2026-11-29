#!/usr/bin/env node
/**
 * validate.mjs — dependency-free integrity check for the dataset.
 *
 * Verifies structure, referential integrity (every edge endpoint and every
 * topic→standard reference resolves), the codes-only invariant, declared
 * counts, and the manifest SHA-256 checksums. Exits non-zero on any failure.
 *
 *   node scripts/validate.mjs
 */

import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkManifestTopicInventory } from './check-manifest-topic-inventory.mjs';
import { checkTeachingResearch, checkResearchArchiveReferences } from './check-public-teaching-research.mjs';
import { findDependencyCycle } from './check-dependency-cycles.mjs';
import { checkTopicCompatibility } from './check-curriculum-alignments.mjs';

const DATA = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const load = (name) => JSON.parse(readFileSync(resolve(DATA, name), 'utf8'));
const bytesOf = (name) => readFileSync(resolve(DATA, name));

const errors = [];
const check = (cond, msg) => {
  if (!cond) errors.push(msg);
};

const topics = load('topics.json');
const deps = load('dependencies.json');
const standards = load('curriculum-standards.json');
const clusters = load('clusters.json');
const manifest = load('manifest.json');

// --- declared counts match reality -----------------------------------------
errors.push(...checkManifestTopicInventory(topics, manifest));
check(deps.edgeCount === deps.dependencies.length, `dependencies: edgeCount ${deps.edgeCount} != ${deps.dependencies.length}`);
check(standards.curriculumCount === standards.curricula.length, `curricula: curriculumCount != length`);
check(clusters.clusterCount === clusters.clusters.length, `clusters: clusterCount != length`);

// --- topic ids + basic field validity --------------------------------------
const TYPES = new Set(['CONCEPTUAL', 'PROCEDURAL', 'REPRESENTATIONAL', 'LANGUAGE', 'META']);
const topicIds = new Set();
for (const t of topics.topics) {
  check(typeof t.id === 'string' && t.id.startsWith('mt_'), `topic id malformed: ${t.id}`);
  check(TYPES.has(t.type), `topic ${t.id}: bad type ${t.type}`);
  check(typeof t.description === 'string' && t.description.length > 0, `topic ${t.id}: empty description`);
  check(Array.isArray(t.evidence), `topic ${t.id}: evidence not array`);
  if (topicIds.has(t.id)) errors.push(`duplicate topic id: ${t.id}`);
  topicIds.add(t.id);
}

// --- standard keys ----------------------------------------------------------
const standardKeys = new Set();
const codesOnly = new Set(standards.codesOnlySources ?? []);
for (const c of standards.curricula) {
  const expectFullText = !codesOnly.has(c.slug);
  check(c.textIncluded === expectFullText, `curriculum ${c.slug}: textIncluded ${c.textIncluded} disagrees with codesOnlySources`);
  check(c.topicCount === c.topics.length, `curriculum ${c.slug}: topicCount != length`);
  for (const s of c.topics) {
    check(s.key === `${c.slug}:${s.code}`, `standard key mismatch: ${s.key}`);
    if (standardKeys.has(s.key)) errors.push(`duplicate standard key: ${s.key}`);
    standardKeys.add(s.key);
    // codes-only invariant: no verbatim text for encumbered sources
    if (!expectFullText) check(!('data' in s), `codes-only source ${c.slug} leaks verbatim text at ${s.key}`);
  }
}

// --- referential integrity: dependencies ------------------------------------
for (const d of deps.dependencies) {
  check(topicIds.has(d.topicId), `dependency references unknown topicId ${d.topicId}`);
  check(topicIds.has(d.prerequisiteId), `dependency references unknown prerequisiteId ${d.prerequisiteId}`);
  check(d.topicId !== d.prerequisiteId, `self-dependency on ${d.topicId}`);
  check(d.strength === 'hard' || d.strength === 'soft', `bad strength ${d.strength}`);
}

// --- prerequisite graph must be acyclic (hard and soft edges) ---------------
const cycle = findDependencyCycle(deps.dependencies);
check(cycle === null, `dependency cycle: ${cycle?.join(' -> ')}`);

// --- referential integrity: topic → standard -------------------------------
let danglingRefs = 0;
for (const t of topics.topics) {
  for (const key of t.standards) {
    if (!standardKeys.has(key)) {
      danglingRefs++;
      if (danglingRefs <= 5) errors.push(`topic ${t.id} references unknown standard ${key}`);
    }
  }
}
if (danglingRefs > 5) errors.push(`…and ${danglingRefs - 5} more unknown standard references`);

// --- referential integrity: cluster → topic subject/domain ------------------
const topicDomains = new Set(topics.topics.map(t => JSON.stringify([t.subject, t.domain])));
for (const c of clusters.clusters) {
  check(topicDomains.has(JSON.stringify([c.subject, c.domain])),
    `cluster ${c.subject} / ${c.domain} (age ${c.ageRangeStart}): no topics in this subject/domain`);
}

// --- teaching research: schema, coverage and exact evidence links -----------
const research = load('teaching-research.json');
const researchSchema = JSON.parse(readFileSync(resolve(DATA, '..', 'schema', 'teaching-research.schema.json'), 'utf8'));
errors.push(...checkTeachingResearch(research, { topics, topicsBytes: bytesOf('topics.json'), manifest, schema: researchSchema }));
const archive = load('archived-teaching-research.json');
errors.push(...checkResearchArchiveReferences(archive, { topics, research }));
if (Object.hasOwn(manifest.counts ?? {}, 'archivedTeachingResearch')) {
  check(manifest.counts.archivedTeachingResearch === (archive.records?.length ?? 0), `manifest archivedTeachingResearch count ${manifest.counts.archivedTeachingResearch} != ${archive.records?.length ?? 0}`);
}
check(Boolean(manifest.files?.['teaching-research.json']), 'manifest missing teaching-research.json checksum');

// Optional during preparation; a declared/present file must be complete and bound.
const ALIGNMENTS = 'curriculum-alignments.json';
const hasAlignments = existsSync(resolve(DATA, ALIGNMENTS));
const declaresAlignments = Object.hasOwn(manifest.files ?? {}, ALIGNMENTS) || Object.hasOwn(manifest.counts ?? {}, 'curriculumAlignments');
check(hasAlignments || !declaresAlignments, 'manifest declares missing curriculum-alignments.json');
if (hasAlignments) {
  const alignments = load(ALIGNMENTS);
  errors.push(...checkTopicCompatibility(alignments, { topics, curriculumStandards: standards }));
  check(Boolean(manifest.files?.[ALIGNMENTS]), 'manifest missing curriculum-alignments.json checksum');
  check(manifest.counts?.curriculumAlignments === alignments?.alignments?.length, 'manifest curriculumAlignments count mismatch');
}

// --- manifest checksums -----------------------------------------------------
for (const [name, meta] of Object.entries(manifest.files ?? {})) {
  if (name === ALIGNMENTS && !hasAlignments) continue; // Missing file already reported above.
  const actual = createHash('sha256').update(bytesOf(name)).digest('hex');
  check(actual === meta.sha256, `checksum mismatch for ${name}`);
  check(bytesOf(name).length === meta.bytes, `byte count mismatch for ${name}`);
}

// --- report -----------------------------------------------------------------
if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `✓ valid — ${topics.topics.length} topics, ${deps.dependencies.length} dependencies, ` +
    `${standardKeys.size} standards, ${clusters.clusters.length} clusters, ${research.recordCount} research records. ` +
    `Referential integrity + checksums OK. Alignment contract: ${hasAlignments ? 'validated' : 'not supplied (preparation mode)'}.`,
);
