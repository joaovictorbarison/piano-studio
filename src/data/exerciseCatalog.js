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
  { id: "progressoes", label: "Progressões" },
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
    patternId: "tec-escala-menor",
  },
  {
    id: "tec-arpejo",
    name: "Arpejo de tríade",
    category: "tecnica",
    minutes: 6,
    guidance: "Tônica, terça e quinta, subindo e descendo.",
    patternId: "tec-arpejo",
  },
  {
    id: "tec-acordes-quebrados",
    name: "Acordes quebrados",
    category: "tecnica",
    minutes: 6,
    guidance: "Mantenha a mão em arco e o polegar leve.",
    patternId: "tec-acordes-quebrados",
  },
  {
    id: "tec-hanon",
    name: "Hanon (domínio público)",
    category: "tecnica",
    minutes: 8,
    guidance: "Comece lento; aumente o BPM só quando estiver limpo.",
    patternId: "tec-hanon",
  },
  {
    id: "tec-czerny",
    name: "Czerny — estudo de agilidade",
    category: "tecnica",
    minutes: 8,
    guidance: "Trecho curto, repetido com atenção ao som.",
    patternId: "tec-czerny",
  },
  {
    id: "tec-cromatica",
    name: "Escala cromática",
    category: "tecnica",
    minutes: 5,
    guidance: "Dedilhado consistente e som igual em todos os dedos.",
    patternId: "tec-cromatica",
  },
  {
    id: "tec-saltos",
    name: "Saltos e mudança de posição",
    category: "tecnica",
    minutes: 5,
    guidance: "Olhe o destino antes de saltar; sem tensão.",
    patternId: "tec-saltos",
  },
  {
    id: "tec-dedilhado-triades",
    name: "Dedilhado de tríades",
    category: "tecnica",
    minutes: 6,
    guidance: "1-3-5 na direita, 5-3-1 na esquerda; evite o polegar nas teclas pretas.",
    patternId: "tec-dedilhado-triades",
  },
  {
    id: "tec-escala-dol-polegar",
    name: "Escala de dó com polegar",
    category: "tecnica",
    minutes: 8,
    guidance: "O polegar passa por baixo após o 3º dedo; suba e desça sem tensão.",
    patternId: "esc-c-maior",
  },
  {
    id: "tec-arpejo-setima",
    name: "Arpejo de sétima",
    category: "tecnica",
    minutes: 8,
    guidance: "Tônica, terça, quinta e sétima, subindo e descendo.",
    patternId: "tec-arpejo-setima",
  },
  {
    id: "tec-baixo-alberti",
    name: "Baixo de Alberti",
    category: "tecnica",
    minutes: 6,
    guidance: "Baixo, agudo, médio, agudo — em colcheias, com a mão em arco.",
    patternId: "tec-baixo-alberti",
  },
  {
    id: "tec-valsa-34",
    name: "Valsa (3/4)",
    category: "tecnica",
    minutes: 6,
    guidance: "Baixo no 1, acorde no 2 e no 3; sinta a acentuação da valsa.",
    patternId: "tec-valsa-34",
  },
  {
    id: "tec-voice-leading",
    name: "Voice leading",
    category: "tecnica",
    minutes: 8,
    guidance: "Mova o mínimo entre dois acordes; use inversões para economizar.",
    patternId: "tec-voice-leading",
  },
  {
    id: "tec-shell-voicing",
    name: "Shell voicing",
    category: "tecnica",
    minutes: 6,
    guidance: "Root + 3ª + 7ª; omita a 5ª e ouça o som \"aberto\".",
    patternId: "tec-shell-voicing",
  },
  {
    id: "tec-rootless-voicing",
    name: "Rootless voicing",
    category: "tecnica",
    minutes: 6,
    guidance: "3ª + 7ª + 9ª; sem a fundamental, como um baixista cobre a raiz.",
    patternId: "tec-rootless-voicing",
  },
  {
    id: "tec-acorde-quebrado-pedal",
    name: "Acorde quebrado com pedal",
    category: "tecnica",
    minutes: 6,
    guidance: "Use o pedal de sustain para ligar as notas sem buracos.",
    patternId: "tec-acorde-quebrado-pedal",
  },
  {
    id: "tec-passing-chord",
    name: "Passing chord",
    category: "tecnica",
    minutes: 6,
    guidance: "Um acorde cromático entre dois acordes da tonalidade.",
    patternId: "tec-passing-chord",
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
    patternId: "lei-ritmo",
  },
  {
    id: "lei-claves",
    name: "Leitura nas duas claves",
    category: "leitura",
    minutes: 6,
    guidance: "Alterne mão direita e esquerda na mesma frase.",
    patternId: "lei-claves",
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
  {
    id: "teo-reconhecer-qualidades",
    name: "Reconhecer qualidades",
    category: "teoria",
    minutes: 5,
    guidance: "Ouça e identifique maior, menor, diminuto e aumentado.",
  },
  {
    id: "teo-reconhecer-inversoes",
    name: "Reconhecer inversões",
    category: "teoria",
    minutes: 5,
    guidance: "Ouça e identifique a posição do baixo.",
  },
  {
    id: "teo-montar-progressao",
    name: "Montar progressão",
    category: "teoria",
    minutes: 5,
    guidance: "Dados os numerais, monte os acordes no tom pedido.",
  },
  {
    id: "teo-substituir-acordes",
    name: "Substituir acordes",
    category: "teoria",
    minutes: 5,
    guidance: "Troque um acorde por um substituto válido.",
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
  {
    id: "cri-tocar-por-ouvido",
    name: "Tocar por ouvido",
    category: "criatividade",
    minutes: 8,
    guidance: "Melodia simples com a mão direita, sem partitura.",
  },
  // Progressões — as mesmas que a tela de Partituras toca, agora executáveis dentro de rotinas.
  {
    id: "prog-i-v-vi-iv",
    name: "I–V–vi–IV",
    category: "progressoes",
    minutes: 6,
    guidance: "Progressão pop clássica: I–V–vi–IV.",
    patternId: "prog-p-1-5-6-4",
  },
  {
    id: "prog-ii-v-i",
    name: "ii–V–I",
    category: "progressoes",
    minutes: 6,
    guidance: "Cadência de ouro do jazz: ii–V–I.",
    patternId: "prog-p-2-5-1",
  },
  {
    id: "prog-i-iv-v-i",
    name: "I–IV–V–I",
    category: "progressoes",
    minutes: 6,
    guidance: "Cadência perfeita: I–IV–V–I.",
    patternId: "prog-p-1-4-5-1",
  },
  {
    id: "prog-i-vi-iv-v",
    name: "I–vi–IV–V",
    category: "progressoes",
    minutes: 6,
    guidance: "Doo-wop: I–vi–IV–V.",
    patternId: "prog-p-1-6-4-5",
  },
  {
    id: "prog-i-vi-ii-v",
    name: "I–vi–ii–V",
    category: "progressoes",
    minutes: 6,
    guidance: "Cadeia jazz: I–vi–ii–V.",
    patternId: "prog-p-1-6-2-5",
  },
  {
    id: "prog-ii-v-i-vi",
    name: "ii–V–I–vi",
    category: "progressoes",
    minutes: 6,
    guidance: "Turnaround: ii–V–I–vi.",
    patternId: "prog-p-2-5-1-6",
  },
  {
    id: "prog-i-iv-v-iv",
    name: "I–IV–V–IV",
    category: "progressoes",
    minutes: 6,
    guidance: "I–IV–V–IV: plagal repetida.",
    patternId: "prog-p-1-4-5-4",
  },
  {
    id: "prog-i-iv",
    name: "I–IV",
    category: "progressoes",
    minutes: 6,
    guidance: "I–IV: simples e direta.",
    patternId: "prog-p-1-4",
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
