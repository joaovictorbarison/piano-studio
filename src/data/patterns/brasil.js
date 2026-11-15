/**
 * Lead sheets do Módulo A da trilha Brasil de Raiz.
 *
 * Três das cinco peças listadas na Fase 0 (`docs/trilha-brasil-de-raiz-verificacao.md`):
 * **Lua Branca** e **Atraente** ficaram bloqueadas na captura — a edição-fonte
 * de Lua Branca (Vitale 1940, scan Casa do Choro) é uma imagem sem texto
 * extraível e o scan de Atraente (Viúva Canongia 1877) não pôde ser baixado
 * (IMSLP devolveu captcha; a Biblioteca Nacional não respondeu). Nenhuma das
 * duas foi transcrita "de ouvido": partitura errada é pior que partitura
 * ausente. Ver `task-3-report.md` para o detalhe.
 *
 * Regras respeitadas aqui:
 * - nenhuma letra embutida em nenhuma peça (spec da trilha);
 * - nenhuma harmonização de terceiro (Octaviano em Lua Branca nunca);
 * - cifras são próprias (arranjo nosso), símbolos curtos por passo;
 * - melodias conferidas nota a nota contra a Fase 0, com as MIDIs mapeadas
 *   por ferramenta (python3), nunca de mão.
 *
 * Fontes (acesso 15/11/2026):
 * - Ciranda Cirandinha — cantiga de roda tradicional, DP; arranjo próprio em
 *   Dó maior (a fonte ocarina em Ré maior foi transposta −2 semitons,
 *   verificado por ferramenta: D→C, E→D, F#→E, G→F, A→G, B→A, C#→B).
 *   https://pt.wikisource.org/wiki/Ciranda_cirandinha
 * - Atirei o pau no gato — cantiga de roda tradicional, DP; arranjo próprio
 *   em Dó maior. Registro escolhido: Dó4–Dó5 (as duas fontes consultadas
 *   divergem de oitava; optou-se pelo registro único coerente, sem saltos
 *   maiores que uma 8ª). https://pt.wikisource.org/wiki/Atirei_o_pau_no_gato
 * - Hino Nacional Brasileiro — F. M. da Silva (†1865), arranjo próprio; a
 *   letra (Duque-Estrada †1927) NÃO é embutida; paráfrases de uso didático
 *   ausentes. Fontes: cifra melódica de Joanir (joanir.com, 2019) confrontada
 *   com as correções publicadas por Zero Hora e com o ENADE. Convertido para
 *   Fá maior exatamente como escrito (incluindo FÁ#, DÓ# e SOL#, que o hino
 *   usa por modulação); oitavas escolhidas por suavização (menor salto a
 *   partir de Dó4), salvo o trecho descendente sol–fá–mi–ré–dó, mantido em
 *   G4–C4 para evitar salto de 12ª.
 *
 * Rythms: Ciranda e Atirei não têm semiografia na fonte (cantigas de
 * tradição oral) — a notação é aproximada (semínimas; colcheias na Ciranda)
 * e precisa de revisão do dono antes de publicar. No Hino, o ritmo real é
 * pontuado; aqui está simplificado para semínimas pelo mesmo motivo.
 */

import { normalizePattern } from "../../lib/pattern.js";

/**
 * Distribui as alturas na grade, com uma duração por nota.
 *
 * @param {number[]} midis
 * @param {number[]} durs
 * @returns {Array<{ step: number, dur: number, midi: number }>}
 */
function layOut(midis, durs) {
  const notes = [];
  let step = 0;

  for (let i = 0; i < midis.length; i += 1) {
    notes.push({ step, dur: durs[i], midi: midis[i] });
    step += durs[i];
  }

  return notes;
}

/** Repita `value` `count` vezes. */
function repeat(value, count) {
  return Array.from({ length: count }, () => value);
}

// ---------------------------------------------------------------------------
// 1. Ciranda Cirandinha — tradicional, Dó maior, 2/4, 100 bpm
// ---------------------------------------------------------------------------

// Fonte (Ré maior, moveable-do): Dó Sol Sol Si Si Ré′ Ré′ Dó′ …
// Transposta −2 (Dó maior) por ferramenta:
const CIRANDA_MIDIS = [
  60, 67, 67, 71, 71, 74, 74, 72, 71, 69, 74, 71, 69,
  67, 71, 74, 72, 71, 69, 67, 65, 62, 72, 69,
  71, 67, 69, 65, 67, 62, 62, 67, 67, 71, 71,
  74, 74, 72, 71, 69, 74, 71, 69, 67, 71, 74,
  72, 71, 69, 67, 65, 62, 72, 69, 71, 67, 69, 65, 67,
];
// Primeira nota como semínima (anacruse adaptada) para fechar 15 compassos.
const CIRANDA_DURS = [4, ...repeat(2, CIRANDA_MIDIS.length - 1)];

const CIRANDA = normalizePattern({
  id: "pat-brasil-ciranda",
  title: "Ciranda Cirandinha",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 100,
  stepsPerBeat: 4,
  bars: 15,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(CIRANDA_MIDIS, CIRANDA_DURS) }],
  chords: [
    { step: 0, dur: 28, symbol: "C" },
    { step: 28, dur: 22, symbol: "G7" },
    { step: 50, dur: 22, symbol: "C" },
    { step: 72, dur: 22, symbol: "F" },
    { step: 94, dur: 12, symbol: "G7" },
    { step: 106, dur: 14, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "folclore", "cantiga-de-roda"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Melodia com cifra própria; gravação histórica fora do app.",
});

// ---------------------------------------------------------------------------
// 2. Atirei o pau no gato — tradicional, Dó maior, 2/4, 104 bpm
// ---------------------------------------------------------------------------

// Registro Dó4–Dó5; fontes divergem de oitava (a do joanir usa maiúscula = grave).
const ATIREI_MIDIS = [
  67, 65, 64, 62, 64, 65, 67,
  67, 67, 69, 67, 65, 65,
  67, 65, 64, 64, 64,
  72, 72, 69, 69, 69,
  71, 69, 67, 67, 67,
  64, 65, 67, 64, 65, 67,
  65, 64, 62, 60,
  60, 60,
];
const ATIREI_DURS = repeat(4, ATIREI_MIDIS.length);

const ATIREI = normalizePattern({
  id: "pat-brasil-atirei-pau-no-gato",
  title: "Atirei o pau no gato",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 104,
  stepsPerBeat: 4,
  bars: 20,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(ATIREI_MIDIS, ATIREI_DURS) }],
  chords: [
    { step: 0, dur: 28, symbol: "C" },
    { step: 28, dur: 24, symbol: "F" },
    { step: 52, dur: 20, symbol: "C" },
    { step: 72, dur: 20, symbol: "F" },
    { step: 92, dur: 20, symbol: "G7" },
    { step: 112, dur: 24, symbol: "C" },
    { step: 136, dur: 16, symbol: "G7" },
    { step: 152, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "folclore", "cantiga-de-roda"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Melodia com cifra própria; gravação histórica fora do app.",
});

// ---------------------------------------------------------------------------
// 3. Hino Nacional Brasileiro — Silva †1865, Fá maior, 4/4, 88 bpm
// ---------------------------------------------------------------------------

// Fanfarra + primeira estrofe até a frase final, sem letra (Duque-Estrada).
// Fá maior (1 bemol) com os acidentes como escritos na fonte (FÁ#, DÓ#, SOL#).
// Oitavas: maiúscula = oitava 4, minúscula = oitava 5; o trecho
// sol–fá–fá–mi–mi–ré–ré–dó–dó desce de G4 a C4 para não saltar uma 12ª.
const HINO_MIDIS = [
  60, 60, 60, 60, 65, 65, 65, 64, 65, 69, 69, 69, 68, 72, 65, 60,
  60, 65, 64, 67, 65, 69, 67, 70, 69, 66, 67, 62, 62, 61, 62, 67,
  67, 67, 66, 67, 70, 70, 70, 69, 70, 74, 67, 67, 65, 65, 64, 64,
  62, 62, 60, 60, 70, 68, 69, 60, 65, 64, 65, 67, 69, 67, 69, 70,
  71, 72, 65, 60, 65, 64, 65, 67, 69, 67, 69, 70, 69, 66, 67, 60,
  67, 66, 67, 69, 70, 69, 70, 72, 73, 74, 67, 60, 67, 66, 67, 69,
  70, 69, 72, 70, 67, 69, 69, 69, 70, 69, 69, 70, 69, 69, 74, 72,
  70, 70, 69, 69, 67, 67, 65, 65, 64, 64, 62, 67, 67, 69, 67, 67,
  69, 67, 67, 72, 71, 69, 69, 67, 67, 65, 65, 64, 64, 62, 62, 60,
  60, 64, 67, 70, 67, 64, 60, 70, 67, 64, 60, 70, 70,
];
// Semínimas até a penúltima nota; a última («Salve! Salve!») dura um compasso.
const HINO_DURS = [...repeat(4, HINO_MIDIS.length - 1), 16];

const HINO = normalizePattern({
  id: "pat-brasil-hino-nacional",
  title: "Hino Nacional Brasileiro (fanfarra e 1ª estrofe)",
  level: "iniciante",
  tonic: "F",
  mode: "major",
  timeSignature: "4/4",
  bpm: 88,
  stepsPerBeat: 4,
  bars: 40,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(HINO_MIDIS, HINO_DURS) }],
  chords: [
    { step: 0, dur: 32, symbol: "F" },
    { step: 32, dur: 32, symbol: "Bb" },
    { step: 64, dur: 32, symbol: "F" },
    { step: 96, dur: 32, symbol: "C7" },
    { step: 128, dur: 32, symbol: "F" },
    { step: 160, dur: 32, symbol: "Bb" },
    { step: 192, dur: 28, symbol: "C7" },
    { step: 220, dur: 48, symbol: "F" },
    { step: 268, dur: 48, symbol: "Dm" },
    { step: 316, dur: 48, symbol: "Bb" },
    { step: 364, dur: 44, symbol: "F" },
    { step: 408, dur: 36, symbol: "C7" },
    { step: 444, dur: 48, symbol: "F" },
    { step: 492, dur: 36, symbol: "C7" },
    { step: 528, dur: 48, symbol: "F" },
    { step: 576, dur: 16, symbol: "Bb" },
    { step: 592, dur: 16, symbol: "F" },
    { step: 608, dur: 16, symbol: "C7" },
    { step: 624, dur: 16, symbol: "F" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "hino"],
  description:
    "Fanfarra e primeira estrofe até a frase final, sem a letra (F. M. da Silva, †1865). Arranjo próprio em Fá maior, com cifra própria; ritmo simplificado para semínimas.",
});

/**
 * As peças embutidas do Módulo A da trilha Brasil de Raiz.
 *
 * Lua Branca e Atraente ficaram fora por bloqueio de captura (binário sem
 * leitura nesta sessão); ver `task-3-report.md`.
 *
 * @type {Pattern[]}
 */
export const BRASIL_PATTERNS = [CIRANDA, ATIREI, HINO];
