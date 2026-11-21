/**
 * Spike do VexFlow — experimento pra comparar ferramentas de notação
 * musical antes da Fase 5.
 *
 * Deixa ver como fica um staff (linha do pentagrama) com um pedaço da
 * Escala de Dó renderizado pelo VexFlow — o app tem sua própria visualização
 * (`ScoreView`), e este spike testa a alternativa.
 */

import { useEffect, useRef } from "react";
import { Formatter, Renderer, Stave, StaveNote, Voice } from "vexflow";

const { Backends } = Renderer;

/** Uma nota pela chave do staff — Staff = "C D E F G A B"? Em VexFlow,
 * as notas são passadas como "c/4", "e/4"... — staff está em semitons
 * entre linhas. */
const NOTAS_DEMAJOR = [
  new StaveNote({ keys: ["c/4", "e/4", "g/4"], duration: "q" }),
  new StaveNote({ keys: ["d/4", "f/4", "a/4"], duration: "q" }),
  new StaveNote({ keys: ["e/4", "g/4"], duration: "q" }),
  new StaveNote({ keys: ["f/4", "a/4"], duration: "q" }),
  new StaveNote({ keys: ["g/4", "b/4"], duration: "q" }),
];

export function SpikeVexflow() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.innerHTML = "";

    const canvas = document.createElement("div");
    canvas.style.width = "760px";
    canvas.style.height = "240px";
    root.appendChild(canvas);

    const renderer = new Renderer(canvas, Backends.SVG);
    const context = renderer.getContext();
    console.log("spike: context?", typeof context, context?.constructor?.name);
    const stave = new Stave(0, 10, 700);
    console.log("spike: antes do setContext:", !!stave.getContext());
    stave.setContext(context);
    console.log("spike: depois do setContext:", !!stave.getContext());
    stave.draw();
    console.log("spike: staff desenhado");

    const voice = new Voice({ numBeats: 5, beatValue: 4 });
    voice.setStave(stave);
    voice.addTickables(NOTAS_DEMAJOR);
    new Formatter().joinVoices([voice]).format([voice], 700);
    voice.draw(context);
    console.log("spike: notas desenhadas");

    return undefined;
  }, []);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
      <h2 className="text-xl font-bold text-slate-100">
        Spike VexFlow — Escala de Dó (5 notas)
      </h2>
      <div ref={rootRef} />
    </div>
  );
}
