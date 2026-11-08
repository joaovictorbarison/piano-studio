import test from "node:test";
import assert from "node:assert/strict";

import {
  applySwing,
  getGrooveEventsForBeat,
  humanize,
  suggestGrooveForLevada,
} from "./groove.js";

test("applySwing desloca só o contratempo de colcheia", () => {
  assert.equal(applySwing(0, 0.66), 0);
  assert.equal(applySwing(1, 0.66), 1);
  assert.ok(Math.abs(applySwing(1.5, 0.66) - 1.66) < 1e-9);
});

test("getGrooveEventsForBeat devolve offsets dentro do tempo", () => {
  for (const id of [
    "jazz-swing",
    "blues-shuffle",
    "bossa-nova",
    "rock-backbeat",
    "pop-backbeat",
    "pop-ballad",
  ]) {
    for (let beat = 0; beat < 4; beat += 1) {
      const events = getGrooveEventsForBeat(id, 0, beat);
      assert.ok(events.length > 0, `${id} tempo ${beat}`);
      for (const event of events) {
        assert.ok(event.offsetBeats >= 0 && event.offsetBeats < 1);
        assert.ok(event.vel > 0 && event.vel <= 1);
        assert.equal(typeof event.inst, "string");
      }
    }
  }
});

test("jazz aplica swing no contratempo", () => {
  const events = getGrooveEventsForBeat("jazz-swing", 0, 1);
  assert.ok(events.some((event) => event.offsetBeats > 0.6));
});

test("humanize é determinístico e respeita os limites do kit", () => {
  const first = humanize({ inst: "ride", vel: 0.6 }, 3, 7, "brush");
  const again = humanize({ inst: "ride", vel: 0.6 }, 3, 7, "brush");
  assert.deepEqual(first, again);
  assert.ok(Math.abs(first.offsetSec) <= 0.01);
  assert.ok(first.velocityFactor >= 0.92 && first.velocityFactor <= 1.08);

  const stick = humanize({ inst: "snare", vel: 0.6 }, 3, 7, "stick");
  assert.ok(Math.abs(stick.offsetSec) <= 0.004);
  assert.ok(stick.velocityFactor >= 0.95 && stick.velocityFactor <= 1.05);
});

test("suggestGrooveForLevada mapeia estilos e ignora 3/4", () => {
  assert.equal(
    suggestGrooveForLevada({ style: "Jazz", timeSignature: "4/4" }),
    "jazz-swing",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Jazz/Blues", timeSignature: "4/4" }),
    "jazz-swing",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Blues/Boogie", timeSignature: "4/4" }),
    "blues-shuffle",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Bossa Nova", timeSignature: "4/4" }),
    "bossa-nova",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Rock/Blues", timeSignature: "4/4" }),
    "blues-shuffle",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Gospel", timeSignature: "4/4" }),
    "rock-backbeat",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Pop/Folk", timeSignature: "4/4" }),
    "pop-backbeat",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Balada Pop", timeSignature: "4/4" }),
    "pop-ballad",
  );
  assert.equal(
    suggestGrooveForLevada({ style: "Valsa", timeSignature: "3/4" }),
    null,
  );
});
