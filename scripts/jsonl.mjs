#!/usr/bin/env node
/**
 * Streaming JSON <-> JSONL converter and reader for os-taxonomy datasets.
 *
 * Usage:
 *   node scripts/jsonl.mjs export <input.json> <output.jsonl> [--field <name>] [--with-meta]
 *   node scripts/jsonl.mjs export-all [--out-dir <dir>] [--with-meta]
 *   node scripts/jsonl.mjs import <input.jsonl> <output.json> [--field <name>]
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { pathToFileURL } from "node:url";

const KNOWN_ARRAY_FIELDS = [
  "topics",
  "dependencies",
  "clusters",
  "alignments",
  "curricula",
  "records",
];

/**
 * Detect the primary collection array in a parsed taxonomy JSON payload.
 */
export function detectCollectionField(data, explicitField) {
  if (Array.isArray(data)) return null;
  if (!data || typeof data !== "object") {
    throw new Error("Expected a JSON array or object");
  }
  if (explicitField) {
    if (!Array.isArray(data[explicitField])) {
      throw new Error(`Field "${explicitField}" is not an array`);
    }
    return explicitField;
  }
  for (const field of KNOWN_ARRAY_FIELDS) {
    if (Array.isArray(data[field])) return field;
  }
  const arrayKeys = Object.keys(data).filter((k) => Array.isArray(data[k]));
  if (arrayKeys.length === 1) return arrayKeys[0];
  throw new Error(
    `Could not uniquely detect collection array (found: ${arrayKeys.join(", ") || "none"}); pass --field`
  );
}

/**
 * Export a taxonomy JSON file to JSONL (one JSON record per line).
 * When `withMeta` is true, writes a leading `{"_meta": {...}}` header line
 * containing the envelope metadata so `importJson()` can round-trip losslessly.
 */
export async function exportJsonl(inputPath, outputPath, { field, withMeta = false } = {}) {
  const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const collectionField = detectCollectionField(raw, field);
  const records = collectionField === null ? raw : raw[collectionField];

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const stream = fs.createWriteStream(outputPath, { encoding: "utf8" });
  let streamError = null;
  const onError = (err) => {
    streamError = err;
  };
  stream.on("error", onError);

  try {
    if (withMeta && collectionField !== null) {
      const meta = {};
      for (const [k, v] of Object.entries(raw)) {
        if (k !== collectionField) meta[k] = v;
      }
      const line = `${JSON.stringify({ _meta: { field: collectionField, envelope: meta } })}\n`;
      if (streamError) throw streamError;
      if (!stream.write(line)) await waitForDrain(stream, () => streamError);
    }
    for (const record of records) {
      if (streamError) throw streamError;
      if (!stream.write(`${JSON.stringify(record)}\n`)) {
        await waitForDrain(stream, () => streamError);
      }
    }
  } catch (err) {
    stream.destroy();
    throw streamError ?? err;
  } finally {
    stream.off("error", onError);
  }

  await new Promise((resolve, reject) => {
    if (streamError) return reject(streamError);
    stream.once("error", reject);
    stream.end((err) => {
      const failure = err ?? streamError;
      if (failure) reject(failure);
      else resolve();
    });
  });

  return { count: records.length, field: collectionField };
}

function waitForDrain(stream, getError) {
  return new Promise((resolve, reject) => {
    const existing = getError?.();
    if (existing) return reject(existing);
    const onDrain = () => {
      stream.off("error", onError);
      const err = getError?.();
      if (err) reject(err);
      else resolve();
    };
    const onError = (err) => {
      stream.off("drain", onDrain);
      reject(err);
    };
    stream.once("drain", onDrain);
    stream.once("error", onError);
  });
}

function isHeaderMetaRecord(parsed) {
  return (
    parsed !== null &&
    typeof parsed === "object" &&
    !Array.isArray(parsed) &&
    "_meta" in parsed &&
    Object.keys(parsed).length === 1 &&
    parsed._meta !== null &&
    typeof parsed._meta === "object" &&
    !Array.isArray(parsed._meta) &&
    typeof parsed._meta.field === "string" &&
    parsed._meta.envelope !== null &&
    typeof parsed._meta.envelope === "object" &&
    !Array.isArray(parsed._meta.envelope)
  );
}

/**
 * Stream records from a JSONL file line by line without loading the full file into memory.
 */
export async function* streamJsonl(jsonlPath, { includeMeta = false } = {}) {
  const fileStream = fs.createReadStream(jsonlPath, { encoding: "utf8" });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });
  let isFirstLine = true;
  try {
    for await (const line of rl) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parsed = JSON.parse(trimmed);
      const isHeaderMeta = isFirstLine && isHeaderMetaRecord(parsed);
      isFirstLine = false;
      if (isHeaderMeta && !includeMeta) {
        continue;
      }
      yield parsed;
    }
  } finally {
    rl.close();
    fileStream.destroy();
  }
}

/**
 * Reconstruct a JSON file from a JSONL file.
 */
export async function importJson(jsonlPath, outputPath, { field } = {}) {
  let meta = null;
  const records = [];
  for await (const item of streamJsonl(jsonlPath, { includeMeta: true })) {
    if (meta === null && records.length === 0 && isHeaderMetaRecord(item)) {
      meta = item._meta;
      continue;
    }
    records.push(item);
  }

  let payload;
  if (meta) {
    const targetField = field ?? meta.field;
    payload = { ...meta.envelope, [targetField]: records };
  } else if (field) {
    payload = { [field]: records };
  } else {
    payload = records;
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  return { count: records.length, field: meta?.field ?? field ?? null };
}

function parseFlags(args) {
  const positional = [];
  let field;
  let outDir = "dist/jsonl";
  let withMeta = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--field" && i + 1 < args.length) field = args[++i];
    else if (arg === "--out-dir" && i + 1 < args.length) outDir = args[++i];
    else if (arg === "--with-meta") withMeta = true;
    else positional.push(arg);
  }
  return { positional, field, outDir, withMeta };
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { positional, field, outDir, withMeta } = parseFlags(rest);

  if (cmd === "export" && positional.length === 2) {
    const res = await exportJsonl(positional[0], positional[1], { field, withMeta });
    console.log(`Exported ${res.count} records to ${positional[1]}`);
    return;
  }
  if (cmd === "export-all") {
    const files = fs
      .readdirSync("data")
      .filter((f) => f.endsWith(".json") && f !== "manifest.json")
      .sort();
    for (const file of files) {
      const outPath = path.join(outDir, file.replace(/\.json$/, ".jsonl"));
      const res = await exportJsonl(path.join("data", file), outPath, { withMeta });
      console.log(`${file} -> ${outPath} (${res.count} records)`);
    }
    return;
  }
  if (cmd === "import" && positional.length === 2) {
    const res = await importJson(positional[0], positional[1], { field });
    console.log(`Imported ${res.count} records to ${positional[1]}`);
    return;
  }

  console.error(
    "Usage:\n" +
      "  node scripts/jsonl.mjs export <input.json> <output.jsonl> [--field <name>] [--with-meta]\n" +
      "  node scripts/jsonl.mjs export-all [--out-dir <dir>] [--with-meta]\n" +
      "  node scripts/jsonl.mjs import <input.jsonl> <output.json> [--field <name>]"
  );
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
