# F3-02 — Memória de BPM por exercício

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada exercício (catálogo ou digitado) lembra o último BPM usado; ao abrir a sessão ou avançar para ele, o metrônomo vai sozinho para esse andamento — sem flag, sem botão, sem tocar no áudio.

**Architecture:** memória em `settings.bpmByExercise` (opcional, sem migração), chave por `exercise:<id>` (catálogo) ou `name:<nome normalizado>` (digitado); um módulo puro `src/lib/exerciseBpm.js` concentra chave e normalização; `<Metronome>` ganha a prop opcional `bpmSignal={{ bpm, id }}` aplicada por `useEffect` (sem remount); `SessionScreen` envia o sinal na troca de exercício e grava a memória ao avançar/concluir; `App.jsx` faz merge no estado e o efeito de persistência existente salva.

**Tech Stack:** React 19, JavaScript ESM, `node:test` para testes unitários, Vite.

**Spec:** `docs/superpowers/specs/2026-11-18-memoria-de-bpm-por-exercicio-design.md`

## Global Constraints

- Não tocar em `src/lib/metronome.js` (motor de áudio), nem em `pianoKeyboard`, `FallingNotes`, `MidiFile`, `midiToPattern`.
- Não usar `key={...}` para remount do metrônomo; a prop `bpmSignal` aplica via `useEffect`.
- `APP_VERSION` não muda; campo novo é opcional (`settings.bpmByExercise` ausente = `{}`).
- Sem chrome novo: nenhum botão, chip ou texto na UI.
- Backing tracks e Levadas não ganham o comportamento (não passam `bpmSignal`).
- Sem "tap tempo". Sem dependência nova.
- Valores de BPM válidos: número finito, clampado a 40–220 (`clampBpm`).
- Teto de 200 entradas em `bpmByExercise`; excedente: descarta as mais antigas (mantém as últimas inseridas).
- Testes em `node:test` no padrão do projeto (`import test from "node:test"; import assert from "node:assert/strict";`).

## Review Focus (falhas não cobertas pelo spec, prioridade decrescente)

1. Valor inválido como chave de tempo: `"150"` deve virar 150; `"abc"` deve ser descartado (não virar DEFAULT_BPM). → teste em Task 1.
2. Exercício digitado só com símbolo (`"!!!"`) ou nome vazio: chave `name:` vazia deve retornar `null` (nada gravado, nada quebra). → teste em Task 1.
3. Item de catálogo com nome vazio/`""` mas `exerciseId` presente: chave por id. → teste em Task 1.
4. `isValidState` com `settings` sem `bpmByExercise` (dados antigos): continua válido; `loadState` não quebra. → teste em Task 2.
5. Prática livre com `items: []`: nenhuma memória é lida ou gravada; sessão funciona como antes. → verificação manual em Task 3 (Playwright),
   e o `useEffect` do `bpmSignal` não pode disparar sem sinal.

---

### Task 1: `exerciseBpmKey` e `normalizeBpmMemory` (módulo puro)

**Files:**
- Create: `src/lib/exerciseBpm.js`
- Create: `src/lib/exerciseBpm.test.js`

**Interfaces:**
- Produces: `exerciseBpmKey(item) → string | null` — chave da memória (`"exercise:<exerciseId>"` ou `"name:<nome normalizado>"`); `null` se nenhum dos dois existir.
- Produces: `normalizeExerciseName(value) → string` — minúsculas, sem acentos, espaços colapsados, sem bordas.
- Produces: `normalizeBpmMemory(value) → Record<string, number>` — descarta chaves vazias/longas (>64 chars) e valores não-finitos; valores numéricos (inclusive `"150"`) são clampados a 40–220; máximo 200 entradas (mantém as últimas 200 em ordem de inserção).
- Produces: `MAX_BPM_MEMORY_ENTRIES = 200`.
- Consumed by Tasks 2 and 3.

- [ ] **Step 1: escrever os testes (`exerciseBpm.test.js`)**

```js
test("exerciseBpmKey usa exerciseId quando presente", () => {
  assert.equal(
    exerciseBpmKey({ exerciseId: "hanon-1", name: "qualquer coisa" }),
    "exercise:hanon-1",
  );
});

test("exerciseBpmKey normaliza nome digitado", () => {
  assert.equal(exerciseBpmKey({ name: "  Escala Cromática " }), "name:escala cromatica");
  assert.equal(exerciseBpmKey({ name: "TRÍO  de   Cordas" }), "name:trio de cordas");
  assert.equal(exerciseBpmKey({ name: "" }), null);
  assert.equal(exerciseBpmKey({ name: "!!!", exerciseId: "" }), null);
  assert.equal(exerciseBpmKey(null), null);
});
```

```js
test("normalizeBpmMemory aceita números e strings numéricas, descarta o resto", () => {
  assert.deepEqual(
    normalizeBpmMemory({ a: 90, b: "150", c: "abc", d: Number.POSITIVE_INFINITY, e: 999 }),
    { a: 90, b: 150, e: 220 }, // clamp 220; "abc" e Infinity descartados
  );
  assert.deepEqual(normalizeBpmMemory("não é objeto"), {});
  assert.deepEqual(normalizeBpmMemory(null), {});
});

test("normalizeBpmMemory descarta chaves vazias ou longas demais", () => {
  const out = normalizeBpmMemory({ "": 60, "x".repeat(65): 100, ok: 90 });
  assert.deepEqual(out, { ok: 90 });
});

test("normalizeBpmMemory limita a 200 entradas guardando as últimas", () => {
  const input = {};
  for (let i = 0; i < 205; i += 1) input[`k${i}`] = 60 + (i % 100);
  assert.equal(Object.keys(normalizeBpmMemory(input)).length, 200);
  assert.equal(normalizeBpmMemory(input).k204, 60 + (204 % 100));
  assert.equal(normalizeBpmMemory(input).k0, undefined);
});
```

- [ ] **Step 2: rodar e ver falhar**

Run: `npm test -- --test-name-pattern "exerciseBpm|normalizeBpmMemory" 2>&1 | tail -20`
Expected: falha com "exerciseBpm is not a module" / funções indefinidas.

- [ ] **Step 3: implementar `src/lib/exerciseBpm.js`**

```js
export const MAX_BPM_MEMORY_ENTRIES = 200;

export function normalizeExerciseName(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")  // remover acentos (faixa de marcas combinantes)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}
```

Use o range unicode literal `\u0300-\u036f` (escreva como escape, não como caracteres literais).
Implementar `exerciseBpmKey(item)` e `normalizeBpmMemory(value)` conforme a Interfaces:
- `exerciseBpmKey`: `String(item?.exerciseId ?? "").trim()` primeiro; senão `normalizeExerciseName(item?.name)`; chave vazia → `null`.
- `normalizeBpmMemory`: iterar `Object.entries`; chave precisa ficar não-vazia e `length <= 64`; valor via `Number(value)`, ignorar se não for finito; `clampBpm` do `./metronome.js` para o clamp; manter ordem e cortar com `slice(-MAX_BPM_MEMORY_ENTRIES)` no fim.

- [ ] **Step 4: rodar e ver passar**

Run: `npm test -- --test-name-pattern "exerciseBpm|normalizeBpmMemory" 2>&1 | tail -10`
Expected: PASS.

- [ ] **Step 5: commit**

```bash
git add src/lib/exerciseBpm.js src/lib/exerciseBpm.test.js
git commit -m "feat(exercicio): chave e normalização da memória de BPM por exercício"
```

---

### Task 2: `settings.bpmByExercise` em `createSettings` (domain)

**Files:**
- Modify: `src/domain.js` (constante `createSettings`, ~linha 755)
- Modify: `src/domain.test.js`

**Interfaces:**
- Consumes: `normalizeBpmMemory` (Task 1).
- Produces: `createSettings(input)` passa a devolver `bpmByExercise: Record<string, number>` — ausente na entrada ⇒ `{}`; ligado via `normalizeBpmMemory(input.bpmByExercise)`.

- [ ] **Step 1: escrever os testes**

```js
test("createSettings devolve bpmByExercise vazio por padrão e normaliza o que vem", () => {
  assert.deepEqual(createSettings().bpmByExercise, {});
  assert.deepEqual(
    createSettings({ bpmByExercise: { a: 90, b: "abc", c: 300 } }).bpmByExercise,
    { a: 90, c: 220 },
  );
});

test("isValidState aceita settings sem bpmByExercise (dados antigos)", () => {
  const state = createEmptyState(); // mesmo helper do teste de isValidState existente
  delete state.settings.bpmByExercise;
  assert.equal(isValidState(state), true);
});
```

(Verificar `createInitialState` nos testes existentes; usa-se o mesmo helper que `isValidState aceita estado criado pelo próprio app` já usa. `normalizeState` trata o campo ausente porque `createSettings` faz `?? {}`.)

- [ ] **Step 2: rodar e ver falhar**

Run: `npm test -- --test-name-pattern "bpmByExercise" 2>&1 | tail -10`
Expected: FAIL (campo inexistente / assertiva errada).

- [ ] **Step 3: implementar**

Em `src/domain.js`, no `createSettings(input = {})`, adicionar:

```js
import { normalizeBpmMemory } from "./lib/exerciseBpm.js";  // no bloco de imports do topo
...
    bpmByExercise: normalizeBpmMemory(input.bpmByExercise),
```

E atualizar **todas** as asserções `deepEqual` existentes que comparam o objeto `settings` inteiro para incluir `bpmByExercise: {}` (grep `settings: {` em `domain.test.js` e `App.jsx` — só `domain.test.js` tem asserções de teste; o resto usa spread).

- [ ] **Step 4: rodar e ver passar (suite inteira)**

Run: `npm test 2>&1 | grep -E "^ℹ (tests|pass|fail)"`
Expected: 386+ passando, 0 falhas.

- [ ] **Step 5: commit**

```bash
git add src/domain.js src/domain.test.js
git commit -m "feat(exercicio): settings lembra bpmByExercise (opcional, sem migração)"
```

---

### Task 3: follow-through na sessão (sinal no metrônomo + gravar memória)

**Files:**
- Modify: `src/components/Metronome.jsx` (nova prop opcional `bpmSignal`)
- Modify: `src/screens/SessionScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `exerciseBpmKey` (Task 1), `settings.bpmByExercise` (Task 2).
- Produces (Metronome): prop opcional `bpmSignal={{ bpm: number, id: number | string }} | null`. Efeito: `useEffect(() => { if (!bpmSignal || !Number.isFinite(Number(bpmSignal.bpm))) return; setBpm(clampBpm(Number(bpmSignal.bpm))); }, [bpmSignal]);` — dependência no objeto inteiro; cada troca de exercício recria o objeto.
- Produces (SessionScreen): prop opcional `exerciseBpmMemory` (default `{}`) e `onExerciseBpmRecord` (default null). Grava na troca de exercício e na conclusão.
- Produces (App): handler `recordExerciseBpms(entries)` — merge em `state.settings.bpmByExercise`; passa `exerciseBpmMemory` e `onExerciseBpmRecord` para `<SessionScreen>`.

- [ ] **Step 1: Metronome — adicionar `bpmSignal`**

Assinatura: `export function Metronome({ ..., onCollapse = null, bpmSignal = null })`.
Adicionar **um** `useEffect` (junto dos outros efeitos de sync) exatamente com a leitura de `clampBpm` já importada. Sem outras mudanças; backing tracks/levadas não passam a prop.

- [ ] **Step 2: SessionScreen — sinal e gravação**

Importar `exerciseBpmKey` de `../lib/exerciseBpm.js` e `clampBpm` de `../lib/metronome.js` (se ainda não importado).

Dentro do componente, derivar (após `currentItem`):

```js
const rememberedBpm = currentItem
  ? exerciseBpmMemory?.[exerciseBpmKey(currentItem)] ?? null
  : null;
const bpmSignal = rememberedBpm ? { bpm: rememberedBpm, id: itemIndex } : null;
```

Passar `bpmSignal={bpmSignal}` para `<Metronome>`.

Extrair e usar na troca de exercício e na conclusão:

```js
const flushCurrentItemBpm = useCallback(() => {
  if (!currentItem || !onExerciseBpmRecord) return;
  const key = exerciseBpmKey(currentItem);
  const bpm = metronomeSettingsRef.current?.bpm;
  if (!key || !Number.isFinite(Number(bpm))) return;
  onExerciseBpmRecord({ [key]: clampBpm(Number(bpm)) });
}, [currentItem, onExerciseBpmRecord]);
```

Chamar `flushCurrentItemBpm()` no topo de `handleNext` (antes de avançar/concluir) e no topo de `finishSession`. Idempotente por se tratar de merge do mesmo valor.

- [ ] **Step 3: App.jsx — merge e passagem**

Adicionar handler (junto de `startRoutine`):

```js
const recordExerciseBpms = (entries) => {
  if (!entries || typeof entries !== "object") return;
  setState((previous) => ({
    ...previous,
    settings: {
      ...previous.settings,
      bpmByExercise: {
        ...(previous.settings.bpmByExercise ?? {}),
        ...entries,
      },
    },
  }));
};
```

E no `<SessionScreen>`:

```jsx
<SessionScreen
  ...
  exerciseBpmMemory={state.settings.bpmByExercise ?? {}}
  onExerciseBpmRecord={recordExerciseBpms}
/>
```

- [ ] **Step 4: verificar no navegador (Playwright)**

Fluxo: onboarding → criar rotina com dois exercícios de catálogo (Hanon e "Escala cromática" ou outra do catálogo) → iniciar sessão → ajustar BPM 60 no Hanon → avançar → ajustar BPM 140 na escala → concluir. Reabrir a rotina → Hanon abre com 60; avançar → 140. Verificar via screenshot do número BPM nos dois estados.

Run: o mesmo roteiro headless de sempre (`with_server.py` + script Playwright em `.superpowers/sdd/`).
Expected: BPM muda sozinho na troca; nenhum console error; `./lint` e `npm test` e `npm run build` verdes; remover o script e os PNGs de verificação depois (o gitignore cobre).

Os warnings pré-existentes de `App.jsx:222`/`ExerciseScore.jsx` continuam permitidos.

- [ ] **Step 5: commit**

```bash
git add src/components/Metronome.jsx src/screens/SessionScreen.jsx src/App.jsx
git commit -m "feat(exercicio): a sessão segue a memória de BPM do exercício (automático)"
```

---

### Task 4: documentação e status

**Files:**
- Modify: `docs/PLANO-DESENVOLVIMENTO.md`
- Modify: `docs/DIARIO.md`

- [ ] **Step 1: atualizar `PLANO-DESENVOLVIMENTO.md`**

- Na tabela F3 (seção 7): F3-01 → **Concluída** (subdivisões, sons e tela cheia entregues em 18/11/2026; tap tempo rejeitado pelo dono — não implementar); F3-02 → **Concluída** (entrega desta PR).
- Seção "Próxima entrega" (item 4 do bloco de fecho): substituir por F3-07 (escalas/acordes no teclado visual — depende da pausa do teclado do dono), F3-10; nota de que F3-09 foi descartado por não interessar.
- Remover menção a "tap tempo" como pendência; manter a decisão documentada.

- [ ] **Step 2: atualizar `docs/DIARIO.md`** com a entrada da sessão (F3-02 + a correção de design do metrônomo já registrada).

- [ ] **Step 3: commit**

```bash
git add docs/PLANO-DESENVOLVIMENTO.md docs/DIARIO.md
git commit -m "docs(plano): F3-01 e F3-02 concluídas; tap tempo descartado pelo dono"
```
