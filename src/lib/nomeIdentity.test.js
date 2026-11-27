import test from "node:test";
import assert from "node:assert/strict";

import { deveGravarNuvem, deveSemearPerfil, nomeEfetivo } from "./nomeIdentity.js";

test("nomeEfetivo: nuvem vence conectada, local vence offline", () => {
  assert.equal(nomeEfetivo({ local: "João", nuvem: "Ana", conectado: true }), "Ana");
  assert.equal(nomeEfetivo({ local: "João", nuvem: "Ana", conectado: false }), "João");
  assert.equal(nomeEfetivo({ local: "João", nuvem: "", conectado: true }), "João");
  assert.equal(nomeEfetivo({ local: "", nuvem: "Ana", conectado: true }), "Ana");
});

test("deveSemearPerfil: só quando conectado, sem nome na nuvem e com nome local", () => {
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "", conectado: true }), true);
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "Ana", conectado: true }), false);
  assert.equal(deveSemearPerfil({ local: "", nuvem: "", conectado: true }), false);
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "", conectado: false }), false);
});

test("deveGravarNuvem: hidratação não reescreve o perfil", () => {
  assert.equal(deveGravarNuvem({ conectado: true, sincronizar: true }), true);
  assert.equal(deveGravarNuvem({ conectado: true, sincronizar: false }), false);
  assert.equal(deveGravarNuvem({ conectado: false, sincronizar: true }), false);
});

test("nomeEfetivo aceita null e aparar strings antes de comparar", () => {
  assert.equal(nomeEfetivo(null), "");
  assert.equal(nomeEfetivo({ local: "  João  ", nuvem: null, conectado: false }), "João");
  assert.equal(nomeEfetivo({ local: "   ", nuvem: " Ana ", conectado: true }), "Ana");
  assert.equal(nomeEfetivo({ local: null, nuvem: "Ana", conectado: true }), "Ana");
});

test("deveSemearPerfil aceita null e só semeia com nome local não vazio", () => {
  assert.equal(deveSemearPerfil(null), false);
  assert.equal(deveSemearPerfil({ local: "   ", nuvem: "", conectado: true }), false);
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "  ", conectado: true }), true);
  assert.equal(deveSemearPerfil({ local: null, nuvem: null, conectado: true }), false);
});

test("deveGravarNuvem aceita null e só grava com conexão e sincronização", () => {
  assert.equal(deveGravarNuvem(null), false);
  assert.equal(deveGravarNuvem({ conectado: true, sincronizar: false }), false);
  assert.equal(deveGravarNuvem({ conectado: false, sincronizar: false }), false);
});
