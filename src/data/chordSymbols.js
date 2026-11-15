/**
 * Guia de símbolos de cifra — conteúdo de referência do pianochord.org.
 *
 * Serve de referência para a lição "Como ler cifras" e para o quiz. É **somente
 * dados**: a integração com o quiz fica fora deste plano.
 *
 * O guia é derivado de `CHORD_TYPES`, então nunca fica desatualizado em relação
 * ao dicionário de acordes.
 */

import { CHORD_TYPES } from "./chords.js";

/**
 * Uma entrada por tipo de acorde, com o símbolo aplicado a dó.
 *
 * @type {Array<{ typeId: string, symbol: string, name: string, example: string }>}
 */
export const SYMBOL_GUIDE = CHORD_TYPES.map((type) => ({
  typeId: type.id,
  symbol: type.symbol,
  name: type.label,
  example: `C${type.symbol}`,
}));

/**
 * Notações especiais que aparecem em cifras.
 *
 * @type {Array<{ notation: string, meaning: string, example: string }>}
 */
export const SYMBOL_NOTATION = [
  { notation: "/", meaning: "Baixo alternativo (inversão)", example: "C/E" },
  { notation: "no3", meaning: "Acorde sem a terça", example: "Cno3" },
  { notation: "OMIT", meaning: "Nota omitida, em sobrescrito", example: "C^OMIT3" },
  { notation: "alt", meaning: "Alterado; escolha a alteração", example: "F7(alt)" },
  { notation: "+", meaning: "Sustenido ou aumentado", example: "F+ = Faug" },
  { notation: "-", meaning: "Bemol ou menor", example: "C-7 = Cm7" },
];

/**
 * Devolve uma cópia do guia, para quem chama não alterar a tabela original.
 *
 * @returns {Array<{ typeId: string, symbol: string, name: string, example: string }>}
 */
export function getSymbolGuide() {
  return SYMBOL_GUIDE.map((entry) => ({ ...entry }));
}

/** Remove acentos e coloca em minúsculas, para a busca. */
function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Busca no guia por símbolo, nome, id ou exemplo.
 *
 * @param {string} query
 * @returns {Array<{ typeId: string, symbol: string, name: string, example: string }>}
 */
export function searchSymbolGuide(query) {
  const term = normalize(query);
  if (!term) return getSymbolGuide();

  return SYMBOL_GUIDE.filter((entry) =>
    [entry.typeId, entry.symbol, entry.name, entry.example].some((field) =>
      normalize(field).includes(term),
    ),
  );
}
