/**
 * Catálogo de grooves de bateria (F3).
 *
 * Cada groove é **dado puro**: nenhuma amostra é embutida aqui, só o padrão
 * rítmico em tempos absolutos do ciclo de **2 compassos de 4/4** (posições de
 * 0 a 8). O `DrumPlayer` traduz cada evento em uma amostra do kit.
 *
 * `swing` desloca o contratempo de colcheia: 0.5 = reto, 0.66 = swing de jazz.
 * `every` faz um evento aparecer só a cada N compassos (prato de condução).
 */

function event(at, inst, vel, extra = {}) {
  return { at, inst, vel, accent: false, every: null, ...extra };
}

function rideVel(at) {
  if (at === 0 || at === 4) return 0.78;
  if (Number.isInteger(at)) return 0.62;
  return 0.45;
}

function hatVel(at) {
  if (at === 0 || at === 4) return 0.65;
  if (Number.isInteger(at)) return 0.55;
  return 0.38;
}

const EIGHTHS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5];

export const GROOVES = [
  {
    id: "jazz-swing",
    name: "Jazz (escovas)",
    description:
      "Ride com swing, pé no hi-hat nos tempos 2 e 4 e bumbo leve. A base clássica de trio.",
    kit: "brush",
    timeSignature: "4/4",
    swing: 0.66,
    bpm: { min: 60, default: 92, max: 160 },
    bars: 2,
    pattern: [
      ...[0, 1, 1.5, 2, 3, 4, 5, 5.5, 6, 7].map((at) =>
        event(at, "ride", rideVel(at), { accent: at === 0 || at === 4 }),
      ),
      ...[1, 3, 5, 7].map((at) => event(at, "hatFoot", 0.32)),
      ...[0, 2, 4, 6].map((at) => event(at, "kick", at === 0 || at === 4 ? 0.5 : 0.32)),
      ...[3.5, 6.5].map((at) => event(at, "snare", 0.2)),
      event(0, "crash", 0.45, { every: 8 }),
    ],
  },
  {
    id: "blues-shuffle",
    name: "Blues shuffle",
    description:
      "Shuffle terciário nas escovas, caixa nos tempos 2 e 4 e bumbo em quatro. Balanço de blues.",
    kit: "brush",
    timeSignature: "4/4",
    swing: 0.66,
    bpm: { min: 60, default: 88, max: 140 },
    bars: 2,
    pattern: [
      ...EIGHTHS.map((at) =>
        event(at, "ride", rideVel(at), { accent: at === 0 || at === 4 }),
      ),
      ...[1, 5].map((at) => event(at, "snare", 0.8)),
      ...[0, 2, 4, 6].map((at) => event(at, "kick", at === 0 || at === 4 ? 0.6 : 0.45)),
      ...[3.5, 7.5].map((at) => event(at, "snare", 0.2)),
      event(0, "crash", 0.45, { every: 8 }),
    ],
  },
  {
    id: "bossa-nova",
    name: "Bossa nova",
    description:
      "Ride em colcheias, crossstick sincopado e bumbo em 1 e 3. A levada de João Gilberto.",
    kit: "brush",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 70, default: 100, max: 140 },
    bars: 2,
    pattern: [
      ...EIGHTHS.map((at) =>
        event(at, "ride", rideVel(at), { accent: at === 0 || at === 4 }),
      ),
      ...[0, 1.5, 3, 4.5, 6].map((at) => event(at, "crossstick", 0.6)),
      ...[0, 2.5, 4, 6.5].map((at) => event(at, "kick", 0.55)),
      ...[1, 3, 5, 7].map((at) => event(at, "hatFoot", 0.3)),
    ],
  },
  {
    id: "rock-backbeat",
    name: "Rock",
    description:
      "Hi-hat em colcheias com aberturas no contratempo, caixa em 2 e 4 e bumbo firme.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 70, default: 112, max: 170 },
    bars: 2,
    pattern: [
      ...EIGHTHS.filter((at) => at !== 2.5 && at !== 6.5).map((at) =>
        event(at, "hatClosed", hatVel(at), { accent: at === 0 || at === 4 }),
      ),
      ...[2.5, 6.5].map((at) => event(at, "hatOpen", 0.6)),
      ...[1, 5].map((at) => event(at, "snare", 0.82)),
      ...[0, 2.5, 4, 6.5].map((at) => event(at, "kick", 0.72)),
      event(0, "crash", 0.5, { every: 8 }),
    ],
  },
  {
    id: "pop-backbeat",
    name: "Pop",
    description:
      "Hi-hat constante, caixa em 2 e 4 e bumbo em 1 e 3. Base limpa para canções.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 60, default: 100, max: 140 },
    bars: 2,
    pattern: [
      ...EIGHTHS.map((at) =>
        event(at, "hatClosed", hatVel(at), { accent: at === 0 || at === 4 }),
      ),
      ...[1, 5].map((at) => event(at, "snare", 0.8)),
      ...[0, 4].map((at) => event(at, "kick", 0.75)),
      event(0, "crash", 0.5, { every: 8 }),
    ],
  },
  {
    id: "pop-ballad",
    name: "Balada",
    description:
      "Hi-hat em semínimas, caixa em 2 e 4 e bumbo em quatro. Espaço para a melodia respirar.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 50, default: 72, max: 90 },
    bars: 2,
    pattern: [
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((at) =>
        event(at, "hatClosed", hatVel(at), { accent: at === 0 || at === 4 }),
      ),
      ...[2, 6].map((at) => event(at, "snare", 0.7)),
      ...[0, 2, 4, 6].map((at) => event(at, "kick", 0.55)),
    ],
  },
  {
    id: "samba-rock",
    name: "Samba-rock",
    description:
      "Samba-rock em 4/4 com caixa nos tempos 2 e 4 e bumbo sincopado. Aproximação em bateria.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 80, default: 100, max: 150 },
    bars: 2,
    pattern: [
      event(0, "kick", 0.72),
      event(2.5, "kick", 0.45),
      event(4, "kick", 0.72),
      event(6.5, "kick", 0.45),
      ...[1, 3, 5, 7].map((at) => event(at, "snare", 0.8)),
      ...EIGHTHS.map((at) =>
        event(at, "hatClosed", hatVel(at), { accent: Number.isInteger(at) }),
      ),
    ],
  },
  {
    id: "marcha-popular",
    name: "Marcha",
    description:
      "Marcha popular 4/4: bumbo em 1 e 3, caixa em 2 e 4 e hi-hat em colcheias.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 80, default: 110, max: 160 },
    bars: 2,
    pattern: [
      ...[0, 4].map((at) => event(at, "kick", 0.75)),
      ...[1, 3, 5, 7].map((at) => event(at, "snare", 0.8)),
      ...EIGHTHS.map((at) =>
        event(at, "hatClosed", hatVel(at), { accent: Number.isInteger(at) }),
      ),
      event(0, "crash", 0.45, { every: 8 }),
    ],
  },
  {
    id: "funk-backbeat",
    name: "Funk",
    description:
      "Funk em 4/4 com síncope no bumbo e caixa em 2 e 4.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 80, default: 100, max: 130 },
    bars: 2,
    pattern: [
      event(0, "kick", 0.72),
      event(0.5, "kick", 0.45),
      event(2.5, "kick", 0.55),
      event(4, "kick", 0.72),
      event(4.5, "kick", 0.45),
      event(6.5, "kick", 0.55),
      ...[1, 3, 5, 7].map((at) => event(at, "snare", 0.8)),
      ...EIGHTHS.map((at) =>
        event(at, "hatClosed", Number.isInteger(at) ? 0.45 : 0.55, {
          accent: !Number.isInteger(at),
        }),
      ),
    ],
  },
  {
    id: "reggae-one-drop",
    name: "Reggae one-drop",
    description:
      "Reggae one-drop com bumbo e caixa no tempo 3 e hi-hat em colcheias.",
    kit: "stick",
    timeSignature: "4/4",
    swing: 0.5,
    bpm: { min: 60, default: 80, max: 110 },
    bars: 2,
    pattern: [
      ...[2, 6].map((at) => event(at, "kick", 0.7)),
      ...[2, 6].map((at) => event(at, "snare", 0.75)),
      ...EIGHTHS.map((at) =>
        event(at, "hatClosed", 0.4, { accent: !Number.isInteger(at) }),
      ),
    ],
  },
];

export const GROOVE_IDS = GROOVES.map((groove) => groove.id);

/**
 * Busca um groove pelo id.
 *
 * @param {string} id
 * @returns {(typeof GROOVES)[number]|null}
 */
export function getGroove(id) {
  return GROOVES.find((groove) => groove.id === id) ?? null;
}
