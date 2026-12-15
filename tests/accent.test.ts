import assert from "node:assert/strict";
import { test } from "node:test";
import { adjustAccent, contrastRatio, normalizeHex } from "../lib/accent.ts";

test("valid accent on a light background stays unchanged", () => {
  const result = adjustAccent("#000000", ["#ffffff"]);
  assert.equal(result.adjusted, false);
  assert.equal(result.color, "#000000");
});

test("low contrast accent is shifted until it reaches 4.5:1", () => {
  const result = adjustAccent("#ffffff", ["#ffffff", "#f7f4ef"]);
  assert.equal(result.adjusted, true);
  for (const background of ["#ffffff", "#f7f4ef"]) {
    assert.ok(contrastRatio(result.color, background) >= 4.5);
  }
});

test("mid gray on white is darkened", () => {
  const result = adjustAccent("#bbbbbb", ["#ffffff"]);
  assert.equal(result.adjusted, true);
  assert.ok(contrastRatio(result.color, "#ffffff") >= 4.5);
});

test("invalid accent falls back to a readable color", () => {
  const result = adjustAccent("nope", ["#ffffff"]);
  assert.equal(normalizeHex(result.color) !== null, true);
  assert.ok(contrastRatio(result.color, "#ffffff") >= 4.5);
});
