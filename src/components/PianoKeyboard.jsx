/**
 * Teclado virtual interativo (motor de partitura — Lote 1).
 *
 * É por aqui que o aluno toca o padrão: cada tecla é um botão de verdade,
 * com o nome da nota no `aria-label`, foco visível e área de toque
 * confortável (96 px de altura) para o dedo no celular.
 *
 * Por que HTML e CSS, e não SVG?
 * Porque é o precedente do app — o `CircleOfFifths` desenha botões
 * posicionados por trigonometria e nenhum componente do 12 Notas usa SVG.
 * Além disso, uma tecla de verdade já vem com foco, leitura de tela e
 * toque; um desenho de SVG não traz nada disso de graça.
 *
 * As teclas pretas são posicionadas por CSS sobre as brancas: cada uma
 * fica no meio da fronteira entre duas brancas, que é onde a nota preta
 * vive num piano de verdade.
 *
 * Cores: a nota **apertada** fica âmbar cheia; a nota que o checkpoint
 * está esperando (`highlight`) acende com um anel âmbar. O som **não**
 * sai daqui: o componente só avisa `onPress(midi)` e quem toca é a tela.
 */

import { useState } from "react";

import { classNames } from "../lib/classNames.js";
import { noteName } from "../lib/pianoPlayer.js";

/** Semitons da oitava que são tecla branca. */
const WHITE_PITCHES = [0, 2, 4, 5, 7, 9, 11];

/** Semitons da oitava que são tecla preta. */
const BLACK_PITCHES = [1, 3, 6, 8, 10];

/** A tecla preta cobre 60% da altura da branca (96 px na classe `min-h-24`). */
const BLACK_KEY_HEIGHT_RATIO = 0.6;

/** A tecla preta é 60% mais estreita que a branca. */
const BLACK_KEY_WIDTH_RATIO = 0.6;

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
function buildKeys(startMidi, octaves) {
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
 *   recuoEsquerdo: number,
 *   recuoDireito: number,
 *   posicaoPreta: (whitesBefore: number) => string,
 * }}
 */
function geometriaDoTeclado(whiteKeys, blackKeys) {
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

  return { larguraPreta, recuoEsquerdo, recuoDireito, posicaoPreta };
}

export function PianoKeyboard({
  startMidi = 48,
  octaves = 2,
  highlight = [],
  pressed = [],
  onPress,
  onRelease,
  className = "",
}) {
  // As notas que o dedo está segurando agora. O `pressed` do pai é o que
  // o transporte sabe; o estado local é o que o dedo fez.
  const [active, setActive] = useState([]);

  const { whiteKeys, blackKeys } = buildKeys(startMidi, octaves);
  const { larguraPreta, recuoEsquerdo, recuoDireito, posicaoPreta } =
    geometriaDoTeclado(whiteKeys, blackKeys);

  /**
   * Aperta a tecla.
   *
   * @param {number} midi
   * @returns {void}
   */
  function press(midi) {
    // Já apertada: não avisa de novo (o `keydown` repetido do teclado
    // também passa por aqui).
    if (active.includes(midi)) return;

    setActive((current) => [...current, midi]);
    onPress?.(midi);
  }

  /**
   * Solta a tecla.
   *
   * @param {number} midi
   * @returns {void}
   */
  function release(midi) {
    // Já solta: não avisa de novo (o toque no celular dispara `pointerup`
    // e `pointerleave` na mesma sequência).
    if (!active.includes(midi)) return;

    setActive((current) => current.filter((item) => item !== midi));
    onRelease?.(midi);
  }

  /**
   * Teclado físico: espaço e enter apertam a tecla como o dedo.
   *
   * @param {KeyboardEvent} event
   * @param {number} midi
   * @returns {void}
   */
  function handleKeyDown(event, midi) {
    if (event.key !== " " && event.key !== "Enter") return;

    event.preventDefault();
    if (event.repeat) return;

    press(midi);
  }

  /**
   * @param {KeyboardEvent} event
   * @param {number} midi
   * @returns {void}
   */
  function handleKeyUp(event, midi) {
    if (event.key !== " " && event.key !== "Enter") return;

    event.preventDefault();
    release(midi);
  }

  /**
   * O estado e os gestos de uma tecla.
   *
   * As teclas brancas e pretas respondem exatamente igual — muda só a
   * pintura. Por isso os gestos ficam aqui, num lugar só.
   *
   * @param {number} midi
   * @returns {{
   *   ligada: boolean,
   *   pendente: boolean,
   *   eventos: Record<string, Function>,
   * }}
   */
  function tecla(midi) {
    return {
      ligada: active.includes(midi) || pressed.includes(midi),
      pendente: highlight.includes(midi),
      eventos: {
        onPointerDown: (event) => {
          event.preventDefault();
          press(midi);
        },
        onPointerUp: () => release(midi),
        onPointerLeave: () => release(midi),
        onKeyDown: (event) => handleKeyDown(event, midi),
        onKeyUp: (event) => handleKeyUp(event, midi),
      },
    };
  }

  return (
    <div
      role="group"
      aria-label="Teclado virtual"
      className={classNames(
        "relative w-full touch-none select-none overflow-hidden rounded-xl border border-slate-700 bg-slate-950",
        className,
      )}
    >
      {/* A fileira de brancas abre um vão nas bordas quando o intervalo
          começa ou termina numa nota preta: a preta encosta na borda do
          teclado, sem cobrir nenhuma branca. */}
      <div
        className="relative flex w-full"
        style={{
          paddingLeft: `${recuoEsquerdo}%`,
          paddingRight: `${recuoDireito}%`,
        }}
      >
        {whiteKeys.map((midi) => {
          const { ligada, pendente, eventos } = tecla(midi);

          return (
            <button
              key={midi}
              type="button"
              role="button"
              aria-label={noteName(midi)}
              aria-pressed={ligada}
              {...eventos}
              className={classNames(
                "flex min-h-24 flex-1 flex-col items-center justify-end border-r border-slate-400 pb-1 text-[9px] font-bold leading-none transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                ligada
                  ? "bg-amber-400 text-slate-950"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                pendente && "ring-2 ring-inset ring-amber-300",
              )}
            >
              {noteName(midi)}
            </button>
          );
        })}

        {blackKeys.map(({ midi, whitesBefore }) => {
          const { ligada, pendente, eventos } = tecla(midi);

          return (
            <button
              key={midi}
              type="button"
              role="button"
              aria-label={noteName(midi)}
              aria-pressed={ligada}
              {...eventos}
              style={{
                // A preta fica sobre a fronteira entre duas brancas — ou
                // encostada na borda, quando é a primeira ou a última.
                left: posicaoPreta(whitesBefore),
                width: `${larguraPreta}%`,
                height: `${BLACK_KEY_HEIGHT_RATIO * 100}%`,
              }}
              className={classNames(
                "absolute top-0 z-10 rounded-b-md border border-slate-800 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                ligada ? "bg-amber-400" : "bg-slate-900 hover:bg-slate-800",
                pendente && "ring-2 ring-inset ring-amber-300",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
