import assert from "node:assert/strict";
import { test } from "node:test";
import { holidaySuggestion } from "../lib/holiday.ts";

test("December suggests the Christmas theme", () => {
  const suggestion = holidaySuggestion(new Date("2026-12-15T04:00:00Z"));
  assert.equal(suggestion?.theme, "christmas");
  assert.equal(suggestion?.id, "2026-christmas");
});

test("the week around Lunar New Year suggests that theme", () => {
  assert.equal(holidaySuggestion(new Date("2026-02-10T04:00:00Z"))?.theme, "lunar");
  assert.equal(holidaySuggestion(new Date("2026-02-17T04:00:00Z"))?.id, "2026-lunar");
  assert.equal(holidaySuggestion(new Date("2026-02-24T04:00:00Z"))?.theme, "lunar");
});

test("dates outside the holiday windows suggest nothing", () => {
  assert.equal(holidaySuggestion(new Date("2026-01-15T04:00:00Z")), null);
  assert.equal(holidaySuggestion(new Date("2026-02-09T04:00:00Z")), null);
  assert.equal(holidaySuggestion(new Date("2026-02-25T04:00:00Z")), null);
});
