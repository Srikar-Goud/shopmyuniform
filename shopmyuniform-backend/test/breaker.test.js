import { test } from "node:test";
import assert from "node:assert/strict";
import { circuit } from "../services/breaker.js";
test("circuit stops requests and allows a single recovery probe", async () => {
  let time = 0;
  const run = circuit({ threshold: 2, cooldown: 10, now: () => time });
  const fail = async () => {
    throw Error("offline");
  };
  for (let i = 0; i < 2; i++) await assert.rejects(run(fail), /offline/);
  await assert.rejects(
    run(() => 0),
    /cooling/,
  );
  time = 11;
  const probe = run(() => 1);
  await assert.rejects(
    run(() => 0),
    /cooling/,
  );
  assert.equal(await probe, 1);
  assert.equal(await run(() => 2), 2);
});
