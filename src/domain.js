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

import {
  DEFAULT_TIME_SIGNATURE,
  TIME_SIGNATURES,
  clampBpm,
  clampVolume,
} from "./lib/metronome.js";
import { normalizeBpmMemory } from "./lib/exerciseBpm.js";
import { createQuizProgress, normalizeQuizProgress } from "./lib/quizProgress.js";

/**
 * Versão do formato dos dados.
 *
 * Por que isso existe? Porque um dia o formato pode mudar. Guardar a versão
 * permite que uma versão nova do app saiba ler dados antigos sem quebrar.
 */
export const APP_VERSION = 5;

/** Como uma faixa enviada se comporta em relação ao metrônomo. */
export const AUDIO_MODES = [
  { id: "original", label: "Tempo original" },
  { id: "follow", label: "Seguir o metrônomo" },
];

/** Níveis de experiência escolhidos pelo aluno (nunca inferidos). */
export const LEVELS = [
  { id: "iniciante", label: "Iniciante" },
  { id: "basico", label: "Básico" },
  { id: "intermediario", label: "Intermediário" },
  { id: "avancado", label: "Avançado" },
];

/** De onde vem o conteúdo de uma peça. */
export const PIECE_SOURCES = [
  { id: "public-domain", label: "Domínio público" },
  { id: "link", label: "Link externo" },
  { id: "user-file", label: "Arquivo pessoal" },
];

/** Estágio de estudo de uma peça. */
export const PIECE_STAGES = [
  { id: "aprendendo", label: "Aprendendo" },
  { id: "polindo", label: "Polindo" },
  { id: "memorizada", label: "Memorizada" },
];

/**
 * "Ficha" de um exercício dentro de uma rotina.
 *
 * @typedef {Object} RoutineItem
 * @property {string} id       Identificador único (nunca se repete).
 * @property {string} name     Nome do exercício.
 * @property {number} minutes  Duração em minutos (mínimo 1).
 * @property {string} notes    Observações livres (pode ficar vazia).
 * @property {string|null} exerciseId  Vínculo com o catálogo (null = digitado à mão).
 * @property {string|null} category    Categoria do exercício, quando conhecida.
 * @property {string[]} pieceIds       Peças do repertório ligadas a este exercício.
 * @property {string|null} levadaId    Levada do catálogo, quando for uma levada.
 * @property {string|null} patternId   Padrão tocável do item (null = sem partitura).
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
 * @property {string|null} level         Nível alvo da rotina (opcional).
 * @property {number|null} targetMinutes Duração planejada em minutos (opcional).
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
 * @property {string[]} completedItems   Nomes dos exercícios concluídos (formato antigo).
 * @property {Array<{name: string, seconds: number, completed: boolean, pieceIds: string[], patternId: string|null}>} items
 *           Detalhe por exercício (formato novo; vazio em sessões antigas).
 * @property {{ bpm: number, signature: string, volume: number }|null} metronome
 *           Ajustes usados no metrônomo (null quando ele não foi usado).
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
 * @property {string|null} level  Nível escolhido pelo aluno.
 * @property {string} createdAt  Data de criação em formato ISO.
 */

/**
 * "Ficha" de uma peça do repertório pessoal.
 *
 * `catalogId` aponta para o catálogo de origem (quando veio de lá). O resto é
 * um snapshot: mudar o catálogo no futuro não altera a peça já salva.
 *
 * @typedef {Object} Piece
 * @property {string} id
 * @property {string|null} catalogId
 * @property {string} title
 * @property {string} composer
 * @property {string} genre
 * @property {string|null} level
 * @property {string} key
 * @property {number|null} bpm
 * @property {string} timeSignature
 * @property {"public-domain"|"link"|"user-file"} source
 * @property {string} externalUrl
 * @property {string} externalLabel
 * @property {string} license
 * @property {"aprendendo"|"polindo"|"memorizada"} stage
 * @property {string} notes
 * @property {string} notation
 * @property {string} description
 * @property {string|null} patternId   Padrão tocável da partitura (null = sem partitura).
 * @property {{ id: string, name: string, type: string, size: number }|null} attachment
 *             Legado: um anexo só. `attachments` guarda a lista e manda na leitura.
 * @property {Array<{ id: string, name: string, type: string, size: number }>} attachments
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * Estado completo do app: tudo o que precisa ser salvo.
 *
 * @typedef {Object} AppState
 * @property {number} version             Versão do formato (hoje: 5).
 * @property {Settings} settings          Configurações.
 * @property {Routine[]} routines         Todas as rotinas.
 * @property {PracticeSession[]} sessions Todas as sessões concluídas.
 * @property {Piece[]} pieces             Repertório pessoal de peças.
 * @property {Record<string, { lastStep: number, timesPlayed: number, completedAt: string|null }>} patternProgress
 *           Até onde o aluno chegou em cada padrão tocável.
 * @property {Object} quiz                Progresso do jogo de teoria.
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
 * Devolve o nível válido ou `null`.
 *
 * Campo opcional: peças e rotinas antigas não têm nível e continuam válidas.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeLevel(value) {
  const id = String(value ?? "").trim();
  return LEVELS.some((level) => level.id === id) ? id : null;
}

/**
 * Metadados de uma faixa de áudio enviada pelo aluno.
 *
 * O som em si fica no IndexedDB. Aqui guardamos só o que a interface precisa
 * para listar e localizar a faixa — e o backup leva exatamente isto, nunca o
 * arquivo.
 *
 * @typedef {Object} AudioTrack
 * @property {string} id
 * @property {string} name
 * @property {number} originalBpm
 * @property {"2/4"|"3/4"|"4/4"} timeSignature
 * @property {"original"|"follow"} mode
 * @property {number} durationSec
 * @property {number} size
 * @property {string} type
 * @property {string} createdAt
 * @property {number} revision
 */

/**
 * Normaliza os metadados de uma faixa de áudio.
 *
 * Devolve `null` quando falta identidade ou nome, ou quando o BPM original não
 * é um número — nesses casos a faixa não tem como ser tocada com sentido.
 *
 * @param {unknown} input
 * @returns {AudioTrack|null}
 */
export function normalizeAudioTrack(input) {
  if (!input || typeof input !== "object") return null;

  const id = String(input.id ?? "").trim();
  if (!id) return null;

  const name = String(input.name ?? "").trim();
  if (!name) return null;

  const originalBpm = Number(input.originalBpm);
  if (!Number.isFinite(originalBpm)) return null;

  const duration = Number(input.durationSec);
  const size = Number(input.size);
  const revision = Number(input.revision);

  return {
    id,
    name: name.slice(0, 80),
    originalBpm: Math.min(220, Math.max(40, Math.round(originalBpm))),
    timeSignature: TIME_SIGNATURES.some(
      (entry) => entry.id === input.timeSignature,
    )
      ? input.timeSignature
      : "4/4",
    mode: input.mode === "follow" ? "follow" : "original",
    durationSec:
      Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0,
    size: Number.isFinite(size) && size > 0 ? Math.round(size) : 0,
    type: String(input.type ?? ""),
    createdAt: input.createdAt || new Date().toISOString(),
    revision:
      Number.isFinite(revision) && revision > 0 ? Math.round(revision) : 0,
  };
}

/**
 * Marca a faixa como alterada para o player recarregar o áudio.
 *
 * O arquivo vive no IndexedDB e o metadado não muda ao reenviar o som. Sem uma
 * revisão, um player já montado continuaria com o Blob antigo (ou ausente) e o
 * aluno pensaria que o reenvio falhou.
 *
 * @param {AudioTrack} track
 * @returns {AudioTrack}
 */
export function touchAudioTrack(track) {
  const normalized = normalizeAudioTrack(track);
  if (!normalized) return normalized;

  return { ...normalized, revision: (normalized.revision ?? 0) + 1 };
}

/**
 * Cria uma faixa de áudio com identidade nova.
 *
 * @param {Partial<AudioTrack>} [input]
 * @returns {AudioTrack}
 */
export function createAudioTrack(input = {}) {
  const track = normalizeAudioTrack({
    ...input,
    id: input.id || createId("aud"),
    name: String(input.name ?? "").trim() || "Faixa sem nome",
    originalBpm: input.originalBpm ?? 80,
  });

  return track;
}

/**
 * Normaliza os metadados de um anexo.
 *
 * O arquivo em si fica no IndexedDB; aqui guardamos só o suficiente para
 * localizá-lo e mostrar nome/tamanho na tela.
 *
 * @param {unknown} input
 * @returns {{ id: string, name: string, type: string, size: number }|null}
 */
function normalizeAttachment(input) {
  if (!input || typeof input !== "object") return null;

  const id = String(input.id ?? "").trim();
  if (!id) return null;

  const size = Number(input.size);

  return {
    id,
    name: String(input.name ?? "Arquivo").trim() || "Arquivo",
    type: String(input.type ?? ""),
    size: Number.isFinite(size) && size > 0 ? Math.round(size) : 0,
  };
}

/**
 * Normaliza uma lista de anexos (PDF, imagem, MIDI).
 *
 * Aceita uma lista ou um objeto solto (formato antigo, `attachment`).
 *
 * @param {unknown} input
 * @returns {Array<{ id: string, name: string, type: string, size: number }>}
 */
export function normalizeAttachments(input) {
  const list = Array.isArray(input) ? input : input && typeof input === "object" ? [input] : [];
  const attachments = [];

  for (const item of list) {
    const normalized = normalizeAttachment(item);
    if (normalized) attachments.push(normalized);
  }

  return attachments;
}

/**
 * Os anexos de uma peça, na ordem: o campo novo (`attachments`) manda;
 * o formato antigo (`attachment`, um arquivo só) é lido como lista de um.
 *
 * Sem isso, remover todos os arquivos de uma peça faria o arquivo antigo
 * "voltar" (o campo velho ainda estaria gravado).
 *
 * @param {{ attachments?: unknown, attachment?: unknown }|null|undefined} piece
 * @returns {Array<{ id: string, name: string, type: string, size: number }>}
 */
export function pieceAttachments(piece) {
  if (!piece || typeof piece !== "object") return [];

  const list = Array.isArray(piece.attachments) ? normalizeAttachments(piece.attachments) : [];
  if (list.length > 0) return list;

  const legacy = normalizeAttachment(piece.attachment);
  return legacy ? [legacy] : [];
}


/**
 * Normaliza uma lista de ids vinda de dados antigos ou importados.
 *
 * `null` e `undefined` não podem virar as strings "null"/"undefined": isso
 * criaria vínculos fantasmas com peças que não existem.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
function normalizeIdList(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((id) => id !== null && id !== undefined)
    .map((id) => String(id).trim())
    .filter(Boolean);
}

/**
 * Cria uma peça do repertório com valores seguros.
 *
 * @param {Partial<Piece>} [input]
 * @returns {Piece}
 */
export function createPiece(input = {}) {
  const now = new Date().toISOString();
  const bpm = Number(input.bpm);
  const timeSignature = TIME_SIGNATURES.some(
    (entry) => entry.id === input.timeSignature,
  )
    ? input.timeSignature
    : DEFAULT_TIME_SIGNATURE;

  const attachments = normalizeAttachments(input.attachments ?? input.attachment);

  return {
    id: input.id || createId("pec"),
    catalogId: input.catalogId ? String(input.catalogId) : null,
    title: String(input.title ?? "").trim() || "Nova peça",
    composer: String(input.composer ?? "").trim(),
    genre: String(input.genre ?? "").trim(),
    level: normalizeLevel(input.level),
    key: String(input.key ?? "").trim(),
    bpm: Number.isFinite(bpm) && bpm > 0 ? Math.round(bpm) : null,
    timeSignature,
    source: PIECE_SOURCES.some((entry) => entry.id === input.source)
      ? input.source
      : "user-file",
    externalUrl: String(input.externalUrl ?? "").trim(),
    externalLabel: String(input.externalLabel ?? "").trim(),
    license: String(input.license ?? "").trim(),
    stage: PIECE_STAGES.some((entry) => entry.id === input.stage)
      ? input.stage
      : "aprendendo",
    notes: String(input.notes ?? "").trim(),
    notation: String(input.notation ?? "").trim(),
    description: String(input.description ?? "").trim(),
    patternId: input.patternId ? String(input.patternId) : null,
    attachment: normalizeAttachment(input.attachment ?? attachments[attachments.length - 1]),
    attachments,
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
  };
}

/**
 * Atualiza uma peça sem perder identidade nem data de criação.
 *
 * @param {Piece} piece
 * @param {Partial<Piece>} changes
 * @returns {Piece}
 */
export function updatePiece(piece, changes = {}) {
  return createPiece({
    ...piece,
    ...changes,
    id: piece.id,
    createdAt: piece.createdAt,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Cria um exercício com valores seguros.
 *
 * `exerciseId` e `category` são opcionais de propósito: exercícios digitados
 * à mão continuam válidos, e dados antigos (sem esses campos) seguem legíveis.
 * O `patternId` segue a mesma regra: um item pode não ter partitura tocável.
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
    exerciseId: input.exerciseId ? String(input.exerciseId) : null,
    category: input.category ? String(input.category) : null,
    pieceIds: normalizeIdList(input.pieceIds),
    levadaId: input.levadaId ? String(input.levadaId) : null,
    patternId: input.patternId ? String(input.patternId) : null,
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
  const targetMinutes = Number(input.targetMinutes);

  return {
    id: input.id || createId("rot"),
    title: String(input.title ?? "").trim() || "Nova rotina",
    description: String(input.description ?? "").trim(),
    items: items.map((item) => createRoutineItem(item)),
    archived: Boolean(input.archived),
    level: normalizeLevel(input.level),
    targetMinutes:
      Number.isFinite(targetMinutes) && targetMinutes > 0
        ? Math.round(targetMinutes)
        : null,
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
  };
}

/**
 * Atualiza uma rotina existente sem perder identidade nem data de criação.
 *
 * Imutabilidade: devolvemos um objeto novo em vez de alterar o antigo. Isso
 * evita efeitos colaterais difíceis de rastrear.
 *
 * @param {Routine} routine
 * @param {Partial<Routine> & { items?: Array<Partial<RoutineItem>> }} changes
 * @returns {Routine}
 */
export function updateRoutine(routine, changes = {}) {
  return createRoutine({
    ...routine,
    ...changes,
    id: routine.id,
    createdAt: routine.createdAt,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Duplica uma rotina, com novos ids em tudo.
 *
 * Por que novos ids? Porque a cópia é outro registro. Se as duas rotinas
 * compartilhassem o id dos exercícios, editar uma poderia confundir a outra
 * (e o histórico, que referencia a rotina, ficaria ambíguo).
 *
 * @param {Routine} routine
 * @returns {Routine}
 */
export function duplicateRoutine(routine) {
  const now = new Date().toISOString();

  return createRoutine({
    title: `${routine.title} (cópia)`.slice(0, 60),
    description: routine.description,
    items: (routine.items ?? []).map((item) => ({
      name: item.name,
      minutes: item.minutes,
      notes: item.notes,
      exerciseId: item.exerciseId,
      category: item.category,
      pieceIds: item.pieceIds,
      levadaId: item.levadaId,
      // A lista é explícita de propósito. Um campo esquecido aqui não dá
      // erro: ele some em silêncio e a cópia perde o vínculo com a partitura.
      patternId: item.patternId,
    })),
    archived: false,
    level: routine.level,
    targetMinutes: routine.targetMinutes,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Confere um rascunho de rotina antes de salvar.
 *
 * Devolve uma lista de mensagens. Lista vazia significa "pode salvar".
 *
 * @param {{ title?: string, items?: Array<Partial<RoutineItem>> }} draft
 * @returns {string[]}
 */
export function validateRoutineDraft(draft = {}) {
  const errors = [];
  const title = String(draft.title ?? "").trim();
  const items = Array.isArray(draft.items) ? draft.items : [];

  if (!title) errors.push("Dê um título para a rotina.");
  if (title.length > 60) errors.push("O título deve ter no máximo 60 caracteres.");
  if (items.length === 0) errors.push("Adicione pelo menos 1 exercício.");

  const itemWithoutName = items.some(
    (item) => !String(item?.name ?? "").trim(),
  );
  if (itemWithoutName) errors.push("Todo exercício precisa de um nome.");

  const total = items.reduce((sum, item) => sum + (Number(item?.minutes) || 0), 0);
  if (items.length > 0 && total <= 0) {
    errors.push("A duração total precisa ser maior que zero.");
  }

  return errors;
}

/**
 * Normaliza um item de sessão vindo do armazenamento ou da tela.
 *
 * `seconds` pode ser 0 (ficou menos de 1 segundo), mas nunca negativo.
 * `completed` assume `true` quando não informado, porque o item só entra na
 * lista quando o aluno avança de fato.
 *
 * @param {unknown} input
 * @returns {{ name: string, seconds: number, completed: boolean, pieceIds: string[], patternId: string|null }|null}
 */
function normalizeSessionItem(input) {
  if (!input || typeof input !== "object") return null;

  const name = String(input.name ?? "").trim();
  if (!name) return null;

  const seconds = Number(input.seconds);

  return {
    name,
    seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0,
    completed: input.completed !== false,
    pieceIds: normalizeIdList(input.pieceIds),
    patternId: input.patternId ? String(input.patternId) : null,
  };
}

/**
 * Normaliza os ajustes do metrônomo guardados em uma sessão.
 *
 * Sessões antigas não têm esse campo; nelas devolvemos `null`. O mesmo vale
 * para um objeto vazio. Assim a tela sabe quando não há memória para usar.
 *
 * @param {unknown} input
 * @returns {{
 *   bpm: number, signature: string, volume: number,
 *   grooveId: string|null, audioTrackId: string|null,
 *   audioTrackName: string, audioTrackMode: "original"|"follow",
 *   drumVolume: number, countInBars: 0|1
 * }|null}
 */
function normalizeMetronome(input) {
  if (!input || typeof input !== "object") return null;

  const hasValue =
    input.bpm !== undefined ||
    input.signature !== undefined ||
    input.volume !== undefined ||
    input.grooveId !== undefined ||
    input.audioTrackId !== undefined ||
    input.subdivision !== undefined ||
    input.sound !== undefined;

  if (!hasValue) return null;

  const signature = TIME_SIGNATURES.some((entry) => entry.id === input.signature)
    ? input.signature
    : DEFAULT_TIME_SIGNATURE;

  const grooveId = String(input.grooveId ?? "").trim() || null;

  return {
    bpm: clampBpm(input.bpm),
    signature,
    volume: clampVolume(input.volume),
    grooveId,
    audioTrackId: String(input.audioTrackId ?? "").trim() || null,
    audioTrackName: String(input.audioTrackName ?? "").trim(),
    audioTrackMode: input.audioTrackMode === "follow" ? "follow" : "original",
    drumVolume:
      input.drumVolume === undefined ? 0.7 : clampVolume(input.drumVolume),
    countInBars: grooveId && Number(input.countInBars) !== 0 ? 1 : 0,
    subdivision: ["eighth", "triplet"].includes(String(input.subdivision ?? ""))
      ? String(input.subdivision)
      : "none",
    sound: ["bell", "electronic"].includes(String(input.sound ?? ""))
      ? String(input.sound)
      : "woodblock",
  };
}

/**
 * Cria uma sessão de prática concluída.
 *
 * Compatibilidade: sessões antigas têm só `completedItems` (nomes). Sessions
 * novas têm `items` com o tempo de cada exercício. Guardamos os dois campos
 * para que nada que leia o formato antigo quebre.
 *
 * @param {Partial<PracticeSession>} [input]
 * @returns {PracticeSession}
 */
export function createPracticeSession(input = {}) {
  const now = new Date();
  const minutes = Number(input.minutes);
  const items = Array.isArray(input.items)
    ? input.items.map(normalizeSessionItem).filter(Boolean)
    : [];

  const completedItems = Array.isArray(input.completedItems)
    ? input.completedItems.map((item) => String(item))
    : items.filter((item) => item.completed).map((item) => item.name);

  return {
    id: input.id || createId("ses"),
    routineId: input.routineId ?? null,
    routineTitle: String(input.routineTitle ?? "").trim() || "Prática livre",
    date: input.date || toDateKey(now),
    startedAt: input.startedAt || now.toISOString(),
    endedAt: input.endedAt || now.toISOString(),
    minutes: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 1,
    completedItems,
    items,
    metronome: normalizeMetronome(input.metronome),
    note: String(input.note ?? "").trim(),
    createdAt: input.createdAt || now.toISOString(),
  };
}

/**
 * Devolve o detalhe por exercício de uma sessão, em formato uniforme.
 *
 * Sessões antigas não têm `items`; nelas, usamos `completedItems` e marcamos
 * `seconds: null` para a tela poder dizer "tempo não registrado".
 *
 * @param {PracticeSession|null|undefined} session
 * @returns {Array<{ name: string, seconds: number|null, completed: boolean, pieceIds: string[], patternId: string|null }>}
 */
export function getSessionItems(session) {
  if (Array.isArray(session?.items) && session.items.length > 0) {
    return session.items.map((item) => ({
      name: String(item.name ?? ""),
      seconds: Number.isFinite(Number(item.seconds)) ? Number(item.seconds) : null,
      completed: item.completed !== false,
      pieceIds: normalizeIdList(item.pieceIds),
      patternId: item.patternId ? String(item.patternId) : null,
    }));
  }

  const names = Array.isArray(session?.completedItems) ? session.completedItems : [];
  return names.map((name) => ({
    name: String(name),
    seconds: null,
    completed: true,
    pieceIds: [],
    patternId: null,
  }));
}

/**
 * Busca os ajustes de metrônomo da última sessão de uma rotina.
 *
 * A memória é por rotina: a "Escala Russa" pode ser estudada a 60 BPM e o
 * "Noturno" a 50 BPM, sem um sobrescrever o outro. Na prática livre
 * (`routineId: null`), usamos a última prática livre.
 *
 * Sessões antigas não têm `metronome` e são ignoradas — nesse caso o
 * metrônomo começa no padrão.
 *
 * @param {PracticeSession[]} sessions
 * @param {string|null} routineId
 * @returns {{ bpm: number, signature: string, volume: number }|null}
 */
export function getLastSessionMetronome(sessions, routineId = null) {
  if (!Array.isArray(sessions)) return null;

  const target = routineId ?? null;
  const matching = sessions.filter(
    (session) =>
      (session.routineId ?? null) === target && session.metronome,
  );

  if (matching.length === 0) return null;

  const latest = [...matching].sort((a, b) =>
    String(b.createdAt ?? b.date ?? "").localeCompare(
      String(a.createdAt ?? a.date ?? ""),
    ),
  )[0];

  return latest.metronome;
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
    level: normalizeLevel(input.level),
    bpmByExercise: normalizeBpmMemory(input.bpmByExercise),
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

/**
 * Cria um estado vazio, pronto para o primeiro uso.
 *
 * @returns {AppState}
 */
export function createEmptyState() {
  const settings = createSettings();

  return {
    version: APP_VERSION,
    settings,
    routines: [],
    sessions: [],
    pieces: [],
    audioTracks: [],
    patternProgress: {},
    quiz: createQuizProgress({ level: settings.level }),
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

  // `pieces` é opcional: dados da versão 1 não têm esse campo e continuam válidos.
  if (value.pieces !== undefined) {
    if (!Array.isArray(value.pieces)) return false;

    const piecesOk = value.pieces.every(
      (piece) =>
        piece &&
        typeof piece === "object" &&
        typeof piece.id === "string" &&
        typeof piece.title === "string",
    );

    if (!piecesOk) return false;
  }

  // `audioTracks` é opcional: v1 e v2 não têm faixas de áudio.
  if (value.audioTracks !== undefined) {
    if (!Array.isArray(value.audioTracks)) return false;

    const tracksOk = value.audioTracks.every(
      (track) =>
        track &&
        typeof track === "object" &&
        typeof track.id === "string" &&
        typeof track.name === "string",
    );

    if (!tracksOk) return false;
  }

  // `patternProgress` é opcional: dados v3 não têm esse campo e continuam
  // válidos. Mas, se ele existe, precisa ser um dicionário de progresso.
  if (value.patternProgress !== undefined) {
    const progress = value.patternProgress;

    if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
      return false;
    }

    const progressOk = Object.values(progress).every((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
      if (entry.lastStep !== undefined && !Number.isFinite(Number(entry.lastStep))) {
        return false;
      }
      if (
        entry.timesPlayed !== undefined &&
        !Number.isFinite(Number(entry.timesPlayed))
      ) {
        return false;
      }

      return (
        entry.completedAt === undefined ||
        entry.completedAt === null ||
        typeof entry.completedAt === "string"
      );
    });

    if (!progressOk) return false;
  }

  // `quiz` é opcional: dados v3 não têm o jogo e continuam válidos.
  if (value.quiz !== undefined) {
    const quiz = value.quiz;

    if (!quiz || typeof quiz !== "object" || Array.isArray(quiz)) return false;
    if (!Number.isFinite(Number(quiz.xp)) || Number(quiz.xp) < 0) return false;
    if (!Array.isArray(quiz.days)) return false;
    if (!Array.isArray(quiz.unlocked)) return false;
    if (!Array.isArray(quiz.review)) return false;
    if (!quiz.topics || typeof quiz.topics !== "object" || Array.isArray(quiz.topics)) {
      return false;
    }
    if (!quiz.daily || typeof quiz.daily !== "object" || Array.isArray(quiz.daily)) {
      return false;
    }
  }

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
 * Normaliza o progresso de cada padrão tocável.
 *
 * O progresso é um "dicionário": a chave é o id do padrão e o valor diz até
 * onde o aluno chegou (`lastStep`), quantas vezes ele tocou (`timesPlayed`) e
 * quando terminou (`completedAt`).
 *
 * Como esses dados podem vir de um arquivo importado, garantimos a forma
 * (números não negativos, data em ISO ou `null`) e descartamos as entradas
 * malformadas: uma entrada pela metade é pior do que nenhuma.
 *
 * @param {unknown} value
 * @returns {Record<string, { lastStep: number, timesPlayed: number, completedAt: string|null }>}
 */
function normalizePatternProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const entries = [];

  for (const [patternId, entry] of Object.entries(value)) {
    const id = String(patternId ?? "").trim();
    if (!id) continue;

    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;

    const lastStep = Number(entry.lastStep ?? 0);
    const timesPlayed = Number(entry.timesPlayed ?? 0);
    if (!Number.isFinite(lastStep) || !Number.isFinite(timesPlayed)) continue;

    const completedAt =
      typeof entry.completedAt === "string" && entry.completedAt.trim()
        ? entry.completedAt
        : null;

    entries.push([
      id,
      {
        lastStep: Math.max(0, Math.round(lastStep)),
        timesPlayed: Math.max(0, Math.round(timesPlayed)),
        completedAt,
      },
    ]);
  }

  return Object.fromEntries(entries);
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
  const settings = createSettings(state.settings ?? {});

  return {
    version: APP_VERSION,
    settings,
    routines: (state.routines ?? []).map((routine) => createRoutine(routine)),
    sessions: (state.sessions ?? []).map((session) => createPracticeSession(session)),
    pieces: (state.pieces ?? []).map((piece) => createPiece(piece)),
    audioTracks: (state.audioTracks ?? [])
      .map(normalizeAudioTrack)
      .filter(Boolean),
    patternProgress: normalizePatternProgress(state.patternProgress),
    quiz: normalizeQuizProgress(state.quiz, { level: settings.level }),
    updatedAt: state.updatedAt || new Date().toISOString(),
  };
}
