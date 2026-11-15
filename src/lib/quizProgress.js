/**
 * Progresso do jogo de teoria.
 *
 * Este módulo é puro de propósito: nada aqui toca no React, no localStorage ou
 * no relógio. A tela coleta respostas e o App guarda o resultado; as regras de
 * estrelas, XP, desbloqueio, plano diário e revisão ficam testáveis aqui.
 */

import { QUIZ_THEMES } from "./quiz.js";

/** Ordem da trilha. */
export const QUIZ_TOPIC_IDS = QUIZ_THEMES.map((theme) => theme.id);

/** Assuntos que começam abertos para quem está no nível iniciante. */
export const BASIC_TOPIC_IDS = ["armaduras", "relativas", "quintas"];

/** Quantos resultados recentes definem as estrelas de um assunto. */
export const RESULTS_LIMIT = 10;

/** Tamanho máximo da fila de revisão. */
export const REVIEW_LIMIT = 30;

/** Perguntas de uma rodada do desafio do dia. */
export const DAILY_QUESTIONS = 10;

/** XP por resposta certa. */
export const CORRECT_XP = 10;

/** Bônus do desafio do dia. */
export const BONUS_XP = 50;

/** Acertos mínimos para pagar o bônus do dia. */
export const BONUS_THRESHOLD = 8;

const XP_PER_LEVEL = 120;
const LEVELS_WITH_ALL_TOPICS = new Set([
  "basico",
  "intermediario",
  "avancado",
]);
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function createEmptyTopics() {
  return Object.fromEntries(
    QUIZ_TOPIC_IDS.map((theme) => [theme, { results: [] }]),
  );
}

function initialUnlocked(level) {
  return LEVELS_WITH_ALL_TOPICS.has(level)
    ? [...QUIZ_TOPIC_IDS]
    : [...BASIC_TOPIC_IDS];
}

/**
 * Confere se um texto é uma data local no formato AAAA-MM-DD.
 *
 * A checagem de ida e volta evita aceitar "2026-13-40" só porque o formato
 * parece certo.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isValidDateKey(value) {
  if (typeof value !== "string" || !DATE_KEY_PATTERN.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Transforma uma data em um número de dias, para comparar distância sem
 * depender de fuso horário ou horário de verão.
 *
 * @param {string} dateKey
 * @returns {number}
 */
function dayNumber(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Date.UTC(year, month - 1, day, 12) / 86_400_000;
}

function normalizeDays(value) {
  if (!Array.isArray(value)) return [];

  return [...new Set(value.filter(isValidDateKey))].sort();
}

function normalizeDaily(value) {
  const empty = { date: null, plan: [], score: null, bonusGiven: false };
  if (!value || typeof value !== "object" || Array.isArray(value)) return empty;

  const date = isValidDateKey(value.date) ? value.date : null;
  const plan = Array.isArray(value.plan)
    ? value.plan
        .slice(0, DAILY_QUESTIONS)
        .map((entry) => {
          if (!entry || typeof entry !== "object") return null;

          const theme = QUIZ_TOPIC_IDS.includes(entry.theme)
            ? entry.theme
            : null;
          const level = Number(entry.level);
          const count = Number(entry.count);

          if (
            !theme ||
            ![1, 2, 3].includes(level) ||
            !Number.isInteger(count) ||
            count <= 0 ||
            count > DAILY_QUESTIONS
          ) {
            return null;
          }

          return { theme, level, count };
        })
        .filter(Boolean)
    : [];
  const planTotal = plan.reduce((total, entry) => total + entry.count, 0);

  if (!date || plan.length === 0 || planTotal > DAILY_QUESTIONS) return empty;

  const score = Number(value.score);

  return {
    date,
    plan,
    score:
      Number.isInteger(score) && score >= 0 && score <= DAILY_QUESTIONS
        ? score
        : null,
    bonusGiven: Boolean(value.bonusGiven),
  };
}

function normalizeReview(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((question) => {
      if (!question || typeof question !== "object") return null;

      const id = String(question.id ?? "").trim();
      const theme = QUIZ_TOPIC_IDS.includes(question.theme)
        ? question.theme
        : null;
      const prompt = String(question.prompt ?? "").trim();
      const options = Array.isArray(question.options)
        ? question.options.map((option) => String(option))
        : [];
      const answerIndex = Number(question.answerIndex);
      const level = Number(question.level);

      if (
        !id ||
        !theme ||
        !prompt ||
        options.length !== 4 ||
        options.some((option) => !option) ||
        !Number.isInteger(answerIndex) ||
        answerIndex < 0 ||
        answerIndex > 3
      ) {
        return null;
      }

      return {
        ...question,
        id,
        theme,
        prompt,
        options,
        answerIndex,
        level: [1, 2, 3].includes(level) ? level : 1,
        keyId: String(question.keyId ?? ""),
        explanation: String(question.explanation ?? ""),
        addedAt: isValidDateKey(question.addedAt) ? question.addedAt : null,
      };
    })
    .filter(Boolean)
    .slice(-REVIEW_LIMIT);
}

/**
 * Quantas estrelas uma lista de acertos/erros vale.
 *
 * @param {boolean[]} results
 * @returns {number} 0 a 5
 */
export function starsForResults(results) {
  const list = Array.isArray(results) ? results : [];
  if (list.length === 0) return 0;

  const correct = list.filter(Boolean).length;
  const rate = correct / list.length;

  if (rate >= 0.9) return 5;
  if (rate >= 0.8) return 4;
  if (rate >= 0.7) return 3;
  if (rate >= 0.6) return 2;
  if (rate >= 0.5) return 1;
  return 0;
}

/**
 * @param {object} quiz
 * @param {string} themeId
 * @returns {number}
 */
export function starsForTopic(quiz, themeId) {
  return starsForResults(quiz?.topics?.[themeId]?.results);
}

/**
 * @param {object} quiz
 * @returns {number}
 */
export function totalStars(quiz) {
  return QUIZ_TOPIC_IDS.reduce(
    (total, theme) => total + starsForTopic(quiz, theme),
    0,
  );
}

/**
 * @param {number} stars
 * @returns {1|2|3}
 */
export function difficultyForStars(stars) {
  const safe = Number.isFinite(Number(stars)) ? Number(stars) : 0;
  if (safe <= 1) return 1;
  if (safe <= 3) return 2;
  return 3;
}

/**
 * @param {number} xp
 * @returns {number}
 */
export function levelForXp(xp) {
  const safe = Math.max(0, Number(xp) || 0);
  return 1 + Math.floor(safe / XP_PER_LEVEL);
}

/**
 * Quanto XP já entrou no nível atual e quanto falta para o próximo.
 *
 * @param {number} xp
 * @returns {{ level: number, into: number, needed: number, percent: number }}
 */
export function xpIntoLevel(xp) {
  const safe = Math.max(0, Number(xp) || 0);
  const into = safe % XP_PER_LEVEL;

  return {
    level: levelForXp(safe),
    into,
    needed: XP_PER_LEVEL,
    percent: Math.round((into / XP_PER_LEVEL) * 100),
  };
}

/**
 * Sequência atual e melhor sequência de dias com quiz concluído.
 *
 * A sequência continua valendo quando o último dia foi ontem. Duas datas
 * iguais não contam duas vezes.
 *
 * @param {string[]} days
 * @param {string} todayKey
 * @returns {{ current: number, best: number }}
 */
export function quizStreak(days, todayKey) {
  const unique = normalizeDays(days);
  if (unique.length === 0) return { current: 0, best: 0 };

  let best = 1;
  let run = 1;

  for (let index = 1; index < unique.length; index += 1) {
    if (dayNumber(unique[index]) - dayNumber(unique[index - 1]) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    best = Math.max(best, run);
  }

  const lastDay = dayNumber(unique[unique.length - 1]);
  const today = isValidDateKey(todayKey) ? dayNumber(todayKey) : null;

  if (today === null || (lastDay !== today && lastDay !== today - 1)) {
    return { current: 0, best };
  }

  let current = 1;
  for (let index = unique.length - 1; index > 0; index -= 1) {
    if (dayNumber(unique[index]) - dayNumber(unique[index - 1]) === 1) {
      current += 1;
    } else {
      break;
    }
  }

  return { current, best };
}

/**
 * Estado inicial do jogo.
 *
 * @param {{ level?: string|null }} [input]
 * @returns {object}
 */
export function createQuizProgress({ level = null } = {}) {
  return {
    xp: 0,
    days: [],
    topics: createEmptyTopics(),
    unlocked: initialUnlocked(level),
    review: [],
    daily: { date: null, plan: [], score: null, bonusGiven: false },
  };
}

/**
 * Deixa um progresso válido com todos os campos esperados.
 *
 * Um estado parcial, corrompido ou vindo de backup não pode quebrar o lobby:
 * o que falta vira o padrão e o que é inválido é descartado.
 *
 * @param {unknown} input
 * @param {{ level?: string|null }} [options]
 * @returns {object}
 */
export function normalizeQuizProgress(input, { level = null } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return createQuizProgress({ level });
  }

  const xp = Number(input.xp);
  const rawUnlocked = Array.isArray(input.unlocked)
    ? input.unlocked
    : initialUnlocked(level);
  const unlocked = QUIZ_TOPIC_IDS.filter(
    (theme) =>
      BASIC_TOPIC_IDS.includes(theme) || rawUnlocked.includes(theme),
  );
  const topics = createEmptyTopics();

  for (const theme of QUIZ_TOPIC_IDS) {
    const results = input.topics?.[theme]?.results;
    if (!Array.isArray(results)) continue;

    topics[theme].results = results
      .map((result) => Boolean(result))
      .slice(-RESULTS_LIMIT);
  }

  return {
    xp: Number.isFinite(xp) && xp >= 0 ? Math.round(xp) : 0,
    days: normalizeDays(input.days),
    topics,
    unlocked,
    review: normalizeReview(input.review),
    daily: normalizeDaily(input.daily),
  };
}

/**
 * Confere se um assunto já pode ser aberto.
 *
 * Campos pede dez respostas e duas estrelas em cada assunto básico;
 * Qualidades pede o mesmo em Campos. Um assunto aberto nunca fecha.
 *
 * @param {string} themeId
 * @param {object} quiz
 * @returns {boolean}
 */
export function canUnlock(themeId, quiz) {
  if (BASIC_TOPIC_IDS.includes(themeId)) return true;

  const meetsRequirement = (id) =>
    (quiz?.topics?.[id]?.results?.length ?? 0) >= RESULTS_LIMIT &&
    starsForTopic(quiz, id) >= 2;

  if (themeId === "campos") return BASIC_TOPIC_IDS.every(meetsRequirement);
  if (themeId === "qualidades") return meetsRequirement("campos");

  return false;
}

/**
 * Trilha depois de uma rodada: une o que já estava aberto com o que passou a
 * cumprir o requisito.
 *
 * @param {object} quiz
 * @returns {string[]}
 */
export function unlockedAfterResults(quiz) {
  const open = new Set(quiz?.unlocked ?? []);

  for (const theme of QUIZ_TOPIC_IDS) {
    if (canUnlock(theme, quiz)) open.add(theme);
  }

  return QUIZ_TOPIC_IDS.filter((theme) => open.has(theme));
}

/**
 * Divide as perguntas do dia entre os assuntos abertos.
 *
 * A sobra vai para os primeiros assuntos da trilha, então a conta fica
 * previsível e testável. O nível de cada assunto vem das estrelas.
 *
 * @param {object} quiz
 * @returns {Array<{ theme: string, level: 1|2|3, count: number }>}
 */
export function buildDailyPlan(quiz) {
  const open = QUIZ_TOPIC_IDS.filter((theme) =>
    quiz?.unlocked?.includes(theme),
  );
  const themes = open.length > 0 ? open : [...BASIC_TOPIC_IDS];
  const base = Math.floor(DAILY_QUESTIONS / themes.length);
  const remainder = DAILY_QUESTIONS % themes.length;

  return themes.map((theme, index) => ({
    theme,
    level: difficultyForStars(starsForTopic(quiz, theme)),
    count: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Garante o plano do desafio do dia.
 *
 * No mesmo dia devolve o mesmo objeto: o plano fica congelado mesmo que as
 * estrelas mudem depois. Em outro dia monta um plano novo.
 *
 * @param {object} quiz
 * @param {string} dateKey
 * @returns {object}
 */
export function ensureDailyPlan(quiz, dateKey) {
  if (quiz?.daily?.date === dateKey && quiz.daily.plan?.length > 0) {
    return quiz;
  }

  return {
    ...quiz,
    daily: {
      date: dateKey,
      plan: buildDailyPlan(quiz),
      score: null,
      bonusGiven: false,
    },
  };
}

/**
 * Põe uma pergunta errada na fila de revisão.
 *
 * A deduplicação é por enunciado: a mesma pergunta pode ser gerada de novo em
 * outra rodada e não deve aparecer duas vezes. Quando a fila enche, a mais
 * antiga sai.
 *
 * @param {object[]} review
 * @param {object} question
 * @param {string} dateKey
 * @returns {object[]}
 */
export function addToReview(review, question, dateKey) {
  const list = Array.isArray(review) ? review : [];
  if (!question || list.some((item) => item.prompt === question.prompt)) {
    return list;
  }

  return [...list, { ...question, addedAt: dateKey }].slice(-REVIEW_LIMIT);
}

/**
 * Tira da fila as perguntas acertadas nesta rodada de revisão.
 *
 * As erradas e as não respondidas continuam na fila.
 *
 * @param {object[]} review
 * @param {object[]} questions
 * @param {Array<number|null>} answers
 * @returns {object[]}
 */
export function resolveReview(review, questions, answers) {
  const list = Array.isArray(review) ? review : [];
  const resolved = new Set();

  (Array.isArray(questions) ? questions : []).forEach((question, index) => {
    if (answers?.[index] === question.answerIndex) resolved.add(question.id);
  });

  return list.filter((item) => !resolved.has(item.id));
}

/**
 * Aplica o resultado de uma rodada e devolve o novo progresso + o resumo.
 *
 * A função não muta o estado recebido. Respostas nulas contam como erro, e
 * uma rodada de revisão nunca cria novas entradas na fila.
 *
 * @param {object} quiz
 * @param {{ mode?: "free"|"daily"|"review", questions?: object[], answers?: Array<number|null>, dateKey?: string }} run
 * @returns {{ quiz: object, summary: object }}
 */
export function applyQuizResult(
  quiz,
  { mode = "free", questions = [], answers = [], dateKey } = {},
) {
  const current = quiz ?? createQuizProgress();
  const list = Array.isArray(questions) ? questions : [];
  const chosen = Array.isArray(answers) ? answers : [];
  const outcomes = list.map(
    (question, index) => chosen[index] === question?.answerIndex,
  );
  const score = outcomes.filter(Boolean).length;
  const total = list.length;
  const baseXp = score * CORRECT_XP;
  const isDaily = mode === "daily";
  const dailyFrozen = current.daily?.date === dateKey;
  const bonusXp =
    isDaily &&
    score >= BONUS_THRESHOLD &&
    dailyFrozen &&
    !current.daily.bonusGiven
      ? BONUS_XP
      : 0;
  const totalXp = baseXp + bonusXp;
  const xp = (Number(current.xp) || 0) + totalXp;

  const days = Array.isArray(current.days) ? [...current.days] : [];
  if (typeof dateKey === "string" && !days.includes(dateKey)) {
    days.push(dateKey);
  }
  days.sort();

  const topics = createEmptyTopics();
  for (const theme of QUIZ_TOPIC_IDS) {
    const previous = current.topics?.[theme]?.results;
    topics[theme].results = Array.isArray(previous) ? [...previous] : [];
  }
  list.forEach((question, index) => {
    const entry = topics[question.theme];
    if (!entry) return;

    entry.results = [...entry.results, outcomes[index]].slice(-RESULTS_LIMIT);
  });

  const themes = [...new Set(list.map((question) => question.theme))].filter(
    (theme) => QUIZ_TOPIC_IDS.includes(theme),
  );
  const starChanges = themes.map((theme) => {
    const before = starsForTopic(current, theme);
    const after = starsForResults(topics[theme].results);

    return { theme, before, after, changed: before !== after };
  });

  let review = Array.isArray(current.review) ? [...current.review] : [];
  if (mode === "review") {
    review = resolveReview(review, list, chosen);
  } else {
    list.forEach((question, index) => {
      if (!outcomes[index]) review = addToReview(review, question, dateKey);
    });
  }

  let daily = current.daily;
  if (isDaily && dailyFrozen) {
    daily = {
      ...daily,
      score,
      bonusGiven: Boolean(daily.bonusGiven) || bonusXp > 0,
    };
  }

  const nextQuiz = {
    ...current,
    xp,
    days,
    topics,
    unlocked: unlockedAfterResults({ ...current, topics }),
    review,
    daily,
  };

  const wrong = list
    .map((question, index) => ({ question, chosen: chosen[index] ?? null }))
    .filter((_, index) => !outcomes[index]);

  return {
    quiz: nextQuiz,
    summary: {
      score,
      total,
      baseXp,
      bonusXp,
      totalXp,
      levelBefore: levelForXp(current.xp),
      levelAfter: levelForXp(xp),
      starChanges,
      wrong,
    },
  };
}
