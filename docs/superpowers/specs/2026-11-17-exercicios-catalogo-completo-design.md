# 12 Notas — o recorte "partitura tocável em todo o catálogo" (design)

**Data:** 17/11/2026
**Status:** aguardando aprovação
**Escopo:** estender o piloto de partituras tocáveis inline do exercício
(executado em 16/11/2026) para **todo o catálogo de exercícios que é, de
fato, notável** — técnica, leitura e progressões — mantendo intactos o
motor, o teclado, o MIDI, `APP_VERSION` e a migração de estado.
**Relação:** complementa/potencia
`docs/superpowers/specs/2026-11-16-exercicios-partitura-pilto-design.md`;
a experiência limitada do piloto (opção A, inline, sem navegar) passa a
ser a regra da casa.

---

## 1. Intenção

**Por que:** o dono disse — "os exercícios são um grande volume mas o
aluno não consegue entender o que cada um pede". O piloto mostrou a
resposta (partitura curta + Ouvir exemplo inline). Agora generalizamos o
máximo que faz sentido: o que é notável, recebe partitura; o que não é
(texto, postura, repertório pessoal), continua texto.

**Anti-objetivo:** transformar isso numa reescrita do motor ou do
transport. Nada no runtime muda; só conteúdo e catálogo mudam.

## 2. Escopo (aprovado pelo dono)

### 2.1 Técnica — 11 novos + 1 reúso

Todos no JSON compacto do piloto, em Dó/4/4 (salvo valsa), mão direita no
registro médio (Alberti seguirá mão esquerda), `level: "basico"` ou
`"intermediario"` conforme o conteúdo — o dono não pediu diferença de
nível por peça; herdamos o padrão do piloto.

| patternId (novo senão informado) | Conteúdo | Bar | Cifre |
|---|---|---|---|
| `tec-escala-menor` | Dó menor natural e harmônica, 2 oitavas, mão direita | 4 | Cm |
| `tec-hanon` | Hanon nº 1 (domínio público) em Dó, 2 oitavas | 4 | C |
| `tec-czerny` | Czerny Op. 599 nº 1 (PD) em Dó, 4 compassos | 4 | C |
| `tec-cromatica` | Escala cromática 2 oitavas subindo/descendo | 4 | C |
| `tec-saltos` | Saltos e mudança de posição (tríades Dó, Fá, Sol) | 4 | C |
| `tec-escala-dol-polegar` | **reúso `esc-c-maior`** — o padrão é o da escala; a lição é a posição do polegar | — | — |
| `tec-valsa-34` | Valsa simples em Dó, mão direita, 4 compassos, 3/4 | 4 | Am |
| `tec-voice-leading` | C–Fmaj7–G7–C com caminho mínimo de vozes (voz do meio quase imóvel) | 4 | C |
| `tec-shell-voicing` | Shellvoicings (raiz + 3ª/7ª) em C–F–G | 4 | C |
| `tec-rootless-voicing` | Rootless voicings (3-5-7 / 6-1-3-5) em C–F–G | 4 | C |
| `tec-acorde-quebrado-pedal` | Acorde quebrado com pedal — mão direita quebrada C–E–G–C–G–E, baixo C sustentado | 4 | C |
| `tec-passing-chord` | Passing chords: C – C#° – Dm – G7 – C (dim. de passagem) | 4 | C |

Níveis: `tec-shell-voicing` e `tec-rootless-voicing` → `"intermediario"`;
depois os demais → `"basico"`.

### 2.2 Leitura — 2 novos

| patternId | Conteúdo |
|---|---|
| `lei-ritmo` | Solfejo rítmico: 4 compassos em 4/4 sem altura (leituras rítmicas), colcheias/semínimas/sinparados |
| `lei-claves` | Leitura nas duas claves: 4 compassos alternando clave de sol e clave de fá, mão direita na sol e depois na fá |

### 2.3 Progressões — 8 novos itens no catálogo + nova categoria

Categoria nova `progressoes` ("Progressões"), posicionada entre Técnica e
Leitura na lista `EXERCISE_CATEGORIES`. Os 8 itens (subir no catálogo):

| Exercício | patternId |
|---|---|
| I–V–vi–IV | `prog-p-1-5-6-4` |
| ii–V–I | `prog-p-2-5-1` |
| I–IV–V–I | `prog-p-1-4-5-1` |
| I–vi–IV–V | `prog-p-1-6-4-5` |
| I–vi–ii–V | `prog-p-1-6-2-5` |
| ii–V–I–vi | `prog-p-2-5-1-6` |
| I–IV–V–IV | `prog-p-1-4-5-4` |
| I–IV | `prog-p-1-4` |

Cada um com `guidance` curto ("Tônica no 1, quinta no 2, acorde…") e
`minutes: 6`. Os `patternId` apontam para os padrões já existentes em
`src/data/patterns/progressoes.js`.

### 2.4 O que continua texto (e por quê)

- 4 aquecimentos (`aq-*`): corpo/relaxamento, sem altura.
- 5 repertório (`rep-*`): dependem do trecho da peça do aluno.
- 8 teoria (`teo-*`): análise e conceito, não notação executável.
- 4 criatividade (`cri-*`): sem notação fixa.
- `lei-primeira-vista`: a partitura é genérica demais para representar
  "primeira vista"; mantemos como texto com as mesmas instruções.

### 2.5 Não muda nada

- Motor de partitura, `Instrument`, `ScoreView`, `PartituraScreen`,
  `PianoKeyboard`, `FallingNotes`, MIDI, estado/migração, `APP_VERSION`.
- Nenhuma dependência nova.

## 3. Desenho técnico

- **Arquivos alterados:** `src/data/patterns/tecnica.js` (11 novos), um
  novo `src/data/patterns/leitura.js` (2 itens) mais o índice de
  `src/data/patterns/index.js` (familias/tags novas "leitura"? — usar
  `tecnica` para todos os 13; a tela "Partituras" mostra família
  `tecnica` e `leitura` permanece, expandindo-a).
- Adicionar `progressoes` como família de tags existente na tela
  "Partituras" (a família já existe; só os novos itens aparecem com
  `patternId`).
- **Testes:** `patterns.test.js` — cada novo patternId existe,
  `isValidPattern` passa, único no catálogo, 12 novos links de
  exercício→padrão verificáveis. O rodapé assert de linked exercises
  permanece passando.
- **Verificação final:** `npm test`, lint, build; verificação headless
  (SSR dos 21 patternIds novos); seu passo manual nos 11 cards de
  técnica, 2 cards de leitura e 8 cards de progressão.

## 4. Riscos

| Risco | Mitigação |
|---|---|
| Conteúdo musical incorreto (Hannan/Czerny mm.) | Hanon nº 1 e Czerny Op.599 nº 1 são de domínio público e célebres; escrevemos só os compassos 1–4 de cada. |
| Cifra entre os pentagramas (baixo) | revise o Alberti no seu passo manual anterior — se o redesenho for ruim, removemos a cifra do Alberti só. |
| Peças curtas sem valor didático | cada padrão carrega a descrição de uma linha que o catálogo mostra (ex.: "1–3–5 em tríades maiores com os saltos"). |
| Excesso de texto num card | nenhuma mudança de UI; só o bloco já existente `<ExerciseScore/>` carrega partitura. |

## 5. Critérios de aceite

1. Todos os 21 novos `patternId` abrem com a partitura inline e
   funcionam com o botão "Ouvir exemplo" sem erros de console.
2. Os 8 exercícios de Progressões aparecem no editor de rotina sob a
   nova categoria "Progressões".
3. Nenhum dos itens textuais recebe `patternId`.
4. Mesmo critério de qualidade visual aprovado no piloto (hierarquias,
   acorde com haste correta por mão, claves legíveis).
5. `npm test`, lint, build verdes.

## 6. Escopo DONE / DONE navegação

- Spec DONE = pp, que o dono aprovou aqui ("está bem").
- Plano será passo escrito em `writing-plans` após a aprovação desta spec.
