import test from "node:test";
import assert from "node:assert/strict";

import { describeAccompaniment, normalizeAccompaniment } from "./backing.js";

test("normalizeAccompaniment escolhe bateria, faixa ou nada", () => {
  assert.deepEqual(normalizeAccompaniment({}), { kind: "none", id: null });
  assert.deepEqual(normalizeAccompaniment({ grooveId: "jazz-swing" }), {
    kind: "drum",
    id: "jazz-swing",
  });
  assert.deepEqual(normalizeAccompaniment({ audioTrackId: "aud_1" }), {
    kind: "track",
    id: "aud_1",
  });
});

test("describeAccompaniment descreve bateria e faixa", () => {
  assert.match(
    describeAccompaniment({ grooveId: "jazz-swing", bpm: 92, signature: "4/4" }),
    /Jazz \(escovas\) · 92 BPM · 4\/4/,
  );
  assert.equal(
    describeAccompaniment({
      audioTrackId: "aud_1",
      audioTrackName: "Playback",
      audioTrackMode: "follow",
    }),
    "Faixa: Playback · segue o metrônomo",
  );
  assert.equal(describeAccompaniment(null), "");
});
