# Fase 3 — Prática e teoria: desenho

**Data:** 08/11/2026  
**Status:** aguardando aprovação  
**Escopo desta entrega:** 3A (backing tracks de bateria + upload local) e o início da 3B (ciclo das quintas, campos harmônicos e quiz).

---

## 1. Contexto e intenção

A Fase 2 entregou repertório, 30 levadas e o metrônomo básico. O aluno já
consegue praticar uma levada, mas falta o acompanhamento que dá musicalidade
ao estudo: uma bateria que siga o andamento sem mudar o tom.

Esta fase resolve dois problemas concretos:

1. **Praticar com uma base rítmica.** O clique sozinho não mostra se a levada
   está "grooveando". Uma bateria de jazz, blues, bossa, rock ou pop dá
   referência de tempo, acentuação e swing.
2. **Usar o próprio áudio.** O aluno pode ter uma gravação, um playback ou uma
   faixa comprada. O app precisa tocar esse arquivo localmente, no tempo
   original ou seguindo o metrônomo com o tom preservado.

A 3B começa pela base teórica que sustenta a prática: ciclo das quintas,
campos harmônicos e quiz com explicação. Treino de ouvido e escalas no teclado
ficam para a sequência.

**Decisão já tomada com o aluno:** caminho **B2** — amostras CC0 reais de
bateria, sequenciadas ao vivo. Não são loops completos pré-renderizados. Isso
permite qualquer BPM exato, sem esticar o áudio e sem mudar o tom.

---

## 2. Objetivos

- Tocar cinco ou seis levadas de bateria embutidas, com som gravado real, em
  qualquer BPM de 40 a 220, sem alterar o tom.
- Levar a bateria para dentro da sessão de prática e da prática de levada,
  sugerindo o estilo a partir da levada escolhida.
- Permitir upload de áudio local com nome obrigatório, BPM original e escolha
  entre tempo original ou seguir o metrônomo com tom preservado.
- Guardar áudio no IndexedDB, com metadados no estado e no backup JSON; o
  conteúdo do arquivo nunca entra no backup.
- Oferecer ciclo das quintas completo, campo harmônico maior e menor natural
  para as 12 tonalidades, e quiz determinístico com explicação.
- Manter offline, mobile-first (390 px), alvos ≥ 44 px, sem dependências novas.

### Não objetivos

- Faixas completas de músicas protegidas ou playbacks comerciais embutidos.
- Geração de perguntas por IA.
- Correção de áudio/MIDI em tempo real.
- Sincronização perfeita entre `<audio>` e Web Audio (ver §6.5).
- Treino de ouvido (F3-09), escalas/acordes interativos no teclado (F3-07) e
  ligação erro→exercício (F3-10) nesta entrega.
- Nuvem, conta, ranking ou histórico público.

### Anti-objetivos

- O app não deve "quase sincronizar" e fingir que está perfeito: quando a
  sincronia de upload for aproximada, a interface diz isso.
- O app não deve esconder que o áudio enviado não viaja no backup.
- O quiz não deve sortear a resposta certa nem usar texto genérico; toda
  explicação precisa citar a tonalidade, o grau e as notas envolvidas.

---

## 3. Restrições

- **Sem dependências novas no app.** Nada de bibliotecas de áudio, teoria ou
  quiz. A preparação das amostras pode usar `afconvert` (nativo do macOS) e
  scripts Node, mas isso não roda no build nem no navegador.
- **Offline.** Amostras e teoria são arquivos locais; upload fica no aparelho.
- **Conteúdo protegido nunca embutido.** Só amostras CC0/domínio público.
- **Determinismo.** Padrões, humanização e perguntas usam sementes explícitas,
  sem `Math.random()` escondido.
- **Mobile-first.** 390 px, sem rolagem horizontal na página, alvos ≥ 44 px.
- **Backup leve.** O JSON guarda metadados de áudio, nunca o Blob.
- **Compatibilidade.** Estado v1/v2 continua abrindo. Navegadores sem
  `preservesPitch` recebem aviso e não entram no modo "seguir".

---

## 4. Abordagens consideradas

### 4.1 Backing tracks embutidas

| Abordagem | O que é | Trade-off | Decisão |
|---|---|---|---|
| **B1 — loops completos pré-renderizados** | Gravações de 2–8 compassos em várias versões de BPM | Soa humano, mas os loops CC0 achados exigem login ou não são CC0; o pacote cresce (5 versões por estilo); entre versões ainda há esticamento | Rejeitada |
| **B2 — amostras CC0 sequenciadas ao vivo** | Bumbo, caixa, ride, hi-hat e crash gravados, disparados no tempo do motor | Som real, BPM exato, zero esticamento, ~4 MB; a levada é programada e precisa de camadas/humanização para não soar robótica | **Escolhida** |
| **B3 — síntese procedural** | Osciladores e ruído gerados no Web Audio | Zero arquivos, mas som sintético e pouco convincente para jazz/bossa | Rejeitada |

### 4.2 Playback do upload

| Abordagem | O que é | Trade-off | Decisão |
|---|---|---|---|
| **`<audio>` + `playbackRate` + `preservesPitch`** | Elemento nativo; a taxa muda o tempo e o navegador preserva o tom | Simples, offline, tom preservado; início não é sample-accurate em relação ao clique | **Escolhida** |
| **`AudioBufferSourceNode` + `playbackRate`** | Decodifica no Web Audio e agenda no mesmo relógio | Sincronia exata, mas muda o tom (não há `preservesPitch` no Web Audio) | Rejeitada |
| **Time-stretch próprio (WSOLA/fase)** | Algoritmo de esticamento no Web Audio | Sincronia + tom, mas complexo, pesado e arriscado sem dependências | Rejeitada nesta fase |

### 4.3 Teoria

| Abordagem | O que é | Trade-off | Decisão |
|---|---|---|---|
| **Campos harmônicos escritos à mão por tonalidade** | 12 maiores + 12 menores em tabelas | Simples, mas 168 acordes para manter e fácil errar enarmonia | Rejeitada |
| **Gerar a partir da escala e da armação de clave** | Tabela de 7 notas por tonalidade; acordes por empilhamento de terças | Menos dados, testável, correta em F#/Gb | **Escolhida** |
| **Perguntas por IA** | Modelo gera enunciados | Fora de escopo; imprevisível e sem garantia didática | Rejeitada |

### 4.4 Interface do ciclo das quintas

| Abordagem | O que é | Trade-off | Decisão |
|---|---|---|---|
| **Roda de botões posicionados em círculo** | 12 botões de 48 px em volta de um centro | Metáfora correta, acessível por teclado, cabe em 390 px | **Escolhida** |
| **Lista horizontal de 12 chips** | Faixa rolável | Simples, mas perde a ideia de ciclo | Usada só como fallback visual em telas muito estreitas |
| **SVG com setores clicáveis** | Desenho vetorial | Bonito, mas eventos de teclado e foco são mais frágeis | Rejeitada |

---

## 5. Arquitetura de áudio da 3A

### 5.1 Um único relógio

O `MetronomeEngine` continua sendo o dono do `AudioContext` e do agendamento
com antecedência ("lookahead"). A bateria **não** cria um segundo relógio.

O motor ganha um gancho opcional:

```js
onScheduleBeat(time, beatIndex, secondsPerBeat, barIndex)
```

Chamado dentro de `tick()`, no mesmo instante em que o clique é agendado. O
sequenciador da bateria usa esse gancho para agendar as batidas daquele tempo
(inclusive subdivisões e swing). Vantagens:

- clique e bateria não divergem;
- mudar o BPM muda os dois juntos;
- parar cancela cliques e batidas no mesmo lugar;
- o motor continua testável e sem dependência de React.

O motor ganha também:

- `drumVolume` (0–1) separado de `volume` (clique);
- `grooveId` (ou `null`);
- `countInBars` (0 ou 1 nesta fase);
- `onBeat(beat, isAccent, meta)` com `meta.countIn`;
- `onError(message)` para falha ao carregar amostras.

A contagem é **só clique**: a bateria entra no primeiro tempo depois dela. O
primeiro compasso com bateria é `barIndex = 0`, e é a partir dele que contam o
crash a cada 8 compassos, a variação de 2 compassos e a semente da
humanização.

`stop()` e `dispose()` encerram também os `AudioBufferSourceNode` da bateria.

### 5.2 Carregamento das amostras

As amostras ficam em `public/audio/drums/` e são buscadas sob demanda com
`fetch` + `decodeAudioData`, nunca no carregamento inicial do app.

- Cache em memória por kit (`brush`, `stick`), com os `AudioBuffer` já
  decodificados.
- Se o kit falhar, o clique continua funcionando e a tela mostra: "Não foi
  possível carregar a bateria. O metrônomo continua disponível."
- A URL respeita `import.meta.env.BASE_URL` para funcionar em subpasta.
- Quando o usuário escolhe uma bateria, o botão mostra "Preparando bateria…"
  até o kit estar pronto.

### 5.3 Amostras e licenças

Duas bibliotecas **CC0 1.0**, baixadas do GitHub:

| Kit | Fonte | Licença | Uso |
|---|---|---|---|
| `brush` | [Swirly Drums](https://github.com/sfzinstruments/karoryfer.swirly-drums), Karoryfer Samples | CC0 1.0 | Jazz, blues e bossa com escovas |
| `stick` | [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), Versilian Studios | CC0 1.0 | Rock, pop e balada com baquetas |

São usados apenas **golpes isolados** (one-shots), não loops nem trechos
musicais. O script de preparação `scripts/prepare-drum-samples.mjs`:

1. lê um manifesto com URLs e nomes de saída;
2. baixa o arquivo original (WAV ou FLAC);
3. converte FLAC→WAV com `afconvert -f WAVE -d LEI16@44100`;
4. deixa mono, corta silêncio inicial, limita a duração por instrumento e
   aplica fade-out curto;
5. aplica ganho por instrumento (não normaliza cada camada, para preservar a
   dinâmica);
6. grava em `public/audio/drums/<kit>/<instrumento>_v<camada>_rr<nn>.wav`.

O script é ferramenta de preparação, **não** roda no `npm run build`. Os WAVs
preparados são commitados; as bibliotecas originais não.

Manifesto previsto (2–3 camadas de intensidade, 1–2 round-robins):

| Kit | Instrumento | Arquivos |
|---|---|---|
| brush | kick (cajon), snare, ride, hi-hat fechado, hi-hat pé, crash | ~26 |
| stick | kick, snare, crossstick, hi-hat fechado, hi-hat aberto, ride, crash | ~26 |
| shared | crossstick (Virtuosity) | 2 |

O crossstick é compartilhado: a bossa usa escovas no ride/hi-hat e o
crossstick do kit de baquetas, que é como a bossa costuma ser tocada. O
carregador resolve `crossstick` no pool `shared`, disponível para os dois
kits.

Meta de tamanho: **≤ 5 MB** no total. Medir ao final; se passar, reduzir
camadas de prato antes de reduzir a taxa de amostragem.

`docs/LICENCAS.md` ganha as duas linhas e a data. A tela de backing tracks
mostra um crédito discreto: "Baterias: Swirly Drums e Virtuosity Drums (CC0)."

### 5.4 Catálogo de levadas

Arquivo puro `src/data/grooveCatalog.js`:

```js
{
  id: "jazz-swing",
  name: "Jazz (escovas)",
  description: "Ride swingado, hi-hat nos 2 e 4, caixa solta.",
  kit: "brush",
  timeSignature: "4/4",
  swing: 0.66,          // posição do contratempo (0.5 = reto, 0.66 = tercina)
  bpm: { min: 60, max: 160, default: 92 },
  bars: 2,
  pattern: [            // posições em tempos, 0-based
    { at: 0,   inst: "ride", vel: 0.9, accent: true },
    { at: 1,   inst: "ride", vel: 0.55 },
    { at: 1.5, inst: "ride", vel: 0.5, swing: true },
    // ...
  ],
}
```

Levadas desta entrega:

| id | Nome | Kit | Swing | BPM sugerido | Uso |
|---|---|---|---|---|---|
| `jazz-swing` | Jazz (escovas) | brush | 0.66 | 92 (60–160) | Jazz, jazz/blues, stride |
| `blues-shuffle` | Blues shuffle | brush | 0.66 | 88 (60–140) | Blues, boogie, rock/blues |
| `bossa-nova` | Bossa nova | brush | 0.50 | 100 (70–140) | Bossa, samba, latin |
| `rock-backbeat` | Rock | stick | 0.50 | 112 (70–170) | Rock, reggae, gospel |
| `pop-backbeat` | Pop | stick | 0.50 | 100 (60–140) | Pop, pop/rock, folk |
| `pop-ballad` | Balada | stick | 0.50 | 72 (50–90) | Balada pop, solo piano |

Todas são 4/4 nesta fase. Selecionar uma bateria força o compasso para 4/4;
mudar para 2/4 ou 3/4 limpa a bateria e explica: "Esta bateria é 4/4. Para
outro compasso, escolha 'sem bateria'." (Valsa em 3/4 fica para depois.)

### 5.5 Sequência, swing e humanização

Funções puras em `src/lib/groove.js`:

- `getGrooveBeat(style, barIndex, beatIndex)` → eventos daquele tempo, com
  `at` relativo ao início do compasso.
- `applySwing(at, swing)` → desloca contratempos de colcheia de 0.5 para o
  valor de swing (0.66 no jazz/blues).
- `humanize(event, barIndex, eventIndex, kit)` → deslocamento de tempo e
  fator de velocidade determinísticos:
  - escovas: até ±10 ms e ±8% de velocidade;
  - baquetas: até ±4 ms e ±5%.
  A semente é `hash(barIndex, eventIndex)`, então a mesma passagem soa igual
  em toda execução.
- `suggestGrooveForLevada(levada)` → id ou `null`, por palavra-chave no estilo
  e pelo compasso. `Valsa`/3/4 → `null`.

Regras musicais dos padrões:

- **Jazz:** ride em 1, 2, 2&, 3, 4, 4& (swingado); hi-hat pé em 2 e 4;
  bumbo "feathering" bem baixo; caixa com ghost notes esparsas; crash no
  primeiro tempo a cada 8 compassos.
- **Blues:** hi-hat ou ride em colcheias swingadas; caixa em 2 e 4; bumbo em
  1 e 3; ghost notes.
- **Bossa:** ride em colcheias retas; crossstick em clave 3-2 de dois
  compassos; bumbo sincopado; hi-hat pé em 2 e 4.
- **Rock:** hi-hat fechado em colcheias; caixa em 2 e 4; bumbo em 1 e 3 com
  uma síncope no segundo compasso; hi-hat aberto no contratempo de 3.
- **Pop:** backbeat simples, hi-hat em colcheias, bumbo 1 e 3.
- **Balada:** meio-tempo, caixa no 3, bumbo 1 e 3, hi-hat em semínimas.

A variação de 2 compassos evita repetição exata. Viradas complexas ficam para
depois.

### 5.6 Integração com metrônomo, sessão e levada

`src/components/Metronome.jsx` vira o **transporte único de prática**. Ganha um
seletor "Acompanhamento" com três grupos:

- Sem acompanhamento;
- Baterias prontas (6 estilos);
- Minhas faixas (uploads).

Bateria e faixa são **mutuamente exclusivas**: escolher uma limpa a outra.

Quando o acompanhamento é uma bateria:

- volume da bateria separado do volume do clique;
- contagem de entrada de 1 compasso;
- estado "Preparando bateria…";
- indicador visual "Contagem" no primeiro compasso e "Tocando" depois.

Quando é uma faixa enviada:

- play/pause, loop, volume da faixa, tempo atual/duração, modo;
- "Recomeçar do zero";
- o BPM do metrônomo controla a taxa no modo "seguir";
- o clique pode ficar ligado ou não.

O `Metronome` carrega o Blob da faixa via `loadAudioTrack` e cria o `<audio>`
internamente; a tela não duplica transporte. O payload de `onChange` inclui
`grooveId`, `audioTrackId`, `audioTrackName`, `audioTrackMode`,
`drumVolume` e `countInBars`. `normalizeMetronome` guarda esses campos;
sessões antigas continuam válidas.

`SessionScreen` continua renderizando `Metronome`; o aluno pode escolher
bateria ou faixa dentro da sessão. `LevadaPracticeScreen` passa o `grooveId`
sugerido pela levada no `initial` e em `startLevadaPractice`; o aluno pode
trocar por uma faixa enviada. `SessionDetailScreen` mostra o acompanhamento
usado como badge: "Jazz · 92 BPM · 4/4" ou
"Faixa: Playback do ensaio · segue o metrônomo".

A tela Biblioteca → Backing tracks serve para **ouvir e escolher**; a prática
acontece na sessão e na levada. O mesmo `Metronome` é usado nos três lugares.

### 5.7 Tela "Backing tracks"

Rota `backing` deixa de ser "em breve" e passa a `BackingTracksScreen`.

Estrutura:

1. **Painel de transporte** — o mesmo `Metronome`, no topo, mostrando o
   acompanhamento escolhido e os controles de play, BPM, clique, volume e
   contagem.
2. **Baterias prontas** — cards dos 6 estilos com nome, descrição, kit e faixa
   de BPM. "Ouvir" seleciona o estilo no transporte e ajusta o BPM sugerido.
3. **Minhas faixas** — lista de uploads com nome, BPM original, duração, modo
   e ações. "Usar esta faixa" seleciona no transporte. Botão "+ Faixa".
4. **Créditos** — linha discreta com as licenças CC0.

Estado vazio de uploads: "Nenhuma faixa ainda. Envie um MP3, M4A, OGG ou WAV
(até 25 MB) ou comece por uma bateria pronta."

### 5.8 Upload local

#### Armazenamento

Novo store no mesmo IndexedDB (`12notas`), versão 2:

- store `audioTracks`, `keyPath: "id"`, registro `{ id, blob, updatedAt }`.

Módulo `src/lib/audioTracks.js`, espelhando `attachments.js`:

- `validateAudioFile(file)` — `audio/*` ou extensão conhecida (mp3, m4a, wav,
  ogg, aac, flac), tamanho > 0 e ≤ 25 MB.
- `validateAudioMetadata({ name, originalBpm })` — nome obrigatório (1–80
  caracteres), BPM 40–220.
- `saveAudioTrack(file, { id, name, originalBpm, ... })`
- `loadAudioTrack(id)`
- `deleteAudioTrack(id)`
- `clearAudioTracks()`
- `followRate(originalBpm, targetBpm)` — `clamp(target/original, 0.5, 2)`,
  com aviso quando fora de 0,67–1,5.
- `supportsPitchPreservation()` — testa `preservesPitch` ou
  `webkitPreservesPitch`.

#### Metadados no estado (v3)

```js
{
  id: "aud_...",
  name: "Playback do ensaio",
  originalBpm: 96,
  timeSignature: "4/4",
  mode: "original" | "follow",
  durationSec: 214,
  size: 4821000,
  type: "audio/mpeg",
  createdAt: "2026-11-08T..."
}
```

O Blob fica só no IndexedDB. O backup exporta os metadados e **não** o Blob.

#### Modos

- **Tempo original:** `playbackRate = 1`. A faixa toca no tempo dela; o clique,
  se ligado, é independente. A interface diz: "A faixa não segue o clique."
- **Seguir o metrônomo:** `playbackRate = followRate(originalBpm, bpm)`,
  `preservesPitch = true` (e `webkitPreservesPitch` quando existir). Mudar o
  BPM atualiza a taxa na hora; o tom continua o mesmo. Fora de 0,5–2,0 a taxa
  é limitada e a tela avisa. Se o navegador não preservar o tom, o modo é
  desabilitado com explicação.

Se uma faixa importada tiver `mode: "follow"` e o aparelho não preservar o
tom, o card **não reescreve o metadado**: mostra o aviso "Este navegador não
preserva o tom; a faixa vai tocar no tempo original" e toca com
`playbackRate = 1`. A checagem roda a cada montagem, então a faixa volta ao
modo "seguir" se o suporte existir.

#### Player

- Elemento `<audio>` oculto, com `loop`, `volume` e `currentTime`.
- O transporte é o mesmo `Metronome`: play/pause, BPM, clique e o seletor de
  acompanhamento. Com faixa selecionada, os controles de bateria (volume e
  contagem) ficam ocultos; o seletor continua visível para trocar.
- O metrônomo chama `media.play(bpm)` no mesmo gesto do play e
  `media.setBpm(bpm)` quando o BPM muda.
- Controles visíveis: play/pause, loop, volume da faixa, tempo atual/duração,
  modo, remover.
- **Sincronia:** o início é aproximado (dezenas de milissegundos). A interface
  oferece "Recomeçar do zero" para realinhar. O texto explica: "O tempo é
  exato; o alinhamento inicial pode variar alguns milissegundos."
- Se o Blob não estiver no aparelho (backup importado), o card mostra
  "Arquivo não está neste aparelho" com "Enviar novamente" (reusa o id e os
  metadados) e "Remover".

#### Formulário "+ Faixa"

- Arquivo (obrigatório), nome (obrigatório), BPM original (obrigatório,
  40–220), compasso (2/4, 3/4, 4/4; padrão 4/4), modo (original/seguir).
- Mostra o tamanho e avisa: "O áudio fica neste aparelho e não entra no
  backup."
- Valida antes de salvar; erro por campo, com `aria-describedby`.
- Salva o Blob primeiro; se o estado não salvar, remove o Blob para não deixar
  órfão.

### 5.9 Modelo de estado v3 e backup

`APP_VERSION = 3`. Mudanças:

- `AppState.audioTracks: AudioTrack[]`.
- `createAudioTrack`, `normalizeAudioTrack`.
- `isValidState` aceita `audioTracks` ausente (v1/v2) e valida cada item
  quando presente.
- `normalizeState` normaliza `audioTracks` (padrão `[]`).
- `normalizeMetronome` passa a guardar `grooveId`, `audioTrackId`,
  `audioTrackName`, `audioTrackMode`, `drumVolume` e `countInBars`
  (compatível com sessões antigas).
- `backup.createBackupPayload` inclui `audioTracks`.
- `parseBackupFile` devolve a contagem de faixas para a mensagem de importação.
- `storage.migrateState` documenta v2→v3 (o `normalizeState` já preenche).
- "Apagar tudo" e importação chamam `clearAudioTracks()`.
- Configurações mostram "Faixas de áudio: N" e o aviso de que o backup não
  leva o áudio.

---

## 6. Desenho 3B — teoria

### 6.1 Dados

`src/data/theory.js`:

```js
CIRCLE_OF_FIFTHS = [
  { id: "C",  major: "C",  minor: "A",  accidentals: 0,  type: "natural" },
  { id: "G",  major: "G",  minor: "E",  accidentals: 1,  type: "sharp" },
  // ... 12 posições
];

MAJOR_SCALES = {
  C: ["C", "D", "E", "F", "G", "A", "B"],
  G: ["G", "A", "B", "C", "D", "E", "F#"],
  // ... inclusive F# e Gb
};

MINOR_SCALES = { /* relativa menor, com a mesma armação */ };
```

- 12 posições na ordem do ciclo: C, G, D, A, E, B, F#/Gb, Db, Ab, Eb, Bb, F.
- A posição F#/Gb tem um seletor "F# ↔ Gb" no detalhe; o campo harmônico usa
  a grafia escolhida.
- `buildHarmonicField(tonic, "major" | "minor")` empilha terças sobre a escala
  e devolve 7 acordes:
  `{ degree, roman, symbol, quality, notes }`.
- Qualidades: maior (4,7), menor (3,7), diminuto (3,6).
- Maior: I, ii, iii, IV, V, vi, vii°. Menor natural: i, ii°, III, iv, v, VI,
  VII.
- Nada de acorde escrito à mão: a grafia vem da escala, então F# maior produz
  E#° e Gb maior produz F° corretamente.

### 6.2 Tela "Teoria"

Rota `teoria` deixa de ser "em breve" e passa a `TheoryScreen`, com três
abas: **Ciclo**, **Campos**, **Quiz**.

#### Ciclo das quintas

- Roda de 12 botões de 48 px posicionados em círculo (raio ~130 px em 390 px).
- Cada botão mostra a tonalidade maior e, abaixo, a relativa menor.
- Centro: tonalidade selecionada, relativa menor, quantidade e nomes dos
  acidentes ("2 sustenidos: F#, C#").
- Abaixo: explicação curta do sentido horário/anti-horário e atalhos para IV
  e V (vizinhos).
- Teclado: setas esquerda/direita andam pelo ciclo; Home/End vão às pontas;
  Enter/Espaço selecionam. `aria-label` completo em cada botão.
- Em telas < 360 px, a roda vira uma faixa horizontal de chips (fallback), sem
  perder o botão "Campos".

#### Campos harmônicos

- Usa a tonalidade selecionada no ciclo.
- Alternância **Maior / Menor natural**.
- 7 cards com grau romano, cifra, notas e qualidade. Grade de 2 colunas no
  celular, 4 no desktop.
- Explicação: "No campo maior, os graus são I, ii, iii, IV, V, vi, vii°.
  O vii° é diminuto porque a distância entre o 7º e o 2º grau é menor."
- O card do V e o da relativa menor ganham destaque quando o aluno vem do
  ciclo (contexto de função tonal).
- Sem áudio nesta entrega; o teclado visual interativo é F3-07.

#### Quiz

- Card **Desafio do dia**: 10 perguntas, nível vindo de
  `settings.level` (iniciante→1, básico/intermediário→2, avançado→3), semente
  `toDateKey(new Date())`. Pode ser refeito; não há streak nesta fase.
- Escolha de tema: Armações, Relativas, Quintas, Campos, Qualidades. A escolha
  vale para o quiz livre; o desafio do dia mistura todos os temas no nível do
  aluno.
- **Níveis:**
  - **1 (iniciante):** tonalidades com até 2 acidentes (C, G, F, D, Bb) e
    apenas armações, relativas e quintas. Distratores distantes.
  - **2 (básico/intermediário):** as 12 tonalidades; entram graus do campo
    harmônico e qualidade dos acordes. Distratores da mesma região do ciclo.
  - **3 (avançado):** as 12 tonalidades, incluindo F#/Gb; entram notas do
    acorde, o vii° diminuto, enarmonia e distratores vizinhos (IV/V).
- Cada pergunta:
  - enunciado específico;
  - 4 opções únicas;
  - resposta correta;
  - explicação em português citando tonalidade, grau e notas **quando
    aplicável** (armações e relativas não têm grau).
- Fluxo: "Pergunta 3 de 10" → opções → feedback imediato (ícone + texto, não
  só cor) → "Próxima".
- Resultado: acertos, lista das erradas com a explicação, "Refazer" e
  "Voltar".
- Sem persistência do resultado nesta entrega; F3-10 vai ligar os erros a
  exercícios sugeridos.

### 6.3 Geração determinística

`src/lib/quiz.js`:

```js
createQuiz({ level, theme, count = 10, seed })
```

- PRNG determinístico (mulberry32 ou equivalente) semeado por `seed`.
- Construtores por tema; cada um escolhe a tonalidade/grau, monta 4 opções
  únicas e uma explicação.
- `seed` do desafio diário = `toDateKey()`; quiz livre = semente gerada uma
  vez no início e guardada no estado do componente.
- Teste garante que a mesma semente devolve exatamente as mesmas perguntas e
  que sementes diferentes variam.

### 6.4 Acessibilidade

- Roda: botões reais, foco visível, navegação por setas, `aria-label` com
  "Dó maior, relativa Lá menor".
- Campos: cards são botões com `aria-pressed` quando selecionados; a
  explicação é texto, não tooltip.
- Quiz: `<fieldset>`/`<legend>` por pergunta; opções como rádio nativo
  estilizado; feedback em `role="status"`/`aria-live="polite"`; resultado com
  título e lista.
- Alvos ≥ 44 px; contraste conferido; nenhuma informação só por cor.
- Nada de rolagem horizontal na página; a roda cabe em 390 px.

---

## 7. Fora desta entrega

- F3-01 restante: tap tempo, subdivisões do clique, sons de clique, tela cheia.
- F3-02: memória de BPM por exercício.
- F3-07: escalas e acordes no teclado visual interativo.
- F3-09: treino de ouvido (nota, intervalo, acorde, progressão, ritmo).
- F3-10: ligação erro→exercício sugerido.
- Grooves em 3/4 (valsa) e 2/4.
- Viradas e fills complexos.
- Sincronia sample-accurate para uploads.

---

## 8. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Bateria programada soar robótica | Camadas de intensidade, round-robin, swing e humanização determinística; revisão auditiva manual |
| Amostras grandes demais | Busca sob demanda, mono 44,1 kHz, corte de cauda, meta ≤ 5 MB |
| Download das amostras falhar no script | Manifesto com URLs fixas e verificação de licença; WAVs preparados ficam commitados |
| `<audio>` e clique desalinhados | Início no mesmo gesto + "Recomeçar do zero" + texto honesto; não prometer sample-accurate |
| Navegador sem `preservesPitch` | Detecção; modo "seguir" desabilitado com explicação |
| Upload órfão após erro de estado | Salvar Blob → metadados; se o estado falhar, apagar o Blob |
| Backup importado sem áudio | Card "Arquivo não está neste aparelho" + reenviar/remover |
| Enarmonia errada em F#/Gb | Escalas escritas e testes para as 12 maiores e 12 menores |
| Quiz decorado ou raso | Perguntas geradas + explicação obrigatória + testes de opções únicas |
| Roda do ciclo apertada em 390 px | Botões de 48 px, raio calculado e fallback de chips < 360 px |

---

## 9. Critérios de aceite

1. Consigo escolher Jazz, Blues, Bossa, Rock, Pop ou Balada, ajustar o BPM de
   40 a 220 e ouvir a bateria acompanhar o clique **sem mudança de tom**.
2. Consigo usar a bateria dentro da sessão de prática e da prática de levada;
   o estilo é sugerido pelo estilo da levada.
3. Consigo enviar um áudio com nome, BPM original e modo; tocar no tempo
   original ou seguir o BPM com tom preservado; ligar loop e ajustar volume.
4. Consigo usar uma faixa enviada dentro da sessão de prática e da prática de
   levada, com o mesmo play/pause, loop, BPM e modo.
5. O backup guarda os metadados das faixas, não o áudio; ao importar, a faixa
   aparece como "arquivo não está neste aparelho" e posso reenviar ou remover.
6. Consigo percorrer as 12 tonalidades no ciclo das quintas e ver o campo
   harmônico maior e menor natural de cada uma, com grafia correta.
7. Consigo responder 10 perguntas de quiz, ver a explicação de cada erro e o
   resultado final.
8. Tudo funciona offline, em 390 px, com alvos ≥ 44 px, sem dependências novas.
9. `npm test`, `npm run lint` e `npm run build` passam (com os avisos já
   conhecidos).

---

## 10. Ordem de implementação

1. **Base de dados e estado v3** — `audioTracks`, normalização, backup,
   migração, testes.
2. **Preparação das amostras** — script, manifesto, WAVs, licenças; ouvir os
   kits isoladamente.
3. **Padrões e sequenciador puro** — `grooveCatalog`, swing, humanização,
   sugestão por levada, testes.
4. **Motor e metrônomo** — gancho `onScheduleBeat`, volumes, contagem,
   carregamento de kit, seletor de bateria, testes dos pontos puros.
5. **Integração na sessão e na levada** — payload, badges, sugestão de estilo.
6. **Tela Backing tracks** — cards, painel de transporte, créditos.
7. **Upload** — IndexedDB, validação, formulário, modos, recuperação e o mesmo
   transporte na sessão/levada.
8. **Teoria: dados e funções** — ciclo, escalas, campos, testes.
9. **Teoria: telas** — roda, campos, quiz, acessibilidade.
10. **Fecho** — roteiro de teste, documentação, verificação no navegador,
    `npm test`/`lint`/`build`.

---

## 11. Decisões tomadas (para conferir)

- **B2** (amostras CC0 sequenciadas) em vez de loops completos.
- Seis estilos: jazz, blues, bossa, rock, pop e balada. Todos 4/4.
- Bateria disponível na Biblioteca, na sessão e na prática de levada; um só
  motor.
- Bossa usa escovas no ride/hi-hat e crossstick compartilhado do kit de
  baquetas.
- Contagem de entrada de 1 compasso, ligada por padrão quando há bateria; a
  contagem é só clique e o compasso 0 começa depois dela.
- Níveis do quiz: 1 = até 2 acidentes e tipos básicos; 2 = 12 tonalidades +
  campos/qualidades; 3 = enarmonia, diminutos e notas do acorde. O desafio
  diário mistura todos os temas no nível do aluno.
- Faixa importada em "seguir" num navegador sem preservação de tom toca no
  tempo original com aviso, sem reescrever o metadado.
- Upload até 25 MB, aceitando áudio comum (MP3, M4A, OGG, WAV, AAC, FLAC).
- Faixas enviadas também são usadas dentro da sessão e da prática de levada;
  bateria pronta e faixa enviada são mutuamente exclusivas.
- Upload em "seguir" usa `<audio>` + `preservesPitch`; sincronia inicial
  aproximada, com "Recomeçar do zero".
- Backup guarda metadados de áudio; importação marca arquivo ausente e
  permite reenviar.
- Teoria começa por ciclo, campos maior/menor natural e quiz; ouvido e
  teclado interativo depois.
- F3-01 restante, F3-02, F3-07, F3-09 e F3-10 ficam para a sequência.
