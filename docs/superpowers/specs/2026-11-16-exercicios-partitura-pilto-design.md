# Piloto — exercícios e levadas como partitura tocável (design)

**Data:** 16/11/2026
**Status:** aguardando aprovação
**Escopo:** transformar um piloto pequeno de exercícios e levadas em
partitura curta com exemplo sonoro, inline na tela onde o exercício vive
(detalhe da rotina; sessão quando fizer sentido) — sem tocar no motor de
partitura, no teclado nem na parte MIDI (pausada conforme o dono).
**Relação:** complementa `docs/superpowers/specs/2026-11-10-motor-de-partitura-tocavel-design.md`
e a Fase 2 (Repertório) do `docs/PLANO-DESENVOLVIMENTO.md`.

---

## 1. Intenção

O aluno e pianista aprendiz não consegue entender o que cada exercício
pede hoje. Transformar os exercícios em algo **palpável**:
— ver a partitura curta (1–2 sistemas, 8–12 compassos),
— ouvir o exemplo com o sintetizador do app,
— na própria tela onde o exercício vive.

Nada de "correção", contagem, notas caindo em cima (isso vem depois). Só
ver e ouvir.

## 2. Piloto aprovado pelo dono (16/11/2026)

- **6 exercícios:** `tec-arpejo`, `tec-escala-maior` (já tem Pattern
  `esc-c-maior`), `tec-dedilhado-triades`, `tec-acordes-quebrados`,
  `tec-baixo-alberti`, `tec-arpejo-setima`.
- **6 levadas** (todas já com Pattern): `levada-01` (Pop/Rock),
  `levada-02` (oom-pah), `levada-04` (Blues 12), `levada-05` (Bossa),
  `levada-07` (Valsa), `levada-09` (Marcha).

Os outros exercícios e levadas entram no mesmo padrão mais tarde, fora
deste piloto.

## 3. Objetivos / Não objetivos

Incluído:

1. **Patterns novos para os 5 exercícios ainda sem notação** (menos
   `tec-escala-maior`, que já existe como `esc-c-maior`). São peças curtas
   — exemplos em Dó, mão direita (táctica 1–3–5), exemplo sonoro não
   obriga o aluno a fazer a posição exata sem aula — mas a partitura
   ensina.
2. **Partitura exibida inline** no detalhe da rotina (e no exercício da
   sessão, se couber sem quebrar o tempo) quando o exercício carrega
   `patternId`.
3. **Botão "Ouvir"** ao lado do ScoreView que toca o Pattern via motor
   (`createPatternTransport` com modo: `play`; parada por conta própria).
4. **Opção A do desenho** (inline, sem navegar).

Não incluído:

- Fazer **mais partituras** do catálogo (escalas menores, Czerny, Hanon,
  progressões…) — fica para depois deste piloto.
- **Notas caindo / modo espera** neste widget inline — só ver + ouvir.
- Mudar o modelo de estado, `APP_VERSION`, a rota MIDI, a tela de
  "Partituras".
- Preencher lacunas do currículo (nível, explicação do porquê) — fora
  desta entrega.

## 4. Desenho

### 4.1 Patterns novos (`src/data/patterns/tecnica.js`)

- Um construtor de melodia/padrão existente do `patternBuilders`:
  `arpeggioPattern`, `chordPattern`?
  — como tudo foi descrito "escrever por nós é intencional", cada padrão
  está escrito à mão no formato `Pattern` (ver `voluntary` do
  `src/lib/pattern.js`), em Dó maior, mão direita, 4 a 12 compassos,
  `level: "intermediario"` no mínimo.

| Pattern id        | Conteúdo                                                     |
|-------------------|--------------------------------------------------------------|
| `tec-arpejo`      | Arpejo em Dó (C E G) ascendente+descendente, 2 compassos     |
| `tec-acordar`     | Acordes quebrados (bloco-triplo de tríade em Dó)            |
| `tec-dedilhado`   | 1-3-5 em tríades maiores (repetição ascendente)              |
| `tec-alberti`     | Baixo de Alberti (C-G-E-G) 4 compassos std                   |
| `tec-setima`      | Arpejo de sétima (maj7, dom7, min7, m7b5, mMaj7) em Dó       |

- `exerciseCatalog` ganha `patternId` em `tec-arpejo`,
  `tec-dedilhado-triades`, `tec-acordes-quebrados`,
  `tec-baixo-alberti`, `tec-arpejo-setima`.

### 4.2 Onde a partitura aparece

- **Detalhe da rotina** (`RoutineDetailScreen`): no card do exercício
  que tiver `patternId`, abaixo do texto do exercício, um bloco
  `ExercicioScore` com:
  - `<ScoreView pattern={pattern} staff={staff} ... />` (funcionamento
    igual ao da PartituraScreen — scroll suave só do seu compasso, sem
    paginação aqui — altura limitada, abre e fecha AZ trap);
  - Botão **"Ouvir exemplo"** que toca o `Pattern`
    (`createPatternTransport({ pattern, mode: "play" }).start()`),
    depois descarta;
  - A partitura fica **por baixo do exercício** (inline), sem botão —
    o dono pediu.
- Isto é criativo demais para ser duplicado: reusa o componente
  `ScoreView` como está aí, só escopo de altura menor (ex.: `height={140}`
  / sem teclado).

### 4.3 Sessão ativa (`SessionScreen`)

- Se o exercício atual tiver `patternId`, o mesmo bloco fecha sob
  `<Metronome/>`. (Não entra no escopo: `SessionScreen`/`
  SessionDetail` ainda não exibem notas — o dono pediu só detalhe da
  rotina.
  ** Decisão: módulo 4.3 fica fora deste piloto.**

## 5. Riscos / mitigações

| Risco | Mitigação |
|---|---|
| Aluno não tem piano real | o exemplo sendo ouvido é suficiente por si; o aluno pode só ouvir |
| Partitura curta não condiz com o exercício | cada Pattern foi pensado para o exercício a que pertence (ver tabela) |
| Duas peças iguais no índice | ids únicos (`tec-*`), validação por `patterns.test.js` |
| Botão "Ouvir" sobrepõe o metrônomo | Nenhuma sobreposição nova: o Pattern é da própria peça, o aluno pode ouvir junto com o metrônomo ou sozinho |

## 6. Critérios de aceite

1. Na tela de detalhe da rotina, para cada exercício do piloto com
   `patternId`, aparece uma partitura (VexFlow).
2. Clique "Ouvir exemplo" toca a partitura.
3. Levadas do piloto (com Pattern atribuídos) aparecem com partitura +
   ouvir.
4. `npm test`, `lint`, `build` passam; nenhuma dependência nova,
   nenhuma migração.

## 7. Em aberto

- Como o aluno mantém o ritmo escolhendo o BPM (hoje, `pattern.bpm = 80` é
  fixo)? Decisão: fixo por agora; o botão "Ouvir" toca num BPM std 80.
- O que acontece em sessão mista (um exercício com partitura, outro
  sem)? Mostra a partitura só nos que têm, sem placeholder.
