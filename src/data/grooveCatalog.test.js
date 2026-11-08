import test from "node:test";
import assert from "node:assert/strict";

import { GROOVES, GROOVE_IDS, getGroove } from "./grooveCatalog.js";

test("catálogo tem seis grooves 4/4 com BPM e padrão válidos", () => {
  assert.equal(GROOVES.length, 6);
  assert.deepEqual(GROOVE_IDS, [
    "jazz-swing",
    "blues-shuffle",
    "bossa-nova",
    "rock-backbeat",
    "pop-backbeat",
    "pop-ballad",
  ]);

  for (const groove of GROOVES) {
    assert.equal(groove.timeSignature, "4/4");
    assert.ok(groove.bpm.min >= 40 && groove.bpm.max <= 220);
    assert.ok(groove.bpm.default >= groove.bpm.min);
    assert.ok(groove.bpm.default <= groove.bpm.max);
    assert.ok(groove.pattern.length > 0);
    assert.equal(getGroove(groove.id)?.id, groove.id);
  }
});
