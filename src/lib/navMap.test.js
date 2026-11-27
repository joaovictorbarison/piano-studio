import test from "node:test";
import assert from "node:assert/strict";

import { MAIN_NAV_IDS, ROTULOS_NAV, abaAtiva } from "./navMap.js";

test("MAIN_NAV_IDS termina em Escola e não tem Mais", () => {
  assert.deepEqual(MAIN_NAV_IDS, ["hoje", "praticar", "progresso", "biblioteca", "escola"]);
  assert.equal(ROTULOS_NAV.escola, "Escola");
  assert.equal(ROTULOS_NAV.mais, undefined);
});

test("abaAtiva mapeia telas escolares para escola", () => {
  for (const tela of ["escola", "aulas", "comunidade", "professor", "entrar-turma"]) {
    assert.equal(abaAtiva(tela), "escola", tela);
  }
  assert.equal(abaAtiva("midi"), "biblioteca");
  assert.equal(abaAtiva("sessao"), "praticar");
  assert.equal(abaAtiva("sessao-detalhe"), "progresso");
});

test("abaAtiva não acende aba em telas de ajuste ou desconhecidas", () => {
  for (const tela of ["mais", "config", "sobre", "privacidade", "inexistente"]) {
    assert.equal(abaAtiva(tela), null, tela);
  }
});
