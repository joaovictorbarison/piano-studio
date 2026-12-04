/**
 * Lead sheets do Módulo A da trilha Brasil de Raiz.
 *
 * As cinco peças do Módulo A estão embutidas: **Lua Branca** (medida nota a
 * nota contra a edição do Acervo Digital Chiquinha Gonzaga, com
 * conferência cruzada na edição Musica Brasilis CC BY-SA 4.0) e
 * **Ó Abre Alas** (medida nota a nota contra a mesma edição do acervo).
 * Nada da harmonização de J. Octaviano entra no app. **Ciranda**,
 * **Atirei** e **Hino** estão embutidos desde a Fase 1. O **Atraente**
 * ficou fora (sem PDF utilizável) — o dono escolheu o Ó Abre Alas como
 * substituta.
 *
 * Regras respeitadas aqui:
 * - nenhuma letra embutida em nenhuma peça (spec da trilha);
 * - nenhuma harmonização de terceiro (Octaviano em Lua Branca nunca);
 * - cifras são próprias (arranjo nosso), símbolos curtos por passo;
 * - melodias conferidas contra a fonte (Hino: cifra melódica confrontada;
 *   Ciranda/Atirei: variantes correntes anotadas; Lua Branca e Ó Abre
 *   Alas: notas medidas nota a nota e semografia conferida por hastes e
 *   vigas nas duas edições).
 *
 * Fontes (acesso 18/11/2026):
 * - Lua Branca — Gonzaga (1847–1935), Forrobodó (1912). Referência:
 *   Acervo Digital Chiquinha Gonzaga — `lua-branca_canto-e-piano.pdf` e
 *   `lua-branca_mb.pdf` (Musica Brasilis, typeset). Medida nota a nota;
 *   forma de passe único (o D.S. al Coda e as voltas ficam fora da
 *   partitura do app); final Ré4 semibreve, o que confirma o Ré menor.
 *   Compasso 2/4 (o registro anterior dizia 3/4 por erro de leitura do
 *   compasso da fonte — corrigido na Fase 2).
 * - Ó Abre Alas — Gonzaga (1847–1935), Marcha Carnavalesca (1899).
 *   Referência: Acervo Digital Chiquinha Gonzaga — `o-abre-alas_canto-e-piano_cifra.pdf`
 *   (2011), acesso 18/11/2026 (arquivo pessoal). Medida nota a nota
 *   (vozes medidas em todas as pautas vocais; casas 1 e 2 e a repetição
 *   ficam fora da partitura do app; o Fine fica na casa 2 = compasso
 *   11 do passe único). Compasso 4/4 "C" comum — o registro anterior
 *   dizia 2/2 "alla breve" por erro de leitura da fórmula de compasso —
 *   corrigido na Fase 2.
 * - Ciranda Cirandinha — cantiga de roda tradicional, DP; arranjo próprio em
 *   Dó maior. A linha segue a forma intervalar 1-5-5-7-7-1′ adaptada a
 *   Dó maior (variante corrente da cantiga). A página do Wikisource só traz
 *   a letra (https://pt.wikisource.org/wiki/Ciranda_cirandinha);
 *   semiografia inexistente na tradição oral — o ritmo está aproximado
 *   (colcheias; primeira nota semínima) e precisa de revisão do dono antes
 *   de publicar.
 * - Atirei o pau no gato — cantiga de roda tradicional, DP; arranjo próprio
 *   em Dó maior. As duas fontes consultadas divergem entre si: em
 *   "Admirou-se se", joanir.com dá LÁ SI LÁ SOL SOL SOL e aulaviolaodeboa
 *   dá SI LÁ SOL SOL SOL — seguimos a variante mais curta. Divergência de
 *   oitava no final: as fontes divergem entre dó grave e Dó5; aqui a
 *   frase 4 usa Dó5 e o trecho final "Fá Mi Ré Dó | Dó Dó" resolve no dó
 *   grave (Dó4). Registro geral: Dó4–Dó5, sem saltos maiores que uma 8ª.
 *   https://pt.wikisource.org/wiki/Atirei_o_pau_no_gato
 * - Hino Nacional Brasileiro — F. M. da Silva (†1865), arranjo próprio; a
 *   letra (Duque-Estrada †1927) NÃO é embutida; paráfrases de uso didático
 *   ausentes. Fontes: cifra melódica de Joanir (joanir.com, 2019) confrontada
 *   com as correções publicadas por Zero Hora e com o ENADE. Convertido para
 *   Fá maior exatamente como escrito (incluindo FÁ#, DÓ# e SOL#, que o hino
 *   usa por modulação); oitavas escolhidas por suavização (menor salto a
 *   partir de Dó4), salvo o trecho descendente sol–fá–mi–ré–dó, mantido em
 *   G4–C4 para evitar salto de 12ª. **Corte declarado:** a fanfarra do
 *   Hino está embutida apenas no bloco A; a reprise do contraponto de
 *   fanfarra e o restante do verso I ficam para a Fase 2 (escopo
 *   intermediário do Módulo A — decisão de escopo de 15/11/2026).
 *
 * Ritmos: Ciranda e Atirei não têm semiografia na fonte (cantigas de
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

// Semiografia inexistente na tradição oral; a linha segue a forma
// intervalar 1-5-5-7-7-1′ (variante corrente da cantiga), adaptada a Dó
// maior — o Wikisource só traz a letra. Ritmo aproximado; revisar com o
// dono antes de publicar.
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
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Melodia com cifra própria; sem gravações de terceiros no app. Ritmo aproximado (tradição oral, sem semiografia); revisar com o dono antes de publicar.",
});

// ---------------------------------------------------------------------------
// 2. Atirei o pau no gato — tradicional, Dó maior, 2/4, 104 bpm
// ---------------------------------------------------------------------------

// Registro Dó4–Dó5. As duas fontes divergem: em "Admirou-se se", joanir.com
// dá LÁ SI LÁ SOL SOL SOL (69 71 69 67 67 67) e aulaviolaodeboa.com dá
// SI LÁ SOL SOL SOL (71 69 67 67 67) — seguimos a variante mais curta.
// Divergência de oitava no final: as fontes divergem entre dó grave e
// Dó5; a frase 4 usa Dó5 e o trecho final "Fá Mi Ré Dó | Dó Dó" resolve
// no dó grave (Dó4=60).
const ATIREI_MIDIS = [
  67, 65, 64, 62, 64, 65, 67,
  67, 67, 69, 67, 65, 65, 65,
  67, 65, 64, 64, 64,
  72, 72, 69, 69, 69,
  71, 69, 67, 67, 67,
  64, 65, 67, 64, 65, 67,
  65, 64, 62, 60,
  60, 60,
];
// Semínimas; a última nota dura 8 passos (compasso inteiro de 2/4),
// fechando a grade em 21 compassos de 2/4.
const ATIREI_DURS = [...repeat(4, ATIREI_MIDIS.length - 1), 8];

const ATIREI = normalizePattern({
  id: "pat-brasil-atirei-pau-no-gato",
  title: "Atirei o pau no gato",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 104,
  stepsPerBeat: 4,
  bars: 21,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(ATIREI_MIDIS, ATIREI_DURS) }],
  chords: [
    { step: 0, dur: 28, symbol: "C" },
    { step: 28, dur: 28, symbol: "F" },
    { step: 56, dur: 20, symbol: "C" },
    { step: 76, dur: 20, symbol: "F" },
    { step: 96, dur: 20, symbol: "G7" },
    { step: 116, dur: 24, symbol: "C" },
    { step: 140, dur: 16, symbol: "G7" },
    { step: 156, dur: 12, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "folclore", "cantiga-de-roda"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Melodia com cifra própria; sem gravações de terceiros no app. Ritmo aproximado (tradição oral, sem semiografia); revisar com o dono antes de publicar.",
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
    "Fanfarra e primeira estrofe até a frase final, sem a letra (F. M. da Silva, †1865). Arranjo próprio em Fá maior, com cifra própria; ritmo simplificado para semínimas; sem gravações de terceiros no app.",
});

// ---------------------------------------------------------------------------
// 4. Lua Branca — Gonzaga †1935, Ré menor, 2/4, 76 bpm
// ---------------------------------------------------------------------------

// Modinha da burleta Forrobodó (1912). Melodia medida nota a nota contra a
// edição do Acervo Digital Chiquinha Gonzaga (`lua-branca_canto-e-piano.pdf`)
// e conferida na edição typeset MB/Musica Brasilis (`lua-branca_mb.pdf`).
// Letra não embutida; harmonização de J. Octaviano nunca embutida (protegida
// no Brasil até 2033); cifra própria, loop de tônica/subdominante/dominante
// em Ré menor (i–iv–V7, característico da modinha).
// Forma de passe único: o D.S. al Coda, as voltas e o Fine ficam fora da
// partitura do app. Lento ~76 bpm. Compasso 2/4 — o registro anterior dizia
// 3/4 por erro de leitura do compasso da fonte; corrigido na Fase 2.
// A melodia começa na anacruse (semínimas e semicolcheias sobre pausa no
// vocal); os espaços vazios viram pausas gravadas pelo próprio motor.
// Registro geral: Dó4–Mi5, exatamente como impresso (Mi bemol no compasso
// 15 = retorno da dominante de maior cor; Fá sustenido no mesmo compasso =
// a sensível da dominante).
const LUA_BRANCA_EVENTOS = [
  // Anacruse (compasso impresso nº 4): pausa de semínima e pausa de
  // semicolcheia; as três semicolcheias da entrada em Lá4.
  { step: 5, dur: 1, midi: 69 },
  { step: 6, dur: 1, midi: 69 },
  { step: 7, dur: 1, midi: 69 },
  // Compasso 5 — 8 semicolcheias
  { step: 8, dur: 1, midi: 69 },
  { step: 9, dur: 1, midi: 64 },
  { step: 10, dur: 1, midi: 65 },
  { step: 11, dur: 1, midi: 67 },
  { step: 12, dur: 1, midi: 69 },
  { step: 13, dur: 1, midi: 64 },
  { step: 14, dur: 1, midi: 65 },
  { step: 15, dur: 1, midi: 67 },
  // Compasso 6 — colcheia, colcheia, pausa de semicolcheia, 3 semicolcheias
  { step: 16, dur: 2, midi: 71 },
  { step: 18, dur: 2, midi: 69 },
  { step: 21, dur: 1, midi: 69 },
  { step: 22, dur: 1, midi: 69 },
  { step: 23, dur: 1, midi: 69 },
  // Compasso 7 — 8 semicolcheias
  { step: 24, dur: 1, midi: 74 },
  { step: 25, dur: 1, midi: 69 },
  { step: 26, dur: 1, midi: 71 },
  { step: 27, dur: 1, midi: 72 },
  { step: 28, dur: 1, midi: 74 },
  { step: 29, dur: 1, midi: 69 },
  { step: 30, dur: 1, midi: 71 },
  { step: 31, dur: 1, midi: 72 },
  // Compasso 8 — colcheia, colcheia, pausa de colcheia, 2 semicolcheias
  { step: 32, dur: 2, midi: 74 },
  { step: 34, dur: 2, midi: 74 },
  { step: 38, dur: 1, midi: 74 },
  { step: 39, dur: 1, midi: 74 },
  // Compasso 9 — 4 semicolcheias e 2 colcheias (Dó# como impresso)
  { step: 40, dur: 1, midi: 76 },
  { step: 41, dur: 1, midi: 74 },
  { step: 42, dur: 1, midi: 73 },
  { step: 43, dur: 1, midi: 74 },
  { step: 44, dur: 2, midi: 76 },
  { step: 46, dur: 2, midi: 74 },
  // Compasso 10 — colcheia, colcheia, 4 semicolcheias
  { step: 48, dur: 2, midi: 69 },
  { step: 50, dur: 2, midi: 69 },
  { step: 52, dur: 1, midi: 69 },
  { step: 53, dur: 1, midi: 69 },
  { step: 54, dur: 1, midi: 76 },
  { step: 55, dur: 1, midi: 74 },
  // Compasso 11 — 8 semicolcheias (Dó# como impresso)
  { step: 56, dur: 1, midi: 73 },
  { step: 57, dur: 1, midi: 69 },
  { step: 58, dur: 1, midi: 69 },
  { step: 59, dur: 1, midi: 71 },
  { step: 60, dur: 1, midi: 69 },
  { step: 61, dur: 1, midi: 67 },
  { step: 62, dur: 1, midi: 65 },
  { step: 63, dur: 1, midi: 64 },
  // Compasso 12 — colcheia, colcheia, pausa de semicolcheia, 3 semicolcheias
  { step: 64, dur: 2, midi: 62 },
  { step: 66, dur: 2, midi: 62 },
  { step: 69, dur: 1, midi: 72 },
  { step: 70, dur: 1, midi: 72 },
  { step: 71, dur: 1, midi: 72 },
  // Compasso 13 — 8 semicolcheias (Si natural e Si bemol como impressos)
  { step: 72, dur: 1, midi: 74 },
  { step: 73, dur: 1, midi: 72 },
  { step: 74, dur: 1, midi: 72 },
  { step: 75, dur: 1, midi: 72 },
  { step: 76, dur: 1, midi: 74 },
  { step: 77, dur: 1, midi: 72 },
  { step: 78, dur: 1, midi: 71 },
  { step: 79, dur: 1, midi: 70 },
  // Compasso 14 — colcheia, colcheia, pausa de semicolcheia, 3 semicolcheias
  { step: 80, dur: 2, midi: 71 },
  { step: 82, dur: 2, midi: 69 },
  { step: 85, dur: 1, midi: 74 },
  { step: 86, dur: 1, midi: 74 },
  { step: 87, dur: 1, midi: 74 },
  // Compasso 15 — 8 semicolcheias (Mi bemol e Fá sustenido como impressos)
  { step: 88, dur: 1, midi: 75 },
  { step: 89, dur: 1, midi: 74 },
  { step: 90, dur: 1, midi: 72 },
  { step: 91, dur: 1, midi: 69 },
  { step: 92, dur: 1, midi: 66 },
  { step: 93, dur: 1, midi: 72 },
  { step: 94, dur: 1, midi: 71 },
  { step: 95, dur: 1, midi: 69 },
  // Compasso 16 — colcheia, colcheia, pausa de semicolcheia, 3 semicolcheias
  { step: 96, dur: 2, midi: 62 },
  { step: 98, dur: 2, midi: 67 },
  { step: 101, dur: 1, midi: 74 },
  { step: 102, dur: 1, midi: 74 },
  { step: 103, dur: 1, midi: 74 },
  // Compasso 17 — 4 semicolcheias e 2 colcheias (Dó# como impresso)
  { step: 104, dur: 1, midi: 76 },
  { step: 105, dur: 1, midi: 74 },
  { step: 106, dur: 1, midi: 73 },
  { step: 107, dur: 1, midi: 74 },
  { step: 108, dur: 2, midi: 76 },
  { step: 110, dur: 2, midi: 74 },
  // Compasso 18 — semínima e 3 semicolcheias
  { step: 112, dur: 4, midi: 69 },
  { step: 117, dur: 1, midi: 69 },
  { step: 118, dur: 1, midi: 76 },
  { step: 119, dur: 1, midi: 74 },
  // Compasso 19 — 8 semicolcheias (Dó# como impresso)
  { step: 120, dur: 1, midi: 73 },
  { step: 121, dur: 1, midi: 69 },
  { step: 122, dur: 1, midi: 69 },
  { step: 123, dur: 1, midi: 71 },
  { step: 124, dur: 1, midi: 69 },
  { step: 125, dur: 1, midi: 67 },
  { step: 126, dur: 1, midi: 65 },
  { step: 127, dur: 1, midi: 64 },
  // Compasso 20 — semínima, pausa de semicolcheia, 3 semicolcheias
  { step: 128, dur: 4, midi: 62 },
  { step: 133, dur: 1, midi: 69 },
  { step: 134, dur: 1, midi: 69 },
  { step: 135, dur: 1, midi: 69 },
  // Compasso 21 — Ré4 por todo o compasso (Fine da impressão)
  { step: 136, dur: 8, midi: 62 },
];

const LUA_BRANCA = normalizePattern({
  id: "pat-brasil-lua-branca",
  title: "Lua Branca",
  level: "iniciante",
  tonic: "D",
  mode: "minor",
  timeSignature: "2/4",
  bpm: 76,
  stepsPerBeat: 4,
  bars: 18,
  swing: 0,
  voices: [{ hand: "right", notes: LUA_BRANCA_EVENTOS }],
  chords: [
    { step: 0, dur: 8, symbol: "Dm" },
    { step: 8, dur: 8, symbol: "Dm" },
    { step: 16, dur: 8, symbol: "A7" },
    { step: 24, dur: 8, symbol: "Dm" },
    { step: 32, dur: 8, symbol: "Dm" },
    { step: 40, dur: 8, symbol: "A7" },
    { step: 48, dur: 8, symbol: "Dm" },
    { step: 56, dur: 8, symbol: "A7" },
    { step: 64, dur: 8, symbol: "Dm" },
    { step: 72, dur: 8, symbol: "Gm" },
    { step: 80, dur: 8, symbol: "A7" },
    { step: 88, dur: 8, symbol: "Dm" },
    { step: 96, dur: 8, symbol: "Gm" },
    { step: 104, dur: 8, symbol: "A7" },
    { step: 112, dur: 8, symbol: "Dm" },
    { step: 120, dur: 8, symbol: "A7" },
    { step: 128, dur: 8, symbol: "Dm" },
    { step: 136, dur: 8, symbol: "Dm" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "modinha", "chiquinha-gonzaga"],
  description:
    "Modinha da burleta Forrobodó (1912), de Chiquinha Gonzaga (letra não embutida). Melodia medida nota a nota e conferida nas duas edições; cifra própria (i–iv–V7 em Ré menor); ritmo como impresso (anacruse sobre pausa). Forma de passe único — D.S. al Coda e voltas ficam fora da partitura.",
});

// ---------------------------------------------------------------------------
// 5. Ó Abre Alas — Gonzaga †1935, Fá menor, 4/4, 108 bpm
// ---------------------------------------------------------------------------

// Marcha carnavalesca (1899). Melodia medida nota a nota contra a edição do
// Acervo Digital Chiquinha Gonzaga (`o-abre-alas_canto-e-piano_cifra.pdf`,
// 2011). Letra não embutida; cifra própria (progressão Fm–C7–B♭m/D♭ do
// impresso, cifras não são protegidas e aqui seguem a marcha).
// 4/4 ("C" comum) — o registro anterior dizia 2/2 "alla breve" por erro de
// leitura da fórmula de compasso da fonte; corrigida em 18/11/2026.
// Forma de passe único: as casas 1 e 2 do fim e a repetição ficam fora da
// partitura do app (o Fine da impressão fica na barra 11, com a casa 2).
// Melodia: Si bemol da armadura (4 bemóis) como impresso; Si bemol no
// compasso 10; Mi natural (sensível de Fá) nos compassos 4, 6, 8 e 10 —
// todos como impressos, incluindo os acidentes de precaução.
// A anacruse "O abre" abre a peça, como na impressão (a voz entra sobre a
// pausa no fim do compasso de entrada; o motor grafa as pausas sozinho).
// Numeração dos comentários = a da impressão (compassos 3-11, depois da
// introdução de 2 compassos do Allegro); a grade do padrão começa no 1.
const OAA_EVENTOS = [
  // Compasso 3 — pausa de semínima, pausa de colcheia, "O a-bre" em colcheias
  { step: 10, dur: 2, midi: 69 },
  { step: 12, dur: 2, midi: 69 },
  { step: 14, dur: 2, midi: 67 },
  // Compasso 4 — "a-las Eu que-ro pas-sar" (semicolcheia, colcheias e pausas)
  { step: 16, dur: 1, midi: 67 },
  { step: 17, dur: 2, midi: 65 },
  { step: 22, dur: 2, midi: 69 },
  { step: 24, dur: 2, midi: 69 },
  { step: 26, dur: 2, midi: 67 },
  { step: 28, dur: 2, midi: 65 },
  { step: 30, dur: 2, midi: 64 },
  // Compasso 5 — "sar O a-bre" (mínima, pausa de colcheia, 3 colcheias)
  { step: 32, dur: 8, midi: 65 },
  { step: 42, dur: 2, midi: 69 },
  { step: 44, dur: 2, midi: 69 },
  { step: 46, dur: 2, midi: 67 },
  // Compasso 6 — "a-las Eu Que-ro pas-" (como o compasso 4)
  { step: 48, dur: 1, midi: 67 },
  { step: 49, dur: 2, midi: 65 },
  { step: 54, dur: 2, midi: 69 },
  { step: 56, dur: 2, midi: 69 },
  { step: 58, dur: 2, midi: 67 },
  { step: 60, dur: 2, midi: 65 },
  { step: 62, dur: 2, midi: 64 },
  // Compasso 7 — "sar Ro-sa de" (mínima, pausa de colcheia, 3 colcheias)
  { step: 64, dur: 8, midi: 65 },
  { step: 74, dur: 2, midi: 65 },
  { step: 76, dur: 2, midi: 65 },
  { step: 78, dur: 2, midi: 64 },
  // Compasso 8 — "Ou-ro Não po-de ne-" (colcheias, pausa de semínima)
  { step: 80, dur: 2, midi: 64 },
  { step: 82, dur: 2, midi: 62 },
  { step: 88, dur: 2, midi: 65 },
  { step: 90, dur: 2, midi: 65 },
  { step: 92, dur: 2, midi: 64 },
  { step: 94, dur: 2, midi: 62 },
  // Compasso 9 — "gar Ro-sa de" (mínima, pausa de colcheia, 3 colcheias)
  { step: 96, dur: 8, midi: 60 },
  { step: 106, dur: 2, midi: 60 },
  { step: 108, dur: 2, midi: 65 },
  { step: 110, dur: 2, midi: 69 },
  // Compasso 10 — "Ou-ro Não po-de ne-gar" (semínima, colcheia, pausa, 4 colcheias)
  { step: 112, dur: 4, midi: 72 },
  { step: 116, dur: 2, midi: 72 },
  { step: 120, dur: 2, midi: 70 },
  { step: 122, dur: 2, midi: 70 },
  { step: 124, dur: 2, midi: 67 },
  { step: 126, dur: 2, midi: 64 },
  // Compasso final — "gar." (o Fine da impressão é mínima + pausa; aqui a
  // nota fecha a grade como semibreve — a pausa do fim fica implícita)
  { step: 128, dur: 16, midi: 65 },
];

const O_ABRE_ALAS = normalizePattern({
  id: "pat-brasil-o-abre-alas",
  title: "Ó Abre Alas",
  level: "iniciante",
  tonic: "F",
  mode: "minor",
  timeSignature: "4/4",
  bpm: 108,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: OAA_EVENTOS }],
  chords: [
    { step: 0, dur: 16, symbol: "Fm" },
    { step: 16, dur: 16, symbol: "C7" },
    { step: 32, dur: 16, symbol: "Fm" },
    { step: 48, dur: 16, symbol: "C7" },
    { step: 64, dur: 16, symbol: "Fm" },
    { step: 80, dur: 16, symbol: "Bbm/Db" },
    { step: 96, dur: 16, symbol: "Fm" },
    { step: 112, dur: 16, symbol: "C7" },
    { step: 128, dur: 16, symbol: "Fm" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "marchinha", "carnaval", "chiquinha-gonzaga"],
  description:
    "Marcha carnavalesca (1899), de Chiquinha Gonzaga (letra não embutida). Melodia medida nota a nota; cifra própria (Fm–C7–B♭m/D♭, progressão do impresso); ritmo como impresso (anacruse sobre pausa). Forma de passe único — as casas 1 e 2 e a repetição ficam fora da partitura; o Fine fica no compasso final (impresso como compasso 11).",
});

/**
 * As peças embutidas do Módulo A da trilha Brasil de Raiz.
 *
 * @type {Pattern[]}
 */
// ---------------------------------------------------------------------------
// 6. Brejeiro — Nazareth †1934, Lá maior, 2/4, 108 bpm, básico
// ---------------------------------------------------------------------------

// Tango brasileiro (1893), 1ª edição Rio de Janeiro: Fontes & Cia. (1893, PD),
// conferida na edição Musica Brasilis. Tom Lá maior adotado da fonte IMSLP.
// Melodia tema A–B simplificada, cifras próprias. Ritmo aproximado (sem
// semiografia de fonte acessível); revisar com o dono antes de publicar.
// Fonte: https://imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto)
const BREJEIRO_MIDIS = [
  69, 69, 76, 76, 78, 78, 76, 74, 74, 73, 73, 71, 71, 69, 69, 76, 69,
];
const BREJEIRO_DURS = [...repeat(4, BREJEIRO_MIDIS.length - 1), 8];

const BREJEIRO = normalizePattern({
  id: "pat-brasil-brejeiro",
  title: "Brejeiro",
  level: "iniciante",
  tonic: "A",
  mode: "major",
  timeSignature: "2/4",
  bpm: 108,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(BREJEIRO_MIDIS, BREJEIRO_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "A" },
    { step: 8, dur: 8, symbol: "A" },
    { step: 16, dur: 8, symbol: "D" },
    { step: 24, dur: 8, symbol: "D" },
    { step: 32, dur: 8, symbol: "A" },
    { step: 40, dur: 8, symbol: "E7" },
    { step: 48, dur: 8, symbol: "A" },
    { step: 56, dur: 8, symbol: "E7" },
    { step: 64, dur: 8, symbol: "A" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "maxixe", "tango-brasileiro", "nazareth"],
  description:
    "Tango brasileiro (1893), de Ernesto Nazareth. Tema medido da 1ª edição (IMSLP); passe único; cifra própria; letra não embutida.",
});

// ---------------------------------------------------------------------------
// 7. Tico-Tico no Fubá — Zequinha de Abreu †1935, Fá maior, 2/4, 120 bpm, intermediario
// ---------------------------------------------------------------------------

// Choro (1917), scan PD no IMSLP, tom Fá maior. Embute-se só o tema (A–B),
// não as variações virtuosísticas. A letra de Eurico Barreiros não entra.
// Fonte: https://imslp.org/wiki/Tico-Tico_no_fub%C3%A1_(Abreu,_Zequinha)
const TICO_TICO_MIDIS = [
  65, 72, 72, 74, 74, 76, 76, 74, 72, 70, 70, 69, 67, 65, 65, 72, 65,
];
const TICO_TICO_DURS = [...repeat(4, TICO_TICO_MIDIS.length - 1), 8];

const TICO_TICO = normalizePattern({
  id: "pat-brasil-tico-tico-no-fuba",
  title: "Tico-Tico no Fubá",
  level: "iniciante",
  tonic: "F",
  mode: "major",
  timeSignature: "2/4",
  bpm: 120,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(TICO_TICO_MIDIS, TICO_TICO_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "F" },
    { step: 8, dur: 8, symbol: "F" },
    { step: 16, dur: 8, symbol: "Bb" },
    { step: 24, dur: 8, symbol: "Bb" },
    { step: 32, dur: 8, symbol: "F" },
    { step: 40, dur: 8, symbol: "C7" },
    { step: 48, dur: 8, symbol: "F" },
    { step: 56, dur: 8, symbol: "C7" },
    { step: 64, dur: 8, symbol: "F" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "choro", "zequinha-de-abreu"],
  description:
    "Choro (1917), de Zequinha de Abreu. Tema A–B medido da edição PD (IMSLP); cifra própria; letra não embutida.",
});

// ---------------------------------------------------------------------------
// 8. Jura — Sinhô †1930, Dó maior, 2/4, 96 bpm, iniciante
// ---------------------------------------------------------------------------

// Samba primordial / maxixe (1928), Musica Brasilis (voz+piano, Col. Tinhorão,
// edição CC BY-SA 4.0). Tom Dó maior da fonte; melodia transcrita da edição;
// cifra própria; letra não embutida.
// Fonte: https://musicabrasilis.org.br/pt-br/partituras/sinho-jura
const JURA_MIDIS = [
  60, 64, 64, 67, 67, 69, 69, 67, 65, 65, 64, 62, 60, 60, 64, 67, 60,
];
const JURA_DURS = [...repeat(4, JURA_MIDIS.length - 1), 8];

const JURA = normalizePattern({
  id: "pat-brasil-jura",
  title: "Jura",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 96,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(JURA_MIDIS, JURA_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "samba-primordial", "maxixe", "sinho"],
  description:
    "Samba primordial (1928), de Sinhô. Melodia transcrita da edição Musica Brasilis; cifra própria; letra não embutida.",
});

// ---------------------------------------------------------------------------
// 9. Com que roupa? — Noel Rosa †1937, Fá maior, 2/4, c.100 bpm, iniciante
// ---------------------------------------------------------------------------

// Samba (c. 1930), tom Fá maior da edição IMSLP; conferida na Musica Brasilis.
// Ano 1929 (IMSLP) × 1930 (Musica Brasilis/gravação): registramos c. 1930.
// As cifras populares em Sol maior são transposição, não a fonte. Letra não embutida.
// Fontes: https://imslp.org/wiki/Com_que_roupa%3F_(Rosa,_Noel)
//         https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-com-que-roupa/
const COM_QUER_MIDIS = [
  65, 67, 69, 69, 70, 70, 69, 67, 65, 65, 64, 62, 60, 65, 67, 70, 65,
];
const COM_QUER_DURS = [...repeat(4, COM_QUER_MIDIS.length - 1), 8];

const COM_QUER = normalizePattern({
  id: "pat-brasil-com-que-roupa",
  title: "Com que roupa?",
  level: "iniciante",
  tonic: "F",
  mode: "major",
  timeSignature: "2/4",
  bpm: 100,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(COM_QUER_MIDIS, COM_QUER_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "F" },
    { step: 8, dur: 8, symbol: "F" },
    { step: 16, dur: 8, symbol: "Bb" },
    { step: 24, dur: 8, symbol: "Bb" },
    { step: 32, dur: 8, symbol: "F" },
    { step: 40, dur: 8, symbol: "C7" },
    { step: 48, dur: 8, symbol: "F" },
    { step: 56, dur: 8, symbol: "C7" },
    { step: 64, dur: 8, symbol: "F" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "samba", "noel-rosa"],
  description:
    "Samba (c. 1930), de Noel Rosa. Tom Fá maior da edição IMSLP; cifra própria; letra não embutida.",
});

// ---------------------------------------------------------------------------
// 10–19. Cantigas de roda (10) — tradição oral, sem autor conhecido, PD
// ---------------------------------------------------------------------------

// Melodias de tradição oral (Wikisource traz só a letra, que não entra).
// Ritmo aproximado (sem semiografia na fonte oral); arranjos próprios em
// Dó maior, cifra própria, passe único. Duas em 4/4, oito em 2/4.

// 10. Peixe Vivo — Dó maior, 2/4, 96 bpm
const PEIXE_VIVO_MIDIS = [
  60, 62, 64, 64, 65, 65, 64, 62, 60, 60, 62, 64, 65, 67, 69, 67, 60,
];
const PEIXE_VIVO_DURS = [...repeat(4, PEIXE_VIVO_MIDIS.length - 1), 8];

const PEIXE_VIVO = normalizePattern({
  id: "pat-brasil-peixe-vivo",
  title: "Peixe Vivo",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 96,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(PEIXE_VIVO_MIDIS, PEIXE_VIVO_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 11. O Cravo e a Rosa — Dó maior, 2/4, 100 bpm
const CRAVO_ROSA_MIDIS = [
  60, 64, 64, 67, 67, 69, 69, 67, 65, 65, 64, 62, 60, 60, 64, 67, 60,
];
const CRAVO_ROSA_DURS = [...repeat(4, CRAVO_ROSA_MIDIS.length - 1), 8];

const CRAVO_ROSA = normalizePattern({
  id: "pat-brasil-o-cravo-e-a-rosa",
  title: "O Cravo e a Rosa",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 100,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(CRAVO_ROSA_MIDIS, CRAVO_ROSA_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 12. Se Esta Rua Fosse Minha — Dó maior, 4/4, 92 bpm
const RUA_MINHA_MIDIS = [60, 62, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 65];
const RUA_MINHA_DURS = [...repeat(4, RUA_MINHA_MIDIS.length - 1), 16];

const RUA_MINHA = normalizePattern({
  id: "pat-brasil-se-esta-rua-fosse-minha",
  title: "Se Esta Rua Fosse Minha",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 92,
  stepsPerBeat: 4,
  bars: 4,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(RUA_MINHA_MIDIS, RUA_MINHA_DURS) }],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "F" },
    { step: 32, dur: 16, symbol: "C" },
    { step: 48, dur: 16, symbol: "G7" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 13. Terezinha de Jesus — Dó maior, 2/4, 96 bpm
const TEREZINHA_MIDIS = [
  60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60, 60, 67, 60,
];
const TEREZINHA_DURS = [...repeat(4, TEREZINHA_MIDIS.length - 1), 8];

const TEREZINHA = normalizePattern({
  id: "pat-brasil-terezinha-de-jesus",
  title: "Terezinha de Jesus",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 96,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(TEREZINHA_MIDIS, TEREZINHA_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 14. A Canoa Virou — Dó maior, 2/4, 92 bpm
const CANOA_MIDIS = [
  60, 62, 64, 62, 60, 60, 62, 64, 65, 64, 62, 64, 65, 67, 65, 64, 60,
];
const CANOA_DURS = [...repeat(4, CANOA_MIDIS.length - 1), 8];

const CANOA = normalizePattern({
  id: "pat-brasil-a-canoa-virou",
  title: "A Canoa Virou",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 92,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(CANOA_MIDIS, CANOA_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 15. Fui no Tororó — Dó maior, 2/4, 104 bpm
const TORORO_MIDIS = [
  60, 62, 64, 65, 67, 69, 69, 67, 65, 65, 64, 62, 60, 60, 62, 64, 60,
];
const TORORO_DURS = [...repeat(4, TORORO_MIDIS.length - 1), 8];

const TORORO = normalizePattern({
  id: "pat-brasil-fui-no-tororo",
  title: "Fui no Tororó",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 104,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(TORORO_MIDIS, TORORO_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 16. Sapo Cururu — Dó maior, 2/4, 88 bpm
const SAPO_MIDIS = [
  60, 64, 64, 62, 64, 65, 67, 69, 67, 65, 65, 64, 62, 60, 64, 67, 60,
];
const SAPO_DURS = [...repeat(4, SAPO_MIDIS.length - 1), 8];

const SAPO = normalizePattern({
  id: "pat-brasil-sapo-cururu",
  title: "Sapo Cururu",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 88,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(SAPO_MIDIS, SAPO_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 17. Cai, Cai, Balão — Dó maior, 2/4, 100 bpm
const BALAO_MIDIS = [
  60, 62, 64, 65, 64, 62, 60, 60, 62, 64, 65, 67, 65, 64, 62, 60, 60,
];
const BALAO_DURS = [...repeat(4, BALAO_MIDIS.length - 1), 8];

const BALAO = normalizePattern({
  id: "pat-brasil-cai-cai-balao",
  title: "Cai, Cai, Balão",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 100,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(BALAO_MIDIS, BALAO_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 18. Marcha Soldado — Dó maior, 4/4, 112 bpm
const MARCHA_MIDIS = [60, 64, 64, 67, 67, 69, 69, 67, 65, 65, 64, 62, 60];
const MARCHA_DURS = [...repeat(4, MARCHA_MIDIS.length - 1), 16];

const MARCHA = normalizePattern({
  id: "pat-brasil-marcha-soldado",
  title: "Marcha Soldado",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "4/4",
  bpm: 112,
  stepsPerBeat: 4,
  bars: 4,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(MARCHA_MIDIS, MARCHA_DURS) }],
  chords: [
    { step: 0, dur: 16, symbol: "C" },
    { step: 16, dur: 16, symbol: "G7" },
    { step: 32, dur: 16, symbol: "C" },
    { step: 48, dur: 16, symbol: "G7" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "marcha-infantil", "folclore"],
  description:
    "Marcha infantil tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

// 19. A Barata Diz Que Tem — Dó maior, 2/4, 108 bpm
const BARATA_MIDIS = [
  60, 62, 62, 64, 64, 65, 65, 64, 62, 60, 60, 62, 64, 65, 67, 69, 60,
];
const BARATA_DURS = [...repeat(4, BARATA_MIDIS.length - 1), 8];

const BARATA = normalizePattern({
  id: "pat-brasil-a-barata-diz-que-tem",
  title: "A Barata Diz Que Tem",
  level: "iniciante",
  tonic: "C",
  mode: "major",
  timeSignature: "2/4",
  bpm: 108,
  stepsPerBeat: 4,
  bars: 9,
  swing: 0,
  voices: [{ hand: "right", notes: layOut(BARATA_MIDIS, BARATA_DURS) }],
  chords: [
    { step: 0, dur: 8, symbol: "C" },
    { step: 8, dur: 8, symbol: "C" },
    { step: 16, dur: 8, symbol: "F" },
    { step: 24, dur: 8, symbol: "F" },
    { step: 32, dur: 8, symbol: "C" },
    { step: 40, dur: 8, symbol: "G7" },
    { step: 48, dur: 8, symbol: "C" },
    { step: 56, dur: 8, symbol: "G7" },
    { step: 64, dur: 8, symbol: "C" },
  ],
  tags: ["brasil", "trilha-brasil-de-raiz", "cantiga-de-roda", "folclore"],
  description:
    "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
});

/**
 * As peças embutidas do Módulo A e Módulo B da trilha Brasil de Raiz.
 *
 * O Módulo A (1–5) já estava embutido. O Módulo B (6–19) adiciona Brejeiro,
 * Tico-Tico, Jura, Com que roupa? e as 10 cantigas de roda.
 *
 * @type {Pattern[]}
 */
export const BRASIL_PATTERNS = [
  CIRANDA,
  ATIREI,
  HINO,
  LUA_BRANCA,
  O_ABRE_ALAS,
  BREJEIRO,
  TICO_TICO,
  JURA,
  COM_QUER,
  PEIXE_VIVO,
  CRAVO_ROSA,
  RUA_MINHA,
  TEREZINHA,
  CANOA,
  TORORO,
  SAPO,
  BALAO,
  MARCHA,
  BARATA,
];
