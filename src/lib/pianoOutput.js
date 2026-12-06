/**
 * Saída de áudio do piano sem estouro (motor de partitura — Lote 1).
 *
 * Por que uma saída única e compartilhada por `AudioContext`?
 * Porque o estouro (clipping) não vem de uma nota só: ele aparece quando
 * **acordes** e **notas sobrepostas** somam picos acima de 1.0 no
 * `destination`. Se cada voz se conecta direto no destino, ninguém garante
 * o nível final do piano.
 *
 * Aqui a topologia é sempre:
 *
 *   `input → DynamicsCompressorNode → masterGain(≤1) → destination`
 *
 * - `input` (`GainNode`): pianoSynth e pianoPlayer conectam as vozes aqui,
 *   **nunca** direto em `ctx.destination`.
 * - `DynamicsCompressorNode`: um limiter macio que segura os picos quando
 *   notas se somam, sem deixar ninguém surdo no total.
 * - `masterGain`: volume do usuário (`setPianoVolume`), clampado a `≤ 1`,
 *   nunca negativo, nunca `NaN`. O nível conservador padrão não silencia.
 *
 * `setPianoVolume(v 0..1)` persiste em `localStorage`. Se não há
 * `localStorage` (SSR, Node, modo privado) ou o valor salvo está
 * corrompido, vale o padrão conservador — **nunca silencia total**.
 *
 * Só o **piano** passa por aqui. Metrônomo, `AudioTrack` e bateria não são
 * tocados. Não há dependência nova.
 */

/** Chave de `localStorage` onde o volume do piano é persistido. */
export const PIANO_VOLUME_STORAGE_KEY = "12notas:pianoVolume";

/** Volume padrão conservador (não silencia, não estoura). */
export const DEFAULT_PIANO_VOLUME = 0.8;

/** Teto do `masterGain` (nunca acima de 1). */
export const MASTER_GAIN_MAX = 1;

/**
 * Configuração do limiter. `threshold` moderado, `ratio` alto e `knee`
 * macio seguram picos de acorde/overlap sem distorcer notas únicas.
 */
const COMPRESSOR_SETTINGS = {
  threshold: -18,
  knee: 12,
  ratio: 12,
  attack: 0.003,
  release: 0.25,
};

/** Mantém `value` numa faixa numérica. */
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Parsing numérico **estrito**. Aceita **só** números finitos ou strings
 * numéricas **não-vazias** (`"0.5"`, `"1"`, `"0"`, `" 0.5 "`). Rejeita
 * `null`, `undefined`, `""`, `" "`, `false`, `true`, `[]`, `{}`, `[n]`,
 * `NaN`, `±Infinity`, lixo → `null`. **Não** usa `Number()` cru, que
 * converteria `null`/`""`/`false`/`[]` em `0` e silenciaria por acidente.
 *
 * @param {unknown} value
 * @returns {number|null}
 */
export function parseFiniteNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (trimmed === "") return null;

    const numeric = Number(trimmed);

    return Number.isFinite(numeric) ? numeric : null;
  }

  // null / undefined / boolean / objeto / array → rejeitado.
  return null;
}

/**
 * Volume de piano sanitizado em 0..1. Inválido → padrão conservador.
 *
 * `0` explícito é escolha do usuário (mudo); `NaN`/`Infinity`/lixo não.
 *
 * @param {number|string} value
 * @returns {number}
 */
export function clampPianoVolume(value) {
  const numeric = parseFiniteNumber(value);

  if (numeric === null) return DEFAULT_PIANO_VOLUME;

  return clamp(numeric, 0, MASTER_GAIN_MAX);
}

/** `localStorage` disponível, ou `null` (SSR, Node, privado, bloqueado). */
function getStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Lê o volume persistido; `null` se ausente/inválido. */
function readPersistedVolume() {
  const storage = getStorage();

  if (!storage) return null;

  try {
    const raw = storage.getItem(PIANO_VOLUME_STORAGE_KEY);

    if (raw === null) return null;

    const numeric = parseFiniteNumber(raw);

    if (numeric === null) return null;

    return clamp(numeric, 0, MASTER_GAIN_MAX);
  } catch {
    return null;
  }
}

/** Grava o volume persistido; silencioso se não houver storage. */
function writePersistedVolume(value) {
  const storage = getStorage();

  if (!storage) return;

  try {
    storage.setItem(PIANO_VOLUME_STORAGE_KEY, String(value));
  } catch {
    // Política de privacidade / quota cheia: a sessão segue com o valor
    // em memória. Nada quebra, nada silencia.
  }
}

/** Volume em memória (`null` = ainda não carregado desta sessão). */
let currentVolume = null;

/** Cadeia por contexto. */
const chains = new Map();

/** Todos os `masterGain` vivos (para `setPianoVolume` atualizar todos). */
const liveMasters = new Set();

/** `clamp(velocity, 0, 1)` numérico seguro (não confia no chamador). */
export function clampGain(value) {
  const numeric = parseFiniteNumber(value);

  if (numeric === null) return 0;

  return clamp(numeric, 0, MASTER_GAIN_MAX);
}

/** Aplica as configurações do limiter num `DynamicsCompressorNode`. */
function configureCompressor(compressor) {
  for (const [name, value] of Object.entries(COMPRESSOR_SETTINGS)) {
    const param = compressor?.[name];

    if (param && typeof param === "object" && "value" in param) param.value = value;
  }
}

/** `setValueAtTime`-free: ajuste direto do `gain` sem agendar. */
function setGainValue(node, value) {
  if (!node?.gain) return;

  try {
    node.gain.value = value;
  } catch {
    // Um `AudioParam` que recusa não pode calar o app.
  }
}

/**
 * Devolve o `input` da saída do piano para um `AudioContext`, criando a
 * cadeia `input → compressor → masterGain → destination` na primeira vez.
 *
 * Por contexto: contextos diferentes têm cadeias independentes; o mesmo
 * contexto reusa. **Nunca lança** e **nunca silencia total**: sem
 * `createGain`/`createDynamicsCompressor` (contexto falso, Web Audio
 * ausente, erro do navegador) cai para `ctx.destination`.
 *
 * @param {AudioContext} ctx
 * @returns {AudioNode} `input` (conecte as vozes aqui) ou `ctx.destination`.
 */
export function getPianoOutput(ctx) {
  if (!ctx) return null;

  const existing = chains.get(ctx);

  if (existing) return existing.input;

  // Ler `ctx.destination` também pode falhar (getter do navegador/ctx fechado):
  // fica dentro da rede de segurança; nunca lança.
  let destination = null;

  try {
    destination = ctx.destination ?? null;
  } catch {
    destination = null;
  }

  try {
    if (typeof ctx.createGain !== "function") return destination;

    const input = ctx.createGain();
    const master = ctx.createGain();

    setGainValue(input, 1);
    setGainValue(master, getPianoVolume());

    let compressor = null;

    if (typeof ctx.createDynamicsCompressor === "function") {
      compressor = ctx.createDynamicsCompressor();
      configureCompressor(compressor);
      input.connect(compressor);
      compressor.connect(master);
    } else {
      // Sem `DynamicsCompressorNode`, ainda mantém masterGain(≤1): som não se perde.
      input.connect(master);
    }

    if (destination && typeof master.connect === "function") master.connect(destination);

    chains.set(ctx, { input, compressor, master });
    liveMasters.add(master);

    return input;
  } catch {
    // Qualquer falha na montagem: o caminho de som continua no destination
    // (se houver); nunca lança, nunca silencia por bug.
    return destination;
  }
}

/**
 * Volume atual do piano (0..1). Sanitizado; padrão conservador; nunca `NaN`.
 *
 * @returns {number}
 */
export function getPianoVolume() {
  if (currentVolume !== null) return currentVolume;

  const persisted = readPersistedVolume();

  currentVolume = persisted === null ? DEFAULT_PIANO_VOLUME : persisted;

  return currentVolume;
}

/**
 * Define o volume do piano (0..1), clampa, sanitiza, persiste e atualiza
 * todos os `masterGain` já conectados. **Nunca silencia por acidente**:
 * valor inválido volta ao padrão conservador. `0` explícito é mudo do
 * usuário. Não afeta metrônomo, `AudioTrack` nem bateria.
 *
 * @param {number|string} value
 * @returns {number} O volume efetivo aplicado.
 */
export function setPianoVolume(value) {
  // Parsing estrito: só número finito / string numérica não-vazia; `0`
  // explícito silencia por escolha; `null`/`""`/`false`/`[]`/`NaN`/... → padrão.
  const next = clampPianoVolume(value);

  currentVolume = next;
  writePersistedVolume(next);

  for (const master of liveMasters) setGainValue(master, next);

  return next;
}

/**
 * Desmonta a cadeia de um contexto (contexto sendo fechado). Nunca lança.
 *
 * @param {AudioContext} ctx
 * @returns {void}
 */
export function disposePianoOutput(ctx) {
  const chain = chains.get(ctx);

  if (!chain) return;

  chains.delete(ctx);

  for (const node of [chain.input, chain.compressor, chain.master]) {
    if (!node) continue;

    liveMasters.delete(node);

    try {
      node.disconnect?.();
    } catch {
      // Já desconectado.
    }
  }

  liveMasters.delete(chain.master);
}

/** Reseta tudo (testes). Não mexe em `localStorage`. */
export function resetPianoOutputForTests() {
  for (const ctx of [...chains.keys()]) disposePianoOutput(ctx);

  chains.clear();
  liveMasters.clear();
  currentVolume = null;
}
