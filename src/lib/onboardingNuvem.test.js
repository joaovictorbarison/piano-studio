import test from "node:test";
import assert from "node:assert/strict";

import {
  nomeOnboardingLocal,
  deveConcluirOnboardingNuvem,
  estadoPosOnboardingNuvem,
  destinoAtalhoNuvem,
} from "./onboardingNuvem.js";

test("nome local é aparado e vazio continua vazio", () => {
  assert.equal(nomeOnboardingLocal("  João  "), "João");
  assert.equal(nomeOnboardingLocal("   "), "");
  assert.equal(nomeOnboardingLocal(undefined), "");
});

test("só resultado.ok conclui o onboarding pela nuvem", () => {
  assert.equal(deveConcluirOnboardingNuvem({ ok: true }), true);
  assert.equal(deveConcluirOnboardingNuvem({ ok: false, error: "x" }), false);
  assert.equal(deveConcluirOnboardingNuvem({}), false);
});

test("concluir pela nuvem não cria rotina nem troca o nome", () => {
  const state = {
    settings: { userName: "João", onboardingDone: false },
    routines: [],
    updatedAt: "2026-11-26T00:00:00.000Z",
  };
  const resultado = estadoPosOnboardingNuvem(state);

  assert.equal(resultado.settings.onboardingDone, true);
  assert.equal(resultado.settings.userName, "João");
  assert.deepEqual(resultado.routines, []);
  assert.notEqual(resultado, state);
});

test("atalho do Hoje abre Configurações", () => {
  assert.equal(destinoAtalhoNuvem(), "config");
});
