import test from "node:test";
import assert from "node:assert/strict";

import { getDrumSampleUrl, loadDrumKit, pickSample } from "./drumKit.js";

test("getDrumSampleUrl respeita a base e o nome do arquivo", () => {
  assert.equal(
    getDrumSampleUrl("brush", "kick", 1, 2, "/app/"),
    "/app/audio/drums/brush/kick_v1_rr2.wav",
  );
});

test("pickSample escolhe camada pela intensidade e rr estável", () => {
  const soft = pickSample({
    kit: "brush",
    inst: "kick",
    velocity: 0.2,
    barIndex: 0,
    eventIndex: 0,
  });
  assert.match(soft, /kick_v1_rr[12]\.wav$/);

  const hard = pickSample({
    kit: "brush",
    inst: "kick",
    velocity: 0.95,
    barIndex: 0,
    eventIndex: 0,
  });
  assert.match(hard, /kick_v3_rr[12]\.wav$/);

  const inputs = {
    kit: "brush",
    inst: "snare",
    velocity: 0.6,
    barIndex: 4,
    eventIndex: 9,
  };
  assert.equal(pickSample(inputs), pickSample(inputs));
});

test("loadDrumKit sem contexto de áudio devolve erro", async () => {
  const result = await loadDrumKit("brush", null);
  assert.equal(result.ok, false);
  assert.match(result.error, /áudio/);
});
