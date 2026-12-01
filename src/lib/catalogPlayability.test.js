import test from "node:test";
import assert from "node:assert/strict";

import { getCatalogPlayback } from "./catalogPlayability.js";

test("catalog playback reconhece pattern, partitura embutida e protegida", () => {
  assert.deepEqual(getCatalogPlayback({ id: "ciranda-cirandinha", patternId: "pat-brasil-ciranda" }), { kind: "pattern", patternId: "pat-brasil-ciranda" });
  assert.deepEqual(getCatalogPlayback({ id: "minueto-em-sol" }), { kind: "score", catalogId: "minueto-em-sol" });
  assert.deepEqual(getCatalogPlayback({ id: "rondo-alla-turca" }), { kind: "score", catalogId: "rondo-alla-turca" });
  assert.equal(getCatalogPlayback({ id: "yesterday" }), null);
  assert.equal(getCatalogPlayback({}), null);
});
