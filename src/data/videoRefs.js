/**
 * Referências de vídeos curtos (F5-04).
 *
 * Os vídeos são sempre links externos — o app não empuxa nem guarda o
 * arquivo nesta fase. Cada entrada guarda o título, a URL, a fonte (YouTube)
 * e o crédito do canal, para que o aluno possa conferir a origem do
 * material.
 *
 * A lista é curada por `patternId` (na PartituraScreen), por `catalogId`
 * (na tela de detalhe do repertório) e por `levadaId` (na prática da levada).
 * Entradas sem sugestão não mostram nada — "quando existir".
 */

const CIRANDA_VIDEOS = [
  {
    id: "v-ciranga1",
    title: "Ciranda Cirandinha - Galinha Pintadinha | Tutorial de Piano",
    url: "https://www.youtube.com/watch?v=y_756aKtNcU",
    credit: "Pianocor",
    source: "YouTube",
  },
  {
    id: "v-ciranga2",
    title: "Ciranga, Cirandinha - Piano Tutorial Fácil",
    url: "https://www.youtube.com/watch?v=5PlCr0lrZKA",
    credit: "Teclaverso",
    source: "YouTube",
  },
];

const ATIREI_VIDEOS = [
  {
    id: "v-atirei1",
    title: "ATIREI O PAU NO GATO - Música Infantil - OFICIAL",
    url: "https://www.youtube.com/watch?v=O5yFgC_d53M",
    credit: "Pintadinhos",
    source: "YouTube",
  },
  {
    id: "v-atirei2",
    title: "Atirei O Pau No Gato - YouTube",
    url: "https://www.youtube.com/watch?v=1S6TAoJurCA",
    credit: "Matheus Fellipe Oficial",
    source: "YouTube",
  },
];

const HINO_VIDEOS = [
  {
    id: "v-hino1",
    title: "Hino Nacional Brasileiro no Piano - Melhor versão já tocada",
    url: "https://www.youtube.com/watch?v=BrFFOdT18jc",
    credit: "Vinheteiro",
    source: "YouTube",
  },
  {
    id: "v-hino2",
    title: "Brazilian National Anthem - Piano Tutorial",
    url: "https://www.youtube.com/watch?v=urMie60s9G8",
    credit: "Sheet Music Boss",
    source: "YouTube",
  },
];

const LUA_VIDEOS = [
  {
    id: "v-lua1",
    title: "Chiquinha Gonzaga - Lua Branca (Tutorial Piano)",
    url: "https://www.youtube.com/watch?v=kCVb-DYbTlw",
    credit: "Julio Ricarte",
    source: "YouTube",
  },
  {
    id: "v-lua2",
    title: "Lua Branca Chiquinha Gonzaga Piano Tutorial RH",
    url: "https://www.youtube.com/watch?v=GiV_iwrdp9w",
    credit: "Jane",
    source: "YouTube",
  },
];

const ABREALAS_VIDEOS = [
  {
    id: "v-abre1",
    title: "Chiquinha Gonzaga - Ó abre alas (Maria Teresa Madeira, piano)",
    url: "https://www.youtube.com/watch?v=iHHFmNtQa1g",
    credit: "Instituto Piano Brasileiro - IPB",
    source: "YouTube",
  },
  {
    id: "v-abre2",
    title: "Chiquinha Gonzaga - Ô abre alas (arr. Tim Rescala)",
    url: "https://www.youtube.com/watch?v=s6iCLIH7Fao",
    credit: "Instituto Piano Brasileiro - IPB",
    source: "YouTube",
  },
];

const TRICADES_VIDEOS = [
  {
    id: "v-tri1",
    title: "Triads Made Easy: How to Play ANY Triad on the Piano",
    url: "https://www.youtube.com/watch?v=UxSc9QCF2jY",
    credit: "Peterson Piano Academy",
    source: "YouTube",
  },
  {
    id: "v-tri2",
    title: "5-Minute Guide: How to Play All Triads and Inversions on Piano",
    url: "https://www.youtube.com/watch?v=r7k2tkYY53E",
    credit: "South Shore Piano School",
    source: "YouTube",
  },
  {
    id: "v-tri3",
    title: "Piano Keyboard Lesson for Beginners - Triads (5 Ways to Practice)",
    url: "https://www.youtube.com/watch?v=h0lv7GPFKWs",
    credit: "Richardson Azevedo",
    source: "YouTube",
  },
  {
    id: "v-tri4",
    title: "Learn ALL THE TRIADS in 10 Minutes (Easy Piano Tutorial)",
    url: "https://www.youtube.com/watch?v=OfqEkswUw1U",
    credit: "Peterson Piano Academy",
    source: "YouTube",
  },
];

const ARPEGGIO_VIDEOS = [
  {
    id: "v-arpejo1",
    title: "3 dicas para tocar arpejos no piano",
    url: "https://www.youtube.com/watch?v=Zz8cDRHIoio",
    credit: "Felipe Scagliusi",
    source: "YouTube",
  },
  {
    id: "v-arpejo2",
    title: "7 Piano Arpeggios That Make ANY Song Sound BEAUTIFUL",
    url: "https://www.youtube.com/watch?v=8_Gf_5lujrI",
    credit: "Online Rock Piano Lessons",
    source: "YouTube",
  },
];

const MENOR_VIDEOS = [
  {
    id: "v-menor1",
    title: "PIANO TUTORIAL - Escala la menor armónica - a minor harmonic scale",
    url: "https://www.youtube.com/watch?v=_pemdn9opLY",
    credit: "Vasyl Mumzhu",
    source: "YouTube",
  },
  {
    id: "v-menor2",
    title:
      "Cómo tocar la ESCALA DE LA menor en Piano (1 y 2 Octavas Paso a Paso)",
    url: "https://www.youtube.com/watch?v=tTPXL8Nf2YM",
    credit: "Aprende Música con Julie",
    source: "YouTube",
  },
  {
    id: "v-menor3",
    title: "How to play the A natural minor scale on the piano",
    url: "https://www.youtube.com/watch?v=I-PYVqaEfn8",
    credit: "Alto Pianista",
    source: "YouTube",
  },
];

const CROMATICA_VIDEOS = [
  {
    id: "v-crom1",
    title: "LA ESCALA CROMATICA LA MEJOR ESCALA PARA SACAR CANCIONES",
    url: "https://www.youtube.com/watch?v=8aRRr0lkdBI",
    credit: "DAVEmusic",
    source: "YouTube",
  },
  {
    id: "v-crom2",
    title: "Quick Tip | Ejercicios Cromáticos (Tutorial Para Piano)",
    url: "https://www.youtube.com/watch?v=Kpr6AtkmMVU",
    credit: "PIANOADICCIÓN By Javi Neyra",
    source: "YouTube",
  },
];

const BOSSANOVA_VIDEOS = [
  {
    id: "v-bossa1",
    title: "How to Play Bossa Nova Piano for Beginners (EASY!)",
    url: "https://www.youtube.com/watch?v=1f5mBDtT_S0",
    credit: "MangoldProject",
    source: "YouTube",
  },
  {
    id: "v-bossa2",
    title: "How to play a bossa nova groove on piano",
    url: "https://www.youtube.com/watch?v=99vO-kmwFd4",
    credit: "Piano Fluency",
    source: "YouTube",
  },
];

const BLUES_VIDEOS = [
  {
    id: "v-blues1",
    title: "Old School Blues, Easy Piano Tutorial",
    url: "https://www.youtube.com/watch?v=6nZdHYnpk2I",
    credit: "Christian Fuchs",
    source: "YouTube",
  },
  {
    id: "v-blues2",
    title: "Learn Blues Piano In 7 Days (Beginner Piano Lesson)",
    url: "https://www.youtube.com/watch?v=RV-5--Xj6gM",
    credit: "Pianote",
    source: "YouTube",
  },
];

/** Sugestões por peça do repertório, keyada por `catalogId`. */
export const VIDEO_REFERENCES_BY_PIECE = {
  "ode-a-alegria": [
    {
      id: "vodej1",
      title: "How to play Ode to Joy on Piano ⏱️ Normal Speed 🎼 Intermediate",
      url: "https://www.youtube.com/watch?v=vPDCiQ12YSc",
      credit: "Very Easy Piano",
      source: "YouTube",
    },
    {
      id: "vodej4",
      title: "How to Play \"Ode to Joy\" on Piano | Piano Lesson",
      url: "https://www.youtube.com/watch?v=NDe9tdHeS1U",
      credit: "Hoffman Academy",
      source: "YouTube",
    },
  ],
  "yesterday": [
    {
      id: "vyest1",
      title: "How To Play “Yesterday” by The Beatles [Piano Tutorial + Chord Chart]",
      url: "https://www.youtube.com/watch?v=BrPPfLEKiF4",
      credit: "Piano with Nate",
      source: "YouTube",
    },
    {
      id: "vyest3",
      title: "Yesterday (Simple Songs) [Easy Piano Tutorial]",
      url: "https://www.youtube.com/watch?v=bGcG7ADZBRU",
      credit: "Rhapsody Piano Studio",
      source: "YouTube",
    },
  ],
  "fur-elise": [
    {
      id: "vfyel1",
      title: "How To Play FürElise (Easy Piano Tutorial)",
      url: "https://www.youtube.com/watch?v=XFFyZ84nuj0",
      credit: "Pianote",
      source: "YouTube",
    },
    {
      id: "vfyel3",
      title: "Beethoven - FürElise - Piano Tutorial with Sheet Music",
      url: "https://www.youtube.com/watch?v=3RY5p7rbpd0",
      credit: "HDpiano",
      source: "YouTube",
    },
  ],
  "greensleeves": [
    {
      id: "vgreens2",
      title: "Greensleeves - EASY Piano Tutorial by PlutaX",
      url: "https://www.youtube.com/watch?v=vBRNPkWw-eI",
      credit: "Peter PlutaX",
      source: "YouTube",
    },
    {
      id: "vgreens3",
      title: "Greensleeves - Easy piano tutorial (1)",
      url: "https://www.youtube.com/watch?v=ShVCxhHYB3I",
      credit: "Sheixir",
      source: "YouTube",
    },
  ],
  "minueto-em-sol": [
    {
      id: "vminueto1",
      title: "Learn to Play: Bach's Minuet in G Major (Beginner Piano Lesson)",
      url: "https://www.youtube.com/watch?v=yLs-VnleJ1U",
      credit: "MangoldProject",
      source: "YouTube",
    },
    {
      id: "vminueto2",
      title: "Bach - Minuet in G - EASY Piano Tutorial by PlutaX",
      url: "https://www.youtube.com/watch?v=o9sKRAgE4mo",
      credit: "Peter PlutaX",
      source: "YouTube",
    },
  ],
  "clair-de-lune": [
    {
      id: "vclair1",
      title: "Debussy - Clair de Lune | EASY Piano Tutorial",
      url: "https://www.youtube.com/watch?v=ogAP1fUqERk",
      credit: "PHianonize",
      source: "YouTube",
    },
    {
      id: "vclair2",
      title: "Debussy - Clair De Lune - Piano Tutorial with Sheet Music",
      url: "https://www.youtube.com/watch?v=Fa5QzuJrDMU",
      credit: "TutorialsByHugo",
      source: "YouTube",
    },
  ],
  "the-entertainer": [
    {
      id: "vtenter1",
      title: "How To Play \"The Entertainer\" by Scott Joplin🍦🎹 (Beginner Piano Tutorial)",
      url: "https://www.youtube.com/watch?v=dP8pwyYaa7g",
      credit: "Pianote",
      source: "YouTube",
    },
    {
      id: "vtenter2",
      title: "The Entertainer Piano Tutorial (EASY!)",
      url: "https://www.youtube.com/watch?v=Kd8OxwQBx0c",
      credit: "Piano By Aaron",
      source: "YouTube",
    },
  ],
  "imagine": [
    {
      id: "vimagine1",
      title: "Imagine - John Lennon | Step by Step Piano Tutorial",
      url: "https://www.youtube.com/watch?v=_BYCAEB_MGU",
      credit: "Pierre Piscitelli",
      source: "YouTube",
    },
    {
      id: "vimagine2",
      title: "John Lennon - Imagine - Accurate Piano Tutorial with Sheet Music",
      url: "https://www.youtube.com/watch?v=F8cdnfzAXcw",
      credit: "TutorialsByHugo",
      source: "YouTube",
    },
  ],
  "garota-de-ipanema": [
    {
      id: "vipanema1",
      title: "Garota de Ipanema - Tom Jobim | Piano Tutorial",
      url: "https://www.youtube.com/watch?v=EPwXnmNEznA",
      credit: "Master Teclas",
      source: "YouTube",
    },
    {
      id: "vipanema2",
      title: "The Girl from Ipanema - Piano Tutorial + Sheet Music",
      url: "https://www.youtube.com/watch?v=qTMoWu7bEao",
      credit: "Piano Mario",
      source: "YouTube",
    },
  ],
  "brilha-brilha": [
    {
      id: "vbrilha1",
      title: "⭐BRILHA BRILHA ESTRELINHA - PIANO TUTORIAL INICIANTE",
      url: "https://www.youtube.com/watch?v=VBQV0YefJM4",
      credit: "PIANOMIDKEYS",
      source: "YouTube",
    },
    {
      id: "vbrilha3",
      title: "Brilha, Brilha, Estrelinha (Cantiga Infantil) | Piano Tutorial + Partitura",
      url: "https://www.youtube.com/watch?v=slKY2NHmXRA",
      credit: "Alice Duarte Partituras",
      source: "YouTube",
    },
  ],
  "carinhoso": [
    {
      id: "vcarinhoso1",
      title: "Carinhoso · Pixinguinha/Braguinha | Piano Solo【Sheet Music】",
      url: "https://www.youtube.com/watch?v=9i4W5e8eVag",
      credit: "音楽音泉 Piano Film",
      source: "YouTube",
    },
    {
      id: "vcarinhoso2",
      title: "Most Gorgeous Melody from Brazil - Carinhoso - by Pixinguinha (Piano Arr. by Fernando Mota)",
      url: "https://www.youtube.com/watch?v=k1NseGsUfp0",
      credit: "Yalin Chi, pianist",
      source: "YouTube",
    },
  ],
  "choros-no-1": [
    {
      id: "vchoros1",
      title: "Choros No. 1 - Villa Lobos | Piano Tutorial | Synthesia | How to play",
      url: "https://www.youtube.com/watch?v=s5qcKMu-Fdo",
      credit: "Piano Archive",
      source: "YouTube",
    },
    {
      id: "vchoros2",
      title: "Heitor Villa-Lobos: Choros No. 1 [transcr. for piano by Odmar Amaral Gurgel] (Piano: Sonia Rubinsky)",
      url: "https://www.youtube.com/watch?v=sAR9P-cclNA",
      credit: "Rique Borges",
      source: "YouTube",
    },
  ],
  "marina": [
    {
      id: "vmarina1",
      title: "Marina - Rocco Granata | Piano Tutorial",
      url: "https://www.youtube.com/watch?v=iXBYInxjxqU",
      credit: "Stanislav Stanchev",
      source: "YouTube",
    },
    {
      id: "vmarina2",
      title: "MARINA - Superstar Piano Tutorial EASY (Piano Cover)",
      url: "https://www.youtube.com/watch?v=fKWskBpFPIA",
      credit: "MUSICHELPDUDE {MHD}",
      source: "YouTube",
    },
  ],
  "ciranda-cirandinha": CIRANDA_VIDEOS,
  "atirei-o-pau-no-gato": ATIREI_VIDEOS,
  "hino-nacional": HINO_VIDEOS,
  "lua-branca": LUA_VIDEOS,
  "o-abre-alas": ABREALAS_VIDEOS,
  "preludio-em-do-bwv-846": [
    {
      id: "vprel1",
      title: "The Well-Tempered Clavier, BWV 846: Prelude in C Major",
      url: "https://www.youtube.com/watch?v=AbIq5S9NCL8",
      credit: "Glenn Gould - Topic",
      source: "YouTube",
    },
    {
      id: "vprel2",
      title:
        "J. S. Bach: Prelude C Major, WTC 1, BWV 846 | Slow Piano Tutorial | Late Beginner",
      url: "https://www.youtube.com/watch?v=4Xt3DSjdFxs",
      credit: "Classical Piano Made Playable",
      source: "YouTube",
    },
  ],
  "traumerei": [
    {
      id: "vtraum1",
      title:
        'Schumann - Träumerei, "Kinderszenen" No. 7, Scenes from Childhood | Vladimir Horowitz',
      url: "https://www.youtube.com/watch?v=6z82w0l6kwE",
      credit: "Adagietto",
      source: "YouTube",
    },
    {
      id: "vtraum2",
      title: "Schumann - Träumerei, Op. 15, No. 7 - Piano Tutorial with Sheet Music",
      url: "https://www.youtube.com/watch?v=TRZ3pC_2Wx0",
      credit: "TutorialsByHugo",
      source: "YouTube",
    },
  ],
  "gymnopedie-no-1": [
    {
      id: "vgym1",
      title: "Satie - Gymnopédie No. 1 (Marnie Laird, Piano)",
      url: "https://www.youtube.com/watch?v=_8GWv6mx1XM",
      credit: "Brooklyn Duo",
      source: "YouTube",
    },
    {
      id: "vgym2",
      title:
        "How to Play Gymnopédie No. 1 by Erik Satie | Piano Tutorial + Sheet Music",
      url: "https://www.youtube.com/watch?v=tKAio0_-vzg",
      credit: "Hoffman Academy",
      source: "YouTube",
    },
  ],
  "cotovia-as-estacoes": [
    {
      id: "vcot1",
      title:
        '"March - Song of the Lark" from Tchaikovsky\'s "The Seasons" (Olga Scheps live)',
      url: "https://www.youtube.com/watch?v=-IR9RobQqRU",
      credit: "Olga Scheps",
      source: "YouTube",
    },
    {
      id: "vcot2",
      title: "Quiet Hope - Tchaikovsky March Song of the Lark(with Sheet Music)",
      url: "https://www.youtube.com/watch?v=hMXpoJmnmws",
      credit: "Sonoro Piano",
      source: "YouTube",
    },
  ],
  "cancao-francesa-antiga": [
    {
      id: "vcfran1",
      title: "Old French Song by Tchaikovsky, Op. 39 No. 16",
      url: "https://www.youtube.com/watch?v=-E0vWaQ_ayc",
      credit: "Beth Tomlin Piano",
      source: "YouTube",
    },
    {
      id: "vcfran2",
      title:
        "P. I. Tchaikovsky: „Old French Song“, Op. 39 No. 16 | Slow Piano Tutorial | Late Beginner",
      url: "https://www.youtube.com/watch?v=xNC9Twzplis",
      credit: "Classical Piano Made Playable",
      source: "YouTube",
    },
  ],
  "marcha-dos-soldados-op68": [
    {
      id: "vmarcha1",
      title:
        "Soldier's March, Op. 68, No. 2 (Album for the Young) by Schumann with Tutorial",
      url: "https://www.youtube.com/watch?v=FGkVdQvugwY",
      credit: "Tracy Xian",
      source: "YouTube",
    },
    {
      id: "vmarcha2",
      title:
        "Schumann “Soldier’s March” from Album für die Jugend, Op.68, No.2 Tutorial",
      url: "https://www.youtube.com/watch?v=U4PC2Li1QRc",
      credit: "Josh Wright",
      source: "YouTube",
    },
  ],
  "rondo-alla-turca": [
    {
      id: "vrondo1",
      title:
        'Lang Lang performs "Rondo alla turca" from Mozart\'s Piano Sonata No 11',
      url: "https://www.youtube.com/watch?v=0HhBr0t4VJ0",
      credit: "medici.tv",
      source: "YouTube",
    },
    {
      id: "vrondo2",
      title:
        'Mozart - Rondo Alla Turca "Turkish March" (Sonata No.11, 3) [Piano Tutorial]',
      url: "https://www.youtube.com/watch?v=K8dSKNB8vSo",
      credit: "Piano Music Bros.",
      source: "YouTube",
    },
  ],
  "brejeiro": [
    {
      id: "v-brejeiro1",
      title: "E. Nazareth - Brejeiro - Piano",
      url: "https://www.youtube.com/watch?v=k1C_fNNdFI8",
      credit: "Home Piano With Renza",
      source: "YouTube",
    },
    {
      id: "v-brejeiro2",
      title: "Ernesto Nazareth Brejeiro Piano Tutorial",
      url: "https://www.youtube.com/watch?v=BhMbVA2f4Ks",
      credit: "Jane",
      source: "YouTube",
    },
  ],
  "tico-tico-no-fuba": [
    {
      id: "v-tico1",
      title: "Brazilian Music - Tico Tico no fuba on piano",
      url: "https://www.youtube.com/watch?v=yMMycSccobc",
      credit: "Vinheteiro",
      source: "YouTube",
    },
    {
      id: "v-tico2",
      title: "\"Tico-Tico no fubá\" Zequinha Abreu - P. Barton, piano",
      url: "https://www.youtube.com/watch?v=KyEuFpJuwfc",
      credit: "Paul Barton",
      source: "YouTube",
    },
  ],
  "jura": [
    {
      id: "v-jura1",
      title: "Jura (Sinhô) - Claudia Castelo Branco #culturapresentenasredes2",
      url: "https://www.youtube.com/watch?v=UjLsw1aMHXc",
      credit: "Claudia Castelo Branco",
      source: "YouTube",
    },
  ],
  "com-que-roupa": [
    {
      id: "v-comque1",
      title: "Com que Roupa ? (Noel Rosa)",
      url: "https://www.youtube.com/watch?v=vEMWcr8OMXU",
      credit: "Encanto - Brasilianischer Chor Stuttgart",
      source: "YouTube",
    },
  ],
  "peixe-vivo": [
    {
      id: "v-peixe1",
      title: "Peixe vivo com piano e voz",
      url: "https://www.youtube.com/watch?v=RF7bjras328",
      credit: "Canal Nossa Música",
      source: "YouTube",
    },
    {
      id: "v-peixe2",
      title: "Peixe Vivo - Bob Zoom | Tutorial de Piano | Karaoke",
      url: "https://www.youtube.com/watch?v=edB2etnKBys",
      credit: "Pianocor",
      source: "YouTube",
    },
  ],
  "o-cravo-e-a-rosa": [
    {
      id: "v-cravo1",
      title: "O Cravo E a Rosa",
      url: "https://www.youtube.com/watch?v=VxEjalT6NPg",
      credit: "Bob Zoom - Topic",
      source: "YouTube",
    },
  ],
  "se-esta-rua-fosse-minha": [
    {
      id: "v-rua1",
      title: "Se Essa Rua Fosse Minha (Cantiga de Roda Infantil) - Bogdan Plech",
      url: "https://www.youtube.com/watch?v=KLNiIJRerUg",
      credit: "Bogdan Plech",
      source: "YouTube",
    },
  ],
  "terezinha-de-jesus": [
    {
      id: "v-terezinha1",
      title: "Terezinha de Jesus | As melhores músicas infantis | 25 minutos",
      url: "https://www.youtube.com/watch?v=d7RhGY6XU8Y",
      credit: "MundoDasCriancasTV",
      source: "YouTube",
    },
  ],
  "a-canoa-virou": [
    {
      id: "v-canoa1",
      title: "Palavra Cantada | A Canoa Virou",
      url: "https://www.youtube.com/watch?v=_vmxj-adiPo",
      credit: "Palavra Cantada Oficial",
      source: "YouTube",
    },
  ],
  "fui-no-tororo": [
    {
      id: "v-tororo1",
      title: "Fui no Tororó - 20 Minutos de Música Infantil - Canções Populares",
      url: "https://www.youtube.com/watch?v=rBbUvkIMMB0",
      credit: "MundoDasCriancasTV",
      source: "YouTube",
    },
  ],
  "sapo-cururu": [
    {
      id: "v-sapo1",
      title: "Sapo Cururu - Galinha Pintadinha 2 - OFICIAL",
      url: "https://www.youtube.com/watch?v=ZrxjmULA9Ug",
      credit: "Galinha Pintadinha",
      source: "YouTube",
    },
  ],
  "cai-cai-balao": [
    {
      id: "v-balao1",
      title: "Cai cai Balão - Musica Infantil por Bella Lisa Show",
      url: "https://www.youtube.com/watch?v=Qgy2Jv_9W-w",
      credit: "Bella e Lucca Show",
      source: "YouTube",
    },
  ],
  "marcha-soldado": [
    {
      id: "v-marcha1",
      title: "Final livro Piano e divertido I- Marcha Soldado",
      url: "https://www.youtube.com/watch?v=rfPHIzValVw",
      credit: "Silvana Cris Musicais",
      source: "YouTube",
    },
    {
      id: "v-marcha2",
      title: "Marcha Soldado - Galinha Pintadinha | Tutorial de Piano | Karaoke",
      url: "https://www.youtube.com/watch?v=Hj9nom3YxYc",
      credit: "Pianocor",
      source: "YouTube",
    },
  ],
  "a-barata-diz-que-tem": [
    {
      id: "v-barata1",
      title: "A Barata Diz Que Tem - A Baratinha - Música Infantil",
      url: "https://www.youtube.com/watch?v=mBTgC3tGCNk",
      credit: "MundoDasCriancasTV",
      source: "YouTube",
    },
  ],
  "odeon": [
    {
      id: "v-odeon1",
      title: "Ernesto Nazareth: Odeon  - Tango Brasileiro (with score)",
      url: "https://www.youtube.com/watch?v=P96sx8zhZC4",
      credit: "Christian Dillig",
      source: "YouTube",
    },
    {
      id: "v-odeon2",
      title: "Ernesto Nazareth  Odeon (Tango Brasileiro) Piano Tutorial",
      url: "https://www.youtube.com/watch?v=BjnKPUTjqbo",
      credit: "Jane",
      source: "YouTube",
    },
  ],
  "corta-jaca": [
    {
      id: "v-curta1",
      title: "Gonzaga: Gaúcho, aka  Corta Jaca (Markus Staab, piano)",
      url: "https://www.youtube.com/watch?v=kegCWQlbV7Y",
      credit: "Christopher MacIntyre",
      source: "YouTube",
    },
    {
      id: "v-curta2",
      title: "Gaúcho (Corta Jaca) - Chiquinha Gonzaga | Piano with Sheet Music",
      url: "https://www.youtube.com/watch?v=ESY9TtIraBI",
      credit: "Stanislav Stanchev",
      source: "YouTube",
    },
  ],
  "fita-amarela": [
    {
      id: "v-fita1",
      title: "Fita Amarela (Noel Rosa )",
      url: "https://www.youtube.com/watch?v=gcB3_zvJyOI",
      credit: "Cadinho Faria",
      source: "YouTube",
    },
    {
      id: "v-fita2",
      title: "🎵FITA AMARELA🎵 (Noel Rosa)",
      url: "https://www.youtube.com/watch?v=ie3OuKblV-s",
      credit: "Rômulo Gomes Music",
      source: "YouTube",
    },
  ],
  "palpite-infeliz": [
    {
      id: "v-palpite1",
      title: "Noel Rosa - Palpite Infeliz (Aracy de Almeida)",
      url: "https://www.youtube.com/watch?v=7v864cmZNYg",
      credit: "Noel Rosa",
      source: "YouTube",
    },
  ],
  "ultimo-desejo": [
    {
      id: "v-ultimo1",
      title: "Último Desejo (Noel Rosa) - piano solo",
      url: "https://www.youtube.com/watch?v=gKTfli15gDM",
      credit: "Turi Collura",
      source: "YouTube",
    },
  ],
};

/** Sugestões por padrão do motor de partitura, keyada por `patternId`. */
export const VIDEO_REFERENCES_BY_PATTERN = {
  "esc-c-maior": [
    {
      id: "v-scales-playlist",
      title: "One Octave Scales in All 12 Major Keys for Beginners",
      url: "https://www.youtube.com/playlist?list=PLAcL_V1g3FEzFOY6-IgBC8ZXN5_Mhv6G9",
      credit: "Olympia Piano",
      source: "YouTube",
    },
    {
      id: "v-12keys-scales",
      title: "Play Piano In All 12 Keys - Scales Fingering and Chords",
      url: "https://www.youtube.com/watch?v=Bu9J9joxZHo",
      credit: "Piano with Nate",
      source: "YouTube",
    },
  ],
  "tec-hanon": [
    {
      id: "v-hanon-tutorial",
      title: "Hanon No. 1 | Piano Tutorial (Slow, Medium, Fast)",
      url: "https://www.youtube.com/watch?v=SomnQLAr884",
      credit: "Soons Music Room",
      source: "YouTube",
    },
    {
      id: "v-hanon-exercise-no-01",
      title: "Hanon Piano Excercise No 01 - How to Play",
      url: "https://www.youtube.com/watch?v=cv6RbgZT0qc",
      credit: "Octave C / Old Piano Music",
      source: "YouTube",
    },
    {
      id: "v-hanon-practicing",
      title: "How to Practice the Original Hanon Exercises",
      url: "https://www.youtube.com/watch?v=tt_-6wjh6RA",
      credit: "Hoffman Academy",
      source: "YouTube",
    },
  ],
  "tec-czerny": [
    {
      id: "v-czerny-vs-hanon",
      title:
        "Hanon vs Czerny op.802 | Which is better for piano finger exercises?",
      url: "https://www.youtube.com/watch?v=R7kUm7Syee4",
      credit: "PianoTips",
      source: "YouTube",
    },
    {
      id: "v-czerny-op599",
      title:
        "Czerny op.599 nr.57 Piano Tutorial | Practical Method for Beginners",
      url: "https://www.youtube.com/watch?v=nbwJtBFzlb4",
      credit: "PianoTips",
      source: "YouTube",
    },
    {
      id: "v-czerny-waste-of-time",
      title: "Are Czerny and Hanon Exercises a Waste of Time?",
      url: "https://www.youtube.com/watch?v=g9CzKx5Uj3w",
      credit: "LivingPianosVideos",
      source: "YouTube",
    },
  ],
  // Brasil — os mesmos vídeos das peças do repertório.
  "pat-brasil-ciranda": CIRANDA_VIDEOS,
  "pat-brasil-atirei-pau-no-gato": ATIREI_VIDEOS,
  "pat-brasil-hino-nacional": HINO_VIDEOS,
  "pat-brasil-lua-branca": LUA_VIDEOS,
  "pat-brasil-o-abre-alas": ABREALAS_VIDEOS,
  "tec-dedilhado-triades": TRICADES_VIDEOS,
  "tec-arpejo": ARPEGGIO_VIDEOS,
  "tec-escala-menor": MENOR_VIDEOS,
  "tec-cromatica": CROMATICA_VIDEOS,
  "tec-saltos": [TRICADES_VIDEOS[0], ARPEGGIO_VIDEOS[1]],
  "tec-acordes-quebrados": [
    {
      id: "vquebrados1",
      title: "How to play broken chords",
      url: "https://www.youtube.com/watch?v=x6uRZxIEeKg",
      credit: "Piano Fluency",
      source: "YouTube",
    },
    {
      id: "vquebrados2",
      title: "Tutorial de Práctica - Progresión I VI IV V - Piano Principiante",
      url: "https://www.youtube.com/watch?v=JFkxzPxv9R8",
      credit: "Learning Music Online",
      source: "YouTube",
    },
  ],
  "tec-baixo-alberti": [
    {
      id: "valberti1",
      title: "Como fazer o famoso \"Baixo de Alberti\"",
      url: "https://www.youtube.com/watch?v=Uea2TzRqYng",
      credit: "Iniciação ao Piano",
      source: "YouTube",
    },
    {
      id: "valberti2",
      title: "Elementos da Música | Harmonia - Baixo de Alberti",
      url: "https://www.youtube.com/watch?v=UmTiz41arAQ",
      credit: "Thiago d'Souza",
      source: "YouTube",
    },
  ],
  "tec-arpejo-setima": [
    {
      id: "varpejo1",
      title: "Cómo se aplican los Acordes 7ma y Maj7 en las canciones",
      url: "https://www.youtube.com/watch?v=F0-yOOXGw5Q",
      credit: "TANIA BROU",
      source: "YouTube",
    },
    {
      id: "varpejo2",
      title: "How to Play a C Major 7th (Cmaj7) Chord on Piano",
      url: "https://www.youtube.com/watch?v=yG2eqXIySdk",
      credit: "mahalodotcom",
      source: "YouTube",
    },
  ],
  "tec-valsa-34": [
    {
      id: "vvalsa1",
      title: "Easy 3/4 Piano Left Hand Patterns You Should Know",
      url: "https://www.youtube.com/watch?v=ods-fmzdP4I",
      credit: "Christian Fuchs",
      source: "YouTube",
    },
    {
      id: "vvalsa2",
      title: "The Secret 3/4 Pattern That Makes Piano Emotional | Don't miss this!",
      url: "https://www.youtube.com/watch?v=IJAH1FntAR4",
      credit: "Piano with Melanie",
      source: "YouTube",
    },
  ],
  "tec-voice-leading": [
    {
      id: "vvlahing1",
      title: "Voice Leading - A Beginner Piano Lesson in Smooth Chord Progressions",
      url: "https://www.youtube.com/watch?v=ZKM8FtLgvRk",
      credit: "MangoldProject",
      source: "YouTube",
    },
    {
      id: "vvlahing2",
      title: "Voice Leading: The Key to Pro-Sounding Piano Chords",
      url: "https://www.youtube.com/watch?v=vQG-5raqn9Q",
      credit: "Piano With Jonny",
      source: "YouTube",
    },
  ],
  "tec-shell-voicing": [
    {
      id: "vshell1",
      title: "Jazz Piano for Beginners: Shell Voicings (Lesson 4)",
      url: "https://www.youtube.com/watch?v=WJd5xh7eAQo",
      credit: "MangoldProject",
      source: "YouTube",
    },
    {
      id: "vshell2",
      title: "Shell Voicings Explained Clearly (Beginner Jazz Piano)",
      url: "https://www.youtube.com/watch?v=_ldxtscmCpo",
      credit: "Jazz Tutorial",
      source: "YouTube",
    },
  ],
  "tec-rootless-voicing": [
    {
      id: "vrootless1",
      title: "Rootless voicings: a jazz piano tutorial",
      url: "https://www.youtube.com/watch?v=4ubDIAWytto",
      credit: "Piano Fluency",
      source: "YouTube",
    },
    {
      id: "vrootless2",
      title: "How to Play Rootless Chords on Piano: Unlocking Jazz Chord Voicings",
      url: "https://www.youtube.com/watch?v=M_jxYZjsK8c",
      credit: "InsidePiano Tutorials",
      source: "YouTube",
    },
  ],
  "tec-acorde-quebrado-pedal": [
    {
      id: "vpedal1",
      title: "How To Use Easy Pedal Tones To Create Amazing Piano Chords",
      url: "https://www.youtube.com/watch?v=yb71jhiJms8",
      credit: "Bill Hilton",
      source: "YouTube",
    },
    {
      id: "vpedal2",
      title: "Piano Broken Chord + Sustain Pedal/Half Pedal Exercise",
      url: "https://www.youtube.com/watch?v=cu6sZOtLeV0",
      credit: "Bill Hilton",
      source: "YouTube",
    },
  ],
  "tec-passing-chord": [
    {
      id: "vpass1",
      title: "5 Levels Of Passing Chords (Piano Tutorial)",
      url: "https://www.youtube.com/watch?v=FqwLsSqWIBU",
      credit: "PrettySimpleMusic",
      source: "YouTube",
    },
    {
      id: "vpass2",
      title: "5 LEVELS of Piano | Beginner to Advanced Passing Chords (Piano Tutorial)",
      url: "https://www.youtube.com/watch?v=nYMiQ6NhKLI",
      credit: "PrettySimpleMusic",
      source: "YouTube",
    },
  ],
  "lei-ritmo": [
    {
      id: "vritmo1",
      title: "LIÇÃO 50: LEITURA RÍTMICA PARA INICIANTES",
      url: "https://www.youtube.com/watch?v=ezgiXQ1LRSA",
      credit: "Prof. Simone Sciunitti.",
      source: "YouTube",
    },
  ],
  "lei-claves": [
    {
      id: "vclaves1",
      title: "Você tem dificuldade para ler duas pautas? Eu te explico como ler clave de sol e de fá juntas!",
      url: "https://www.youtube.com/watch?v=Eh1HWjcp9tQ",
      credit: "Guilherme Baldovino",
      source: "YouTube",
    },
    {
      id: "vclaves2",
      title: "Leitura em 2 claves. Dois métodos que facilitam o aprendizado!",
      url: "https://www.youtube.com/watch?v=ygayQ2eKUkA",
      credit: "Ars Online",
      source: "YouTube",
    },
  ],
  "prog-p-1-5-6-4": [
    {
      id: "pg156",
      title: "C Major Progression (I - V - vi - IV) Piano Tutorial",
      url: "https://www.youtube.com/watch?v=gZ8MzAYtqKI",
      credit: "Just the Chords",
      source: "YouTube",
    },
  ],
  "prog-p-2-5-1": [
    {
      id: "pg251a",
      title: "Jazz Piano II–V–I in All 12 Keys (How to Practice + Voice It on Piano)",
      url: "https://www.youtube.com/watch?v=ipkMKbb1C1c",
      credit: "Jazz Tutorial",
      source: "YouTube",
    },
    {
      id: "pg251b",
      title: "How To Play The ii–V–I Progression Like a Pro",
      url: "https://www.youtube.com/watch?v=tazfEwRTSKg",
      credit: "johnpianoman",
      source: "YouTube",
    },
  ],
  "prog-p-1-4-5-1": [
    {
      id: "pg1451",
      title: "C Major Progression (I - IV - V - I) Piano Tutorial",
      url: "https://www.youtube.com/watch?v=F9nR8HU0vsg",
      credit: "Just the Chords",
      source: "YouTube",
    },
  ],
  "prog-p-1-6-4-5": [
    {
      id: "pg1645",
      title: "I vi IV V: Easy And Fun Chord Progression Tutorial",
      url: "https://www.youtube.com/watch?v=ZPabFqOPrkg",
      credit: "PianoLessonsOnline.com",
      source: "YouTube",
    },
  ],
  "prog-p-1-6-2-5": [
    {
      id: "pg1625",
      title: "10 EASY Ways To Play The I vi ii V7 Chord Progression: Piano Tutorial",
      url: "https://www.youtube.com/watch?v=phhaCKKcxvE",
      credit: "Debbie Denke Music",
      source: "YouTube",
    },
  ],
  "prog-p-1-4-5-4": [
    {
      id: "pg1544",
      title: "Piano Chord Progressions: I - IV - V - IV Quick Tutorial",
      url: "https://www.youtube.com/watch?v=idjDY6rTVTE",
      credit: "PianoLessonsOnline.com",
      source: "YouTube",
    },
  ],
  "prog-p-1-4": [
    {
      id: "pg14",
      title: "Learn the I–IV Chord Progression in C Major – Easy Piano Tutorial for Beginners",
      url: "https://www.youtube.com/watch?v=-FtUonR5Fds",
      credit: "Piano Lessons to Go",
      source: "YouTube",
    },
  ],
  "lev-bossa-1": [
    {
      id: "lbossa1",
      title: "Bossa Nova Piano Lesson For Beginners",
      url: "https://www.youtube.com/watch?v=WHQQyQQDdDg",
      credit: "PianoGroove",
      source: "YouTube",
    },
    {
      id: "lbossa2",
      title: "Bossa Nova Piano: Master a Beautiful 8-Bar Jazz Progression (Voicings & Authentic Groove)",
      url: "https://www.youtube.com/watch?v=puntU3GTLPE",
      credit: "Piano Freak",
      source: "YouTube",
    },
  ],
};

/** Sugestões por levada, keyada por `levadaId` — aberta na prática da levada. */
export const VIDEO_REFERENCES_BY_LEVADA = {
  "levada-04": BLUES_VIDEOS,
  "levada-05": BOSSANOVA_VIDEOS,
  "levada-12": BLUES_VIDEOS,
  "levada-01": [
    {
      id: "vlev1a",
      title: "TOCA EL PIANO #5 PULSO y EJERCICIOS RITMICOS",
      url: "https://www.youtube.com/watch?v=efXw_l4qRa4",
      credit: "pianopianomusic",
      source: "YouTube",
    },
    {
      id: "vlev1b",
      title: "Aprendé piano desde cero - 2 - El Pulso (subs)",
      url: "https://www.youtube.com/watch?v=hJIBPCVLHQo",
      credit: "Gabriel Beguerie",
      source: "YouTube",
    },
  ],
  "levada-02": [
    {
      id: "vlev2a",
      title: "Oom-Pa-Pa! (Alfred's Basic Piano | Level 1B Lesson)",
      url: "https://www.youtube.com/watch?v=xSZ63HVsLD0",
      credit: "Amy Comparetto",
      source: "YouTube",
    },
    {
      id: "vlev2b",
      title: "Piano Lesson 19 - And It Goes Ooom Pah Pah",
      url: "https://www.youtube.com/watch?v=IUt-XCveoGQ",
      credit: "Joanne Kanigowski",
      source: "YouTube",
    },
  ],
  "levada-06": [
    {
      id: "vlev6a",
      title: "4 on the Floor - 4 Piano Chords",
      url: "https://www.youtube.com/watch?v=SOLiFDc49mE",
      credit: "Raphael Kauffmann",
      source: "YouTube",
    },
    {
      id: "vlev6b",
      title: "4 on the Floor - Tutorial",
      url: "https://www.youtube.com/watch?v=aAjzaCEYjWs",
      credit: "Frankie Fingers- Piano",
      source: "YouTube",
    },
  ],
  "levada-07": [
    {
      id: "vlev7a",
      title: "How To Play Waltz Accompaniment on Piano",
      url: "https://www.youtube.com/watch?v=88FTp-gD9a0",
      credit: "Keyboard Skills Pro",
      source: "YouTube",
    },
    {
      id: "vlev7b",
      title: "Waltz No. 2 (Piano Tutorial)",
      url: "https://www.youtube.com/watch?v=RVSgzDaQcu8",
      credit: "Flavio Belardo",
      source: "YouTube",
    },
  ],
  "levada-08": [
    {
      id: "vlev08a",
      title: "Funk for Beginners: An Easy Piano Lesson",
      url: "https://www.youtube.com/watch?v=LlOioAAACSk",
      credit: "MangoldProject",
      source: "YouTube",
    },
    {
      id: "vlev08b",
      title: "Funk Groove Piano Tutorial - Play Along in E Minor",
      url: "https://www.youtube.com/watch?v=CbdUDa6uhWs",
      credit: "Beyond Middle C",
      source: "YouTube",
    },
  ],
  "levada-09": [
    {
      id: "vlev09",
      title: "Como acompanhar marchinhas de Carnaval ao piano (Levada de Marcha-Rancho)",
      url: "https://www.youtube.com/watch?v=NQqIZMjoB-0",
      credit: "Piano Mundi",
      source: "YouTube",
    },
  ],
  "levada-10": [
    {
      id: "vlev10",
      title: "Dos Acordes (piano tutorial)",
      url: "https://www.youtube.com/watch?v=EXEHwGzTok8",
      credit: "Edgar Roock",
      source: "YouTube",
    },
  ],
  "levada-11": [
    {
      id: "vlev11",
      title: "Learn Walking Bass Lines for Jazz Piano",
      url: "https://www.youtube.com/watch?v=QYKnqD-w4EQ",
      credit: "London Contemporary School of Piano",
      source: "YouTube",
    },
  ],
  "levada-13": [
    {
      id: "vlev13a",
      title: "Bossa Nova Piano Lesson For Beginners",
      url: "https://www.youtube.com/watch?v=WHQQyQQDdDg",
      credit: "PianoGroove",
      source: "YouTube",
    },
    {
      id: "vlev13b",
      title: "Bossa Nova Piano: Master a Beautiful 8-Bar Jazz Progression (Voicings & Authentic Groove)",
      url: "https://www.youtube.com/watch?v=puntU3GTLPE",
      credit: "Piano Freak",
      source: "YouTube",
    },
  ],
  "levada-14": [
    {
      id: "vlev14",
      title: "Shuffle Piano Groove - Master the Essential Triplet Feel",
      url: "https://www.youtube.com/watch?v=pQyXJtf7wEs",
      credit: "Piano Freak",
      source: "YouTube",
    },
  ],
  "levada-15": [
    {
      id: "vlev15",
      title: "Funk Groove Piano Tutorial Swinging 16ths - Play Along in G7",
      url: "https://www.youtube.com/watch?v=KyPixvb3LKc",
      credit: "Beyond Middle C",
      source: "YouTube",
    },
  ],
  "levada-16": [
    {
      id: "vlev16a",
      title: "STRIDE PIANO EXERCISES- Beginner-Intermediate Course",
      url: "https://www.youtube.com/watch?v=h04DvFV1JJg",
      credit: "Kent Hewitt",
      source: "YouTube",
    },
    {
      id: "vlev16b",
      title: "Stride Piano For Beginners",
      url: "https://www.youtube.com/watch?v=Dlu_8NhOCb8",
      credit: "London Contemporary School of Piano",
      source: "YouTube",
    },
  ],
  "levada-17": [
    {
      id: "vlev17a",
      title: "251 Chord Progressions | Gospel Piano Tutorial (Beginner to Advanced)",
      url: "https://www.youtube.com/watch?v=N44yV-WKnQ0",
      credit: "PrettySimpleMusic",
      source: "YouTube",
    },
    {
      id: "vlev17b",
      title: "Learn To Play Gospel Piano By Ear | Beginner Piano Lesson",
      url: "https://www.youtube.com/watch?v=7Y254nJVKCo",
      credit: "Gifted Hands Music",
      source: "YouTube",
    },
  ],
  "levada-18": [
    {
      id: "vlev18a",
      title: "How to Play Salsa Montuno on Piano — Salsa Piano Exercise",
      url: "https://www.youtube.com/watch?v=EekXPNQT59c",
      credit: "Jazzmentl",
      source: "YouTube",
    },
    {
      id: "vlev18b",
      title: "Play your montunos RIGHT (Latin Jazz and Salsa Piano)",
      url: "https://www.youtube.com/watch?v=1fRB9lCJWPE",
      credit: "Raul Blanco Music Education",
      source: "YouTube",
    },
  ],
  "levada-03": [
    {
      id: "vlev03",
      title: "Master the Soulful 6/8 Groove: Play Piano Like a Pro",
      url: "https://www.youtube.com/watch?v=VGrrb1_nqRo",
      credit: "The Keys Coach",
      source: "YouTube",
    },
  ],
  "levada-19": [
    {
      id: "vlev19",
      title: "CÓMO TOCAR BALADAS ARPEGIADAS Y ARMONIZAR MELODÍAS CON ACORDES E INVERSIONES #piano #tutorial",
      url: "https://www.youtube.com/watch?v=OSWEmPg1iZs",
      credit: "HM Producciones - Bahía Blanca",
      source: "YouTube",
    },
  ],
  "levada-20": [
    {
      id: "vlev20a",
      title: "Mastering Your Reggae Groove at the Piano: Progressive Exercises & Cool Variations",
      url: "https://www.youtube.com/watch?v=CIJ0zISfmYk",
      credit: "mDecks Music",
      source: "YouTube",
    },
    {
      id: "vlev20b",
      title: "piano tutorial: how to play reggae piano: left / right hand exercises - Liquidator",
      url: "https://www.youtube.com/watch?v=5WRijVXyWwE",
      credit: "ten rec",
      source: "YouTube",
    },
  ],
  "levada-21": [
    {
      id: "vlev21",
      title: "Swing Jazz Piano Bassline - learn how to play walking bass on piano",
      url: "https://www.youtube.com/watch?v=X5TtQBm9tW0",
      credit: "Piano Freak",
      source: "YouTube",
    },
  ],
  "levada-22": [
    {
      id: "vlev22a",
      title: "Lesson 1: How To Play Amazing Boogie Woogie Piano",
      url: "https://www.youtube.com/watch?v=8oxEq1EdEVA",
      credit: "Brendan Kavanagh",
      source: "YouTube",
    },
    {
      id: "vlev22b",
      title: "The Joy Of Easy Boogie Woogie Piano, Lesson 1",
      url: "https://www.youtube.com/watch?v=d26EK-XRFE4",
      credit: "Christian Fuchs",
      source: "YouTube",
    },
  ],
  "levada-23": [
    {
      id: "vlev23a",
      title: "Jazz Samba / Bossa Nova in C minor Piano Tutorial",
      url: "https://www.youtube.com/watch?v=EJcAKER5g7A",
      credit: "The Harp Pianist",
      source: "YouTube",
    },
  ],
  "levada-24": [
    {
      id: "vlev24",
      title: "How To Play FUSION Piano Chords | Jazz, Gospel & MORE!",
      url: "https://www.youtube.com/watch?v=04CsnT7yiFQ",
      credit: "PrettySimpleMusic",
      source: "YouTube",
    },
  ],
  "levada-25": [
    {
      id: "vlev25a",
      title: "How to play Ain't Misbehavin' by Fats Waller on Piano (Tutorial)",
      url: "https://www.youtube.com/watch?v=AH3SDxVknn8",
      credit: "EasyMusicLesson",
      source: "YouTube",
    },
    {
      id: "vlev25b",
      title: "STRIDE PIANO Tutorial | AIN'T MISBEHAVIN' - Fats Waller [Advanced Piano Lesson]",
      url: "https://www.youtube.com/watch?v=JuIU9sr6F8A",
      credit: "pianolab",
      source: "YouTube",
    },
  ],
  "levada-26": [
    {
      id: "vlev26",
      title: "How to Play Latin Jazz Piano Montuno: A Step-by-step Guide for Beginners #jazzpianolessons",
      url: "https://www.youtube.com/watch?v=4CHhgikaDhY",
      credit: "mDecks Music",
      source: "YouTube",
    },
  ],
  "levada-27": [
    {
      id: "vlev27",
      title: "How To Play Contemporary Gospel Chords & Progressions Piano Tutorial feat Daniel Duncan",
      url: "https://www.youtube.com/watch?v=0QNdjZztugA",
      credit: "PrettySimpleMusic",
      source: "YouTube",
    },
  ],
  "levada-28": [
    {
      id: "vlev28",
      title: "Cantaloupe Island Tutorial - Herbie Hancock Jazz Funk Piano Lesson",
      url: "https://www.youtube.com/watch?v=8kjV9sojULw",
      credit: "Olly Stevenson Jazz Piano",
      source: "YouTube",
    },
  ],
  "levada-29": [
    {
      id: "vlev29",
      title: "THIS is how to play Samba Piano...",
      url: "https://www.youtube.com/watch?v=yGv8jSiTlCg",
      credit: "PianoGroove",
      source: "YouTube",
    },
  ],
};

// Patterns "lev-levada-XX": são as mesmas levadas do catálogo — levada-XX —
// então sugerem os mesmos vídeos que já estão em VIDEO_REFERENCES_BY_LEVADA.
for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]) {
  const id = String(n).padStart(2, "0");
  const key = `lev-levada-${id}`;
  const videos = VIDEO_REFERENCES_BY_LEVADA[`levada-${id}`];
  if (videos) VIDEO_REFERENCES_BY_PATTERN[key] = videos;
}

/**
 * Vídeos sugeridos para um padrão — lista vazia quando não há sugestão.
 *
 * @param {string} patternId
 * @returns {Array<{ id: string, title: string, url: string, credit: string, source: string }>}
 */
export function videoRefsForPattern(patternId) {
  return VIDEO_REFERENCES_BY_PATTERN[patternId] ?? [];
}

/**
 * Vídeos sugeridos para uma peça do repertório — lista vazia quando não há.
 *
 * @param {Object|null} piece
 * @returns {Array<{ id: string, title: string, url: string, credit: string, source: string }>}
 */
export function videoRefsForPiece(piece) {
  if (!piece) return [];
  return VIDEO_REFERENCES_BY_PIECE[piece.catalogId] ?? [];
}

/**
 * Vídeos sugeridos para uma levada — lista vazia quando não há.
 *
 * @param {Object|null} levada
 * @returns {Array<{ id: string, title: string, url: string, credit: string, source: string }>}
 */
export function videoRefsForLevada(levada) {
  if (!levada) return [];
  return VIDEO_REFERENCES_BY_LEVADA[levada.id] ?? [];
}
