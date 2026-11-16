/**
 * Grade rítmica (motor de partitura — Lote 1).
 *
 * Onde a levada acontece: uma linha por altura e uma coluna por passo da
 * grade. O bloco aceso é o passo em que aquela altura é tocada.
 *
 * Por que só as alturas que tocam?
 * Porque a grade **não** é partitura: é o mapa do que acontece. Uma altura
 * que nunca aparece na levada não ocupa linha — a grade mostra só o que
 * acontece, e as linhas que sobram são as que importam.
 *
 * Uma nota **sem altura** (leitura rítmica) entra na linha do ritmo: ela
 * tem tempo, mas não tem pitch, e aparece como um traço na linha do
 * compasso em vez de uma altura.
 *
 * Cores: mão esquerda = azul, mão direita = âmbar. Um bloco do checkpoint
 * pendente ganha um contorno branco.
 */

import { Fragment } from "react";

import { classNames } from "../lib/classNames.js";
import { noteName } from "../lib/pianoPlayer.js";

/** Largura da coluna dos nomes das alturas, em pixels. */
const LABEL_WIDTH = 40;

/** Cores das mãos — as mesmas do teclado e das notas caindo. */
const HAND_CLASSES = {
  left: "bg-blue-500",
  right: "bg-amber-500",
};

/** Como chamamos a mão por extenso. */
const HAND_NAMES = {
  left: "mão esquerda",
  right: "mão direita",
};

/**
 * Como se conta cada subdivisão do tempo.
 *
 * O primeiro passo de cada tempo é o próprio número do tempo; os outros
 * são a contagem ("e", "&", "a") — como o aluno bate o compasso.
 */
const SUBDIVISIONS = {
  2: ["&"],
  3: ["e", "&"],
  4: ["e", "&", "a"],
};

/**
 * A grade rítmica de um padrão.
 *
 * @param {Object} props
 * @param {Object} props.pattern O padrão que está sendo tocado.
 * @param {{ stepsPerBar: number, totalSteps: number, columns: Array<Array<{ hand: string, midi: number|null }>> }} props.grid
 *   A saída de `patternToGrid(pattern)`.
 * @param {(midi: number) => void} [props.onPress] Toca a altura do bloco.
 * @param {Array<Object>} props
 * @param {number[]} [props.highlight] As alturas do checkpoint pendente.
 * @param {number|null} [props.highlightStep] O passo do checkpoint pendente
 *   — quando definido, só células nesse passo (e com altura pendente) são
 *   realçadas.
 */
export function PatternGrid({ pattern, grid, onPress, highlight = [], highlightStep = null }) {
  const columns = Array.isArray(grid?.columns) ? grid.columns : [];
  const totalSteps = Number(grid?.totalSteps) || columns.length;
  const stepsPerBar = Number(grid?.stepsPerBar) || 4;
  const stepsPerBeat = Number(pattern?.stepsPerBeat) || 4;

  // As alturas que aparecem na grade, em ordem crescente.
  const alturas = new Set();
  let temRitmo = false;

  for (const coluna of columns) {
    for (const item of coluna) {
      if (item.midi === null || item.midi === undefined) {
        temRitmo = true;
        continue;
      }

      alturas.add(item.midi);
    }
  }

  const linhas = [...alturas].sort((a, b) => a - b);
  const template = `${LABEL_WIDTH}px repeat(${totalSteps}, minmax(20px, 1fr))`;

  /**
   * O bloco de uma célula: a altura que começa naquele passo.
   *
   * @param {Array<{ hand: string, midi: number|null }>} coluna
   * @param {number|null} midi A altura da linha (`null` = linha do ritmo).
   * @returns {{ hand: string, midi: number|null }|null}
   */
  function blocoDa(coluna, midi) {
    if (midi === null) {
      return coluna.find((item) => item.midi === null || item.midi === undefined) ?? null;
    }

    return coluna.find((item) => item.midi === midi) ?? null;
  }

  /**
   * O rótulo da coluna: o número do tempo ou a contagem da subdivisão.
   *
   * @param {number} step
   * @returns {string}
   */
  function rotuloDoPasso(step) {
    const dentroDoTempo = step % stepsPerBeat;

    if (dentroDoTempo === 0) {
      return String(Math.floor((step % stepsPerBar) / stepsPerBeat) + 1);
    }

    return SUBDIVISIONS[stepsPerBeat]?.[dentroDoTempo - 1] ?? "";
  }

  if (totalSteps === 0 || (linhas.length === 0 && !temRitmo)) {
    return (
      <p className="rounded-xl border border-dashed border-slate-800 px-4 py-6 text-center text-sm text-slate-500">
        Esta levada ainda não tem nada para mostrar na grade.
      </p>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div
          className="grid items-center gap-0.5"
          style={{ gridTemplateColumns: template }}
        >
          <div />
          {Array.from({ length: totalSteps }, (_, step) => (
            <div
              key={`cabecalho-${step}`}
              className={classNames(
                "pb-1 text-center text-[9px] font-bold text-slate-500",
                step % stepsPerBar === 0 && "border-l border-slate-700 pl-1",
              )}
            >
              {rotuloDoPasso(step)}
            </div>
          ))}

          {temRitmo && (
            <Fragment key="linha-ritmo">
              <div className="pr-1 text-right text-[9px] font-bold uppercase tracking-wide text-slate-500">
                Ritmo
              </div>
              {columns.map((coluna, step) => {
                const bloco = blocoDa(coluna, null);

                return (
                  <div
                    key={`ritmo-${step}`}
                    className={classNames(
                      "flex h-4 items-center justify-center rounded-sm bg-slate-800/40",
                      step % stepsPerBar === 0 && "border-l border-slate-700",
                    )}
                  >
                    {bloco && (
                      <span
                        role="img"
                        aria-label={`Ritmo na ${HAND_NAMES[bloco.hand] ?? bloco.hand}`}
                        className={classNames(
                          "h-0.5 w-full rounded-full",
                          HAND_CLASSES[bloco.hand] ?? "bg-slate-500",
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </Fragment>
          )}

          {linhas.map((midi) => (
            <Fragment key={`linha-${midi}`}>
              <div className="pr-1 text-right text-[10px] font-bold text-slate-400">
                {noteName(midi)}
              </div>
              {columns.map((coluna, step) => {
                const bloco = blocoDa(coluna, midi);
                const isPending =
                  bloco !== null &&
                  highlight.includes(bloco.midi) &&
                  (highlightStep === null || step === highlightStep);

                return (
                  <div
                    key={`celula-${midi}-${step}`}
                    className={classNames(
                      "flex h-4 items-center justify-center rounded-sm bg-slate-800/40",
                      step % stepsPerBar === 0 && "border-l border-slate-700",
                    )}
                  >
                    {bloco !== null && (
                      <button
                        type="button"
                        role="button"
                        disabled={!onPress}
                        onClick={() => onPress?.(bloco.midi)}
                        aria-label={`Tocar ${noteName(bloco.midi)} (${HAND_NAMES[bloco.hand] ?? bloco.hand})`}
                        className={classNames(
                          "h-4 w-full rounded-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white",
                          HAND_CLASSES[bloco.hand] ?? "bg-slate-500",
                          isPending && "outline outline-2 outline-white",
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
          mão esquerda
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" />
          mão direita
        </span>
        <span>
          {pattern?.title ? `${pattern.title} · ` : ""}
          {linhas.length > 0
            ? `${linhas.length} ${linhas.length === 1 ? "altura" : "alturas"}`
            : "sem altura"}
        </span>
      </div>
    </div>
  );
}
