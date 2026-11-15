import test from "node:test";
import assert from "node:assert/strict";

import { CHORD_TYPES } from "./chords.js";
import {
  SYMBOL_GUIDE,
  SYMBOL_NOTATION,
  getSymbolGuide,
  searchSymbolGuide,
} from "./chordSymbols.js";

test("o guia cobre todos os tipos de chords.js", () => {
  const guideTypeIds = new Set(SYMBOL_GUIDE.map((entry) => entry.typeId));
  for (const type of CHORD_TYPES) {
    assert.ok(guideTypeIds.has(type.id), `falta no guia: ${type.id}`);
  }
});

test("cada entrada do guia tem símbolo, nome e exemplo", () => {
  for (const entry of SYMBOL_GUIDE) {
    assert.ok(entry.symbol !== undefined);
    assert.ok(entry.name.trim().length > 0);
    assert.ok(entry.example.trim().length > 0);
  }
});

test("searchSymbolGuide encontra por símbolo, nome e id", () => {
  const porSimbolo = searchSymbolGuide("m7");
  assert.ok(porSimbolo.some((entry) => entry.typeId === "min7"));

  const porNome = searchSymbolGuide("meio-diminuto");
  assert.ok(porNome.some((entry) => entry.typeId === "m7b5"));

  const porId = searchSymbolGuide("dom7");
  assert.ok(porId.some((entry) => entry.typeId === "dom7"));
});

test("searchSymbolGuide ignora acentos e maiúsculas", () => {
  assert.equal(
    searchSymbolGuide("SÉTIMA").length,
    searchSymbolGuide("setima").length,
  );
});

test("as notações especiais estão documentadas", () => {
  const notacoes = SYMBOL_NOTATION.map((entry) => entry.notation);
  for (const esperada of ["/", "no3", "OMIT", "alt", "+", "-"]) {
    assert.ok(notacoes.includes(esperada), `falta a notação: ${esperada}`);
  }
});

test("getSymbolGuide devolve uma cópia", () => {
  const guia = getSymbolGuide();
  guia.pop();
  assert.equal(getSymbolGuide().length, SYMBOL_GUIDE.length);
});
