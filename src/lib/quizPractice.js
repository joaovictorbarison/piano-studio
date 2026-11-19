/**
 * Sugestões de prática a partir dos erros do quiz de teoria (F3-10).
 *
 * A ligação é determinística, não de IA: cada tema do quiz aponta para um
 * exercício do catálogo que treina exatamente a fraqueza daquele tema. O
 * resultado serve para pré-preencher uma rotina que o aluno revisa e salva
 * — nunca salva sozinha.
 */

import { EXERCISE_CATALOG } from "../data/exerciseCatalog.js";
import { QUIZ_THEMES } from "./quiz.js";

const EXERCISES = new Map(EXERCISE_CATALOG.map((entry) => [entry.id, entry]));

/** Um exercício do catálogo, com segurança (objeto ausente = null). */
function exercise(id) {
  return EXERCISES.get(id) ?? null;
}

/**
 * Mapa tema → exercício sugerido.
 *
 * Os campos são o suficiente para pré-preencher um item de rotina: nome,
 * minutos sugeridos, ids do catálogo (exercício e padrão de partitura) e a
 * razão em uma frase — o aluno precisa saber por que está treinando aquilo.
 */
export const THEME_PRACTICE = {
  armaduras: {
    exerciseId: "tec-escala-maior",
    patternId: "esc-c-maior",
    minutes: 10,
    reason: "Ler a armadura com fluidez — cante e suba a escala assinando os acidentes.",
  },
  relativas: {
    exerciseId: "tec-escala-menor",
    patternId: "tec-escala-menor",
    minutes: 10,
    reason: "Par relativo maior/menor compartilha a mesma armadura — toque os dois lados.",
  },
  quintas: {
    exerciseId: "tec-cromatica",
    patternId: "tec-cromatica",
    minutes: 8,
    reason: "A cromática percorre todas as tonalidades do ciclo, uma a uma.",
  },
  campos: {
    exerciseId: "tec-arpejo",
    patternId: "tec-arpejo",
    minutes: 10,
    reason: "O campo harmônico é feito de tríades — arpeje as três notas de cada grau.",
  },
  qualidades: {
    exerciseId: "tec-arpejo-setima",
    patternId: "tec-arpejo-setima",
    minutes: 10,
    reason: "Maior, menor e diminuta no dedo — arpejar fixa o ouvido na qualidade.",
  },
};

function themeLabel(themeId) {
  return QUIZ_THEMES.find((entry) => entry.id === themeId)?.label ?? themeId;
}

/**
 * Dadas as perguntas erradas de uma rodada, sugere um exercício por tema
 * distinto, na ordem dos erros, sem repetir temas.
 *
 * @param {Array<{ theme?: string }>} wrongQuestions
 * @returns {Array<{
 *   theme: string,
 *   themeLabel: string,
 *   exerciseId: string,
 *   patternId: string|null,
 *   name: string,
 *   minutes: number,
 *   reason: string,
 * }>}
 */
export function practiceSuggestionsForWrongQuestions(wrongQuestions) {
  const seen = new Set();
  const out = [];

  for (const entry of Array.isArray(wrongQuestions) ? wrongQuestions : []) {
    // Aceita tanto o formato de `applyQuizResult` ({ question, chosen })
    // quanto perguntas soltas ({ theme }).
    const theme = entry?.question?.theme ?? entry?.theme;
    if (!theme || seen.has(theme)) continue;
    seen.add(theme);

    const suggestion = THEME_PRACTICE[theme];
    const exerciseEntry = suggestion ? exercise(suggestion.exerciseId) : null;
    if (!suggestion || !exerciseEntry) continue;

    out.push({
      theme,
      themeLabel: themeLabel(theme),
      exerciseId: suggestion.exerciseId,
      patternId: suggestion.patternId ?? exerciseEntry.patternId ?? null,
      name: exerciseEntry.name,
      minutes: suggestion.minutes,
      reason: suggestion.reason,
    });
  }

  return out;
}
