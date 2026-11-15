/**
 * Catálogo de peças do 12 Notas (F2-02).
 *
 * Este arquivo é uma lista pronta, somente leitura. O aluno escolhe uma peça
 * e o app cria uma cópia pessoal (com id próprio) no repertório dele.
 *
 * Regra de direitos autorais:
 * - obra em domínio público pode ter a notação (em texto) embutida;
 * - obra protegida entra apenas como metadados + link para uma fonte legal;
 * - o arquivo pessoal (PDF/foto) do aluno fica no aparelho, nunca no app.
 *
 * `notation` é texto simples nesta fase. A partitura renderizada só chega na
 * Fase 5. Os compassos usados aqui são os que o metrônomo atual entende
 * (2/4, 3/4 e 4/4).
 */

import { createPiece } from "../domain.js";

/** Gêneros disponíveis no filtro do catálogo. */
export const PIECE_GENRES = [
  "Clássico",
  "Pop",
  "Folk",
  "Bossa Nova",
  "Ragtime",
  "Infantil",
  "Brasil",
];

/**
 * Lista inicial de peças.
 *
 * @type {Array<{
 *   id: string,
 *   title: string,
 *   composer: string,
 *   genre: string,
 *   level: string,
 *   key: string,
 *   bpm: number,
 *   timeSignature: string,
 *   source: "public-domain"|"link",
 *   externalUrl: string,
 *   externalLabel: string,
 *   license: string,
 *   notation: string,
 *   description: string,
 *   collection?: string,
 *   trailOrder?: number,
 * }>}
 */
export const PIECE_CATALOG = [
  {
    id: "ode-a-alegria",
    title: "Ode à Alegria",
    composer: "Ludwig van Beethoven",
    genre: "Clássico",
    level: "iniciante",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation:
      "Mi Mi Fá Sol | Sol Fá Mi Ré | Dó Dó Ré Mi | Mi Ré Ré\nMi Mi Fá Sol | Sol Fá Mi Ré | Dó Dó Ré Mi | Ré Dó Dó",
    description:
      "Melodia simples em Dó maior para leitura e coordenação das duas mãos.",
  },
  {
    id: "yesterday",
    title: "Yesterday",
    composer: "John Lennon / Paul McCartney",
    genre: "Pop",
    level: "intermediario",
    key: "Fá maior",
    bpm: 96,
    timeSignature: "4/4",
    source: "link",
    externalUrl: "https://www.thebeatles.com/",
    externalLabel: "Site oficial dos Beatles",
    license: "Uso pessoal (link)",
    notation: "",
    description:
      "Balada com melodia cromática. Use sua partitura ou cifra pessoal para estudar.",
  },
  {
    id: "fur-elise",
    title: "Für Elise",
    composer: "Ludwig van Beethoven",
    genre: "Clássico",
    level: "intermediario",
    key: "Lá menor",
    bpm: 72,
    timeSignature: "3/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "",
    description:
      "Peça curta em Lá menor, ótima para trabalhar articulação e dinâmica.",
  },
  {
    id: "greensleeves",
    title: "Greensleeves",
    composer: "Tradicional",
    genre: "Folk",
    level: "iniciante",
    key: "Lá menor",
    bpm: 90,
    timeSignature: "3/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "",
    description:
      "Melodia tradicional em Lá menor para frasear com calma e ouvir a harmonia.",
  },
  {
    id: "minueto-em-sol",
    title: "Minueto em Sol",
    composer: "Christian Petzold",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol maior",
    bpm: 108,
    timeSignature: "3/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "",
    description:
      "Dança barroca em Sol maior para firmar o pulso em três tempos.",
  },
  {
    id: "clair-de-lune",
    title: "Clair de Lune",
    composer: "Claude Debussy",
    genre: "Clássico",
    level: "avancado",
    key: "Ré bemol maior",
    bpm: 66,
    timeSignature: "3/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "",
    description:
      "Peça impressionista com pedal e dinâmica delicada. Estude por trechos curtos.",
  },
  {
    id: "the-entertainer",
    title: "The Entertainer",
    composer: "Scott Joplin",
    genre: "Ragtime",
    level: "intermediario",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "",
    description:
      "Ragtime com síncope. Comece lento e aumente o BPM só quando ficar estável.",
  },
  {
    id: "imagine",
    title: "Imagine",
    composer: "John Lennon",
    genre: "Pop",
    level: "basico",
    key: "Dó maior",
    bpm: 76,
    timeSignature: "4/4",
    source: "link",
    externalUrl: "https://www.johnlennon.com/",
    externalLabel: "Site oficial de John Lennon",
    license: "Uso pessoal (link)",
    notation: "",
    description:
      "Acordes simples e melodia cantável. Ótima para acompanhar o próprio canto.",
  },
  {
    id: "garota-de-ipanema",
    title: "Garota de Ipanema",
    composer: "Antônio Carlos Jobim / Vinicius de Moraes",
    genre: "Bossa Nova",
    level: "intermediario",
    key: "Fá maior",
    bpm: 130,
    timeSignature: "4/4",
    source: "link",
    externalUrl: "https://www.jobim.org/",
    externalLabel: "Instituto Antônio Carlos Jobim",
    license: "Uso pessoal (link)",
    notation: "",
    description:
      "Bossa nova com harmonia rica. Trabalhe a mão esquerda em padrão de baixo e acorde.",
  },
  {
    id: "brilha-brilha",
    title: "Brilha, Brilha, Estrelinha",
    composer: "Tradicional",
    genre: "Infantil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "",
    externalLabel: "",
    license: "Domínio público",
    notation: "Dó Dó Sol Sol Lá Lá Sol | Fá Fá Mi Mi Ré Ré Dó",
    description:
      "Melodia infantil em Dó maior para as primeiras leituras e mãos juntas.",
  },
];

/**
 * Busca uma peça do catálogo pelo id.
 *
 * @param {string} id
 * @returns {(typeof PIECE_CATALOG)[number]|null}
 */
export function getCatalogPiece(id) {
  return PIECE_CATALOG.find((piece) => piece.id === id) ?? null;
}

/**
 * Remove acentos e caixa para a busca funcionar como o aluno espera.
 *
 * Exemplo: "Für" e "fur" precisam encontrar a mesma peça.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizePieceSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra o catálogo por busca, gênero, nível, tom e coleção.
 *
 * Todos os filtros são opcionais e se combinam: passar gênero e nível devolve
 * só as peças que atendem aos dois. Quando `collection` está presente, o
 * resultado sai ordenado por `trailOrder` crescente; entradas sem `trailOrder`
 * vão para o fim, mantendo entre si a ordem original do catálogo.
 *
 * @param {{ query?: string, genre?: string, level?: string, key?: string, collection?: string }} [filters]
 * @returns {typeof PIECE_CATALOG}
 */
export function filterPieces(filters = {}) {
  const query = normalizePieceSearch(filters.query);
  const genre = String(filters.genre ?? "").trim();
  const level = String(filters.level ?? "").trim();
  const key = String(filters.key ?? "").trim();
  const collection = String(filters.collection ?? "").trim();

  const matches = PIECE_CATALOG.filter((piece) => {
    if (genre && piece.genre !== genre) return false;
    if (level && piece.level !== level) return false;
    if (key && piece.key !== key) return false;
    if (collection && piece.collection !== collection) return false;

    if (!query) return true;

    const haystack = normalizePieceSearch(
      `${piece.title} ${piece.composer}`,
    );

    return haystack.includes(query);
  });

  if (!collection) return matches;

  return [...matches].sort(compareTrailOrder);
}

/**
 * Ordena por `trailOrder` crescente. Entradas sem `trailOrder` finito vão
 * para o fim; o `sort` do JS é estável, então essas entradas mantêm entre si
 * a ordem em que aparecem no catálogo.
 *
 * @param {(typeof PIECE_CATALOG)[number]} a
 * @param {(typeof PIECE_CATALOG)[number]} b
 * @returns {number}
 */
function compareTrailOrder(a, b) {
  const aOrder = Number.isFinite(a.trailOrder) ? a.trailOrder : Infinity;
  const bOrder = Number.isFinite(b.trailOrder) ? b.trailOrder : Infinity;
  return aOrder - bOrder;
}

/**
 * Transforma uma peça do catálogo em uma peça pessoal do repertório.
 *
 * O `catalogId` guarda a origem. Os outros campos viram um snapshot: se o
 * catálogo mudar depois, a peça já salva continua igual.
 *
 * @param {(typeof PIECE_CATALOG)[number]} catalogPiece
 * @returns {import("../domain.js").Piece|null}
 */
export function createPieceFromCatalog(catalogPiece) {
  if (!catalogPiece) return null;

  return createPiece({
    ...catalogPiece,
    // O id do catálogo não é o id da peça pessoal: o repertório ganha um novo.
    id: undefined,
    catalogId: catalogPiece.id,
    stage: "aprendendo",
  });
}
