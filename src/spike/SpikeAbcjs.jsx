/**
 * Spike do ABCjs — experimento pra comparar ferramentas de notação
 * musical antes da Fase 5.
 *
 * O ABCjs desenha a partitura a partir do texto ABC — formato textual.
 * Deixa ver como fica a Escala de Dó nele — o app tem sua própria
 * visualização (`ScoreView`); este spike testa a alternativa.
 */

import { useEffect, useRef } from "react";
import abcjs from "abcjs";

const ABC = `X: 1
T: Escala de Dó
M: 4/4
L: 1/4
K: C
C D E F G A B C`;

export function SpikeAbcjs() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.innerHTML = "";

    abcjs.renderAbc(root, ABC, { responsive: "resize" });
    return undefined;
  }, []);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
      <h2 className="text-xl font-bold text-slate-100">
        Spike ABCjs — Escala de Dó (8 notas)
      </h2>
      <div ref={rootRef} />
    </div>
  );
}
