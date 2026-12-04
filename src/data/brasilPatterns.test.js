import test from "node:test";
import assert from "node:assert/strict";

import { BRASIL_PATTERNS } from "./patterns/brasil.js";
import {
  isValidPattern,
  stepsPerBar,
  totalSteps,
} from "../lib/pattern.js";
import {
  patternToEvents,
  patternToFalling,
  patternToGrid,
  patternToStaff,
} from "../lib/patternViews.js";

/**
 * Abertura de cada peça, conferida com a edição-fonte (Fase 0):
 * - Ciranda Cirandinha: Dó4 (forma intervalar 1-5-5-7-7-1′, variante corrente);
 * - Atirei o pau no gato: Sol4 (fonte em Dó maior, registro Sol4–Dó5);
 * - Hino Nacional Brasileiro: Dó4 (fanfarra inicial, Fá maior).
 * Lua Branca e Ó Abre Alas NÃO estão aqui: as duas abrem com anacruse
 * sobre pausa (a voz entra depois da pausa), então não têm "abertura
 * em step 0" para conferir — as notas iniciais foram medidas nota a nota
 * contra a fonte (Fase 2, 18/11/2026). As 14 peças do Módulo B abrem em
 * step 0; as cantigas são arranjos próprios em Dó maior (ritmo aproximado,
 * tradição oral) e as de autor seguem o tom da fonte citada no cabeçalho de
 * `brasil.js`.
 */
const EXPECTED_OPENERS = {
  "pat-brasil-ciranda": 60,
  "pat-brasil-atirei-pau-no-gato": 67,
  "pat-brasil-hino-nacional": 60,
  "pat-brasil-brejeiro": 69,
  "pat-brasil-tico-tico-no-fuba": 65,
  "pat-brasil-jura": 60,
  "pat-brasil-com-que-roupa": 65,
  "pat-brasil-peixe-vivo": 60,
  "pat-brasil-o-cravo-e-a-rosa": 60,
  "pat-brasil-se-esta-rua-fosse-minha": 60,
  "pat-brasil-terezinha-de-jesus": 60,
  "pat-brasil-a-canoa-virou": 60,
  "pat-brasil-fui-no-tororo": 60,
  "pat-brasil-sapo-cururu": 60,
  "pat-brasil-cai-cai-balao": 60,
  "pat-brasil-marcha-soldado": 60,
  "pat-brasil-a-barata-diz-que-tem": 60,
};

test("cada peça dos Módulos A e B é um Pattern válido com notas", () => {
  assert.ok(BRASIL_PATTERNS.length >= 1);

  for (const pattern of BRASIL_PATTERNS) {
    assert.ok(
      isValidPattern(pattern),
      `${pattern.id} não passa em isValidPattern`,
    );
    const notes = pattern.voices.flatMap((voice) => voice.notes);
    assert.ok(notes.length > 0, `${pattern.id} sem notas`);
    assert.ok(
      pattern.tags.includes("brasil"),
      `${pattern.id} sem a tag da família brasil`,
    );
  }
});

test("ids são únicos", () => {
  const ids = BRASIL_PATTERNS.map((pattern) => pattern.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("as notas de cada peça fecham exatamente na grade", () => {
  for (const pattern of BRASIL_PATTERNS) {
    const notes = pattern.voices.flatMap((voice) => voice.notes);
    const lastEnd = Math.max(...notes.map((note) => note.step + note.dur));

    assert.equal(
      lastEnd,
      totalSteps(pattern),
      `${pattern.id}: notas terminam em ${lastEnd}, grade tem ${totalSteps(pattern)}`,
    );
    assert.equal(
      totalSteps(pattern) % stepsPerBar(pattern),
      0,
      `${pattern.id}: grade não cabe inteira em compassos`,
    );
  }
});

test("as quatro vistas não lançam e devolvem dados para cada peça", () => {
  for (const pattern of BRASIL_PATTERNS) {
    const staff = patternToStaff(pattern);
    const falling = patternToFalling(pattern, pattern.bpm);
    const events = patternToEvents(pattern, pattern.bpm);
    const grid = patternToGrid(pattern);

    const right = staff.staves.find((stave) => stave.hand === "right");
    assert.ok(right.notes.length > 0, `${pattern.id}: pentagrama vazio`);
    assert.ok(grid.columns.length === totalSteps(pattern));
    assert.ok(
      falling.length === events.length && events.length > 0,
      `${pattern.id}: eventos/falling vazios`,
    );
  }
});

test("as MIDIs de abertura conferem com a fonte (Fase 0)", () => {
  for (const [id, opener] of Object.entries(EXPECTED_OPENERS)) {
    const pattern = BRASIL_PATTERNS.find((candidate) => candidate.id === id);
    assert.ok(pattern, `peça ausente: ${id}`);

    const first = pattern.voices
      .flatMap((voice) => voice.notes)
      .sort((a, b) => a.step - b.step)[0];

    assert.equal(first.step, 0);
    assert.equal(first.midi[0], opener, `${id}: abertura errada`);
  }
});

test("as peças embutidas são só melodia + cifra própria (sem letra)", () => {
  for (const pattern of BRASIL_PATTERNS) {
    // Símbolos de acorde são rótulos curtos ("F", "C7", "G7…"); letra nunca.
    for (const chord of pattern.chords) {
      assert.ok(
        chord.symbol.length <= 8 && !/\s/.test(chord.symbol),
        `${pattern.id}: cifra com cara de letra: ${chord.symbol}`,
      );
    }
    assert.ok(pattern.description.length > 0);
  }
});
