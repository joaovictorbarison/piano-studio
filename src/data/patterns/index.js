/**
 * Catálogo de padrões do motor de partitura (Lote 1).
 *
 * Um **padrão** é a grade rítmica que o motor de partitura lê: as vozes, os
 * acordes, o andamento e o compasso. Este arquivo é a porta de entrada do
 * conteúdo — a tela "Partituras" mostra o que está aqui, e o catálogo de
 * levadas e o de exercícios apontam para estes ids com `patternId`.
 *
 * Por que um catálogo e não o conteúdo espalhado pelo app?
 * Porque o conteúdo é **gerado**: um construtor (`patternBuilders.js`) monta
 * a grade a partir de uma pergunta ("escala maior em Dó, duas oitavas"). O
 * catálogo junta os padrões prontos e dá um id estável para cada um.
 *
 * Este arquivo é **somente leitura**: o app não guarda o padrão no estado do
 * aluno, ele só o lê. O que o aluno guarda é o progresso de cada `patternId`.
 *
 * No conteúdo existente: `brasil.js` (Módulo A da trilha), `levadas.js`
 * (as 30 levadas), `progressoes.js` (8 progressões executáveis) e
 * `piloto.js`. As famílias ainda por nascer entram em seus próprios
 * arquivos.
 */

import { PILOTO_PATTERNS } from "./piloto.js";
import { TECNICA_PATTERNS } from "./tecnica.js";
import { LEITURA_PATTERNS } from "./leitura.js";
import { BRASIL_PATTERNS } from "./brasil.js";
import { LEVADA_PATTERNS } from "./levadas.js";
import { PROGRESSAO_PATTERNS } from "./progressoes.js";

/**
 * Todos os padrões que o app conhece.
 *
 * O tipo `Pattern` mora em `src/lib/pattern.js`.
 *
 * @type {Pattern[]}
 */
export const PATTERN_CATALOG = [
  ...PILOTO_PATTERNS,
  ...TECNICA_PATTERNS,
  ...LEITURA_PATTERNS,
  ...BRASIL_PATTERNS,
  ...LEVADA_PATTERNS,
  ...PROGRESSAO_PATTERNS,
];

/**
 * As famílias, na ordem em que a tela "Partituras" mostra.
 *
 * Um padrão pertence a uma família por causa das suas `tags`: o id da
 * família aparece na lista de tags do padrão. Uma família sem padrão ainda
 * não aparece na tela — as seções vazias ficam de fora.
 *
 * @type {Array<{ id: string, label: string }>}
 */
export const PATTERN_FAMILIES = [
  { id: "escalas", label: "Escalas" },
  { id: "arpejos", label: "Arpejos" },
  { id: "tecnica", label: "Técnica" },
  { id: "levadas", label: "Levadas" },
  { id: "progressoes", label: "Progressões" },
  { id: "leitura", label: "Leitura" },
  { id: "brasil", label: "Brasil de Raiz" },
];

/** Índice por id, para a busca ser rápida. */
const BY_ID = new Map(PATTERN_CATALOG.map((pattern) => [pattern.id, pattern]));

/**
 * Busca um padrão pelo id.
 *
 * Devolve `undefined` quando o id não existe: quem chama decide o que
 * fazer — a tela de partitura simplesmente **não abre** quando o padrão
 * sumiu do catálogo.
 *
 * @param {string|null|undefined} id
 * @returns {Pattern|undefined}
 */
export function getPattern(id) {
  if (!id) return undefined;

  return BY_ID.get(String(id).trim());
}
