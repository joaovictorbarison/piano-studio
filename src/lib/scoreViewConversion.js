/**
 * Conversões puras de dados do padrão para a representação do VexFlow.
 *
 * Não importa nem React nem VexFlow: só transforma números em strings de
 * duração e nomes de tecla, para que possa ser testada isoladamente com
 * `node:test` (que não carrega arquivos `.jsx`). Todo o código de desenho do
 * VexFlow continua dentro de `src/components/ScoreView.jsx`.
 */

/** Ticks de uma nota inteira no VexFlow (RESOLUTION = 16384). */
export const TICKS_NOTA_INTEIRA = 16384;

/** Ticks de um tempo (nota de quarta = 16384 / 4). */
export const TICKS_POR_TEMPO = TICKS_NOTA_INTEIRA / 4;

/**
 * Tabela de durações pontuáveis: ticks totais → { duration, dots }.
 *
 * A conversão é comprimento-preservadora: a duração escrita soma o mesmo
 * número de batidas que o `dur` em passos. O VexFlow 5 não aceita strings
 * como "qd" na duração, então o ponto vira um modificador `Dot` e os ticks
 * são corrigidos para que o `Formatter` posicione a nota com o comprimento
 * real (senão `absX` deixa de mapear linearmente para o passo).
 */
export const DURACOES_VEXFLOW = [
  { ticks: 4 * TICKS_POR_TEMPO, duration: "w", dots: 0 },   // 4 batidas
  { ticks: 3 * TICKS_POR_TEMPO, duration: "h", dots: 1 },   // 3 batidas (dóção pontuada)
  { ticks: 2 * TICKS_POR_TEMPO, duration: "h", dots: 0 },   // 2 batidas
  { ticks: Math.round(1.5 * TICKS_POR_TEMPO), duration: "q", dots: 1 }, // 1,5 batidas (íada pontuada)
  { ticks: 1 * TICKS_POR_TEMPO, duration: "q", dots: 0 },   // 1 batida
  { ticks: Math.round(0.75 * TICKS_POR_TEMPO), duration: "8", dots: 1 }, // 0,75 batidas (oitava pontuada)
  { ticks: Math.round(0.5 * TICKS_POR_TEMPO), duration: "8", dots: 0 }, // 0,5 batidas
  { ticks: Math.round(0.375 * TICKS_POR_TEMPO), duration: "16", dots: 1 }, // 0,375 batidas
  { ticks: Math.round(0.25 * TICKS_POR_TEMPO), duration: "16", dots: 0 }, // 0,25 batidas
];

/**
 * Converte `dur` (em passos) para `{ duration, ticks, dots }` do VexFlow.
 *
 * Um passo é 1/stepsPerBeat de um tempo (batida). Uma nota inteira são 4
 * tempos, ou seja, 4 × stepsPerBeat passos.
 *
 * @param {number} dur Duração em passos.
 * @param {number} stepsPerBeat Passos por tempo (batida).
 * @returns {{ duration: string, ticks: number, dots: number }}
 */
export function durParaVexflow(dur, stepsPerBeat) {
  const spb = Number(stepsPerBeat) || 4;
  const tempos = dur / spb; // quantos tempos (notas de quarta) duram
  const totalTicks = Math.round(tempos * TICKS_POR_TEMPO);

  const entrada =
    DURACOES_VEXFLOW.find((e) => e.ticks === totalTicks) ??
    // Duração exótica (não prevista na tabela): maior potência de dois que
    // não excede o alvo, sem pontos. Não ocorre nos padrões do Lote 1.
    DURACOES_VEXFLOW
      .filter((e) => e.ticks <= totalTicks)
      .sort((a, b) => b.ticks - a.ticks)[0] ??
    DURACOES_VEXFLOW[DURACOES_VEXFLOW.length - 1];

  return { duration: entrada.duration, ticks: totalTicks, dots: entrada.dots };
}

/** Converte um número MIDI na clave do VexFlow ("c/4", "f#/2"…). */
export function midiParaChave(midi) {
  const nomes = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];
  const m = Math.round(Number(midi));
  const oitava = Math.floor(m / 12) - 1; // VexFlow usa notação científica: C4 = MIDI 60 = "c/4"
  return `${nomes[((m % 12) + 12) % 12]}/${oitava}`;
}
