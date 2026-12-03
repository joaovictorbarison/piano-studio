# Material Visualizer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ao enviar anexo PDF ou imagem na aba "Materiais" do professor, a aba "Aulas" passa a exibir o material com botão de baixar **e** visualizador embutido (botão "Ver" + fullscreen via `ScoreViewer`).

**Architecture:** Reutilizar o componente existente `src/components/ScoreViewer.jsx` com loader customizado por `storage_path` + helper de detecção de tipo. Sem migration no banco, sem nova dependência.

**Tech Stack:** React + Vite + react-dom/server (testes SSR via esbuild bundle), node:test, Supabase Storage (`curadoria`), pdf.js (`pdfjs-dist`).

**Spec:** `docs/superpowers/specs/2026-12-03-material-visualizador-pdf-imagem-design.md`

## Global Constraints

- Sem SQL novo no Supabase e sem migration da tabela `materials`.
- Sem nova dependência.
- `npm test`, `npm run lint`, `npm run build` devem passar (baseline 539).
- Copy em português.
- Sem commit/push/PR sem consentimento explícito do João.

## Review Focus

1. Safari com pdf.js/blob (caveat aceito na spec; preview deve não quebrar).
2. Material com tipo detectado `"outro"` (ex.: áudio) com `storage_path`: não deve exibir visualizador, não deve quebrar.
3. Vazamento de task/object URL no `ScoreViewer` ao fechar (o próprio componente cuida via cleanup).
4. Botão "Ver" ausente quando o material não tem `storage_path`.
5. ScoreViewer só abre para pdf/image (pela detecção).

---

### Task 1: Helper de detecção de tipo do material

**Files:**
- Modify: `src/lib/attachments.js` (adicionar `detectarTipoMaterial`)
- Test: `src/lib/attachments.test.js`

**Interfaces:**
- Consumes: `{ blob, type, name }`.
- Produces: `detectarTipoMaterial({ blob, type, name }) -> "pdf" | "image" | "outro"`.

- [ ] **Step 1: Write the failing test**

```js
import { detectarTipoMaterial } from "./attachments.js";

test("detectarTipoMaterial identifica PDF por MIME e por extensão", () => {
  assert.equal(detectablearTipo("pdf"), "pdf");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test src/lib/attachments.test.js`

Expected: FAIL (helper inexistente).

- [ ] **Step 3: Implement `detectarTipoMaterial`**

MIME `application/pdf` ou extensão `.pdf` → `"pdf"`;
MIME `image/*` ou extensão de imagem (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`) → `"image"`;
senão → `"outro"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test src/lib/attachments.test.js`

- [ ] **Step 5: Commit**

```bash
git add src/lib/attachments.js src/lib/attachments.test.js
git commit -m "feat: helper de deteccao de tipo de material (pdf/imagem/outro)"
```

---

### Task 2: MaterialCard com visualizador embutido via ScoreViewer

**Files:**
- Modify: `src/screens/AulasScreen.jsx` (bloco `MaterialCard`)
- Modify: `src/components/ScoreViewer.jsx` (se necessário: aceitar loader/attachment por path)
- Test: `src/screens/AulasScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: `MaterialCard(material)`; internals: `downloadCurationFile`, helper de tipo, `ScoreViewer`.
- Produces: card com botão "Baixar arquivo" + botão "Ver" (quando `storage_path`);
  "Ver" carrega blob e, se tipo for `pdf`/`image`, renderiza `ScoreViewer`.

- [ ] **Step 1: Write the failing tests**

```js
test("material com storage_path mostra acoes de visualizacao (Baixar e Ver)", ...);
test("material sem storage_path nao mostra acoes de visualizacao", ...);
```

Run: `npm test src/screens/AulasScreen.ssr.test.mjs`
Expected: FAIL nos novos testes.

- [ ] **Step 2: Run test to verify it fails**

- [ ] **Step 3: Implement**

- MaterialCard ganha estado `abrirVer` (bool).
- Botões quando `storage_path`:
  - "Baixar arquivo" (já existia).
  - "Ver" (novo) → `setAbrirVer(true)`.
- Quando `abrirVer`: render `<ScoreViewer attachments={[...]} load={...} heightClassName="..." />`.
- Loader customizado: recebe o path (`storage_path`) e devolve `{ ok, blob }` via `downloadCurationFile`.
- ScoreViewer só é renderizado para pdf/image (após detecção); para `"outro"`, não abre.

- [ ] **Step 4: Run tests to verify they pass**

- [ ] **Step 5: Commit**

---

### Task 3: Suíte completa, lint, build e merge

- [ ] **Step 1: Rodar `npm test`, `npm run lint`, `npm run build`**
- [ ] **Step 2: Commit final (se houver ajustes)**

---

## Self-Review (antes da execução)

1. **Spec coverage:** todas as seções mapeadas? Sim (intent/goals/decision atualizada).
2. **Step scan:** steps verificáveis um a um? Sim.
3. **Type consistency:** `detectarTipoMaterial` → `"pdf" | "image" | "outro"` usado no Task 2 de forma compatível.
4. **Review Focus:** cobertos nos tasks 2/3.
5. **Proportion:** plano enxuto (3 tasks pequenas) — ok.

**Ajustes já aplicados nesta versão:** visualizador = reuso de `ScoreViewer`
(não iframe novo); loader customizado por path; Task 1 com teste mínimo válido.
