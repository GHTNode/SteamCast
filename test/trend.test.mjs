// Checks the trend arrow picked for a count. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import "./raycast-stub.mjs";

const { countTooltip, trendAccessory } = await import("../src/steam.ts");

// One reading per 10 minutes, the newest now.
const history = (counts) => counts.map((c, i) => [Date.now() - (counts.length - i) * 600_000, c]);
const icon = (count, counts) => trendAccessory(count, history(counts))?.icon;

test("a steady game (range under 10%) shows the dash, not the peak", () => {
  assert.equal(icon(1015, [...Array(11).fill(1020), 1040, 1000]), "trend-same.svg");
});

test("near the peak is gold, near the low is dark red", () => {
  const swings = [...Array(6).fill(500), ...Array(6).fill(1000)];
  assert.equal(icon(990, swings), "trend-peak.svg");
  assert.equal(icon(510, swings), "trend-low.svg");
  assert.match(trendAccessory(510, history(swings)).tooltip, /^Near the 2h low of 500 .*2h peak: 1,000 \(at /);
});

test("a count equal to the peak or low is not called above or below it", () => {
  const swings = history([...Array(6).fill(500), ...Array(6).fill(1000)]);
  assert.match(trendAccessory(1000, swings).tooltip, /^At or above the 2h peak/);
  assert.match(trendAccessory(500, swings).tooltip, /^At or below the 2h low/);
});

test("fewer than 12 readings never show peak or low", () => {
  assert.equal(icon(1000, [...Array(5).fill(500), ...Array(6).fill(1000)]), "trend-up.svg");
});

test("peak text ignores readings older than 48h and needs 12 readings", () => {
  const readings = history([...Array(11).fill(500), 900]);
  const old = [Date.now() - 49 * 3_600_000, 5000];
  assert.match(countTooltip([old, ...readings]), /^Players right now\. 2h peak: 900 \(at .+\)$/);
  assert.equal(countTooltip([old, ...readings.slice(1)]), "Players right now");
  assert.equal(countTooltip(undefined), "Players right now");
});
