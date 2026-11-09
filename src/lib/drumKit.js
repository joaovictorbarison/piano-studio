/**
 * Carregador das amostras de bateria (F3).
 *
 * Os arquivos ficam em `public/audio/drums/<kit>/` e foram preparados pelo
 * script `scripts/prepare-drum-samples.mjs` a partir de bancos CC0.
 *
 * Cada instrumento tem até três camadas de intensidade e, às vezes, dois
 * round-robins (variações da mesma batida). `pickSample` escolhe a camada pela
 * velocidade do evento e o round-robin por um hash estável, para não repetir
 * exatamente o mesmo som em sequência.
 */

/** Manifesto espelha os arquivos gerados na preparação. */
export const DRUM_SAMPLE_MANIFEST = {
  brush: {
    kick: { layers: 3, rrs: 2 },
    snare: { layers: 3, rrs: 2 },
    ride: { layers: 3, rrs: 2 },
    hatClosed: { layers: 3, rrs: 2 },
    hatFoot: { layers: 3, rrs: 2 },
    crash: { layers: 3, rrs: 1 },
  },
  stick: {
    kick: { layers: 3, rrs: 2 },
    snare: { layers: 3, rrs: 1 },
    hatClosed: { layers: 3, rrs: 2 },
    hatOpen: { layers: 3, rrs: 1 },
    hatFoot: { layers: 3, rrs: 1 },
    ride: { layers: 3, rrs: 2 },
    crash: { layers: 3, rrs: 1 },
  },
  shared: {
    crossstick: { layers: 3, rrs: 1 },
  },
};

/** Cache em memória por kit: URL → AudioBuffer. */
const kitCache = new Map();

function hashToUnit(values) {
  let hash = 2166136261;

  for (const value of values) {
    hash ^= (value + 0x9e3779b9) | 0;
    hash = Math.imul(hash, 16777619);
  }

  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0x5bd1e995);
  hash ^= hash >>> 15;

  return (hash >>> 0) / 4294967296;
}

/**
 * Resolve a pasta e o manifesto de um instrumento.
 *
 * Instrumentos que não existem no kit vêm do pool `shared` (crossstick).
 */
function resolveInstrument(kit, inst) {
  if (DRUM_SAMPLE_MANIFEST[kit]?.[inst]) {
    return { folder: kit, spec: DRUM_SAMPLE_MANIFEST[kit][inst] };
  }

  if (DRUM_SAMPLE_MANIFEST.shared[inst]) {
    return { folder: "shared", spec: DRUM_SAMPLE_MANIFEST.shared[inst] };
  }

  return null;
}

function normalizeBaseUrl(baseUrl) {
  const base = baseUrl ?? import.meta.env?.BASE_URL ?? "/";
  return base.endsWith("/") ? base : `${base}/`;
}

/**
 * Monta o endereço de uma amostra.
 *
 * @param {string} kit
 * @param {string} inst
 * @param {number} layer 1 a 3
 * @param {number} rr round-robin 1 ou 2
 * @param {string} [baseUrl]
 * @returns {string}
 */
export function getDrumSampleUrl(kit, inst, layer, rr, baseUrl) {
  const base = normalizeBaseUrl(baseUrl);
  return `${base}audio/drums/${kit}/${inst}_v${layer}_rr${rr}.wav`;
}

/**
 * Escolhe a amostra para um evento.
 *
 * @param {{
 *   kit: string,
 *   inst: string,
 *   velocity: number,
 *   barIndex?: number,
 *   eventIndex?: number
 * }} input
 * @returns {string}
 */
export function pickSample({
  kit,
  inst,
  velocity,
  barIndex = 0,
  eventIndex = 0,
  baseUrl,
} = {}) {
  const resolved = resolveInstrument(kit, inst);
  if (!resolved) return "";

  const { folder, spec } = resolved;
  const numeric = Number(velocity);
  const wantedLayer = numeric <= 0.45 ? 1 : numeric <= 0.75 ? 2 : 3;
  const layer = Math.min(spec.layers, Math.max(1, wantedLayer));
  const rr =
    (Math.floor(hashToUnit([barIndex, eventIndex, layer]) * spec.rrs) %
      spec.rrs) +
    1;

  return getDrumSampleUrl(folder, inst, layer, rr, baseUrl);
}

function decodeAudio(context, arrayBuffer) {
  return new Promise((resolve, reject) => {
    const maybePromise = context.decodeAudioData(arrayBuffer, resolve, reject);

    if (maybePromise && typeof maybePromise.then === "function") {
      maybePromise.then(resolve, reject);
    }
  });
}

/**
 * Baixa e decodifica todas as amostras de um kit (mais o pool compartilhado).
 *
 * @param {string} kit
 * @param {AudioContext|null} context
 * @param {{ fetchImpl?: typeof fetch, baseUrl?: string }} [options]
 * @returns {Promise<
 *   | { ok: true, buffers: Map<string, AudioBuffer> }
 *   | { ok: false, error: string }
 * >}
 */
export async function loadDrumKit(kit, context, options = {}) {
  if (!context) {
    return {
      ok: false,
      error: "Não foi possível preparar o áudio da bateria.",
    };
  }

  if (kitCache.has(kit)) {
    return { ok: true, buffers: kitCache.get(kit) };
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const baseUrl = options.baseUrl;
  const buffers = new Map();
  const jobs = [];

  const instruments = [
    ...Object.entries(DRUM_SAMPLE_MANIFEST[kit] ?? {}).map(([inst, spec]) => ({
      folder: kit,
      inst,
      spec,
    })),
    ...Object.entries(DRUM_SAMPLE_MANIFEST.shared).map(([inst, spec]) => ({
      folder: "shared",
      inst,
      spec,
    })),
  ];

  for (const { folder, inst, spec } of instruments) {
    for (let layer = 1; layer <= spec.layers; layer += 1) {
      for (let rr = 1; rr <= spec.rrs; rr += 1) {
        const url = getDrumSampleUrl(folder, inst, layer, rr, baseUrl);

        jobs.push(
          (async () => {
            const response = await fetchImpl(url);
            if (!response.ok) {
              throw new Error(`Falha ao carregar ${url}.`);
            }

            const data = await response.arrayBuffer();
            const buffer = await decodeAudio(context, data);
            buffers.set(url, buffer);
          })(),
        );
      }
    }
  }

  try {
    await Promise.all(jobs);
    kitCache.set(kit, buffers);
    return { ok: true, buffers };
  } catch {
    kitCache.delete(kit);
    return {
      ok: false,
      error: "Não foi possível carregar a bateria. O metrônomo continua disponível.",
    };
  }
}

/**
 * Esquece os kits carregados (útil em testes e ao trocar de contexto).
 */
export function clearDrumKitCache() {
  kitCache.clear();
}
