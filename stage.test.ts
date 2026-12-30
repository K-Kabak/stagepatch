import test from "node:test";
import assert from "node:assert/strict";
import { app } from "./server.ts";
import { sample, merge, conflicts } from "./model.ts";
import { once } from "node:events";
test("convergence and replay", () => {
  const a = { ...sample[0], rev: 1, x: 22 };
  const b = { ...a, x: 44 };
  assert.deepEqual(merge([a, b, a]), merge([b, a]));
});
test("independent claims survive until removal", () => {
  const a = { ...sample[1], ch: 1, rev: 1 };
  assert.equal(conflicts(merge(sample, [a])).length, 2);
  assert.equal(
    conflicts(merge(sample, [a, { ...a, deleted: true, rev: 2 }])).length,
    0,
  );
});
test("room isolation and validation", async (t) => {
  const server = app(":memory:").listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
  });
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error();
  const post = (token: string, body: unknown) =>
    fetch("http://127.0.0.1:" + addr.port + "/sync", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify(body),
    });
  const key = "a".repeat(64);
  assert.equal((await post("bad", [])).status, 401);
  assert.equal((await post(key, [{ ...sample[0], ch: 33 }])).status, 400);
  assert.equal((await post(key, sample)).status, 200);
  assert.deepEqual(await (await post("b".repeat(64), [])).json(), []);
  assert.equal((await (await post(key, [])).json()).length, 6);
  const { ticket } = await (await post(key, { action: "invite" })).json();
  assert.equal((await post(ticket, [])).status, 200);
  assert.equal((await post(ticket, { action: "invite" })).status, 403);
  await post(key, { action: "revoke" });
  assert.equal((await post(ticket, [])).status, 403);
  assert.equal((await post(key, [])).status, 200);
});
