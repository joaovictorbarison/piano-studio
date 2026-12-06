import test from "node:test";
import assert from "node:assert/strict";

import { applyNoteHighlight, isNoteHighlighted } from "./noteHighlight.js";

const HIGHLIGHT_COLOR = "#f59e0b";
const STROKE_COLOR = "#1f2937";

// ---- isNoteHighlighted ----------------------------------------------------

test("isNoteHighlighted acende acorde na mesma posição quando todas as alturas estão nos destaques e globalStep===highlightStep", () => {
  const acorde = { midis: [60, 64, 67], globalStep: 4 };
  const destaques = new Set([60, 64, 67]);

  assert.equal(isNoteHighlighted(acorde, destaques, 4), true);
});

test("isNoteHighlighted acende acorde mesmo quando uma altura já foi tocada (alguma altura pendente nos destaques)", () => {
  const acorde = { midis: [60, 64, 67], globalStep: 4 };

  assert.equal(isNoteHighlighted(acorde, new Set([64, 67]), 4), true);
});

test("isNoteHighlighted não acende acorde quando nenhuma altura está nos destaques", () => {
  const acorde = { midis: [60, 64, 67], globalStep: 4 };

  assert.equal(isNoteHighlighted(acorde, new Set([61, 62]), 4), false);
  assert.equal(isNoteHighlighted(acorde, new Set(), 4), false);
});

test("isNoteHighlighted não acende quando globalStep !== highlightStep", () => {
  const nota = { midis: [60], globalStep: 4 };

  assert.equal(isNoteHighlighted(nota, new Set([60]), 5), false);
  assert.equal(isNoteHighlighted(nota, new Set([60]), 3), false);
});

test("isNoteHighlighted com highlightStep===null ignora o passo (só exige altura nos destaques)", () => {
  const nota = { midis: [60], globalStep: 4 };

  assert.equal(isNoteHighlighted(nota, new Set([60]), null), true);
  assert.equal(isNoteHighlighted(nota, new Set([61]), null), false);
});

test("isNoteHighlighted nota sem altura (midis: []) nunca acende", () => {
  const semAltura = { midis: [], globalStep: 4 };

  assert.equal(isNoteHighlighted(semAltura, new Set([60, 64, 67]), 4), false);
  assert.equal(isNoteHighlighted(semAltura, new Set([60]), null), false);
});

// ---- applyNoteHighlight ---------------------------------------------------

/** Nó falso de SVG com registro das chamadas a setAttribute. */
function noFalso(tagName, atributos = { "#": null }) {
  const chamadas = [];
  return {
    tagName,
    chamadas,
    setAttribute(nome, valor) {
      chamadas.push([nome, valor]);
    },
    getAttribute(nome) {
      return Object.prototype.hasOwnProperty.call(atributos, nome)
        ? atributos[nome]
        : null;
    },
  };
}

test("applyNoteHighlight on=true seta fill+stroke em path/rect/ellipse para #f59e0b", () => {
  const nos = [noFalso("path"), noFalso("rect"), noFalso("ellipse")];
  const el = { querySelectorAll: () => nos };

  applyNoteHighlight(el, true, HIGHLIGHT_COLOR, STROKE_COLOR);

  for (const no of nos) {
    assert.deepEqual(
      no.chamadas,
      [
        ["fill", HIGHLIGHT_COLOR],
        ["stroke", HIGHLIGHT_COLOR],
      ],
      `<${no.tagName}> deve receber fill+stroke=${HIGHLIGHT_COLOR}`,
    );
  }
});

test("applyNoteHighlight on=false reverte fill+stroke para #1f2937", () => {
  const nos = [
    noFalso("path", { fill: HIGHLIGHT_COLOR, stroke: HIGHLIGHT_COLOR }),
    noFalso("rect", { fill: HIGHLIGHT_COLOR, stroke: HIGHLIGHT_COLOR }),
    noFalso("ellipse", { fill: HIGHLIGHT_COLOR, stroke: HIGHLIGHT_COLOR }),
  ];
  const el = { querySelectorAll: () => nos };

  applyNoteHighlight(el, false, HIGHLIGHT_COLOR, STROKE_COLOR);

  for (const no of nos) {
    assert.deepEqual(
      no.chamadas,
      [
        ["fill", STROKE_COLOR],
        ["stroke", STROKE_COLOR],
      ],
      `<${no.tagName}> deve reverter fill+stroke=${STROKE_COLOR}`,
    );
  }
});

test("applyNoteHighlight recolor nota inteira: notehead (<text>) e acidente também", () => {
  // VexFlow 5 desenha notehead e acidentes como glifos SMuFL em <text>, não só path/rect/ellipse.
  const notehead = noFalso("text", { stroke: "none" });
  const haste = noFalso("path", { fill: "none" });
  const acidente = noFalso("text", { stroke: "none" });
  const pedidos = [];
  const el = {
    querySelectorAll: (sel) => {
      pedidos.push(sel);
      const todos = [notehead, haste, acidente];
      // Emula o DOM real: filtra pelos tipos pedidos no seletor.
      const tipos = sel.split(",").map((s) => s.trim());
      return todos.filter((n) => tipos.includes(n.tagName));
    },
  };

  applyNoteHighlight(el, true, HIGHLIGHT_COLOR, STROKE_COLOR);

  assert.ok(
    notehead.chamadas.some(([k, v]) => k === "fill" && v === HIGHLIGHT_COLOR),
    "notehead <text> deve ficar laranja (fill)",
  );
  assert.ok(
    haste.chamadas.some(([k, v]) => k === "stroke" && v === HIGHLIGHT_COLOR),
    "haste <path> deve ficar laranja (stroke)",
  );
  assert.ok(
    acidente.chamadas.some(([k, v]) => k === "fill" && v === HIGHLIGHT_COLOR),
    "acidente <text> deve ficar laranja (fill)",
  );
});

test("applyNoteHighlight preserva fill=none / stroke=none (não pinta o que não pinta)", () => {
  const haste = noFalso("path", { fill: "none" }); // stem: só stroke
  const fundo = noFalso("rect", { fill: null, stroke: "none", opacity: "0" });
  const el = { querySelectorAll: () => [haste, fundo] };

  applyNoteHighlight(el, true, HIGHLIGHT_COLOR, STROKE_COLOR);

  assert.ok(
    !haste.chamadas.some(([k]) => k === "fill"),
    "path com fill=none não deve ganhar fill",
  );
  assert.ok(
    !fundo.chamadas.some(([k]) => k === "stroke"),
    "rect com stroke=none não deve ganhar stroke",
  );
});

test("applyNoteHighlight é robusto a el nulo / sem querySelectorAll", () => {
  assert.doesNotThrow(() => applyNoteHighlight(null, true, HIGHLIGHT_COLOR, STROKE_COLOR));
  assert.doesNotThrow(() => applyNoteHighlight(undefined, false, HIGHLIGHT_COLOR, STROKE_COLOR));
  assert.doesNotThrow(() => applyNoteHighlight({}, true, HIGHLIGHT_COLOR, STROKE_COLOR));
});
