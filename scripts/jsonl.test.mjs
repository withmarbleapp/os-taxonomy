import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { detectCollectionField, exportJsonl, importJson, streamJsonl } from "./jsonl.mjs";

test("detectCollectionField identifies known taxonomy envelopes and raw arrays", () => {
  assert.equal(detectCollectionField([{ id: "a" }]), null);
  assert.equal(detectCollectionField({ version: "v1", topics: [] }), "topics");
  assert.equal(detectCollectionField({ schemaVersion: 2, records: [] }), "records");
  assert.throws(() => detectCollectionField({ a: 1 }), /Could not uniquely detect/);
});

test("exportJsonl, streamJsonl, and importJson round-trip envelope metadata losslessly", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "os-taxonomy-jsonl-"));
  const srcJson = path.join(tmpDir, "sample.json");
  const outJsonl = path.join(tmpDir, "sample.jsonl");
  const roundTripJson = path.join(tmpDir, "roundtrip.json");

  const payload = {
    version: "v1",
    topicCount: 2,
    topics: [
      { id: "t1", name: "Topic 1", tags: ["a", "b"] },
      { id: "t2", name: "Topic 2", tags: ["c"] },
    ],
  };
  fs.writeFileSync(srcJson, JSON.stringify(payload, null, 2));

  const exported = await exportJsonl(srcJson, outJsonl, { withMeta: true });
  assert.equal(exported.count, 2);
  assert.equal(exported.field, "topics");

  const streamed = [];
  for await (const rec of streamJsonl(outJsonl)) {
    streamed.push(rec);
  }
  assert.deepEqual(streamed, payload.topics);

  const imported = await importJson(outJsonl, roundTripJson);
  assert.equal(imported.count, 2);
  assert.deepEqual(JSON.parse(fs.readFileSync(roundTripJson, "utf8")), payload);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("exportJsonl without meta writes one record per line and importJson returns an array", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "os-taxonomy-jsonl-nometa-"));
  const srcJson = path.join(tmpDir, "clusters.json");
  const outJsonl = path.join(tmpDir, "clusters.jsonl");
  const roundTripJson = path.join(tmpDir, "roundtrip.json");

  const clusters = [{ id: "c1" }, { id: "c2" }];
  fs.writeFileSync(srcJson, JSON.stringify({ version: "v1", clusters }));

  await exportJsonl(srcJson, outJsonl);
  const lines = fs.readFileSync(outJsonl, "utf8").trim().split("\n");
  assert.equal(lines.length, 2);

  await importJson(outJsonl, roundTripJson);
  assert.deepEqual(JSON.parse(fs.readFileSync(roundTripJson, "utf8")), clusters);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("streamJsonl keeps _meta-shaped records after the first line and supports early break", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "os-taxonomy-jsonl-meta-"));
  const jsonl = path.join(tmpDir, "data.jsonl");
  fs.writeFileSync(
    jsonl,
    [
      JSON.stringify({ _meta: { field: "topics", envelope: { version: "v1" } } }),
      JSON.stringify({ id: "t1" }),
      JSON.stringify({ _meta: "actual record" }),
    ].join("\n") + "\n"
  );

  const all = [];
  for await (const rec of streamJsonl(jsonl)) all.push(rec);
  assert.deepEqual(all, [{ id: "t1" }, { _meta: "actual record" }]);

  const first = [];
  for await (const rec of streamJsonl(jsonl)) {
    first.push(rec);
    break;
  }
  assert.deepEqual(first, [{ id: "t1" }]);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("exportJsonl rejects cleanly when output path is a directory", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "os-taxonomy-jsonl-err-"));
  const srcJson = path.join(tmpDir, "in.json");
  fs.writeFileSync(srcJson, JSON.stringify([{ id: "1" }]));
  await assert.rejects(() => exportJsonl(srcJson, tmpDir));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
