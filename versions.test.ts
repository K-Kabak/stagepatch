import test from "node:test";
import assert from "node:assert/strict";
import { merge, sample, valid } from "./model.ts";
import { commit, versions } from "./versions.ts";
const a = "a".repeat(32),
  b = "b".repeat(32),
  c = "c".repeat(32);
test("long offline branch and concurrent deletion survive retries until resolution", () => {
  const base = commit(sample[0], { name: "Start" }, a);
  const edit = commit(commit(base, { name: "New" }, a), { ch: 12 }, a);
  const removed = commit(base, { deleted: true }, b);
  const [fork] = merge([removed], [edit], [base]);
  assert.equal(versions(fork).length, 2);
  assert.deepEqual(merge([edit], [removed], [fork]), [fork]);
  const decision = commit(fork, edit, c);
  assert(valid(decision));
  assert.deepEqual(merge([fork], [removed], [decision]), [decision]);
});
test("concurrent resolutions are visible again", () => {
  const [fork] = merge([
    commit(sample[1], { x: 1 }, a),
    commit(sample[1], { x: 2 }, b),
  ]);
  const [again] = merge([commit(fork, { x: 1 }, a), commit(fork, { x: 2 }, b)]);
  assert.equal(versions(again).length, 2);
  assert(!valid({ ...again, alternatives: [sample[0]] }));
});
test("JSONB property order is irrelevant on replay", () => {
  const row = commit(sample[0], { ch: 12 }, a);
  const reordered = Object.fromEntries(
    Object.entries(row).reverse(),
  ) as typeof row;
  assert.equal(
    JSON.stringify(merge([row])),
    JSON.stringify(merge([reordered])),
  );
});
