import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const reportsDir = fileURLToPath(new URL('../reports', import.meta.url));
const ledgerFiles = readdirSync(reportsDir)
  .filter((name) => /^wave\d+.*-retirements-.*\.json$/.test(name))
  .sort();

const mergeMap = new Map();
const retiredSet = new Set();
const splitMap = new Map();

for (const file of ledgerFiles) {
  const doc = JSON.parse(readFileSync(join(reportsDir, file), 'utf8'));
  for (const [from, to] of Object.entries(doc.merges ?? {})) {
    mergeMap.set(from, to);
  }
  for (const id of doc.retired ?? []) {
    retiredSet.add(id);
  }
  for (const [key, to] of Object.entries(doc.splitTransfers ?? {})) {
    splitMap.set(key, to);
  }
}

export function resolveTopic(id) {
  let cur = id;
  const seen = new Set();
  while (mergeMap.has(cur) && !seen.has(cur)) {
    seen.add(cur);
    cur = mergeMap.get(cur);
  }
  return cur;
}

export function resolveSplit(id, standardKey) {
  const tid = resolveTopic(id);
  return splitMap.get(`${tid}|${standardKey}`) ?? tid;
}

export function isRetiredTopic(id) {
  return retiredSet.has(resolveTopic(id));
}
