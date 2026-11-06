import test from "node:test";
import assert from "node:assert/strict";

import {
  LEVADA_CATALOG,
  LEVADA_STYLES,
  filterLevadas,
  getLevada,
} from "./levadaCatalog.js";

test("catálogo tem 30 levadas com ids únicos e BPM coerente", () => {
  assert.equal(LEVADA_CATALOG.length, 30);
  assert.equal(new Set(LEVADA_CATALOG.map((l) => l.id)).size, 30);
  assert.ok(LEVADA_CATALOG.every((l) => l.bpmMin <= l.bpmMax));
});

test("todos os estilos do catálogo estão na lista de filtros", () => {
  for (const levada of LEVADA_CATALOG) {
    assert.ok(
      LEVADA_STYLES.includes(levada.style),
      `estilo desconhecido: ${levada.style}`,
    );
  }
});

test("as 3 levadas do piloto estão completas", () => {
  for (const id of ["levada-01", "levada-02", "levada-04"]) {
    const levada = getLevada(id);
    assert.ok(levada);
    assert.ok(levada.leftHand.length > 0);
    assert.ok(levada.rightHand.length > 0);
    assert.ok(levada.rhythmPattern.length > 0);
    assert.ok(levada.suggestedMinutes > 0);
  }
});

test("filterLevadas busca por nome e filtra por estilo e nível", () => {
  assert.deepEqual(
    filterLevadas({ query: "blues" }).map((l) => l.id),
    ["levada-04", "levada-11", "levada-12", "levada-14", "levada-22"],
  );
  assert.ok(
    filterLevadas({ style: "Bossa Nova" }).every(
      (l) => l.style === "Bossa Nova",
    ),
  );
  assert.ok(
    filterLevadas({ level: "iniciante" }).every(
      (l) => l.level === "iniciante",
    ),
  );
});
