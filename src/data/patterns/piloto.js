/**
 * Os dois padrões do piloto (motor de partitura — Lote 1).
 *
 * O piloto é pequeno **de propósito**: uma escala e uma levada, as duas
 * construídas com os construtores de `patternBuilders.js`. Elas provam que
 * o motor lê conteúdo de verdade — e que o aluno chega até ele pelo app.
 *
 * O que fica para o Lote 2: as 30 levadas do catálogo com partitura própria,
 * os arpejos, as progressões e a leitura rítmica.
 */

import { levadaPattern, scalePattern } from "../patternBuilders.js";

/**
 * Ajusta o padrão que o construtor devolveu.
 *
 * O construtor já dá a tag do **conteúdo** ("escala", "levada") e uma frase
 * curta; aqui acrescentamos a **família** — o grupo em que a tela
 * "Partituras" mostra o padrão — e a descrição que o aluno lê.
 *
 * @param {Pattern} pattern O padrão devolvido pelo construtor.
 * @param {string} familia A família (o id de `PATTERN_FAMILIES`).
 * @param {string} description A frase que o aluno lê na tela.
 * @returns {Pattern} O mesmo padrão, com a família e a descrição novas.
 */
function comFamilia(pattern, familia, description) {
  return {
    ...pattern,
    description,
    tags: [...pattern.tags, familia],
  };
}

/**
 * Escala maior de Dó, duas oitavas, mão direita, só subindo.
 *
 * São 15 notas (de C4 a C6), uma a cada colcheia: o padrão ocupa dois
 * compassos de 4/4 e serve de degrau para o aluno subir e descer depois.
 */
const ESCALA_C_MAIOR = scalePattern({
  id: "esc-c-maior",
  title: "Escala maior de Dó (2 oitavas)",
  tonic: "C",
  mode: "major",
  octaves: 2,
  hands: "right",
  shape: "asc",
  level: "iniciante",
  bpm: 80,
});

/**
 * Levada bossa de um compasso, em Dó maior.
 *
 * A mão esquerda segura a fundamental no 1 e a quinta no 3; a mão direita
 * entra com o acorde no contratempo do 2 e do 4. É o esqueleto da bossa que
 * o catálogo de levadas descreve em texto.
 */
const LEVADA_BOSSA_1 = levadaPattern({
  id: "lev-bossa-1",
  title: "Levada bossa 1",
  style: "bossa",
  rootMidi: 36,
  bars: 1,
  level: "iniciante",
  bpm: 90,
  voicing: "maj7",
});

/**
 * Os padrões do piloto, prontos para o catálogo.
 *
 * @type {Pattern[]}
 */
export const PILOTO_PATTERNS = [
  comFamilia(
    ESCALA_C_MAIOR,
    "escalas",
    "Dó maior em duas oitavas, mão direita, só subindo.",
  ),
  comFamilia(
    LEVADA_BOSSA_1,
    "levadas",
    "Baixo na fundamental e na quinta; acorde no contratempo do 2 e do 4.",
  ),
];
