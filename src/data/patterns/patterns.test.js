import test from "node:test";
import assert from "node:assert/strict";

import { PATTERN_CATALOG, getPattern } from "./index.js";
import { LEVADA_CATALOG } from "../levadaCatalog.js";
import {
  EXERCISE_CATALOG,
  EXERCISE_CATEGORIES,
} from "../exerciseCatalog.js";
import { isValidPattern } from "../../lib/pattern.js";
import { buildProgressionPattern } from "./progressoes.js";

test("o catálogo de padrões tem ids únicos", () => {
  const ids = PATTERN_CATALOG.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("todo patternId do catálogo de levadas existe no catálogo de padrões", () => {
  for (const levada of LEVADA_CATALOG) {
    if (!levada.patternId) continue;
    assert.ok(
      getPattern(levada.patternId),
      `levada ${levada.id} aponta para ${levada.patternId}`,
    );
  }
});

test("todas as 30 levadas têm partitura tocável", () => {
  for (const levada of LEVADA_CATALOG) {
    assert.ok(
      levada.patternId,
      `levada ${levada.id} está sem padrão próprio`,
    );
    assert.ok(
      getPattern(levada.patternId),
      `levada ${levada.id} aponta para padrão inexistente`,
    );
  }
});

test("as progressões executáveis existem e têm ao menos 6 padrões", () => {
  const progressoes = PATTERN_CATALOG.filter((p) =>
    p.tags.includes("progressoes"),
  );
  assert.ok(
    progressoes.length >= 6,
    `família progressoes com só ${progressoes.length} padrões`,
  );
  for (const pattern of progressoes) {
    assert.ok(getPattern(pattern.id));
  }
});

test("todo patternId do catálogo de exercícios existe no catálogo de padrões", () => {
  for (const exercicio of EXERCISE_CATALOG) {
    if (!exercicio.patternId) continue;
    assert.ok(getPattern(exercicio.patternId));
  }
});

test("o piloto tem uma levada e uma escala", () => {
  assert.ok(PATTERN_CATALOG.length >= 2);
  assert.ok(PATTERN_CATALOG.some((p) => p.id.startsWith("esc-")));
  assert.ok(PATTERN_CATALOG.some((p) => p.id.startsWith("lev-")));
});

// Só 3 das 5 peças do Módulo A entraram: Lua Branca e Atraente ficaram
// bloqueadas na captura (edição-fonte em imagem/pdf não legível nesta
// sessão e downloads falharam); ver a decisão registrada no
// docs/trilha-brasil-de-raiz-verificacao.md (Estado final da Fase 1).
// Quando entrarem, subir a asserção para >= 5.
test("a família brasil existe e tem ao menos 3 padrões", () => {
  const brasil = PATTERN_CATALOG.filter((p) => p.tags.includes("brasil"));
  assert.ok(brasil.length >= 3, `família brasil com só ${brasil.length} peças`);
});

test("o piloto de exercícios tem as seis partituras tocáveis", () => {
  const exercicios = [
    "tec-escala-maior",
    "tec-arpejo",
    "tec-dedilhado-triades",
    "tec-acordes-quebrados",
    "tec-baixo-alberti",
    "tec-arpejo-setima",
  ];

  for (const id of exercicios) {
    assert.ok(getPattern(id === "tec-escala-maior" ? "esc-c-maior" : id));
  }
});

test("os seis exercícios do piloto estão ligados a uma partitura", () => {
  const piloto = [
    "tec-escala-maior",
    "tec-arpejo",
    "tec-dedilhado-triades",
    "tec-acordes-quebrados",
    "tec-baixo-alberti",
    "tec-arpejo-setima",
  ];

  for (const id of piloto) {
    const exercicio = EXERCISE_CATALOG.find((entry) => entry.id === id);
    assert.ok(exercicio, `exercício ${id} sumiu do catálogo`);
    assert.ok(exercicio.patternId, `exercício ${id} está sem patternId`);
  }
});

test("a levada de blues básico tem a forma completa de 12 compassos", () => {
  const p = getPattern("lev-levada-04");

  assert.equal(p.bars, 12);
  assert.deepEqual(
    p.chords.map((c) => c.symbol),
    ["C7", "C7", "C7", "C7", "F7", "F7", "C7", "C7", "G7", "F7", "C7", "G7"],
  );

  const right = p.voices.find((v) => v.hand === "right").notes;
  // 2 acordes por compasso × 12 compassos, cada um com 4 alturas dom7.
  assert.equal(right.length, 12 * 2);
  for (const nota of right) {
    assert.equal(nota.midi.length, 4, "acorde dom7 deve ter 4 alturas");
  }
  // Todos os acordes são dominantes (o 9º e o 12º compassos são G7).
  const razes = right.filter((n) => n.step % 16 === 4).map((n) => n.midi[0]);
  for (const midi of razes.slice(0, 8)) {
    assert.ok([60, 65, 67].includes(midi), `raiz inesperada ${midi}`);
  }
});

test("a levada de valsa tem compasso 3/4 e a forma completa", () => {
  const p = getPattern("lev-levada-07");

  assert.equal(p.timeSignature, "3/4");
  assert.equal(p.bars, 4);
  assert.equal(p.swing, 0);
  assert.deepEqual(
    p.chords.map((c) => c.symbol),
    ["F", "Bb", "C", "F"],
  );

  for (const nota of p.voices.find((v) => v.hand === "right").notes) {
    assert.equal(nota.midi.length, 3, "acorde de tríade deve ter 3 alturas");
  }
});

test("os padrões completos de técnica existem e são válidos", () => {
  const ids = [
    "tec-escala-menor",
    "tec-hanon",
    "tec-czerny",
    "tec-cromatica",
    "tec-saltos",
    "tec-valsa-34",
    "tec-voice-leading",
    "tec-shell-voicing",
    "tec-rootless-voicing",
    "tec-acorde-quebrado-pedal",
    "tec-passing-chord",
  ];

  for (const id of ids) {
    const pattern = getPattern(id);
    assert.ok(pattern, `pattern ${id} sumiu do catálogo`);
    assert.ok(
      isValidPattern(pattern),
      `pattern ${id} falhou a isValidPattern`,
    );
    assert.equal(
      pattern.tags.includes("tecnica"),
      true,
      `pattern ${id} fora da família tecnica`,
    );
  }
});

test("os padrões de leitura estão no catálogo e são válidos", () => {
  for (const id of ["lei-ritmo", "lei-claves"]) {
    const pattern = getPattern(id);
    assert.ok(pattern, `padrão ${id} sumiu do catálogo`);
    assert.ok(
      isValidPattern(pattern),
      `padrão ${id} falhou a isValidPattern`,
    );
    assert.ok(
      pattern.tags.includes("leitura"),
      `padrão ${id} fora da família leitura`,
    );
  }
});

test("os catorze exercícios do ciclo completo estão ligados a uma partitura", () => {
  const ids = [
    "tec-escala-menor",
    "tec-hanon",
    "tec-czerny",
    "tec-cromatica",
    "tec-saltos",
    "tec-escala-dol-polegar",
    "tec-valsa-34",
    "tec-voice-leading",
    "tec-shell-voicing",
    "tec-rootless-voicing",
    "tec-acorde-quebrado-pedal",
    "tec-passing-chord",
    "lei-ritmo",
    "lei-claves",
  ];

  for (const id of ids) {
    const exercicio = EXERCISE_CATALOG.find((entry) => entry.id === id);
    assert.ok(exercicio, `exercício ${id} sumiu do catálogo`);
    assert.ok(
      exercicio.patternId,
      `exercício ${id} está sem patternId`,
    );
  }
});

test("a categoria progressões existe e tem oito exercícios ligados a padrões", () => {
  const category = EXERCISE_CATEGORIES.find(
    (entry) => entry.id === "progressoes",
  );
  assert.ok(category, "categoria progressoes ausente");

  const itens = EXERCISE_CATALOG.filter(
    (entry) => entry.category === "progressoes",
  );
  assert.equal(itens.length, 8);
  for (const item of itens) {
    assert.ok(item.patternId, `${item.id} sem patternId`);
    assert.ok(
      getPattern(item.patternId),
      `${item.patternId} não está no catálogo de padrões`,
    );
  }
});

test("cada padrão do piloto completo tem ao menos uma nota com altura", () => {
  const ids = [
    "lei-ritmo",
    "tec-escala-menor",
    "tec-hanon",
    "tec-czerny",
    "tec-cromatica",
    "tec-saltos",
    "tec-valsa-34",
    "tec-voice-leading",
    "tec-shell-voicing",
    "tec-rootless-voicing",
    "tec-acorde-quebrado-pedal",
    "tec-passing-chord",
    "lei-claves",
  ];

  for (const id of ids) {
    const pattern = getPattern(id);
    const totalNotas = pattern.voices.reduce(
      (acc, voice) => acc + voice.notes.length,
      0,
    );
    assert.ok(totalNotas > 0, `${id} sem notas`);
  }
});

test("lei-ritmo usa uma única altura (solfejo rítmico, não solfejo melódico)", () => {
  const pattern = getPattern("lei-ritmo");
  const alturas = new Set(
    pattern.voices.flatMap((voice) =>
      voice.notes.flatMap((note) => note.midi),
    ),
  );
  assert.deepEqual([...alturas], [60]);
});

test("buildProgressionPattern monta a progressão na tônica pedida", () => {
  const pattern = buildProgressionPattern("p-1-5-6-4", "D");
  assert.ok(pattern);
  assert.equal(pattern.tonic, "D");
  const cifres = pattern.chords.map((c) => c.symbol).join(" ");
  assert.match(cifres, /D/);
  assert.match(cifres, /A/);
  assert.match(cifres, /B/);
  assert.match(cifres, /G/);

  const patternEmA = buildProgressionPattern("p-1-5-6-4", "A");
  assert.equal(patternEmA.tonic, "A");
  const cifresA = patternEmA.chords.map((c) => c.symbol).join(" ");
  assert.match(cifresA, /A/);
  assert.match(cifresA, /E/);
  assert.match(cifresA, /F#/);
  assert.match(cifresA, /D/);
});

test("buildProgressionPattern devolve null para id desconhecido", () => {
  assert.equal(buildProgressionPattern("inexistente", "C"), null);
});
