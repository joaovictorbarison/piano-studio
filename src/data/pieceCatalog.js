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
 *   patternId?: string,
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
    genre: "Brasil",
    level: "intermediario",
    key: "Fá maior",
    bpm: 130,
    timeSignature: "4/4",
    source: "link",
    externalUrl: "https://www.jobim.org/",
    externalLabel: "Instituto Antônio Carlos Jobim",
    license: "Uso pessoal (link); obra protegida (Jobim †1994; Vinicius †1980)",
    notation: "",
    description:
      "Bossa nova com harmonia rica. Trabalhe a mão esquerda em padrão de baixo e acorde.",
    collection: "brasil-de-raiz",
    trailOrder: 91,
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
  {
    id: "ciranda-cirandinha",
    title: "Ciranda Cirandinha",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Ciranda_cirandinha",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license: "Domínio público (tradicional)",
    notation: "",
    description:
      "Cantiga de roda tradicional brasileira, de melodia transmitida oralmente, sem autor conhecido. Arranjo próprio em Dó maior.",
    collection: "brasil-de-raiz",
    trailOrder: 1,
    patternId: "pat-brasil-ciranda",
  },
  {
    id: "atirei-o-pau-no-gato",
    title: "Atirei o pau no gato",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 104,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Atirei_o_pau_no_gato",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license: "Domínio público (tradicional)",
    notation: "",
    description:
      "Cantiga de roda tradicional brasileira, de melodia oral sem autor conhecido; as fontes divergem na frase central e seguimos a variante mais curta. Arranjo próprio em Dó maior.",
    collection: "brasil-de-raiz",
    trailOrder: 2,
    patternId: "pat-brasil-atirei-pau-no-gato",
  },
  {
    id: "hino-nacional",
    title: "Hino Nacional Brasileiro",
    composer: "Francisco Manuel da Silva",
    genre: "Brasil",
    level: "iniciante",
    key: "Fá maior",
    bpm: 88,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/francisco-manuel-da-silva-hino-nacional-0/",
    externalLabel: "Musica Brasilis — edição CC BY-SA 4.0 (Instituto Musica Brasilis)",
    license:
      "Domínio público — Brasil (vida+70) — Silva †1865, Duque-Estrada †1927, arr. Nepomuceno †1920 — melodia embutida, letra não embutida",
    notation: "",
    description:
      "Música de Francisco Manuel da Silva (†1865); a letra de Duque-Estrada (†1927) não entra no app. Arranjo vocal oficial de Alberto Nepomuceno (†1920), melodia em Fá maior. Fanfarra embutida só no bloco A; ritmo simplificado; revisar com o dono (Fase 2).",
    collection: "brasil-de-raiz",
    trailOrder: 3,
    patternId: "pat-brasil-hino-nacional",
  },
  {
    id: "lua-branca",
    title: "Lua Branca",
    composer: "Chiquinha Gonzaga",
    genre: "Brasil",
    level: "iniciante",
    key: "Ré menor",
    bpm: 76,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-lua-branca/",
    externalLabel: "Musica Brasilis — Lua Branca (edição CC BY-SA 4.0)",
    license:
      "Domínio público — Brasil (vida+70) — Gonzaga †1935 — melodia medida nota a nota; letra não embutida; harmonização de J. Octaviano não utilizada",
    notation: "",
    description:
      "Modinha da burleta Forrobodó (1912), de Chiquinha Gonzaga; a letra não entra no app. Melodia medida nota a nota e conferida nas duas edições; cifra própria; forma de passe único.",
    collection: "brasil-de-raiz",
    trailOrder: 4,
    patternId: "pat-brasil-lua-branca",
  },
  {
    id: "o-abre-alas",
    title: "Ó Abre Alas",
    composer: "Chiquinha Gonzaga",
    genre: "Brasil",
    level: "iniciante",
    key: "Fá menor",
    bpm: 108,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-o-abre-alas/",
    externalLabel: "Musica Brasilis — Ó Abre Alas (edição CC BY-SA 4.0)",
    license:
      "Domínio público — Brasil (vida+70) — Gonzaga †1935 — melodia medida nota a nota; letra não embutida",
    notation: "",
    description:
      "Marcha carnavalesca (1899), de Chiquinha Gonzaga; a letra não entra no app. Melodia medida nota a nota; cifra própria (Fm–C7–B♭m/D♭); passe único — casas 1 e 2 e a repetição ficam fora da partitura.",
    collection: "brasil-de-raiz",
    trailOrder: 5,
    patternId: "pat-brasil-o-abre-alas",
  },
  {
    id: "brejeiro",
    title: "Brejeiro",
    composer: "Ernesto Nazareth",
    genre: "Brasil",
    level: "basico",
    key: "Lá maior",
    bpm: 108,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto)",
    externalLabel: "IMSLP — Brejeiro (1ª ed. Fontes & Cia., 1893, PD)",
    license:
      "Domínio público — Brasil (vida+70) — Nazareth †1934 — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Tango brasileiro (1893), de Ernesto Nazareth. Tema medido da 1ª edição (IMSLP); passe único; cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 6,
    patternId: "pat-brasil-brejeiro",
  },
  {
    id: "tico-tico-no-fuba",
    title: "Tico-Tico no Fubá",
    composer: "Zequinha de Abreu",
    genre: "Brasil",
    level: "intermediario",
    key: "Fá maior",
    bpm: 120,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://imslp.org/wiki/Tico-Tico_no_fub%C3%A1_(Abreu,_Zequinha)",
    externalLabel: "IMSLP — Tico-Tico no Fubá (scan PD)",
    license:
      "Domínio público — Brasil (vida+70) — Zequinha de Abreu †1935 — tema embutido; letra de Eurico Barreiros não embutida; cifra própria",
    notation: "",
    description:
      "Choro (1917), de Zequinha de Abreu. Tema A–B medido da edição PD (IMSLP); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 7,
    patternId: "pat-brasil-tico-tico-no-fuba",
  },
  {
    id: "jura",
    title: "Jura",
    composer: "Sinhô",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 96,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/sinho-jura",
    externalLabel: "Musica Brasilis — Jura (voz+piano, CC BY-SA 4.0)",
    license:
      "Domínio público — Brasil (vida+70) — Sinhô †1930 — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Samba primordial (1928), de Sinhô. Melodia transcrita da edição Musica Brasilis; cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 8,
    patternId: "pat-brasil-jura",
  },
  {
    id: "com-que-roupa",
    title: "Com que roupa?",
    composer: "Noel Rosa",
    genre: "Brasil",
    level: "iniciante",
    key: "Fá maior",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-com-que-roupa/",
    externalLabel: "Musica Brasilis — Com que roupa? (voz+piano)",
    license:
      "Domínio público — Brasil (vida+70) — Noel Rosa †1937 — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Samba (c. 1930), de Noel Rosa. Tom Fá maior da edição IMSLP; cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 9,
    patternId: "pat-brasil-com-que-roupa",
  },
  {
    id: "peixe-vivo",
    title: "Peixe Vivo",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 96,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Peixe_vivo",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 10,
    patternId: "pat-brasil-peixe-vivo",
  },
  {
    id: "o-cravo-e-a-rosa",
    title: "O Cravo e a Rosa",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/O_cravo_e_a_rosa",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 11,
    patternId: "pat-brasil-o-cravo-e-a-rosa",
  },
  {
    id: "se-esta-rua-fosse-minha",
    title: "Se Esta Rua Fosse Minha",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 92,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Se_esta_rua_fosse_minha",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 12,
    patternId: "pat-brasil-se-esta-rua-fosse-minha",
  },
  {
    id: "terezinha-de-jesus",
    title: "Terezinha de Jesus",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 96,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Terezinha_de_jesus",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 13,
    patternId: "pat-brasil-terezinha-de-jesus",
  },
  {
    id: "a-canoa-virou",
    title: "A Canoa Virou",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 92,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/A_canoa_virou",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 14,
    patternId: "pat-brasil-a-canoa-virou",
  },
  {
    id: "fui-no-tororo",
    title: "Fui no Tororó",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 104,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Fui_no_tororo",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 15,
    patternId: "pat-brasil-fui-no-tororo",
  },
  {
    id: "sapo-cururu",
    title: "Sapo Cururu",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 88,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Sapo_cururu",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 16,
    patternId: "pat-brasil-sapo-cururu",
  },
  {
    id: "cai-cai-balao",
    title: "Cai, Cai, Balão",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Cai_cai_balao",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 17,
    patternId: "pat-brasil-cai-cai-balao",
  },
  {
    id: "marcha-soldado",
    title: "Marcha Soldado",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 112,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/Marcha_soldado",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Marcha infantil tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 18,
    patternId: "pat-brasil-marcha-soldado",
  },
  {
    id: "a-barata-diz-que-tem",
    title: "A Barata Diz Que Tem",
    composer: "Tradicional",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 108,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://pt.wikisource.org/wiki/A_barata_diz_que_tem",
    externalLabel: "Wikisource — só a letra; melodia de tradição oral",
    license:
      "Domínio público (tradicional) — melodia embutida; cifra própria; letra não embutida",
    notation: "",
    description:
      "Cantiga de roda tradicional (Dó maior, arranjo próprio). Ritmo aproximado (tradição oral); cifra própria; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 19,
    patternId: "pat-brasil-a-barata-diz-que-tem",
  },
  {
    id: "odeon",
    title: "Odeon",
    composer: "Ernesto Nazareth",
    genre: "Brasil",
    level: "intermediario",
    key: "Ré maior",
    bpm: 96,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://imslp.org/wiki/Odeon_(Nazareth,_Ernesto)",
    externalLabel: "IMSLP — Odeon (tango brasileiro, 1910, PD)",
    license:
      "Domínio público — Brasil (vida+70) — Nazareth †1934 — ficha de escuta (sem partitura embutida nesta rodada)",
    notation: "",
    description:
      "Tango brasileiro (1910), de Ernesto Nazareth. Ficha de escuta: ouça a levada e a modulação antes de estudar a partitura completa na fonte.",
    collection: "brasil-de-raiz",
    trailOrder: 81,
  },
  {
    id: "corta-jaca",
    title: "Corta-Jaca (Gaúcho)",
    composer: "Chiquinha Gonzaga",
    genre: "Brasil",
    level: "intermediario",
    key: "Ré menor",
    bpm: 96,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-corta-jaca",
    externalLabel:
      "Musica Brasilis / Acervo Chiquinha Gonzaga — Corta-Jaca (PD)",
    license:
      "Domínio público — Brasil (vida+70) — Gonzaga †1935 — ficha de escuta (sem partitura embutida nesta rodada)",
    notation: "",
    description:
      "Tango/maxixe (1895, publ. 1896), de Chiquinha Gonzaga. Também conhecido como Gaúcho; ficha de escuta, sem partitura embutida nesta rodada.",
    collection: "brasil-de-raiz",
    trailOrder: 82,
  },
  {
    id: "fita-amarela",
    title: "Fita amarela",
    composer: "Noel Rosa",
    genre: "Brasil",
    level: "iniciante",
    key: "Lá menor",
    bpm: 96,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-fita-amarela/",
    externalLabel: "Musica Brasilis — Fita amarela (voz, CC BY-SA 4.0)",
    license:
      "Domínio público — Brasil (vida+70) — Noel Rosa †1937 — ficha de escuta (sem partitura embutida nesta rodada)",
    notation: "",
    description:
      "Samba (c. 1933), de Noel Rosa. Ficha de escuta; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 83,
  },
  {
    id: "palpite-infeliz",
    title: "Palpite infeliz",
    composer: "Noel Rosa",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-palpite-infeliz/",
    externalLabel: "Musica Brasilis — Palpite infeliz (voz, CC BY-SA 4.0)",
    license:
      "Domínio público — Brasil (vida+70) — Noel Rosa †1937 — ficha de escuta (sem partitura embutida nesta rodada)",
    notation: "",
    description:
      "Samba (1935), de Noel Rosa. Ficha de escuta; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 84,
  },
  {
    id: "ultimo-desejo",
    title: "Último desejo",
    composer: "Noel Rosa",
    genre: "Brasil",
    level: "iniciante",
    key: "Lá menor",
    bpm: 92,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/noel-rosa-ultimo-desejo/",
    externalLabel: "Musica Brasilis — Último desejo (voz, CC BY-SA 4.0)",
    license:
      "Domínio público — Brasil (vida+70) — Noel Rosa †1937 (autoria sem Vadico, verificada) — ficha de escuta (sem partitura embutida nesta rodada)",
    notation: "",
    description:
      "Samba (1937), de Noel Rosa. Ficha de escuta; letra não embutida.",
    collection: "brasil-de-raiz",
    trailOrder: 85,
  },
  {
    id: "carinhoso",
    title: "Carinhoso",
    composer: "Pixinguinha / João de Barro",
    genre: "Brasil",
    level: "intermediario",
    key: "Dó maior",
    bpm: 120,
    timeSignature: "2/4",
    source: "link",
    externalUrl: "https://musicabrasilis.org.br/pt-br/partituras/pixinguinha-carinhoso/",
    externalLabel: "Musica Brasilis — Carinhoso",
    license:
      "Uso pessoal (link); obra protegida no Brasil até 2037/2044 (João de Barro †1966; Pixinguinha †1973)",
    notation: "",
    description:
      "Para ouvir: o choro de Pixinguinha com letra de João de Barro, um dos maiores clássicos do choro carioca.",
    collection: "brasil-de-raiz",
    trailOrder: 92,
  },
  {
    id: "choros-no-1",
    title: "Chôros nº 1",
    composer: "Heitor Villa-Lobos",
    genre: "Brasil",
    level: "intermediario",
    key: "Dó maior",
    bpm: 132,
    timeSignature: "2/4",
    source: "link",
    externalUrl:
      "https://imslp.org/wiki/Chôros_No.1,_W161_(Villa-Lobos,_Heitor)",
    externalLabel: "IMSLP — Chôros nº 1",
    license:
      "Uso pessoal (link); obra protegida no Brasil até 2030 (Villa-Lobos †1959)",
    notation: "",
    description:
      "Para ouvir: o primeiro dos Chôros de Villa-Lobos, para violão solo — obra protegida no Brasil até 2030.",
    collection: "brasil-de-raiz",
    trailOrder: 93,
  },
  {
    id: "marina",
    title: "Marina",
    composer: "Dorival Caymmi",
    genre: "Brasil",
    level: "iniciante",
    key: "Dó maior",
    bpm: 96,
    timeSignature: "2/4",
    source: "link",
    externalUrl:
      "https://musicabrasilis.org.br/pt-br/partituras/dorival-caymmi-marina/",
    externalLabel: "Musica Brasilis — Marina (autorização do Instituto Antonio Carlos Jobim)",
    license:
      "Uso pessoal (link); obra protegida (Caymmi †2008); nunca notação embutida",
    notation: "",
    description:
      "Para ouvir: o samba-canção de Caymmi de 1947 sobre a baiana Marina, um clássico da música brasileira.",
    collection: "brasil-de-raiz",
    trailOrder: 94,
  },
  {
    id: "preludio-em-do-bwv-846",
    title: "Prelúdio em Dó maior, BWV 846",
    composer: "Johann Sebastian Bach",
    genre: "Clássico",
    level: "intermediario",
    key: "Dó maior",
    bpm: 80,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5",
    externalLabel: "Mutopia Project — Prelúdio I do Cravo Bem Temperado, BWV 846 (PDF e MIDI)",
    license: "Domínio público — Bach (†1750); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Prelúdio do primeiro livro do Cravo Bem Temperado: arpejos contínuos em Dó maior. Estude em trechos curtos antes de juntar as mãos.",
  },
  {
    id: "traumerei",
    title: "Träumerei (Cenas Infantis, Op.15 nº7)",
    composer: "Robert Schumann",
    genre: "Clássico",
    level: "iniciante",
    key: "Fá maior",
    bpm: 66,
    timeSignature: "4/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504",
    externalLabel: "Mutopia Project — Träumerei, Op.15 nº7 (PDF e MIDI)",
    license: "Domínio público — Schumann (†1856); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Miniatura lírica em Fá maior: uma melodia que volta de forma diferente a cada frase. Trabalhe o canto da mão direita.",
  },
  {
    id: "gymnopedie-no-1",
    title: "Gymnopédie nº 1",
    composer: "Erik Satie",
    genre: "Clássico",
    level: "iniciante",
    key: "Ré maior",
    bpm: 60,
    timeSignature: "3/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37",
    externalLabel: "Mutopia Project — Gymnopédie nº 1 (PDF e MIDI)",
    license: "Domínio público — Satie (†1925); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Dança lenta em Ré maior, com acordes espaçados e pedal. Ótima para praticar dinâmica e escuta.",
  },
  {
    id: "cotovia-as-estacoes",
    title: "Canção da Cotovia (As Estações, Op.37a nº3)",
    composer: "Pyotr Ilyich Tchaikovsky",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol menor",
    bpm: 108,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://imslp.org/wiki/The_Seasons,_Op.37a_(Tchaikovsky,_Pyotr)",
    externalLabel: "IMSLP — As Estações, Op.37a (partituras em domínio público)",
    license: "Domínio público — Tchaikovsky (†1893); edições antigas em domínio público na IMSLP",
    notation: "",
    description:
      "Peça de março do ciclo As Estações, em Sol menor e 2/4. Curta e com melodia bem cantável.",
  },
  {
    id: "cancao-francesa-antiga",
    title: "Canção Francesa Antiga, Op.39 nº16",
    composer: "Pyotr Ilyich Tchaikovsky",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol menor",
    bpm: 100,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080",
    externalLabel: "Mutopia Project — Old French Song, Op.39 nº16 (PDF e MIDI)",
    license: "Domínio público — Tchaikovsky (†1893); diagramação Mutopia em domínio público",
    notation: "",
    description:
      "Do Álbum para Crianças, Op.39: melodia simples em Sol menor com ritmos pontuados.",
  },
  {
    id: "marcha-dos-soldados-op68",
    title: "Marcha dos Soldados, Op.68 nº2",
    composer: "Robert Schumann",
    genre: "Clássico",
    level: "iniciante",
    key: "Sol maior",
    bpm: 112,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)",
    externalLabel: "IMSLP — Álbum para a Juventude, Op.68 (partituras em domínio público)",
    license: "Domínio público — Schumann (†1856); edições antigas em domínio público na IMSLP",
    notation: "",
    description:
      "Peça curta do Álbum para a Juventude: pulso de marcha em Sol maior, ideal para firmar o compasso em 2/4.",
  },
  {
    id: "rondo-alla-turca",
    title: "Rondó alla turca (Sonata nº 11, K.331)",
    composer: "Wolfgang Amadeus Mozart",
    genre: "Clássico",
    level: "intermediario",
    key: "Lá menor",
    bpm: 120,
    timeSignature: "2/4",
    source: "public-domain",
    externalUrl: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108",
    externalLabel: "Mutopia Project — Rondó alla turca, KV 331 (PDF e MIDI)",
    license: "Domínio público — Mozart (†1791); edição Mutopia/IMSLP em domínio público",
    notation: "",
    description:
      "Terceiro movimento da Sonata nº 11 em Lá maior: marcha turca em Lá menor e 2/4, com passagens rápidas. Estude em trechos curtos e aumente o BPM aos poucos.",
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
