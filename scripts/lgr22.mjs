#!/usr/bin/env node
// Rebuild the `lgr22` source from Skolverket's public Syllabus API.
//   node scripts/lgr22.mjs            # check the data against the API
//   node scripts/lgr22.mjs --write    # then: npm run alignments:generate
// Descriptions are the source wording; only markup, soft hyphens and
// whitespace are normalized. English titles are unofficial translations
// (scripts/lgr22-titles.json).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SLUG = 'lgr22';
const API = 'https://api.skolverket.se/syllabus/v1/subjects/';
const TITLES = JSON.parse(readFileSync(new URL('./lgr22-titles.json', import.meta.url)));

// Each response carries request timestamps, so the hash covers its `subject`
// object only, as JSON.stringify writes it.
export const SUBJECTS = [
  { api: 'GRGRMAT01', code: 'MA', subject: 'Mathematics', years: ['1-3', '4-6'], sha256: 'a5b94a0922bc6747401530ff39e1b3adc02247eb8faa0c1c0ec19d6ccc2fe21d' },
  { api: 'GRGRBIO01', code: 'BI', subject: 'Biology', years: ['4-6'], sha256: '80ef088be4ae1035c8d209e019d01d4dcfec84ff0e07897f741ac4141f781df8' },
  { api: 'GRGRFYS01', code: 'FY', subject: 'Physics', years: ['4-6'], sha256: 'a08bd311cfff5f493cdfc5ac0ebbf9fda107960bfacf1a3b367bc9fa403ed33e' },
  { api: 'GRGRKEM01', code: 'KE', subject: 'Chemistry', years: ['4-6'], sha256: '114a605fb2ffbfa916db8ec417e2ce33f5932c4ea1ec4bfa60570e44afd43ea7' },
  { api: 'GRGRSVE01', code: 'SV', subject: 'Swedish', years: ['1-3', '4-6'], sha256: '3a2730d1e0a127483f4e79450bf1456f0829e9e50a1f8401f24766ce0262dd5a' },
];
// Years 1–3 teach biology, physics and chemistry as one block, which the API
// repeats, word for word, in all three subjects. It is exported once.
const SCIENCE = { code: 'NO', subject: 'Science', subjectLocal: 'Naturorienterande ämnen' };

const SECTIONS = {
  'Taluppfattning och tals användning': ['TAL', 'Understanding and use of numbers'],
  'Algebra': ['ALG', 'Algebra'],
  'Geometri': ['GEO', 'Geometry'],
  'Sannolikhet och statistik': ['SAN', 'Probability and statistics'],
  'Samband och förändring': ['SAM', 'Relationships and change'],
  'Problemlösning': ['PRO', 'Problem solving'],
  'Året runt i naturen': ['ARS', 'The year round in nature'],
  'Kropp och hälsa': ['KRO', 'Body and health'],
  'Kraft och rörelse': ['KRA', 'Force and motion'],
  'Material och ämnen': ['MAT', 'Materials and substances'],
  'Systematiska undersökningar': ['SYS', 'Systematic investigations'],
  'Natur och miljö': ['NAT', 'Nature and environment'],
  'Systematiska undersökningar och granskning av information': ['SYS', 'Systematic investigations and examination of information'],
  'Fysiken i naturen och samhället': ['FYS', 'Physics in nature and society'],
  'Kemin i naturen, i samhället och i människokroppen': ['KEM', 'Chemistry in nature, in society and in the human body'],
  'Läsa och skriva': ['LAS', 'Reading and writing'],
  'Tala, lyssna och samtala': ['TAL', 'Speaking, listening and conversing'],
  'Texter': ['TEX', 'Texts'],
  'Språkbruk': ['SPR', 'Language use'],
  'Informationssökning och källkritik': ['INF', 'Information searching and source criticism'],
};

// Pupils start year 1 in the calendar year they turn 7.
const AGES = { '1-3': [7, 10], '4-6': [10, 13] };

export const clean = html => html.replace(/<[^>]+>/g, ' ').replaceAll('\u00ad', '')
  .replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

export const subjectHash = subject => createHash('sha256').update(JSON.stringify(subject)).digest('hex');

export function parseBlock(html) {
  const items = [];
  let section = null;
  for (const [, tag, body] of html.matchAll(/<(h4|li)\b[^>]*>(.*?)<\/\1>/gs)) {
    if (tag === 'h4') section = clean(body);
    else {
      assert(section, `item outside a section: ${body}`);
      items.push({ section, description: clean(body) });
    }
  }
  return items;
}

function records({ code, subject, subjectLocal }, years, html) {
  const counts = {};
  return parseBlock(html).map(({ section, description }) => {
    assert(SECTIONS[section], `unknown section: ${section}`);
    const [sectionCode, sectionEn] = SECTIONS[section];
    counts[sectionCode] = (counts[sectionCode] ?? 0) + 1;
    const itemCode = `${code}-${years}-${sectionCode}-${String(counts[sectionCode]).padStart(2, '0')}`;
    const [from, to] = years.split('-').map(Number);
    return {
      key: `${SLUG}:${itemCode}`, code: itemCode,
      data: {
        title: TITLES[itemCode], description, subject, subjectLocal,
        section: sectionEn, sectionCode, sectionLocal: section,
        level: `Years ${from}–${to}`, levelLocal: `Årskurs ${from}–${to}`,
        yearLevels: Array.from({ length: to - from + 1 }, (_, i) => String(from + i)),
        ageTypicalStart: AGES[years][0], ageTypicalEnd: AGES[years][1],
      },
    };
  });
}

/** `subjects` maps each API code to its response's `subject` object. */
export function build(subjects) {
  const block = (api, years) => subjects[api].centralContents.find(c => c.year === years).text;
  const science = ['GRGRBIO01', 'GRGRFYS01', 'GRGRKEM01'].map(api => block(api, '1-3'));
  for (const html of science) assert.deepEqual(parseBlock(html), parseBlock(science[0]), 'years 1–3 science differs between subjects');
  const topics = SUBJECTS.flatMap(s => s.years.flatMap(years =>
    records({ ...s, subjectLocal: subjects[s.api].name }, years, block(s.api, years))));
  topics.splice(topics.findIndex(t => t.code.startsWith('BI-')), 0, ...records(SCIENCE, '1-3', science[0]));
  return source(topics);
}

export function source(topics) {
  return {
    slug: SLUG, country: 'SE',
    name: 'Läroplan för grundskolan (Lgr22), centralt innehåll, årskurs 1–6 / Swedish compulsory school curriculum, core content, years 1–6',
    version: 'SKOLFS 2010:37 in the wording in force from 2022-07-01 (Lgr22); Syllabus API subject versions 14 (Matematik, Biologi, Fysik, Kemi) and 15 (Svenska), retrieved 2026-12-22',
    sourceUrl: 'https://www.skolverket.se/undervisning/grundskolan/laroplan-lgr22-for-grundskolan-samt-for-forskoleklassen-och-fritidshemmet',
    textIncluded: true,
    license: 'Verbatim standard text included: an official statute text, not subject to copyright under 9 § of the Swedish Copyright Act (1960:729). English titles are unofficial translations (CC BY-SA 4.0). See PROVENANCE.md.',
    topicCount: topics.length, topics,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const subjects = Object.fromEntries(await Promise.all(SUBJECTS.map(async ({ api, sha256 }) => {
    const response = await fetch(API + api, { signal: AbortSignal.timeout(30_000) });
    assert(response.ok, `${api}: HTTP ${response.status}`);
    const { subject } = await response.json();
    assert.equal(subjectHash(subject), sha256, `${api} differs from the reviewed snapshot`);
    return [api, subject];
  })));
  const built = build(subjects);
  assert.deepEqual(built.topics.map(t => t.code).sort(), Object.keys(TITLES).sort(), 'titles and records differ');
  const path = fileURLToPath(new URL('../data/curriculum-standards.json', import.meta.url));
  const catalogue = JSON.parse(readFileSync(path, 'utf8'));
  const at = catalogue.curricula.findIndex(c => c.slug === SLUG);
  if (process.argv.includes('--write')) {
    if (at < 0) catalogue.curricula.push(built); else catalogue.curricula[at] = built;
    catalogue.curriculumCount = catalogue.curricula.length;
    writeFileSync(path, JSON.stringify(catalogue, null, 2) + '\n');
  } else {
    assert.deepEqual(catalogue.curricula[at], built, 'data differs from the API');
  }
  console.log(`${built.topicCount} records`);
}
