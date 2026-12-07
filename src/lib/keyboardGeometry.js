/**
 * Geometria horizontal do teclado virtual (motor de partitura).
 *
 * Fonte única de verdade do "onde cada tecla fica": o `PianoKeyboard`
 * desenha o teclado e as `FallingNotes` alinham as colunas das notas
 * sobre as teclas. Extraído do `PianoKeyboard` para os dois não
 * divergirem silenciosamente.
 */

/** Semitons da oitava que são tecla branca. */
export const WHITE_PITCHES = [0, 2, 4, 5, 7, 9, 11];

/** Semitons da oitava que são tecla preta. */
export const BLACK_PITCHES = [1, 3, 6, 8, 10];

/** Largura da tecla preta como fração da branca. */
export const BLACK_KEY_WIDTH_RATIO = 0.6;

/** Largura nominal da tecla branca, em pixels, no desktop. */
export const PIANO_KEY_WIDTH = 28;

/** Mínimo de teclas brancas visíveis: 2 oitavas. */
export const MIN_VISIBLE_WHITE_KEYS = 14;

/** As 52 teclas brancas do piano A0–C8, na ordem. */
const PIANO_WHITE_KEYS = (() => {
  const keys = [];
  for (let midi = 21; midi <= 108; midi += 1) {
    if (WHITE_PITCHES.includes(((midi % 12) + 12) % 12)) keys.push(midi);
  }
  return keys;
})();

/** O piano inteiro: 52 teclas brancas (A0–C8). */
export const MAX_WHITE_KEYS = PIANO_WHITE_KEYS.length;

/**
 * As teclas do teclado, na ordem em que aparecem.
 *
 * As pretas guardam quantas brancas vêm antes delas: é essa contagem que
 * diz onde a fronteira — e, portanto, a nota preta — fica.
 *
 * @param {number} startMidi Primeira altura do teclado.
 * @param {number} octaves Quantas oitavas o teclado cobre.
 * @returns {{ whiteKeys: number[], blackKeys: Array<{ midi: number, whitesBefore: number }> }}
 */
export function buildKeys(startMidi, octaves) {
  const total = Math.max(1, Math.round(octaves)) * 12;
  const whiteKeys = [];
  const blackKeys = [];

  for (let midi = startMidi; midi < startMidi + total; midi += 1) {
    const pitch = ((midi % 12) + 12) % 12;

    if (WHITE_PITCHES.includes(pitch)) {
      whiteKeys.push(midi);
      continue;
    }

    if (BLACK_PITCHES.includes(pitch)) {
      blackKeys.push({ midi, whitesBefore: whiteKeys.length });
    }
  }

  return { whiteKeys, blackKeys };
}

/**
 * Quantas teclas brancas cabem na largura disponível.
 *
 * O teclado não estica: no desktop a branca fica fixa em 28 px e telas
 * largas ganham mais oitavas. Abaixo de 14 brancas a tecla ainda encolhe
 * para caber no espaço.
 *
 * @param {number} largura Largura disponível, em pixels.
 * @returns {{ keyWidth: number, whiteCount: number }}
 */
export function teclasVisiveis(largura) {
  const px = Number(largura);

  if (!Number.isFinite(px) || px <= 0) {
    return { keyWidth: PIANO_KEY_WIDTH, whiteCount: MIN_VISIBLE_WHITE_KEYS };
  }

  // A partir de 14 brancas de 28 px a tecla para de crescer e entram mais
  // oitavas, até o piano inteiro.
  if (px >= MIN_VISIBLE_WHITE_KEYS * PIANO_KEY_WIDTH) {
    return {
      keyWidth: PIANO_KEY_WIDTH,
      whiteCount: Math.min(
        MAX_WHITE_KEYS,
        Math.floor(px / PIANO_KEY_WIDTH),
      ),
    };
  }

  // Tela estreita: mantém 2 oitavas e encolhe a tecla.
  return {
    keyWidth: px / MIN_VISIBLE_WHITE_KEYS,
    whiteCount: MIN_VISIBLE_WHITE_KEYS,
  };
}

/**
 * A primeira branca que ainda comporta `whiteCount` brancas até C8.
 *
 * Serve de limite para o início da faixa: mais agudo que isso e o teclado
 * passaria do fim do piano.
 *
 * @param {number} whiteCount Quantas teclas brancas se quer mostrar.
 * @returns {number} A altura MIDI da primeira branca da última faixa.
 */
export function maxStartMidi(whiteCount) {
  const n = Math.round(Number(whiteCount));

  if (!Number.isFinite(n) || n <= 0) return PIANO_WHITE_KEYS[0];

  const total = Math.min(MAX_WHITE_KEYS, Math.max(1, n));

  return PIANO_WHITE_KEYS[PIANO_WHITE_KEYS.length - total];
}

/**
 * As teclas de uma faixa com `whiteCount` brancas, a partir de `startMidi`.
 *
 * `startMidi` é ajustado para a primeira branca; a faixa cobre exatamente
 * `whiteCount` brancas, ou menos se chegar em C8 antes. As pretas entram
 * apenas entre a primeira e a última branca — sem preta sobrando no fim.
 *
 * @param {number} startMidi Primeira altura da faixa.
 * @param {number} whiteCount Quantas teclas brancas a faixa deve ter.
 * @returns {{ whiteKeys: number[], blackKeys: Array<{ midi: number, whitesBefore: number }> }}
 */
export function buildKeysForWhiteCount(startMidi, whiteCount) {
  let total = Math.round(Number(whiteCount));

  if (!Number.isFinite(total) || total <= 0) total = MIN_VISIBLE_WHITE_KEYS;
  total = Math.min(MAX_WHITE_KEYS, Math.max(1, total));

  let primeiro = Math.round(Number(startMidi));
  if (!Number.isFinite(primeiro)) primeiro = PIANO_WHITE_KEYS[0];
  primeiro = Math.min(108, Math.max(21, primeiro));

  // Avança até a primeira branca (o topo do piano, 108, já é branca).
  while (
    primeiro <= 108 &&
    !WHITE_PITCHES.includes(((primeiro % 12) + 12) % 12)
  ) {
    primeiro += 1;
  }

  const whiteKeys = [];
  for (let midi = primeiro; midi <= 108 && whiteKeys.length < total; midi += 1) {
    if (WHITE_PITCHES.includes(((midi % 12) + 12) % 12)) whiteKeys.push(midi);
  }

  const ultima = whiteKeys[whiteKeys.length - 1];
  const blackKeys = [];
  for (let midi = primeiro + 1; midi < ultima; midi += 1) {
    const pitch = ((midi % 12) + 12) % 12;
    if (BLACK_PITCHES.includes(pitch)) {
      // Quantas brancas vêm antes desta preta.
      blackKeys.push({
        midi,
        whitesBefore: whiteKeys.filter((branca) => branca < midi).length,
      });
    }
  }

  return { whiteKeys, blackKeys };
}

/**
 * A geometria horizontal do teclado.
 *
 * Uma tecla preta fica **sobre a fronteira** entre duas brancas: ela é
 * centrada nessa fronteira e invade metade de cada uma.
 *
 * Só que nem toda nota preta tem branca dos dois lados. Quando o
 * intervalo começa (ou termina) numa nota preta, essa nota não tem
 * vizinha de um dos lados — e ela **encosta na borda** do teclado, em vez
 * de ficar centrada numa fronteira que não existe (metade dela ficaria
 * fora do container) ou em cima da branca vizinha.
 *
 * Para caber, a fileira de brancas abre um **vão do tamanho da preta** na
 * borda correspondente: a preta fica em cima do vão, sem cobrir nenhuma
 * branca.
 *
 * @param {number[]} whiteKeys As alturas brancas, na ordem.
 * @param {Array<{ midi: number, whitesBefore: number }>} blackKeys As pretas, na ordem.
 * @returns {{
 *   larguraPreta: number,
 *   larguraBranca: number,
 *   recuoEsquerdo: number,
 *   recuoDireito: number,
 *   posicaoPreta: (whitesBefore: number) => string,
 *   posicaoBranca: (whiteIndex: number) => string,
 * }}
 */
export function geometriaDoTeclado(whiteKeys, blackKeys) {
  const totalBrancas = whiteKeys.length;

  // A preta é 60% da branca, e a branca é a cota do teclado dividida pelo
  // número de brancas.
  const larguraPreta =
    totalBrancas > 0 ? (BLACK_KEY_WIDTH_RATIO / totalBrancas) * 100 : 0;

  // A primeira preta não tem branca antes dela quando `whitesBefore` é
  // zero: o intervalo começa nela. A última não tem branca depois quando
  // `whitesBefore` é o total: o intervalo termina nela.
  const primeiraPreta = blackKeys[0];
  const ultimaPreta = blackKeys[blackKeys.length - 1];

  const recuoEsquerdo = primeiraPreta?.whitesBefore === 0 ? larguraPreta : 0;
  const recuoDireito =
    ultimaPreta?.whitesBefore === totalBrancas ? larguraPreta : 0;

  // A largura de cada branca: o que sobra depois dos vãos das bordas,
  // dividido entre as brancas.
  const larguraBranca =
    totalBrancas > 0 ? (100 - recuoEsquerdo - recuoDireito) / totalBrancas : 0;

  /**
   * A posição horizontal de uma nota preta, em `left` de CSS.
   *
   * @param {number} whitesBefore Quantas brancas vêm antes dela.
   * @returns {string}
   */
  function posicaoPreta(whitesBefore) {
    // Borda esquerda: encostada no começo do teclado.
    if (whitesBefore === 0) return "0%";

    // Borda direita: encostada no fim do teclado.
    if (whitesBefore === totalBrancas) {
      return `calc(100% - ${larguraPreta}%)`;
    }

    // Caso normal: centrada na fronteira entre duas brancas.
    const fronteira = recuoEsquerdo + whitesBefore * larguraBranca;

    return `calc(${fronteira}% - ${larguraPreta / 2}%)`;
  }

  /**
   * A posição horizontal (início) de uma tecla branca, em `left` de CSS.
   *
   * @param {number} whiteIndex Índice da branca na fileira.
   * @returns {string}
   */
  function posicaoBranca(whiteIndex) {
    return `${recuoEsquerdo + whiteIndex * larguraBranca}%`;
  }

  return {
    larguraPreta,
    larguraBranca,
    recuoEsquerdo,
    recuoDireito,
    posicaoPreta,
    posicaoBranca,
  };
}
