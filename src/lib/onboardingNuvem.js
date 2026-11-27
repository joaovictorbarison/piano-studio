/**
 * Decisões puras do onboarding com nuvem.
 *
 * Mantêm a saída local utilizável sem conta e só concluem o primeiro uso
 * quando a operação de nuvem realmente teve sucesso.
 */

/**
 * Nome local digitado no onboarding: aparado, vazio quando ausente.
 *
 * @param {string | null | undefined} nome
 * @returns {string}
 */
export function nomeOnboardingLocal(nome) {
  return String(nome ?? "").trim();
}

/**
 * O onboarding só termina pela nuvem quando a operação devolve `ok`.
 *
 * @param {{ ok?: boolean } | null | undefined} resultado
 * @returns {boolean}
 */
export function deveConcluirOnboardingNuvem(resultado) {
  return Boolean(resultado?.ok);
}

/**
 * Estado depois de entrar na nuvem no onboarding: só marca o primeiro uso
 * como feito. Não cria rotina de exemplo e não altera o nome — a hidratação
 * existente cuida disso.
 *
 * @param {object} state
 * @returns {object}
 */
export function estadoPosOnboardingNuvem(state) {
  const anterior = state ?? {};
  return {
    ...anterior,
    settings: {
      ...(anterior.settings ?? {}),
      onboardingDone: true,
    },
  };
}

/**
 * Destino do atalho visível no Hoje.
 *
 * @returns {"config"}
 */
export function destinoAtalhoNuvem() {
  return "config";
}
