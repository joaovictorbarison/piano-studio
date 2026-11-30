# Expansão das partituras eruditas tocáveis — design

Data: 2026-11-30
Status: aguardando aprovação

## Intenção

Fazer o app 12 Notas exibir, tocar e marcar no Catálogo o máximo de peças
como “Partitura Tocável”. Hoje 11 de 24 peças são tocáveis (5 com `patternId`
e 6 com partitura erudita embutida). O objetivo desta fatia é chegar a 18 de
24: manter as 6 protegidas como link legal e embutir MIDIs licenciados para
as 7 peças de domínio público que ainda não têm partitura.

## Por que

O João quer que o catálogo sirva de estudo prático, não apenas de lista de
peças. As seis peças já embedadas provaram o caminho: MIDI de fonte livre →
`parseSmf`/`midiToPattern` → partitura tocável com crédito visível. A
expansão aplica o mesmo caminho ao restante do repertório livre, sem
introduzir obras protegidas nem trocar a origem estruturada dos dados.

## Goals

- Adicionar 7 arquivos `.mid` licenciados em `public/scores/`.
- Registrar essas 7 peças em `ERUDITE_SCORES` com `tonic`, `mode`, `bpm`,
  `handMap`, crédito, licença, URL da licença e URL da fonte.
- Fazer `PieceCatalogScreen` reconhecer partituras embutidas no selo e no
  botão “Ver partitura”, sem depender só de `patternId`.
- Atualizar `docs/CREDITOS-PARTITURAS.md` para cobrir as 13 partituras.
- Estender os testes de `eruditeScores`, `midiToPattern` e a verificação em
  navegador para 18 peças tocáveis.

## Non-goals

- Não embutir as 6 peças protegidas (`yesterday`, `imagine`,
  `garota-de-ipanema`, `carinhoso`, `choros-no-1`, `marina`): continuam
  apenas como link legal.
- Não usar MusicXML, LilyPond, PDF, dinâmicas, pedal ou ligaduras de frase.
- Não alterar `parseSmf()`, `pieceCatalog.js`, `handlePlayMidi`, `AppState`,
  backup JSON, Supabase nem `docs/ROTEIRO-TESTE.md`.
- Não fazer commit, push ou PR sem consentimento explícito do João.

## Constraints

- `pieceCatalog.js` é autoritativo para `tonic`/`mode`: os valores gravados
  no MIDI não substituem a tonalidade e o modo do catálogo.
- O BPM de estudo do catálogo vence o BPM gravado no MIDI.
- Armadura de bemóis é obrigatória (especialmente Clair de Lune, Ré bemol
  maior). F♯ cromático continua `f#`, nunca é reescrito como `g♭`.
- Crédito, licença, URL da licença e URL da fonte aparecem na tela da peça e
  em `docs/CREDITOS-PARTITURAS.md`.
- Todo `handMap` deve deixar ao menos uma faixa mapeada para `left` e uma
  para `right`, **exceto Greensleeves**: o MIDI tem notas só na faixa 1,
  então o padrão gerado terá apenas a mão direita (melodia), e o teste
  genérico das partituras passa a registrar essa exceção explicitamente.
- `midiToPattern` passa a reconhecer `3/8` e `9/8` (compassos de 6 e 18
  passos na grade de semicolcheias). Isso é uma extensão do conversor
  existente, sem tocar em `parseSmf`.
- Para Clair de Lune, o `tonic` gravado é `Db` (grafia aceita pelo VexFlow),
  com `FIFTHS_POR_ARMADURA["Db/major"] = -5` para renderizar os cinco bemóis.

## Approaches

1. **Estender `ERUDITE_SCORES` e reusar `getEruditeScore` no catálogo
   (escolhido).** Os sete MIDIs viram entradas novas no registro já
   existente. `PieceCatalogScreen` passa a marcar o selo quando há
   `patternId` **ou** `getEruditeScore(item.id)`. O botão “Ver partitura”
   das partituras embutidas abre a tela da peça (`onOpenCatalogPiece`), que
   já mostra crédito/licença/fonte e tem o botão de tocar. Mantém uma única
   fonte de verdade, não adiciona handlers nem estado novo, e garante que a
   atribuição seja vista antes do play. Trade-off: um clique extra em relação
   ao `patternId`, que abre a partitura direto.
2. **Gerar `Pattern`s estáticos e colocar `patternId` no catálogo.**
   Rejeitado: exigiria alterar `pieceCatalog.js`, embutir dados derivados e
   deixaria o MIDI de origem fora do caminho; além de duplicar o crédito.
3. **Criar um registro de partituras separado com UI própria no catálogo.**
   Rejeitado: duplicaria `eruditeScores.js` e a lógica de conversão/
   atribuição de `PieceDetailScreen` sem benefício.

Decisões de implementação fechadas após inspeção dos MIDIs reais e da
revisão de builder: estender o conversor para `3/8`/`9/8` (escolha do João),
usar `Db` e adicionar a entrada de armadura, aceitar Greensleeves com uma voz
e mapear só as faixas 1 e 2 do MIDI de 26 faixas de Brilha Brilha (tema para
duas guitars), marcando as demais como `ignore`.

## Fontes e arquivos (decisão do João)

Todas as edições abaixo são de domínio público no Mutopia Project; licença
`Domínio público`, URL `https://www.mutopiaproject.org/legal.html#publicdomain`.
Baixar somente o `.mid` de cada URL; não baixar `.ly`, `.pdf` nem preview.

| `catalogId` | Arquivo em `public/scores/` | Edição / instrumento | Fonte (página) | MIDI |
|---|---|---|---|---|
| `ode-a-alegria` | `ode-a-alegria.mid` | Mutopia 528, Voice (SATB) | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=528 | https://www.mutopiaproject.org/ftp/BeethovenLv/ode/ode.mid |
| `fur-elise` | `fur-elise.mid` | Mutopia 931, Piano, WoO 59 | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=931 | https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.mid |
| `greensleeves` | `greensleeves.mid` | Mutopia 109, guitarra (escolhida sobre a versão SATB 1247) | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=109 | https://www.mutopiaproject.org/ftp/Traditional/Greensleaves/Greensleaves.mid |
| `minueto-em-sol` | `minueto-em-sol.mid` | Mutopia 75, BWV Anh. 114, cravo/piano (Bach / Petzold) | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=75 | https://www.mutopiaproject.org/ftp/BachJS/BWVAnh114/anna-magdalena-04/anna-magdalena-04.mid |
| `clair-de-lune` | `clair-de-lune.mid` | Mutopia 1778, Suite Bergamasque L75, Piano | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1778 | https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.mid |
| `the-entertainer` | `the-entertainer.mid` | Mutopia 263, Piano | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=263 | https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.mid |
| `brilha-brilha` | `brilha-brilha.mid` | Mutopia 2236, “Ah Vous Dirai-Je Maman” para 2 guitars | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2236 | https://www.mutopiaproject.org/ftp/MozartWA/KV265/guitar-duo-complete/guitar-duo-complete.mid |

## Metadados de estudo

Valores vêm do catálogo; `handMap` é ajustado após inspecionar as faixas reais
de cada MIDI baixado (chave = índice da faixa; faixa 0 normalmente é
controle/metadados e vira `ignore`, salvo no caso da invariante da Greensleeves).

| Peça | `tonic` | `mode` | `bpm` | Regra do `handMap` |
|---|---|---|---|---|
| Ode à Alegria | `C` | `major` | 100 | faixa 1 (S/A) → `right`; faixa 2 (T/B) → `left` |
| Für Elise | `A` | `minor` | 72 | faixa 1 → `right`; faixa 2 → `left`; MIDI em `3/8` |
| Greensleeves | `A` | `minor` | 90 | faixa 1 → `right`; sem faixa com notas para `left` |
| Minueto em Sol | `G` | `major` | 108 | faixa 1 → `right`; faixa 2 → `left` |
| Clair de Lune | `Db` | `major` | 66 | faixa 1 → `right`; faixa 2 → `left`; MIDI em `9/8`, cinco bemóis |
| The Entertainer | `C` | `major` | 100 | faixa 1 → `right`; faixa 2 → `left` |
| Brilha Brilha | `C` | `major` | 100 | faixas 1 → `right` e 2 → `left`; faixas 3–26 → `ignore` |

`tonic` usa a grafia aceita pelo VexFlow (`Db`, não `D♭`) e `mode` usa
`major`/`minor`. As fórmulas `3/8` e `9/8` vêm do arquivo e passam a ser
reconhecidas pelo conversor; o BPM de estudo do catálogo continua vencendo
o BPM gravado (Greensleeves 90 vs. 160; The Entertainer 100 vs. 72;
Minueto 108 vs. 140).

## Parts touched

- `public/scores/`: 7 novos `.mid`.
- `src/data/eruditeScores.js`: 7 novas entradas em `ERUDITE_SCORES`.
- `src/screens/PieceCatalogScreen.jsx`: importar `getEruditeScore`, usar
  `getEruditeScore(item.id)` no selo (duas ocorrências) e no botão; botão
  das partituras embutidas chama `onOpenCatalogPiece(item)`.
- `src/data/eruditeScores.test.js`: trocar a asserção de que
  `minueto-em-sol` não existe e validar as 7 novas entradas (ids únicos,
  arquivos existentes, campos de atribuição preenchidos).
- `src/lib/midiToPattern.js`: tabela de compassos ganha `3/8` (6 passos) e
  `9/8` (18 passos).
- `src/lib/pattern.js` e seu teste: `PATTERN_TIME_SIGNATURES` aceita `3/8` e
  `9/8`; `beatsPerBar` devolve `(numerador × 4) / denominador`, mantendo
  `2/4`→2, `3/4`→3, `4/4`→4 e desconhecido→4. Necessário porque
  `normalizePattern` rejeita fórmulas fora da lista.
- `src/lib/midiToPattern.test.js`: atualizar o teste das “seis peças” para
  as 13, com exceção explícita de Greensleeves, e cobrir `3/8`/`9/8`.
- `src/lib/scoreViewConversion.js` e seu teste: adicionar `Db/major` com
  `-5` quintas, garantindo os cinco bemóis; manter `f#` cromático.
- `docs/CREDITOS-PARTITURAS.md`: passa de 6 para 13 linhas e texto atualizado.
- Verificação em navegador: estender o script CDP externo em
  `/private/var/folders/h6/g60wt7z52590h39snx736qb00000gp/T/opencode/eruditas-browser/verify-all.mjs`
  de 6 para 18 peças tocáveis (fora do repositório, apenas para conferência).

Fora do escopo: `pieceCatalog.js`, `parseSmf`, `handlePlayMidi`, `AppState`,
backups, Supabase, `docs/ROTEIRO-TESTE.md`.

## Tests e verificação

- `npm test`: inclui os testes existentes e os novos; conferir que a contagem
  sobe sem regressão.
- `npm run lint` e `npm run build`: exit 0.
- `curl -I` nos 13 arquivos em `http://localhost:5173/scores/` com status
  200 e `Content-Type: audio/midi`.
- Navegador (CDP): para as 18 peças tocáveis, conferir selo no catálogo,
  crédito/licença/fonte na tela da peça, play abre a partitura, armadura de
  Clair de Lune com bemóis e nenhum erro de console. Para as 6 protegidas,
  conferir que seguem sem selo e com link externo.

## What's left to the builder

- Baixar os 7 MIDIs das URLs da tabela e confirmar, no ato da implementação,
  os índices de faixa já levantados (faixas 1/2 para quase todas; 3–26
  `ignore` em Brilha Brilha; só a faixa 1 em Greensleeves).
- Nomes de arquivo seguem a tabela de fontes; qualquer divergência deve ser
  registrada em `docs/CREDITOS-PARTITURAS.md`.

Todas as demais decisões que mudariam o plano foram fechadas na conversa e
nesta revisão; não há mais perguntas em aberto para o João.
