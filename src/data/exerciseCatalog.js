/**
 * Catálogo de exercícios (Camada 1 de `docs/IDEIAS-FUTURO.md`).
 *
 * Por que uma lista pronta?
 * Porque quem está começando não sabe montar uma rotina, e digitar tudo do
 * zero dá trabalho. Aqui ficam exercícios gerais, sem depender de uma música
 * específica. O aluno escolhe, ajusta os minutos e pode continuar digitando
 * um exercício livre.
 *
 * Regra importante: este arquivo é **somente leitura**. O que o aluno salva
 * é uma cópia (snapshot) dentro da rotina — assim mudar o catálogo no futuro
 * não altera rotinas antigas nem o histórico.
 */

/** Categorias na ordem em que aparecem na tela. */
export const EXERCISE_CATEGORIES = [
  { id: "aquecimento", label: "Aquecimento" },
  { id: "tecnica", label: "Técnica" },
  { id: "leitura", label: "Leitura" },
  { id: "repertorio", label: "Repertório" },
  { id: "teoria", label: "Teoria" },
  { id: "criatividade", label: "Criatividade" },
];

/**
 * @typedef {Object} CatalogExercise
 * @property {string} id          Identificador estável (nunca muda).
 * @property {string} name        Nome curto exibido na lista.
 * @property {string} category    Uma das categorias acima.
 * @property {number} minutes     Duração sugerida em minutos.
 * @property {string} guidance    Uma linha de orientação prática.
 * @property {string} [patternId] Padrão do motor de partitura (opcional).
 */

/** @type {CatalogExercise[]} */
export const EXERCISE_CATALOG = [
  // Aquecimento
  {
    id: "aq-alongamento",
    name: "Alongamento e soltura das mãos",
    category: "aquecimento",
    minutes: 3,
    guidance: "Sem pressa e sem força; solte punhos e dedos.",
  },
  {
    id: "aq-notas-longas",
    name: "Notas longas com som limpo",
    category: "aquecimento",
    minutes: 5,
    guidance: "Uma nota por vez, ouvindo o ataque e o fim do som.",
  },
  {
    id: "aq-independencia",
    name: "Independência dos dedos",
    category: "aquecimento",
    minutes: 5,
    guidance: "Mãos separadas, movimento pequeno e relaxado.",
  },
  {
    id: "aq-postura",
    name: "Postura e relaxamento dos ombros",
    category: "aquecimento",
    minutes: 2,
    guidance: "Costas apoiadas, ombros baixos, respiração tranquila.",
  },

  // Técnica
  {
    id: "tec-escala-maior",
    name: "Escala maior (2 oitavas)",
    category: "tecnica",
    minutes: 8,
    guidance: "Escolha a tonalidade do dia e mantenha o tempo estável.",
    patternId: "esc-c-maior",
  },
  {
    id: "tec-escala-menor",
    name: "Escala menor (natural e harmônica)",
    category: "tecnica",
    minutes: 8,
    guidance: "Compare as duas formas e ouça a diferença do 7º grau.",
  },
  {
    id: "tec-arpejo",
    name: "Arpejo de tríade",
    category: "tecnica",
    minutes: 6,
    guidance: "Tônica, terça e quinta, subindo e descendo.",
  },
  {
    id: "tec-acordes-quebrados",
    name: "Acordes quebrados",
    category: "tecnica",
    minutes: 6,
    guidance: "Mantenha a mão em arco e o polegar leve.",
  },
  {
    id: "tec-hanon",
    name: "Hanon (domínio público)",
    category: "tecnica",
    minutes: 8,
    guidance: "Comece lento; aumente o BPM só quando estiver limpo.",
  },
  {
    id: "tec-czerny",
    name: "Czerny — estudo de agilidade",
    category: "tecnica",
    minutes: 8,
    guidance: "Trecho curto, repetido com atenção ao som.",
  },
  {
    id: "tec-cromatica",
    name: "Escala cromática",
    category: "tecnica",
    minutes: 5,
    guidance: "Dedilhado consistente e som igual em todos os dedos.",
  },
  {
    id: "tec-saltos",
    name: "Saltos e mudança de posição",
    category: "tecnica",
    minutes: 5,
    guidance: "Olhe o destino antes de saltar; sem tensão.",
  },

  // Leitura
  {
    id: "lei-primeira-vista",
    name: "Leitura à primeira vista",
    category: "leitura",
    minutes: 8,
    guidance: "Peça nova, andamento lento, sem parar para corrigir.",
  },
  {
    id: "lei-ritmo",
    name: "Solfejo rítmico",
    category: "leitura",
    minutes: 5,
    guidance: "Bata o pulso e conte em voz alta.",
  },
  {
    id: "lei-claves",
    name: "Leitura nas duas claves",
    category: "leitura",
    minutes: 6,
    guidance: "Alterne mão direita e esquerda na mesma frase.",
  },

  // Repertório
  {
    id: "rep-trecho",
    name: "Trecho da música em estudo",
    category: "repertorio",
    minutes: 10,
    guidance: "Pegue o trecho mais difícil e reduza a velocidade.",
  },
  {
    id: "rep-maos-separadas",
    name: "Mãos separadas",
    category: "repertorio",
    minutes: 10,
    guidance: "Só junte as mãos quando cada uma estiver segura.",
  },
  {
    id: "rep-lento",
    name: "Trecho lento com metrônomo",
    category: "repertorio",
    minutes: 8,
    guidance: "Tempo em que você não erra. Suba o BPM aos poucos.",
  },
  {
    id: "rep-polimento",
    name: "Polimento e dinâmica",
    category: "repertorio",
    minutes: 10,
    guidance: "Trabalhe frase, intensidade e pedal.",
  },
  {
    id: "rep-memorizacao",
    name: "Memorização do trecho",
    category: "repertorio",
    minutes: 8,
    guidance: "Toque de memória em blocos curtos, sem olhar a partitura.",
  },

  // Teoria
  {
    id: "teo-ciclo",
    name: "Ciclo das quintas",
    category: "teoria",
    minutes: 5,
    guidance: "Recite as tonalidades e suas armaduras.",
  },
  {
    id: "teo-campo-harmonico",
    name: "Campo harmônico",
    category: "teoria",
    minutes: 5,
    guidance: "Monte os graus e toque as tríades no teclado.",
  },
  {
    id: "teo-intervalos",
    name: "Intervalos",
    category: "teoria",
    minutes: 5,
    guidance: "Ouça e identifique terças, quintas e sétimas.",
  },
  {
    id: "teo-tonalidade",
    name: "Tonalidade e armadura de clave",
    category: "teoria",
    minutes: 5,
    guidance: "Relacione a tonalidade com seus sustenidos ou bemóis.",
  },

  // Criatividade
  {
    id: "cri-improviso",
    name: "Improviso sobre uma base",
    category: "criatividade",
    minutes: 8,
    guidance: "Escolha uma escala e explore frases curtas.",
  },
  {
    id: "cri-composicao",
    name: "Composição curta",
    category: "criatividade",
    minutes: 10,
    guidance: "Quatro compassos já bastam para começar.",
  },
  {
    id: "cri-transposicao",
    name: "Transposição de um trecho",
    category: "criatividade",
    minutes: 8,
    guidance: "Leve a mesma frase para outra tonalidade.",
  },
];

/** Índice por id, para busca rápida. */
const BY_ID = new Map(EXERCISE_CATALOG.map((exercise) => [exercise.id, exercise]));

/**
 * Busca um exercício do catálogo pelo id.
 *
 * @param {string|null|undefined} id
 * @returns {CatalogExercise|null}
 */
export function getCatalogExercise(id) {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

/**
 * Remove acentos e coloca em minúsculas, para a busca funcionar com
 * "tecnica" e "Técnica" ao mesmo tempo.
 *
 * @param {string} value
 * @returns {string}
 */
export function normalizeSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra o catálogo por texto e por categoria.
 *
 * @param {{ query?: string, category?: string|null }} [options]
 * @returns {CatalogExercise[]}
 */
export function searchCatalog({ query = "", category = null } = {}) {
  const term = normalizeSearch(query);

  return EXERCISE_CATALOG.filter((exercise) => {
    if (category && exercise.category !== category) return false;
    if (!term) return true;

    const haystack = normalizeSearch(`${exercise.name} ${exercise.guidance}`);
    return haystack.includes(term);
  });
}
