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
