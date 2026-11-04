/**
 * Modelo de dados do 12 Notas (tarefa F1-01).
 *
 * O que é um "modelo de dados"?
 * É o formato dos objetos que o app guarda. Pense em uma ficha de papel:
 * cada ficha tem campos fixos (nome, duração etc.). Se todo mundo usar a
 * mesma ficha, o app consegue salvar, ler e somar os dados sem confusão.
 *
 * Um "objeto" em JavaScript é um bloco com pares `chave: valor`.
 * Um "array" é uma lista ordenada de objetos.
 *
 * Exemplo de rotina:
 * {
 *   id: "rot_abc123",
 *   title: "Aquecimento & Técnica",
 *   description: "Foco em relaxamento",
 *   items: [
 *     { id: "item_1", name: "Escala de Dó Maior", minutes: 5, notes: "2 oitavas" },
 *     { id: "item_2", name: "Hanon nº 1", minutes: 10, notes: "80 BPM" }
 *   ],
 *   archived: false,
 *   createdAt: "2026-11-03T18:00:00.000Z",
 *   updatedAt: "2026-11-03T18:00:00.000Z"
 * }
 */

/**
 * Versão do formato dos dados.
 *
 * Por que isso existe? Porque um dia o formato pode mudar. Guardar a versão
 * permite que uma versão nova do app saiba ler dados antigos sem quebrar.
 */
export const APP_VERSION = 1;

/**
 * "Ficha" de um exercício dentro de uma rotina.
 *
 * @typedef {Object} RoutineItem
 * @property {string} id       Identificador único (nunca se repete).
 * @property {string} name     Nome do exercício.
 * @property {number} minutes  Duração em minutos (mínimo 1).
 * @property {string} notes    Observações livres (pode ficar vazia).
 */

/**
 * "Ficha" de uma rotina de treino.
 *
 * @typedef {Object} Routine
 * @property {string} id                 Identificador único.
 * @property {string} title              Título da rotina.
 * @property {string} description        Descrição opcional.
 * @property {RoutineItem[]} items       Lista ordenada de exercícios.
 * @property {boolean} archived          Rotina arquivada não aparece na lista principal.
 * @property {string} createdAt          Data de criação em formato ISO.
 * @property {string} updatedAt          Data da última alteração em formato ISO.
 */

/**
 * "Ficha" de uma sessão de prática concluída.
 *
 * @typedef {Object} PracticeSession
 * @property {string} id                 Identificador único.
 * @property {string|null} routineId     Rotina usada (null na prática livre).
 * @property {string} routineTitle       Cópia do título no momento da prática.
 * @property {string} date               Dia local no formato "AAAA-MM-DD".
 * @property {string} startedAt          Início em formato ISO.
 * @property {string} endedAt            Fim em formato ISO.
 * @property {number} minutes            Duração em minutos (mínimo 1).
 * @property {string[]} completedItems   Nomes dos exercícios concluídos.
 * @property {string} note               Anotação livre da sessão.
 * @property {string} createdAt          Data de criação em formato ISO.
 */

/**
 * "Ficha" de configurações do usuário.
 *
 * @typedef {Object} Settings
 * @property {string} userName   Nome exibido no app.
 * @property {"dark"|"light"|"system"} theme  Tema visual.
 * @property {boolean} onboardingDone  Se o primeiro uso já foi concluído.
 * @property {string} createdAt  Data de criação em formato ISO.
 */

/**
 * Estado completo do app: tudo o que precisa ser salvo.
 *
 * @typedef {Object} AppState
 * @property {number} version             Versão do formato (hoje: 1).
 * @property {Settings} settings          Configurações.
 * @property {Routine[]} routines         Todas as rotinas.
 * @property {PracticeSession[]} sessions Todas as sessões concluídas.
 * @property {string} updatedAt           Última gravação em formato ISO.
 */

/**
 * Cria um identificador único.
 *
 * `crypto.randomUUID()` gera um código aleatório praticamente impossível de
 * repetir. Se o navegador não tiver esse recurso, usamos data + sorteio como
 * alternativa. O prefixo ajuda a entender o que aquele id representa.
 *
 * @param {string} prefix
 * @returns {string}
 */
export function createId(prefix = "id") {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return `${prefix}_${uuid}`;

  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

/**
 * Converte uma data para o formato "AAAA-MM-DD" usando o fuso local.
 *
 * Cuidado: `toISOString()` usa o horário UTC (Londres). Perto da meia-noite,
 * isso pode gravar o dia anterior ou seguinte. Por isso montamos a data com
 * os componentes locais.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Cria um exercício com valores seguros.
 *
 * @param {Partial<RoutineItem>} [input]
 * @returns {RoutineItem}
 */
export function createRoutineItem(input = {}) {
  const minutes = Number(input.minutes);

  return {
    id: input.id || createId("item"),
    name: String(input.name ?? "").trim() || "Novo exercício",
    minutes: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 5,
    notes: String(input.notes ?? "").trim(),
  };
}

/**
 * Cria uma rotina completa.
 *
 * @param {Partial<Routine> & { items?: Array<Partial<RoutineItem>> }} [input]
 * @returns {Routine}
 */
export function createRoutine(input = {}) {
  const now = new Date().toISOString();
  const items = Array.isArray(input.items) ? input.items : [];

  return {
    id: input.id || createId("rot"),
    title: String(input.title ?? "").trim() || "Nova rotina",
    description: String(input.description ?? "").trim(),
    items: items.map((item) => createRoutineItem(item)),
    archived: Boolean(input.archived),
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
  };
}

/**
 * Cria uma sessão de prática concluída.
 *
 * @param {Partial<PracticeSession>} [input]
 * @returns {PracticeSession}
 */
export function createPracticeSession(input = {}) {
  const now = new Date();
  const minutes = Number(input.minutes);

  return {
    id: input.id || createId("ses"),
    routineId: input.routineId ?? null,
    routineTitle: String(input.routineTitle ?? "").trim() || "Prática livre",
    date: input.date || toDateKey(now),
    startedAt: input.startedAt || now.toISOString(),
    endedAt: input.endedAt || now.toISOString(),
    minutes: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 1,
    completedItems: Array.isArray(input.completedItems)
      ? input.completedItems.map((item) => String(item))
      : [],
    note: String(input.note ?? "").trim(),
    createdAt: input.createdAt || now.toISOString(),
  };
}

/**
 * Cria as configurações com valores padrão.
 *
 * @param {Partial<Settings>} [input]
 * @returns {Settings}
 */
export function createSettings(input = {}) {
  const theme = ["dark", "light", "system"].includes(input.theme)
    ? input.theme
    : "dark";

  return {
    userName: String(input.userName ?? "").trim(),
    theme,
    onboardingDone: Boolean(input.onboardingDone),
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

/**
 * Cria um estado vazio, pronto para o primeiro uso.
 *
 * @returns {AppState}
 */
export function createEmptyState() {
  return {
    version: APP_VERSION,
    settings: createSettings(),
    routines: [],
    sessions: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Soma os minutos de uma rotina.
 *
 * Chamamos isso de "valor derivado": não guardamos o total, calculamos na hora.
 * Assim o total nunca fica desatualizado se um exercício mudar.
 *
 * @param {Routine} routine
 * @returns {number}
 */
export function calculateRoutineMinutes(routine) {
  if (!routine || !Array.isArray(routine.items)) return 0;
  return routine.items.reduce((total, item) => total + (Number(item.minutes) || 0), 0);
}

/**
 * Confere se um objeto tem o formato mínimo de estado do app.
 *
 * Usado antes de confiar em dados vindos do navegador. JSON pode estar
 * corrompido ou ter sido editado à mão; melhor recusar do que quebrar a tela.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidState(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (!Number.isInteger(value.version) || value.version < 1) return false;
  if (!value.settings || typeof value.settings !== "object") return false;
  if (!Array.isArray(value.routines) || !Array.isArray(value.sessions)) return false;

  const routinesOk = value.routines.every((routine) => {
    if (!routine || typeof routine !== "object") return false;
    if (typeof routine.id !== "string" || typeof routine.title !== "string") return false;
    if (!Array.isArray(routine.items)) return false;

    return routine.items.every((item) => {
      if (!item || typeof item !== "object") return false;
      return (
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.minutes)) &&
        Number(item.minutes) > 0
      );
    });
  });

  if (!routinesOk) return false;

  return value.sessions.every((session) => {
    if (!session || typeof session !== "object") return false;
    return (
      typeof session.id === "string" &&
      typeof session.date === "string" &&
      Number.isFinite(Number(session.minutes)) &&
      Number(session.minutes) > 0
    );
  });
}

/**
 * Deixa um estado válido com todos os campos esperados.
 *
 * Isso é diferente de "validar": validar diz sim/não; normalizar completa o
 * que faltar (por exemplo, uma rotina antiga sem `description`).
 *
 * @param {AppState} state
 * @returns {AppState}
 */
export function normalizeState(state) {
  return {
    version: APP_VERSION,
    settings: createSettings(state.settings ?? {}),
    routines: (state.routines ?? []).map((routine) => createRoutine(routine)),
    sessions: (state.sessions ?? []).map((session) => createPracticeSession(session)),
    updatedAt: state.updatedAt || new Date().toISOString(),
  };
}
