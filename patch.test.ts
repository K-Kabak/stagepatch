import test from "node:test";
import assert from "node:assert/strict";
import { free, label } from "./patch.ts";
import { sample, valid, conflicts } from "./model.ts";
test("full desk still accepts monitors and stands", () => {
  const full = Array.from({ length: 32 }, (_, i) => ({
    ...sample[0],
    id: "i" + i,
    ch: i + 1,
  }));
  assert.equal(free(full, 8), null);
  assert.equal(free(full, 6), 1);
  assert.equal(free(full, 7), 0);
  full[7].deleted = true;
  assert.equal(free(full, 0), 8);
});
test("outputs have separate limits and patch collisions", () => {
  const wedge = { ...sample[0], kind: 6, id: "w" };
  assert.equal(label(wedge), "O01");
  assert.equal(conflicts([...sample, wedge]).length, 0);
  assert.equal(
    conflicts([wedge, { ...wedge, id: "other", kind: 9 }]).length,
    2,
  );
  assert(!valid({ ...wedge, ch: 17 }));
  assert(valid({ ...wedge, kind: 7, ch: 0 }));
  assert(!valid({ ...wedge, kind: 8, ch: 0 }));
});

import { readLegacy } from "./model.ts";
test("read legacy monitor and stand without changing original snapshot", () => {
  const old = { ...sample[0], kind: 6, ch: 32 };
  assert.equal(readLegacy(old).ch, 16);
  assert.equal(old.ch, 32);
  assert.equal(readLegacy({ ...old, kind: 7 }).ch, 0);
});
