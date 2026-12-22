// Checks which saved readings the background job keeps and deletes. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import "./raycast-stub.mjs";

const { default: RecordCounts } = await import("../src/record-counts.ts");
const hoursAgo = (hours) => JSON.stringify([[Date.now() - hours * 3_600_000, 100]]);
const readings = (id) => JSON.parse(globalThis.stored[`history-${id}`]);

test("only old readings of games no longer pinned or recent are deleted", async () => {
  globalThis.fetch = async () => Response.json({ response: { player_count: 42 } });
  globalThis.stored = {
    "pinned-games": JSON.stringify([{ id: 1 }]),
    "recent-games": JSON.stringify([{ id: 2 }]),
    "history-1": hoursAgo(49),
    "history-2": JSON.stringify(Array(288).fill([Date.now(), 100])),
    "history-3": hoursAgo(49),
    "history-4": hoursAgo(47),
    "icon-3": "kept",
  };
  await RecordCounts();
  assert.deepEqual(
    readings(1).map(([, count]) => count),
    [100, 42],
  );
  assert.equal(readings(2).length, 288);
  assert.equal(readings(2).at(-1)[1], 42);
  assert.equal(globalThis.stored["history-3"], undefined);
  assert.equal(readings(4).length, 1);
  assert.equal(globalThis.stored["icon-3"], "kept");
});
