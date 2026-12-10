/**
 * Realce da próxima nota / acorde no pentagrama (VexFlow 5) — lógica pura.
 *
 * A próxima nota a ser tocada (ou todas as notas na mesma posição — acorde,
 * em qualquer mão) fica laranja **inteira** (notehead + haste + acidente),
 * não só a linha. Nota sem altura (`midis: []`, leitura rítmica / rests)
 * nunca é realçada.
 *
 * Este módulo não toca VexFlow nem o DOM real: `applyNoteHighlight` só usa
 * `querySelectorAll` + `setAttribute`/`getAttribute` do elemento recebido.
 */

/** Cor do realce — âmbar do app (amber-500). */
export const HIGHLIGHT_COLOR = "#f59e0b";

/** Cor de repouso da tinta do pentagrama. */
export const STROKE_COLOR = "#1f2937";

/** Seletor do que recebe recolor. No VexFlow 5, o SVG de uma nota tem `path`/`rect` (haste, ledger, ponteiro)... */
export const NOTE_PARTS_SELECTOR = "path, rect, ellipse";

/** ...e **notehead e acidentes são glifos SMuFL em `<text>`** (não `<path>`); `<text>` entra. */
export const NOTE_TEXT_SELECTOR = "text";

/**
 * Uma nota do pentagrama está realçada?
 *
 * @param {{ midis: number[], globalStep: number }} item
 *   Um `noteElements` do render (`midis`, `globalStep`).
 * @param {Set<number>} destaques Alturas pendentes (`highlight`).
 * @param {number|null} highlightStep Passo do checkpoint pendente; `null` = sem filtro de passo.
 * @returns {boolean}
 */
export function isNoteHighlighted(item, destaques, highlightStep) {
  const midis = Array.isArray(item?.midis) ? item.midis : [];

  // Nota sem altura (midis: []) — leitura rítmica / rest — não é realçada.
  if (midis.length === 0) return false;

  // Passo: `null` não filtra; senão precisa bater com o passo da nota.
  if (highlightStep !== null && item?.globalStep !== highlightStep) return false;

  const marcadas = destaques instanceof Set ? destaques : new Set(destaques ?? []);

  // Acorde na mesma posição: basta uma altura pendente para a nota inteira acender.
  return midis.some((midi) => marcadas.has(midi));
}

/**
 * Liga/desliga o realce da nota inteira no SVG já desenhado.
 *
 * Recolore `path`, `rect`, `ellipse` e `text` (notehead + acidente) dentro
 * do elemento da nota, preservando `fill="none"` / `stroke="none"` (o que
 * não pinta não deve passar a pintar). Reversível: `on=false` restaura
 * `STROKE_COLOR`.
 *
 * @param {Element|{querySelectorAll: (sel: string) => Iterable<Element>}} el
 * @param {boolean} on
 * @param {string} highlightColor Cor do realce (ex. `#f59e0b`).
 * @param {string} strokeColor Cor de repouso (ex. `#1f2937`).
 * @returns {void}
 */
export function applyNoteHighlight(el, on, highlightColor, strokeColor) {
  if (!el || typeof el.querySelectorAll !== "function") return;

  const cor = on ? highlightColor : strokeColor;
  // `path,rect,ellipse` (haste/ledger) + `<text>` (notehead/acidente VexFlow 5); sem duplicar.
  const partes = queryAll(el, NOTE_PARTS_SELECTOR);
  const textos = queryAll(el, NOTE_TEXT_SELECTOR);
  const lista = [...new Set([...partes, ...textos])];

  for (const node of lista) {
    if (!node || typeof node.setAttribute !== "function") continue;
    recolorir(node, "fill", cor);
    recolorir(node, "stroke", cor);
  }
}

/** `querySelectorAll` seguro → array. */
function queryAll(el, sel) {
  const r = el.querySelectorAll(sel);
  return r == null ? [] : Array.from(r);
}

/** Aplica `cor` em `attr`, preservando `none` e atributo ausente quando `none`. */
function recolorir(node, attr, cor) {
  const atual =
    typeof node.getAttribute === "function" ? node.getAttribute(attr) : null;

  // `none` explícito (ex. `fill="none"` na haste, `stroke="none"` no glifo) não vira pintura.
  if (atual === "none") return;

  node.setAttribute(attr, cor);
}
