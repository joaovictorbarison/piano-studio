import test from "node:test";
import assert from "node:assert/strict";

import { buildBeatEvents } from "./drumPlayer.js";

test("buildBeatEvents devolve arquivos do kit e deslocamentos pequenos", () => {
  const events = buildBeatEvents({
    grooveId: "rock-backbeat",
    barIndex: 0,
    beatIndex: 1,
    kit: "stick",
  });

  assert.ok(events.length > 0);
  for (const event of events) {
    assert.match(event.file, /^\/?audio\/drums\/stick\//);
    assert.ok(Math.abs(event.offsetSec) <= 0.004);
    assert.ok(event.vel > 0 && event.vel <= 1);
    assert.ok(event.playbackRate >= 0.95 && event.playbackRate <= 1.05);
  }
});
