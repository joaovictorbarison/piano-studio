# Synthesia melhorias (inspiradas no Orfeo) — Plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans
> na mesma sessão, ou superpowers:subagent-driven-development. Passos com
> `- [ ]` para rastrear.

**Goal:** Entregar na vista de notas caindo: linha de ataque em 0,8, janela
de leitura maior (4 s com zoom 2/4/6), faixa de mão nas barras, linhas de
compasso e tecla que acende sozinha durante a execução.

**Architecture:** Nada de motor novo: a matemática de altura de barra e
distância já existe (`stepsPerBar`, `stepTimeSeconds`, `patternToEvents`);
a vista passa a usar uma razão de ataque fixa e uma janela em segundos
configurável por um estado local da tela; a detecção de "notas soando
agora" é uma função pura sobre os eventos do padrão, consumida em
`PartituraScreen` para realçar a tecla.

**Tech Stack:** React 19 · Tailwind v4 · VexFlow 5 (inalterado) ·
`node --test` · zero dependência nova.

**Spec:** `docs/superpowers/specs/2026-11-16-synthesia-melhorias-orfeo-design.md`
(leia antes — Decisão 1–4 e Seção 4).

## Global Constraints

- **Código do Orfeo não entra no repositório** (GPLv3 — só técnicas).
- **`state.pieces` inalterado**, `APP_VERSION` intocado, nenhuma tela
  nova, nenhuma dependência nova.
- Linha de ataque fixa: `PLAYHEAD_RATIO = 0.8` — constante, não prop.
- Janela de leitura do padrão: **4 s** (2/4/6 selecionados por botões
  –/+, sem persistência). `pxPorMs = (height * 0.8) / (windowSeconds * 1000)`.
- Faixa de mão: 2 px `bg-white/55`; esquerda-branca à esquerda (mão
  esquerda), direita-branca à direita (mão direita); só quando a barra tiver
  largura ≥ 6 px.
- Linhas de compasso: 1px, `bg-slate-800`, **atrás** das barras; posição
  `(stepTimeSeconds(pattern, bar * stepsPerBar(pattern), bpm) * 1000 - elapsedMs) * pxPorMs / 1`
  → na verdade `(inicioDoCompassoMs - elapsedMs) * pxPorMs`, com a mesma
  dobra pré-roll do resto da vista; clipped naturalmente.
- Tecla que acende sozinha: união `[...pressed manual, ...soando agora]`
  passada ao `PianoKeyboard`. `soando agora` = eventos com
  `timeSec ≤ elapsedSec < timeSec + durSec`.
- `npm test`, `npm run lint`, `npm run build` passam em toda tarefa com
  código.

## Review Focus

1. **Barra nasce fora da vista na troca de zoom** (2 s → linhas de compasso
   perto do ataque ficam estranhas; 6 s → barras muito finas) → o zoom é
   estado local e `pxPorMs` recalcula — sem recriar transporte; teste à
   mão: trocar zoom durante a peça.
2. **Retrocompatibilidade da vista nos padrões atuais** (Ciranda 59n,
   Atirei 41n, Hino 157n): com `PLAYHEAD_RATIO = 0.8` e janela 4 s, o
   primeiro barra pode nascer dentro da vista — legítimo; a vista nunca
   pode quebrar em patterns com anacruse (steps iniciais < janela).
3. **Tecla "soando" sobrepõe a tecla manualmente pressionada** (o aluno
   segura e solta; o array de exibição pode ficar velho) → a fusão é
   união + filtro do `pressed` manual sempre que a tela recalcula; o
   pressionado manual do aluno tem prioridade quando o estado muda.
4. **Linha de compasso por cima das barras** → ordem de empilhamento
   (z-index) errada → as linhas entram como camada `z-0` e as barras
   `z-[1]`; a linha de ataque atual `z-10` continua sobre tudo.
5. **Tecla acendendo no "Esperar" antes de o checkpoint fechar** —
   regra: a tecla acende só para notas cujo `timeSec` já passou (no modo
   espera, o tempo só anda quando o aluno toca os checkpoints, então a
   nota fica "soando" por sua duração a partir de quando soa de verdade).

---

### Task 1: `src/lib/soundingNow.js` — eventos soando num instante

**Files:**
- Create: `src/lib/soundingNow.js`
- Criar teste: `src/lib/soundingNow.test.js`

**Interfaces:**
- Produces (consumido pela Task 3):

```js
/**
 * Quais alturas estão soando no instante `timeSec`.
 * @param {Array<{ midi: number, timeSec: number, durSec: number }>} events
 *   Saída de `patternToEvents(pattern, bpm)`.
 * @param {number} timeSec
 * @returns {number[]} alturas cujo intervalo [timeSec, timeSec+durSec) contém o instante.
 */
export function soundingNow(events, timeSec) {}
```

- [ ] **Passo 1: RED** — em `soundingNow.test.js` (`node:test`, PT):
  1. Evento única ativa em `t = timeSec` e em `t = timeSec + durSec − ε` → `[60]`.
  2. Evento silenciada logo após `t = timeSec + durSec` → `[]`.
  3. Acorde (3 eventos, mesmo tempo) → 3 alturas devolvidas, ordem estável
     (ordenação numérica).
  4. Notas consecutivas que se sobrepõem (60 dura 2 s, começa em 0; 64
     começa em 1 s): em `t = 1.5` devolve as duas, ordenadas → `[60, 64]`.
  5. Lista vazia devolve `[]`.
- [ ] **Passo 2:** `node --test src/lib/soundingNow.test.js` — falha (módulo
      não existe).
- [ ] **Passo 3 (GREEN):** implementar com um único `filter`.
- [ ] **Passo 4:** `node --test src/lib/soundingNow.test.js` → PASS;
      `node --test` inteiro verde. Commit:
      `feat: soundingNow — eventos soando num instante`.

---

### Task 2: `FallingNotes.jsx` — 0.8, janela em segundos, faixa de mão, linhas de compasso

**Files:**
- Modify: `src/components/FallingNotes.jsx`

**Interfaces:**
- Prop nova `windowSeconds?: number` (2 | 4 | 6, default 4).
- Constante `PLAYHEAD_RATIO = 0.8` (não prop).
- `pxPorMs = (height * PLAYHEAD_RATIO) / (windowSeconds * 1000)`.

**Detalhes:**
- `distanciaPx = (note.startMs - decorridoMs) * pxPorMs` onde
  `decorridoMs = elapsedMs` (ms, negativo no pré-roll) — fórmula idêntica
  à atual, só troca a janela.
- Altura da barra = `max(MIN_BAR_HEIGHT, durMs * pxPorMs)` (inalterada).
- A linha de ataque fica em `height * PLAYHEAD_RATIO` — corrige a régua
  âmbar (`bottom = height * 0.8` em px) e as barras-alvo correspondentemente.
- Faixa de mão: span absoluto, `left-0` (LH → azul) ou `right-0` (RH → âmbar),
  `bg-white/55`, largura `2px`, `rounded-full`? — só 2px retângulo; altura
  100%. Só renderiza se a barra tiver `≥ 6px` de largura.
- Linhas de compasso: para `b` em `1..pattern.bars`:
  `bottomPx = (stepTimeSeconds(pattern, b * stepsPerBar(pattern), bpm) * 1000 - decorridoMs) * pxPorMs`;
  renderiza `absolute inset-x-0 z-0 h-px bg-slate-800` (só quando a
  distância estiver em `(−20, +height)`).
- A linha de ataque existente mantém `z-10` (sobre tudo).
- Descarte intencional: qualquer parte de `janelaMs` remanescente.
- Zero deste arquivo no estado global.

- [ ] **Passo 1:** implementar os 4 itens; verificar visualmente com
      `npm run dev` (Ciranda em «Caindo», zoom permanece 4 s por padrão).
- [ ] **Passo 2:** `npm test` + `npm run lint` → verdes.
- [ ] **Passo 3:** commit:
      `feat: notas caindo — ataque em 0.8, janela em segundos, faixa de mão, linhas de compasso`

---

### Task 3: `PartituraScreen.jsx` — zoom e tecla acendendo sozinha

**Files:**
- Modify: `src/screens/PartituraScreen.jsx`

**Interfaces:** consome `soundingNow` da Task 1; passa `windowSeconds` à
View (Task 2); funde `pressed` manual com `soandoAgora`.

**Detalhes:**
- Novo estado `windowSeconds` (2 | 4 | 6), default 4.
- A linha de controles (ao lado de Ouvir/Esperar) recebe dois botões –/+
  e uma legenda `{windowSeconds} s` — aria-label `"Zoom na leitura (segundos)"`,
  limites e clamp no array `[2,4,6]`.
- Memo de eventos: `const eventos = useMemo(() => patternToEvents(pattern, bpm), [pattern, bpm]);`
- `const soando = useMemo(() => soundingNow(eventos, elapsedMs / 1000), [eventos, elapsedMs]);`
- `const pressedExibidos = useMemo(() => [...new Set([...pressed, ...soando])], [pressed, soando]);`
- `PianoKeyboard` recebe `pressed={pressedExibidos}`.
- `handleVoltar`/`onFinish` inalterados.

- [ ] **Passo 1:** implementar; verificar à mão:
  - Zoom 2 s → 4 s → 6 s em "Ouvir" — sem reiniciar a música, só a leitura muda.
  - Teclado acende sozinho na execução.
  - Voltar da partitura continua em Biblioteca (comportamento herdado — não alterar).
- [ ] **Passo 2:** `npm test`, `npm run lint`, `npm run build` verdes.
- [ ] **Passo 3:** commit:
      `feat: zoom na janela de leitura + teclado acende sozinho`
