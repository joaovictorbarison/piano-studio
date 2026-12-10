# Mais baterias prontas pure-data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acrescentar 4 backing tracks de bateria pure-data (`samba-rock`, `marcha-popular`, `funk-backbeat`, `reggae-one-drop`) às 6 existentes, com BPM ajustável sem mudança de tom, sem novo áudio/licença.

**Architecture:** Entradas novas só em `GROOVES`; `GROOVE_IDS` e `getGroove` derivam automaticamente; `DrumPlayer` + `groove.js` + kits CC0 embutidos permanecem inalterados; teste de catálogo expandido verifica shape, instrumentos válidos por kit e `pickSample`. BPM muda `secondsPerBeat`, reagendando hits; tom das amostras não muda.

**Tech Stack:** JavaScript ESM, React 19, Node test runner, Web Audio `DrumPlayer`, kit `stick` CC0 existente; Vite; oxlint.

**Spec:** `docs/superpowers/specs/2026-12-07-mais-grooves-design.md`

## Global Constraints

- Só peças/scope desta rodada; não commitar; não resolver alterações pendentes dos PDFs.
- pt-BR; repo offline-first; sem push/PR salvo pedido.
- `GROOVES` pure data; `timeSignature: "4/4"`; `bars: 2`; `swing: 0.5`.
- Eventos `at` em tempos absolutos `[0, 8)`; `.5` permite colcheias; `at` integer tempos; `vel` em `(0, 1]`.
- `bpm.min`, `bpm.default`, `bpm.max` dentro de `MIN_BPM = 40`, `MAX_BPM = 220`; `min <= default <= max`.
- `min`/`max`/`clampBpm` transporte 40–220; `MIN_AUDIO_BPM=40`, `MAX_AUDIO_BPM=220` faixas externas.
- `kit: "stick"`; instrumentos permitidos no kit: `kick`, `snare`, `hatClosed`, `hatOpen`, `hatFoot`, `ride`, `crash` + `shared.crossstick`; `EIGHTHS`, `event`, `hatVel` já existem.
- Instrumento fora do kit → `pickSample` `""`; evento não soa; `DrumPlayer` não cria fallback arbitrário.
- Sem novo asset em `public/audio/drums`, sem atribuição nova, sem `docs/LICENCAS.md`, sem mudar `DrumPlayer`, `groove.js`, `patternPlayer`, `Pattern`, VexFlow, áudio externo, transporte.
- Sem 3/4; sem padrões alegadamente autênticos. `samba-rock` = aproximação 4/4, não samba batucada; `marcha-popular` = marcha genérica; `reggae-one-drop` one-drop; `funk-backbeat` backbeat sincopado.
- Não reescrever docs históricos `docs/superpowers`; só comentário `os seis grooves prontos` na tela atual.
- Descrições curtas em pt-BR; ids estáveis ASCII.

## Review Focus

1. **Instrumento fora do kit / kit errado** (`brush` vs `stick`, `crossstick` disponível só em `shared`, `hatOpen` indisponível em `brush`): evento não toca. Teste `DRUM_SAMPLE_MANIFEST[kit] + shared` + `pickSample(...) !== ""` para todo evento; teste instrumento inválido retorna `""`.
2. **`at` fora de `[0, 8)` / fim de ciclo** (`at=8`, `at=-0.5`, `at=7.5`, `at=4`, `at=4.5`, `bars=2`): evento perdido/duplicado no segundo compasso. Teste todo `at` finito em `[0,8)`, `at=4+x` no compasso 2, limite `at=7.5`, rejeitar/verificar `at=8`. Padrão gerado não contém fora da faixa.
3. **BPM fora de 40–220 / default fora de min–max / BPM não inteiro** (40, 220, 41.5, 39, 221, min/max invertidos): contagem incorreta ou tempo inválido. Teste `min >= 40`, `max <= 220`, `min <= default <= max`, `min/max/default` válidos por groove novo + `clampBpm(39)===40`, `clampBpm(221)===220` se testar transporte. Padrão deve afirmar BPM não muda `playbackRate` por hit salvo humanização interna.
4. **Swing acidental em contratempo** (`.5`, `.66`, `1.5`, `2.5`; `swing=0.5` vs `0.66`): contratempo movido inesperadamente. Teste `applySwing(at, 0.5)===at` e `groove.swing===0.5` nos 4 novos; nenhum contratempo alterado silenciosamente.
5. **Amostra ausente/arquivo quebrado em runtime** (`""`, buffer não carregado, extensão errada, URL inexistente, sample layer/rr ausente): `DrumPlayer` `if (!buffer) continue`; som some, metrônomo segue. Teste `pickSample` retorna URL `.wav` esperada + `existsSync` nos arquivos gerados por `pickSample` em `public/`, para todo evento + `DRUM_SAMPLE_MANIFEST`. Runtime `loadDrumKit` falha fechado com erro amigável; não mudar este comportamento.

## File Structure

- `src/data/grooveCatalog.js` — catálogo puro; acrescenta 4 entradas no final; reutiliza `event`, `EIGHTHS`, `hatVel`; exporta `GROOVES`, `GROOVE_IDS`, `getGroove`.
- `src/data/grooveCatalog.test.js` — contrato de catálogo; atualiza contagem/ids; verifica shape + instrumentos + `pickSample`; testes BPM/swing/sample.
- `src/screens/BackingTracksScreen.jsx` — só comentário interno; nenhuma mudança de renderização.
- `docs/superpowers/specs/2026-12-07-mais-grooves-design.md` — spec aprovado.
- `docs/superpowers/plans/2026-12-07-mais-grooves.md` — este plano.

---

### Task 1: Acrescentar `samba-rock`

**Files:**
- Modify: `src/data/grooveCatalog.js`
- Test: `src/data/grooveCatalog.test.js`

**Interfaces:**
- Consumes: `event`, `EIGHTHS`, `hatVel`, `GROOVES`
- Produces: `getGroove("samba-rock")` com `kit:"stick"`, `bpm.default=100`, `pattern` 4/4

- [ ] **Step 1: Write the failing test**

Acrescentar `"samba-rock"` à lista esperada de `GROOVE_IDS`, `GROOVES.length === 10`, e verificar:

```js
const groove = getGroove("samba-rock");
assert.equal(groove.name, "Samba-rock");
assert.equal(groove.kit, "stick");
assert.deepEqual(groove.bpm, { min: 80, default: 100, max: 150 });
assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === 2.5));
assert.ok(groove.pattern.some((e) => e.inst === "snare" && e.at === 1));
assert.ok(groove.pattern.some((e) => e.inst === "hatClosed" && e.at === 7.5));
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: FAIL com `GROOVES.length` 6 != 10 e `getGroove("samba-rock")` `null`.

- [ ] **Step 3: Implement `samba-rock` in `GROOVES`**

Append:

```js
{
  id: "samba-rock",
  name: "Samba-rock",
  description:
    "Samba-rock em 4/4 com caixa nos tempos 2 e 4 e bumbo sincopado. Aproximação em bateria.",
  kit: "stick",
  timeSignature: "4/4",
  swing: 0.5,
  bpm: { min: 80, default: 100, max: 150 },
  bars: 2,
  pattern: [
    event(0, "kick", 0.72),
    event(2.5, "kick", 0.45),
    event(4, "kick", 0.72),
    event(6.5, "kick", 0.45),
    ...[1, 3, 5, 7].map((at) => event(at, "snare", 0.8)),
    ...EIGHTHS.map((at) =>
      event(at, "hatClosed", hatVel(at), { accent: Number.isInteger(at) }),
    ),
  ],
},
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: this task's assertions PASS; global count test already accounts `samba-rock`; other 3 ids still fail until Tasks 2–4.

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

```bash
git add src/data/grooveCatalog.js src/data/grooveCatalog.test.js
git commit -m "feat: add samba-rock drum groove"
```

### Task 2: Acrescentar `marcha-popular`

**Files:**
- Modify: `src/data/grooveCatalog.js`
- Test: `src/data/grooveCatalog.test.js`

**Interfaces:**
- Consumes: output `GROOVES` Task 1 + `event`, `EIGHTHS`, `hatVel`
- Produces: `getGroove("marcha-popular")`, `bpm.default=110`

- [ ] **Step 1: Write the failing test**

```js
const groove = getGroove("marcha-popular");
assert.equal(groove.name, "Marcha");
assert.deepEqual(groove.bpm, { min: 80, default: 110, max: 160 });
assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === 0));
assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === 4));
assert.ok(groove.pattern.some((e) => e.inst === "snare" && e.at === 3));
assert.ok(groove.pattern.some((e) => e.inst === "crash" && e.every === 8));
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: FAIL `getGroove("marcha-popular")` `null`.

- [ ] **Step 3: Implement `marcha-popular`**

Append:

```js
{
  id: "marcha-popular",
  name: "Marcha",
  description:
    "Marcha popular 4/4: bumbo em 1 e 3, caixa em 2 e 4 e hi-hat em colcheias.",
  kit: "stick",
  timeSignature: "4/4",
  swing: 0.5,
  bpm: { min: 80, default: 110, max: 160 },
  bars: 2,
  pattern: [
    ...[0, 4].map((at) => event(at, "kick", 0.75)),
    ...[1, 3, 5, 7].map((at) => event(at, "snare", 0.8)),
    ...EIGHTHS.map((at) =>
      event(at, "hatClosed", hatVel(at), { accent: Number.isInteger(at) }),
    ),
    event(0, "crash", 0.45, { every: 8 }),
  ],
},
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: `marcha-popular` assertions PASS.

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

```bash
git add src/data/grooveCatalog.js src/data/grooveCatalog.test.js
git commit -m "feat: add marcha-popular drum groove"
```

### Task 3: Acrescentar `funk-backbeat`

**Files:**
- Modify: `src/data/grooveCatalog.js`
- Test: `src/data/grooveCatalog.test.js`

**Interfaces:**
- Consumes: output Tasks 1–2 + `event`, `EIGHTHS`
- Produces: `getGroove("funk-backbeat")`, `bpm.default=100`

- [ ] **Step 1: Write the failing test**

```js
const groove = getGroove("funk-backbeat");
assert.equal(groove.name, "Funk");
assert.deepEqual(groove.bpm, { min: 80, default: 100, max: 130 });
for (const at of [0, 0.5, 2.5, 4, 4.5, 6.5]) {
  assert.ok(groove.pattern.some((e) => e.inst === "kick" && e.at === at));
}
assert.ok(groove.pattern.some((e) => e.inst === "snare" && e.at === 5));
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: FAIL `getGroove("funk-backbeat")` `null`.

- [ ] **Step 3: Implement `funk-backbeat`**

Append:

```js
{
  id: "funk-backbeat",
  name: "Funk",
  description:
    "Funk em 4/4 com síncope no bumbo e caixa em 2 e 4.",
  kit: "stick",
  timeSignature: "4/4",
  swing: 0.5,
  bpm: { min: 80, default: 100, max: 130 },
  bars: 2,
  pattern: [
    event(0, "kick", 0.72),
    event(0.5, "kick", 0.45),
    event(2.5, "kick", 0.55),
    event(4, "kick", 0.72),
    event(4.5, "kick", 0.45),
    event(6.5, "kick", 0.55),
    ...[1, 3, 5, 7].map((at) => event(at, "snare", 0.8)),
    ...EIGHTHS.map((at) =>
      event(at, "hatClosed", Number.isInteger(at) ? 0.45 : 0.55, {
        accent: !Number.isInteger(at),
      }),
    ),
  ],
},
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: `funk-backbeat` assertions PASS.

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

```bash
git add src/data/grooveCatalog.js src/data/grooveCatalog.test.js
git commit -m "feat: add funk-backbeat drum groove"
```

### Task 4: Acrescentar `reggae-one-drop`

**Files:**
- Modify: `src/data/grooveCatalog.js`
- Test: `src/data/grooveCatalog.test.js`

**Interfaces:**
- Consumes: output Tasks 1–3 + `event`, `EIGHTHS`
- Produces: `getGroove("reggae-one-drop")`, `bpm.default=80`

- [ ] **Step 1: Write the failing test**

```js
const groove = getGroove("reggae-one-drop");
assert.equal(groove.name, "Reggae one-drop");
assert.deepEqual(groove.bpm, { min: 60, default: 80, max: 110 });
assert.deepEqual(
  groove.pattern.filter((e) => e.inst === "kick").map((e) => e.at),
  [2, 6],
);
assert.deepEqual(
  groove.pattern.filter((e) => e.inst === "snare").map((e) => e.at),
  [2, 6],
);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: FAIL `getGroove("reggae-one-drop")` `null`.

- [ ] **Step 3: Implement `reggae-one-drop`**

Append:

```js
{
  id: "reggae-one-drop",
  name: "Reggae one-drop",
  description:
    "Reggae one-drop com bumbo e caixa no tempo 3 e hi-hat em colcheias.",
  kit: "stick",
  timeSignature: "4/4",
  swing: 0.5,
  bpm: { min: 60, default: 80, max: 110 },
  bars: 2,
  pattern: [
    ...[2, 6].map((at) => event(at, "kick", 0.7)),
    ...[2, 6].map((at) => event(at, "snare", 0.75)),
    ...EIGHTHS.map((at) =>
      event(at, "hatClosed", 0.4, { accent: !Number.isInteger(at) }),
    ),
  ],
},
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/data/grooveCatalog.test.js`
Expected: `reggae-one-drop` assertions PASS.

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

```bash
git add src/data/grooveCatalog.js src/data/grooveCatalog.test.js
git commit -m "feat: add reggae-one-drop drum groove"
```

### Task 5: Invariantes comuns + amostra real + integração leve

**Files:**
- Modify: `src/data/grooveCatalog.test.js`
- Modify: `src/screens/BackingTracksScreen.jsx`

**Interfaces:**
- Consumes: `GROOVES`, `GROOVE_IDS`, `getGroove`, `pickSample`, `DRUM_SAMPLE_MANIFEST`, `applySwing`, `clampBpm`
- Produces: contrato preservado `getGrooveEventsForBeat`, `buildBeatEvents`; nenhuma API nova

- [ ] **Step 1: Write the failing test**

Adicionar testes:

```js
test("grooves novos são retos, 4/4, e usam instrumentos reais do kit", () => {
  const novos = ["samba-rock", "marcha-popular", "funk-backbeat", "reggae-one-drop"];
  for (const id of novos) {
    const groove = getGroove(id);
    const permitidos = [
      ...Object.keys(DRUM_SAMPLE_MANIFEST[groove.kit] ?? {}),
      ...Object.keys(DRUM_SAMPLE_MANIFEST.shared),
    ];
    assert.equal(groove.swing, 0.5);
    assert.equal(applySwing(0.5, groove.swing), 0.5);
    for (const e of groove.pattern) {
      assert.ok(permitidos.includes(e.inst), `${id}: ${e.inst}`);
      assert.ok(Number.isFinite(e.at) && e.at >= 0 && e.at < 8, `${id} at=${e.at}`);
      assert.ok(Number.isFinite(e.vel) && e.vel > 0 && e.vel <= 1, `${id} vel=${e.vel}`);
      const file = pickSample({
        kit: groove.kit,
        inst: e.inst,
        velocity: e.vel,
        barIndex: 0,
        eventIndex: 0,
        baseUrl: "/",
      });
      assert.match(file, /^\/audio\/drums\/.+\.wav$/, `${id}: ${e.inst}`);
    }
  }
  assert.equal(pickSample({ kit: "stick", inst: "nope", velocity: 1, baseUrl: "/" }), "");
});

test("eventos do segundo compasso caem no ciclo de 2 compassos", () => {
  for (const id of ["samba-rock","marcha-popular","funk-backbeat","reggae-one-drop"]) {
    const groove = getGroove(id);
    const hasSecondBar = groove.pattern.some((e) => e.at >= 4);
    if (hasSecondBar) assert.ok(groove.pattern.some((e) => e.at < 4));
  }
  // `reggae-one-drop` sempre toca `at=2` no 1º compasso e `at=6` no 2º.
  const reggae = getGroove("reggae-one-drop");
  assert.ok(reggae.pattern.some((e) => e.inst === "kick" && e.at === 2));
  assert.ok(reggae.pattern.some((e) => e.inst === "kick" && e.at === 6));
});
```

Converter teste atual `"catálogo tem seis grooves 4/4..."` → `"catálogo tem dez grooves 4/4..."`, `length===10`, `GROOVE_IDS` esperados + os 4; manter checks `at` inexistentes? O teste atual só checa `pattern.length`; os testes novos acrescentam shape.

**Amostra real no disco** (também satisfaz Review Focus 5), em teste separado:

```js
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const publicRoot = fileURLToPath(new URL("../../public/", import.meta.url));
const diskUrl = publicRoot + file.slice(1); // `file` começa com `/audio/...`
assert.ok(existsSync(diskUrl), diskUrl);
```

Aplicar a todo evento; URLs `shared` já apontam para pasta correta. `getDrumSampleUrl` escolhe `folder` shared automaticamente em `resolveInstrument`; `pickSample` retorna `/audio/drums/shared/...`. `existsSync` então valida arquivo CC0. **Sem criar/deletar samples.**

**Review Focus 3** teste BPM transporte opcional em `src/lib/metronome.test.js` não é necessário porque `clampBpm` já testado? Verificar antes; se não, testar `clampBpm(39)===40`, `clampBpm(221)===220`. Não mudar código. BPM scaling preserva pitch já testado `src/lib/drumPlayer.test.js` comment, não teste novo.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/data/grooveCatalog.test.js src/lib/drumPlayer.test.js src/lib/groove.test.js`
Expected: FAIL até ajustar contagem/ids; testes `samba-rock` etc. já verdes pós Tasks 1–4; teste instrumento/sample revela lacuna se houver.

- [ ] **Step 3: Keep engine unchanged; update comment**

Substituir em `src/screens/BackingTracksScreen.jsx`:

```js
* os seis grooves prontos, as faixas do aluno e as faixas compartilhadas pelo
```
por
```js
* os grooves prontos, as faixas do aluno e as faixas compartilhadas pelo
```

Nenhuma mudança de UI, props, styles, `DrumPlayer`, `groove.js`, `drumKit.js`, testes históricos.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/data/grooveCatalog.test.js src/lib/drumPlayer.test.js src/lib/groove.test.js`
Expected: PASS.

- [ ] **Step 5: Full verification + diff scan + commit (somente se pedido)**

```bash
npm test
npm run lint
npm run build
git diff --check
git status --short
git add src/data/grooveCatalog.js src/data/grooveCatalog.test.js src/screens/BackingTracksScreen.jsx docs/superpowers/specs/2026-12-07-mais-grooves-design.md docs/superpowers/plans/2026-12-07-mais-grooves.md
git commit -m "feat: add four drum backing tracks"
```

**Full verification outputs required:** `npm test`: 0 fail; `npm run lint`: no *new* errors/warnings in touched files (repo may emit pre-existing warnings); `npm run build`: exit 0; `git diff --check`: exit 0. Report pre-existing warnings separately; do not claim full suite passed unless read output.

## Self-Review

- **Spec coverage:** Approach A pure-data; 4 ids; existing six preserved; BPM preserva tom citado + testes; kit + sample checks; comentário; non-goals respected; docs + plan. Approach B/C/D rejected in spec; no implementation.
- **Step scan:** Each task test → fail → minimal code → pass; Task 5 verifies invariants + no engine change. Commits gated on user request.
- **Type consistency:** JS only; `event(at,inst,vel,extra)`; `EIGHTHS` number[]; `pickSample({kit,inst,velocity,barIndex,eventIndex,baseUrl})` returns string; `DRUM_SAMPLE_MANIFEST` map; `applySwing(at,swing)`. `GROOVES.length===10`. `GROOVE_IDS` order original + `samba-rock`, `marcha-popular`, `funk-backbeat`, `reggae-one-drop`.
- **Review Focus:** 5 lines above; tests added to owning tasks (instruments→5; `at`→5 + per-task `7.5`,`4`,`4.5`,`at=2/6`; BPM→1–4 + transporte opcional; swing→5 + per-pattern `swing:.5`; samples→5 disk + `pickSample`).
- **Proportion:** plan additive; no refactor; no code bodies beyond exact entries/tests.

## What's left to builder

- Confirmação auditiva real no navegador; ajuste fino `vel`, descrições, accents; escolha ajuste `suggestGrooveForLevada`; verificar lint no repo com warnings pre-existentes; não tocar PDFs pendentes.
