# 12 Notas — catálogo com partitura tocável completa (implementação)

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-driven-development`
> (or `executing-plans` if the owner chooses inline). Steps use checkbox
> (`- [ ]`) syntax for tracking.

**Goal:** levar ao catálogo inteiro a experiência do piloto: todo
exercício que é, de fato, notável no app mostra inline uma partitura
curta com "Ouvir exemplo", sem navegação, nos cards das rotinas.

**Architecture:** conteúdo e catálogo apenas; nenhum runtime muda.
`src/data/patterns/tecnica.js` ganha 11 padrões novos (+1 reúso via
`esc-c-maior`); `src/data/patterns/leitura.js` (NOVO) ganha 2 padrões
(ritmo e claves); `exerciseCatalog.js` recebe `patternId` nos 21 itens
aplicados e a categoria nova `progressoes` (8 itens).

**Tech Stack:** React 19, VexFlow 5 (intocado), Web Audio (intocado),
node:test. **Nenhuma dependência nova.** Fora de escopo: motor, teclado,
MIDI, `APP_VERSION`, migração de estado, `PartituraScreen`.

**Spec:** `docs/superpowers/specs/2026-11-17-exercicios-catalogo-completo-design.md`

## Global Constraints

- Nenhuma alteração em `ScoreView`, `patternPlayer`, `PianoKeyboard`,
  `FallingNotes`, MIDI, migração de estado, `APP_VERSION`.
- Todo padrão é dado puro (`Pattern` de `src/lib/pattern.js`).
- Todos em Dó/Fá maior (ou seus afins), `timeSignature: "4/4"` — exceto
  `tec-valsa-34` (`"3/4"`). `stepsPerBeat: 4`, nível `"basico"` por
  padrão; `"intermediario"` só para voicings/shell/rootless/voz.
- IDs/tonic ASCII; cifres onde apropriado.
- `APP_VERSION` intocado; commits pequenos e por tarefa.

## Review Focus

1. **Padrão inválido entra no catálogo** → Task 2 e Task 3 estendem
   `patterns.test.js` com `isValidPattern`/`getPattern` por id;
   executores devem rodar a suíte completa.
2. **`patternId` quebrado/ausente em item novo** → assertion existente
   do catálogo varre todos os `patternId` (roda em todas as tarefas).
3. **Novo padrão muito longo (Hanon/Czerny/cromática >100 tickables)** →
   caem por aí, mas o transporte economiza DOM (janela de notas); não
   duplicar notas entre vozes senão o pentagrama fica feio.
4. **`midi: []` não renderiza** (StaveNote vazio explode) → `lei-ritmo` é
   escrito com uma altura única (Dó4) e só varia ritmo — nunca `[]`;
   assert plançado em `patterns.test.js` ("lei-ritmo usa uma única
   altura").
5. **Categoria `progressoes` quebra listas de filtro** → Task 4 verifica
   diretamente; tela "À esquerda/à direita" no editor de rotina absorve
   automaticamente.

---

### Task 1: criar `src/data/patterns/tecnica.js` (11 padrões novos)

**Files:**
- Modify: `src/data/patterns/tecnica.js`
- Test: `src/data/patterns/patterns.test.js`

**Interfaces:**
- Consumes: `BASE`, `TECNICA_PATTERNS` já exportados no arquivo.
- Produces: `TECNICA_PATTERNS` com 16 entradas (5 piloto + 11 novos),
  todas com `tags: ["tecnica"]`, `timeSignature: "4/4"` (exceto valsa)
  e `chords: []` onde linear ou cifres mínima onde harmônico.

Padrões novos (conteúdo essencial; executores completam com vel ≈ 0.7 e
acento em step 0 de cada compasso):

- `tec-escala-menor` — Dó menor natural (asc+desc) + harmônica,
  4 compassos, `mode: "minor"`, `level: "basico"`.
- `tec-hanon` — Hanon nº 1 (Dó, subindo com intervalos 1–3–4–5–6–5–4–3).
- `tec-czerny` — Czerny Op. 599 nº 1 (Dó, motif curto, 4 compassos).
- `tec-cromatica` — Escala cromática, 2 oitavas (C4..G5..C4).
- `tec-saltos` — Saltos/oitavas sobre tríades Dó/Fá/Sol.
- `tec-valsa-34` — Dó vals 3/4: baixo no 1, acorde nos 2/3.
- `tec-voice-leading` — C–Fmaj7–G7–C com menor movimento (cifres).
- `tec-shell-voicing` —
  Shell (1–3–7, omitir 5ª) C–F–G.
- `tec-rootless-voicing` — Dm7–G7–Cmaj7 rootless (cifres).
- `tec-acorde-quebrado-pedal` — C–E–G–C–G–E sobre C baixo por mão esquerda.
- `tec-passing-chord` — C–C#°–Dm–G7–C (passing dim.). `"intermediario"`.

- [ ] **Step 1:** criar os 11 padrões no arquivo, replicando o estilo de
  `tecnica.js` (chave `id`, `title`, `description` de uma linha).
- [ ] **Step 2:** adicionar teste em `patterns.test.js` (ids presentes
  via `getPattern`).
- [ ] **Step 3:** rodar `npm test` — esperado `fail 0`.
- [ ] **Step 4:** commit `feat(motor): padrões de técnica do ciclo completo`.

---

### Task 2: criar `src/data/patterns/leitura.js` — `lei-ritmo` + `lei-claves`

**Files:**
- Create: `src/data/patterns/leitura.js`
- Modify: `src/data/patterns/index.js`
- Test: `src/data/patterns/patterns.test.js`

**Interfaces:**
- Consumes: nada de fora do projeto (só dados puros).
- Produces: `LEITURA_PATTERNS` (array) + registro em `PATTERN_CATALOG`.

Conteúdo:
- `lei-ritmo` — 4 compassos, Dó 4 sempre, varia só ritmos (semínima,
  colcheia, síncopa simples). `midi` sempre `[60]`.
- `lei-claves` — 4 compassos, mão direita executa tudo; compassos 1–2
  na clave de sol, compassos 3–4 na mesma mão no grave (clave de fá).

- [ ] **Step 1:** escrever e exportar os dois padrões; atrelar em
  `src/data/patterns/index.js` como família `leitura`.
- [ ] **Step 2:** adicionar teste em `patterns.test.js`.
- [ ] **Step 3:** rodar `npm test` — esperado `fail 0`.
- [ ] **Step 4:** commit `feat(motor): leitura (ritmo/claves) no catálogo`.

---

### Task 3: `patternId` nos 14 exercícios (11 técnica + fidedigno)

**Files:**
- Modify: `src/data/exerciseCatalog.js`

**Interfaces:**
- Consumes: `PATTERN_CATALOG` via `getPattern` (assertion existente).
- Produces: `EXERCISE_CATALOG` com os 14 linkados.

Mapeamento (id de exercício → patternId):

| exercício | patternId | exercício | patternId |
|---|---|---|---|
| tec-escala-menor | tec-escala-menor | tec-cromatica | tec-cromatica |
| tec-hanon | tec-hanon | tec-saltos | tec-saltos |
| tec-czerny | tec-czerny | tec-escala-dol-polegar | **esc-c-maior** (reúso) |
| tec-valsa-34 | tec-valsa-34 | tec-acorde-quebrado-pedal | tec-acorde-quebrado-pedal |
| tec-voice-leading | tec-voice-leading | tec-passing-chord | tec-passing-chord |
| tec-shell-voicing | tec-shell-voicing | tec-rootless-voicing | tec-rootless-voicing |
| lei-ritmo | lei-ritmo | lei-claves | lei-claves |

- [ ] **Step 1:** aplicar as 14 ligações em `exerciseCatalog.js`.
- [ ] **Step 2:** rodar `npm test` — esperado `fail 0` (o teste existente
  valida todas as ligações).
- [ ] **Step 3:** commit `feat(exercícios): liga as partituras aos 14 novos`.

---

### Task 4: categoria `progressoes` + 8 itens novos no catálogo

**Files:**
- Modify: `src/data/exerciseCatalog.js`
- Test: `src/data/patterns/patterns.test.js`

**Interfaces:**
- Consumes: `PATTERN_CATALOG` (os 8 `prog-*` já existem).
- Produces: `EXERCISE_CATEGORIES` incluindo `progressoes` (entre
  `tecnica` e `leitura`), `EXERCISE_CATALOG` com os 8 novos itens
  (nomenclatura romana: "I–V–vi–IV" etc.). `minutes: 6`.

Mapeamento (IDs legados): prog-p-1-5-6-4, prog-p-2-5-1,
prog-p-1-4-5-1, prog-p-1-6-4-5, prog-p-1-6-2-5, prog-p-2-5-1-6,
prog-p-1-4-5-4, prog-p-1-4.

- [ ] **Step 1:** adicionar a categoria `progressoes` a
  `EXERCISE_CATEGORIES`; criar os 8 itens com patternId já válidos.
- [ ] **Step 2:** adicionar teste em `patterns.test.js` confirmando
  `category === "progressoes"` e validando o link via `getPattern`.
- [ ] **Step 3:** rodar `npm test` — esperado `fail 0`.
- [ ] **Step 4:** commit `feat(progressões): categoria nova com as 8 cadências tocáveis`.

---

### Task 5: verificação final + diário

- [ ] **Step 1:** `npm test` / `lint` / `build`. Esperado: `fail 0`,
  sem erros novos de lint, build ok.
- [ ] **Step 2:** smoke SSR do `RoutineDetailScreen` com os novos itens
  do catálogo (mesmo método usado no piloto; deletar artefatos depois).
- [ ] **Step 3:** acrescentar entrada no `docs/DIARIO.md` e commitar.
