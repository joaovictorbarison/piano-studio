import test from "node:test";
import assert from "node:assert/strict";

import { montarResumoEscola } from "./resumoEscola.js";

test("montarResumoEscola conta pendentes sem prazo e soma notificações", () => {
  const resumo = montarResumoEscola({
    turmaNome: "Turma 7A",
    naoLidas: 2,
    atribuicoes: [
      { id: "a1", title: "Escala", completed_at: null },
      { id: "a2", title: "Feita", completed_at: "2026-11-20T10:00:00Z" },
    ],
    posts: [],
    materiais: [],
  });
  assert.deepEqual(resumo, {
    tituloTurma: "Turma 7A",
    novidades: 3,
    entregasPendentes: 1,
    ultimaPublicacao: null,
  });
});

test("montarResumoEscola usa fallback de turma e pega o item mais recente", () => {
  const resumo = montarResumoEscola({
    turmaNome: null,
    naoLidas: 0,
    atribuicoes: [],
    posts: [{ id: "p1", content: "Antigo", created_at: "2026-01-01T00:00:00Z" }],
    materiais: [{ id: "m1", title: "Escala maior – parte 2", created_at: "2026-11-25T00:00:00Z" }],
  });
  assert.equal(resumo.tituloTurma, "Minha escola");
  assert.deepEqual(resumo.ultimaPublicacao, { titulo: "Escala maior – parte 2" });
  assert.equal(resumo.entregasPendentes, 0);
});

test("montarResumoEscola usa fallback de turma com string vazia", () => {
  const resumo = montarResumoEscola({
    turmaNome: "   ",
    naoLidas: 0,
    atribuicoes: [],
    posts: [],
    materiais: [],
  });
  assert.equal(resumo.tituloTurma, "Minha escola");
});
