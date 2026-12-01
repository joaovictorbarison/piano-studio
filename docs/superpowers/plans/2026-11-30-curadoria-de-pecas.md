# Curadoria de peças pelo professor — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que o professor edite texto, vídeos e partituras de qualquer peça do catálogo e que os alunos vinculados vejam a curadoria na peça, sem refazer nada.

**Architecture:** Uma tabela `piece_curations` (professor + peça) e um bucket privado `curadoria` guardam a camada de curadoria. O app do aluno baixa as curadorias do professor e aplica no detalhe da peça por uma função pura, com cache local separado do `AppState`. O professor edita numa tela própria a partir da aba Curadoria da Escola.

**Tech Stack:** React 19 + Vite, Supabase (PostgREST, RLS, Storage), lucide-react, Tailwind; testes com `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-30-curadoria-de-pecas-design.md`

## Global Constraints

- UI em português do Brasil, mantendo a identidade visual (cards, badges, slate/amber).
- Vídeos da curadoria são **somente YouTube**; Instagram é recusado.
- Limite de 10 MB por arquivo (`ATTACHMENT_MAX_BYTES`); PDF, imagem (`image/*`) ou MIDI (`.mid`/`.midi`).
- Bucket `curadoria` privado; caminho `<professorId>/<catalogId>/<attachmentId>`.
- Cache local na chave `12notas:curadoria:v1`; **não** entra no `AppState`, no backup nem no merge de backups. Sem bump de `APP_VERSION`.
- Toda `CREATE POLICY` no `schema.sql` precisa de `DROP POLICY IF EXISTS` antes (o teste de guarda exige).
- Nenhuma chamada de rede pode bloquear a abertura da peça.
- `npm test`, `npm run lint` e `npm run build` verdes ao fim de cada tarefa.
- **Sem commit, push ou PR sem consentimento explícito do João.** Os passos de commit abaixo só valem depois dessa autorização.

## Review Focus

1. **Navegador compartilhado:** depois de outro aluno usar o mesmo navegador, o segundo aluno não pode ver a curadoria do professor do primeiro. Teste: `cacheForStudent` com `studentId` diferente devolve `null`; o App limpa.
2. **Professor remove todos os vídeos:** o aluno deve ficar sem o card, e o catálogo não pode voltar. Teste: `videos: []` vence; `videos: null` herda.
3. **Professor edita só o texto:** se o catálogo ganhar vídeos depois, o aluno deve continuar seguindo os vídeos do catálogo. Teste: `videos: null` herda.
4. **Peça própria do aluno:** peça sem `catalogId` continua exatamente como hoje. Teste: curadoria é ignorada.
5. **Linha de curadoria malformada ou arquivo ausente:** a tela não quebra; entradas inválidas caem fora e o download mostra erro claro. Testes: `normalizeCurationRow` e o guarda de `loadCurationFile` sem `path`.

---

## File Structure

- `supabase/schema.sql` — tabela, RLS, bucket e políticas de Storage.
- `supabase/schema.test.mjs` — guarda do SQL.
- `src/lib/curation.js` — regra pura de mesclagem, normalização, vídeos, cache e operações de nuvem/arquivo. Uma responsabilidade: curadoria.
- `src/lib/curation.test.js` — testes da parte pura e do cache.
- `src/App.jsx` — estado das curadorias, cache, limpeza, prop para o detalhe e navegação do editor.
- `src/screens/PieceDetailScreen.jsx` — aplica a curadoria e mostra os arquivos do professor.
- `src/screens/ProfessorScreen.jsx` — aba Curadoria com a lista de peças.
- `src/screens/CuradoriaEditorScreen.jsx` — editor da curadoria.
- `src/components/ReferenceVideos.jsx` — selo "Do seu professor".
- `src/components/ScoreViewer.jsx` — carregador opcional para abrir arquivo da curadoria.

---

### Task 1: Schema, bucket e testes de guarda

**Files:**
- Modify: `supabase/schema.sql` (final do arquivo)
- Modify: `supabase/schema.test.mjs`

**Interfaces:**
- Consumes: nada.
- Produces: tabela `piece_curations` com `UNIQUE (professor_id, catalog_id)`, coluna `videos JSONB` anulável; bucket `curadoria` privado; políticas de leitura para aluno vinculado.

- [ ] **Step 1: Escrever os testes de guarda**

Em `supabase/schema.test.mjs`, acrescentar:

```js
test("schema.sql: curadoria tem tabela, unicidade e coluna de vídeos anulável", () => {
  assert.match(schema, /CREATE TABLE IF NOT EXISTS piece_curations/);
  assert.match(schema, /UNIQUE \(professor_id, catalog_id\)/);
  assert.match(schema, /videos JSONB,/);
  assert.doesNotMatch(schema, /videos JSONB NOT NULL/);
  assert.match(schema, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE piece_curations TO anon/);
});

test("schema.sql: políticas de curadoria são reaplicáveis", () => {
  const nomes = [
    "professor lê próprias curadorias",
    "aluno lê curadorias do professor",
    "professor cria curadoria",
    "professor atualiza curadoria",
    "professor remove curadoria",
  ];
  for (const nome of nomes) {
    assert.match(schema, new RegExp(`DROP POLICY IF EXISTS "${nome}" ON piece_curations`));
    assert.match(schema, new RegExp(`CREATE POLICY "${nome}"\\s+ON piece_curations`));
  }
});

test("schema.sql: bucket curadoria é privado e tem políticas de Storage", () => {
  assert.match(schema, /VALUES \('curadoria', 'curadoria', false\)/);
  const nomes = [
    "professor lê arquivos da curadoria",
    "aluno lê arquivos da curadoria",
    "professor envia arquivo da curadoria",
    "professor remove arquivo da curadoria",
  ];
  for (const nome of nomes) {
    assert.match(schema, new RegExp(`DROP POLICY IF EXISTS "${nome}" ON storage\\.objects`));
    assert.match(schema, new RegExp(`CREATE POLICY "${nome}"\\s+ON storage\\.objects`));
  }
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test supabase/schema.test.mjs`
Expected: FAIL nos três testes novos (tabela/bucket ausentes).

- [ ] **Step 3: Acrescentar o SQL**

No fim de `supabase/schema.sql`:

```sql
-- ── Curadoria de peças pelo professor ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS piece_curations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  catalog_id TEXT NOT NULL,
  description TEXT,
  videos JSONB,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professor_id, catalog_id)
);

ALTER TABLE piece_curations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "professor lê próprias curadorias" ON piece_curations;
CREATE POLICY "professor lê próprias curadorias"
  ON piece_curations FOR SELECT USING (professor_id = auth.uid());

DROP POLICY IF EXISTS "aluno lê curadorias do professor" ON piece_curations;
CREATE POLICY "aluno lê curadorias do professor"
  ON piece_curations FOR SELECT USING (
    professor_id IN (
      SELECT professor_id FROM professor_students WHERE student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "professor cria curadoria" ON piece_curations;
CREATE POLICY "professor cria curadoria"
  ON piece_curations FOR INSERT WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "professor atualiza curadoria" ON piece_curations;
CREATE POLICY "professor atualiza curadoria"
  ON piece_curations FOR UPDATE
  USING (professor_id = auth.uid())
  WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "professor remove curadoria" ON piece_curations;
CREATE POLICY "professor remove curadoria"
  ON piece_curations FOR DELETE USING (professor_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE piece_curations TO anon;

-- Bucket privado dos arquivos da curadoria.
INSERT INTO storage.buckets (id, name, public)
VALUES ('curadoria', 'curadoria', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "professor lê arquivos da curadoria" ON storage.objects;
CREATE POLICY "professor lê arquivos da curadoria"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "aluno lê arquivos da curadoria" ON storage.objects;
CREATE POLICY "aluno lê arquivos da curadoria"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] IN (
      SELECT professor_id::text FROM professor_students WHERE student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "professor envia arquivo da curadoria" ON storage.objects;
CREATE POLICY "professor envia arquivo da curadoria"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "professor remove arquivo da curadoria" ON storage.objects;
CREATE POLICY "professor remove arquivo da curadoria"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

- [ ] **Step 4: Rodar e ver passar**

Run: `node --test supabase/schema.test.mjs`
Expected: PASS em todos.

- [ ] **Step 5: Commit (somente com autorização do João)**

```bash
git add supabase/schema.sql supabase/schema.test.mjs
git commit -m "feat: schema da curadoria de pecas pelo professor"
```

---

### Task 2: Regra de mesclagem e normalização

**Files:**
- Create: `src/lib/curation.js`
- Create: `src/lib/curation.test.js`

**Interfaces:**
- Consumes: `videoRefsForPiece(piece)` de `src/data/videoRefs.js`.
- Produces:
  - `curationForPiece(piece, curation)` → `{ description: string, descriptionFromTeacher: boolean, videos: Array, videosFromTeacher: boolean, attachments: Array }`
  - `normalizeCurationRow(row)` → `{ catalogId: string, description: string, videos: Array|null, attachments: Array, updatedAt: string|null } | null`
  - `curationIsEmpty({ description, videos, attachments })` → `boolean`

- [ ] **Step 1: Escrever os testes**

Em `src/lib/curation.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";

import { curationForPiece, curationIsEmpty, normalizeCurationRow } from "./curation.js";

const piece = {
  id: "pec_1",
  catalogId: "ode-a-alegria",
  description: "Melodia simples em Dó maior.",
};

test("sem curadoria, devolve exatamente o catálogo", () => {
  const merged = curationForPiece(piece, null);
  assert.equal(merged.description, "Melodia simples em Dó maior.");
  assert.equal(merged.descriptionFromTeacher, false);
  assert.equal(merged.videosFromTeacher, false);
  assert.ok(merged.videos.length > 0);
  assert.deepEqual(merged.attachments, []);
});

test("texto do professor substitui e marca a origem", () => {
  const merged = curationForPiece(piece, { description: "Texto da escola.", videos: null, attachments: [] });
  assert.equal(merged.description, "Texto da escola.");
  assert.equal(merged.descriptionFromTeacher, true);
});

test("texto vazio herda o catálogo", () => {
  const merged = curationForPiece(piece, { description: "   ", videos: null, attachments: [] });
  assert.equal(merged.description, "Melodia simples em Dó maior.");
  assert.equal(merged.descriptionFromTeacher, false);
});

test("videos: null herda; videos: [] zera", () => {
  const herda = curationForPiece(piece, { description: "", videos: null, attachments: [] });
  assert.equal(herda.videosFromTeacher, false);
  assert.ok(herda.videos.length > 0);

  const zera = curationForPiece(piece, { description: "", videos: [], attachments: [] });
  assert.equal(zera.videosFromTeacher, true);
  assert.deepEqual(zera.videos, []);
});

test("peça sem catalogId ignora a curadoria", () => {
  const merged = curationForPiece(
    { id: "pec_2", catalogId: null, description: "Minha peça." },
    { description: "Do professor.", videos: [], attachments: [{ id: "a", path: "p" }] },
  );
  assert.equal(merged.description, "Minha peça.");
  assert.equal(merged.descriptionFromTeacher, false);
  assert.deepEqual(merged.videos, []);
  assert.deepEqual(merged.attachments, []);
});

test("normalizeCurationRow preserva videos nulo e descarta itens inválidos", () => {
  const row = normalizeCurationRow({
    catalog_id: "ode-a-alegria",
    description: null,
    videos: [{ id: "v1", title: "Um", url: "https://www.youtube.com/watch?v=abc12345678", credit: "Canal", source: "YouTube" }, { id: "v2" }],
    attachments: [{ id: "a1", name: "Partitura.pdf", type: "application/pdf", size: 10, path: "p/a1" }, { id: "a2" }],
    updated_at: "2026-11-30T10:00:00Z",
  });
  assert.equal(row.catalogId, "ode-a-alegria");
  assert.equal(row.description, "");
  assert.equal(row.videos.length, 1);
  assert.equal(row.attachments.length, 1);
});

test("normalizeCurationRow mantém videos null e rejeita linha sem catalog_id", () => {
  const comNull = normalizeCurationRow({ catalog_id: "x", videos: null, attachments: [] });
  assert.equal(comNull.videos, null);
  assert.equal(normalizeCurationRow({ videos: [] }), null);
});

test("curationIsEmpty distingue vazio de videos zerados", () => {
  assert.equal(curationIsEmpty({ description: " ", videos: null, attachments: [] }), true);
  assert.equal(curationIsEmpty({ description: "", videos: [], attachments: [] }), false);
  assert.equal(curationIsEmpty({ description: "", videos: null, attachments: [{ id: "a", path: "p" }] }), false);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test src/lib/curation.test.js`
Expected: FAIL com "Cannot find module './curation.js'".

- [ ] **Step 3: Implementar as funções puras em `src/lib/curation.js`**

Regras exatas:

- `curationForPiece`: sem `piece.catalogId` → retorna catálogo puro (`description: String(piece?.description ?? "")`, `videos: videoRefsForPiece(piece)`, `attachments: []`, flags `false`).
- Com `catalogId` e `curation` nula → idem.
- `description`: `String(curation.description ?? "").trim()`; se não vazio, usa e marca `descriptionFromTeacher = true`.
- `videos`: `Array.isArray(curation.videos)` → usa a lista (inclusive `[]`) e marca `videosFromTeacher = true`; senão herda `videoRefsForPiece(piece)`.
- `attachments`: `Array.isArray(curation.attachments) ? curation.attachments : []`.
- `normalizeCurationRow`: rejeita sem `catalog_id`; `description` vira string (null → `""`); `videos`: `null`/ausente → `null`, array → só itens com `id`, `title` e `url`; `attachments`: só itens com `id`, `name` e `path`; `updatedAt` de `updated_at` (ou null).
- `curationIsEmpty`: `true` quando o texto trimado é vazio **e** `videos == null` **e** a lista de anexos está vazia. `videos: []` não é vazio.

- [ ] **Step 4: Rodar e ver passar**

Run: `node --test src/lib/curation.test.js`
Expected: PASS.

- [ ] **Step 5: Commit (somente com autorização do João)**

```bash
git add src/lib/curation.js src/lib/curation.test.js
git commit -m "feat: regra de mesclagem da curadoria de pecas"
```

---

### Task 3: Vídeos e cache local

**Files:**
- Modify: `src/lib/curation.js`
- Modify: `src/lib/curation.test.js`

**Interfaces:**
- Consumes: `normalizarLinkVideo(url)` de `src/lib/videoLinks.js`; `createId(prefix)` de `src/domain.js`.
- Produces:
  - `videoFromUrl(url, { title, credit } = {})` → `{ ok: true, video: { id, title, url, credit, source: "YouTube" } } | { ok: false, error: string }`
  - `orderVideosWithMain(videos, mainId)` → `Array`
  - `CURATION_CACHE_KEY` (`"12notas:curadoria:v1"`)
  - `readCurationCache(storage = globalThis.localStorage)` → `object|null`
  - `writeCurationCache(entry, storage = globalThis.localStorage)` → `boolean`
  - `clearCurationCache(storage = globalThis.localStorage)` → `void`
  - `cacheForStudent(cache, studentId)` → `object|null`

- [ ] **Step 1: Escrever os testes**

Acrescentar em `src/lib/curation.test.js`:

```js
import {
  CURATION_CACHE_KEY,
  cacheForStudent,
  clearCurationCache,
  orderVideosWithMain,
  readCurationCache,
  videoFromUrl,
  writeCurationCache,
} from "./curation.js";

function memoria() {
  const dados = new Map();
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  };
}

test("videoFromUrl aceita YouTube e devolve formato do catálogo", () => {
  const result = videoFromUrl("https://youtu.be/abc12345678", { title: "Aula", credit: "Canal" });
  assert.equal(result.ok, true);
  assert.equal(result.video.url, "https://www.youtube.com/watch?v=abc12345678");
  assert.equal(result.video.source, "YouTube");
  assert.equal(result.video.title, "Aula");
});

test("videoFromUrl recusa Instagram, link inválido e título vazio", () => {
  assert.equal(videoFromUrl("https://www.instagram.com/reel/abc12345678/", { title: "X" }).ok, false);
  assert.equal(videoFromUrl("nada", { title: "X" }).ok, false);
  assert.equal(videoFromUrl("https://youtu.be/abc12345678", { title: "  " }).ok, false);
});

test("orderVideosWithMain põe o principal em primeiro sem mutar a lista", () => {
  const videos = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const ordered = orderVideosWithMain(videos, "c");
  assert.deepEqual(ordered.map((v) => v.id), ["c", "a", "b"]);
  assert.deepEqual(videos.map((v) => v.id), ["a", "b", "c"]);
  assert.deepEqual(orderVideosWithMain(videos, "nao-existe").map((v) => v.id), ["a", "b", "c"]);
});

test("cache de curadoria faz round-trip e ignora outro aluno", () => {
  const storage = memoria();
  const entry = { studentId: "aluno-1", professorId: "prof-1", updatedAt: "2026-11-30T10:00:00Z", byCatalogId: { x: { catalogId: "x" } } };
  assert.equal(writeCurationCache(entry, storage), true);
  assert.ok(storage.getItem(CURATION_CACHE_KEY));
  assert.deepEqual(readCurationCache(storage), entry);
  assert.deepEqual(cacheForStudent(readCurationCache(storage), "aluno-1"), entry);
  assert.equal(cacheForStudent(readCurationCache(storage), "aluno-2"), null);
});

test("cache inválido ou corrompido é descartado", () => {
  const storage = memoria();
  storage.setItem(CURATION_CACHE_KEY, "{nao-e-json");
  assert.equal(readCurationCache(storage), null);
  writeCurationCache({ studentId: "a" }, storage);
  assert.equal(readCurationCache(storage), null);
  clearCurationCache(storage);
  assert.equal(storage.getItem(CURATION_CACHE_KEY), null);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test src/lib/curation.test.js`
Expected: FAIL (exports ausentes).

- [ ] **Step 3: Implementar**

- `videoFromUrl`: normaliza com `normalizarLinkVideo`; exige `provider === "youtube"` (senão `{ ok: false, error: "Use um link do YouTube." }`); exige `title.trim()` não vazio (senão `"Informe o título do vídeo."`); `id: createId("vid")`, `credit: String(credit ?? "").trim()`, `source: "YouTube"`.
- `orderVideosWithMain`: cópia; se `mainId` existir, move o item para a posição 0; sem mutação.
- Cache: `read` faz `JSON.parse` e devolve `null` se faltar `studentId`, `byCatalogId` não for objeto ou o parse falhar; `write` valida o mesmo e grava `JSON.stringify`; `clear` remove a chave; sem `storage` → `read` devolve `null`, `write` devolve `false`, `clear` não faz nada.
- `cacheForStudent`: devolve o cache só quando `cache?.studentId` é string não vazia e igual a `studentId`.

- [ ] **Step 4: Rodar e ver passar**

Run: `node --test src/lib/curation.test.js`
Expected: PASS.

- [ ] **Step 5: Commit (somente com autorização do João)**

```bash
git add src/lib/curation.js src/lib/curation.test.js
git commit -m "feat: videos e cache da curadoria"
```

---

### Task 4: Operações de nuvem e arquivos

**Files:**
- Modify: `src/lib/curation.js`
- Modify: `src/lib/curation.test.js`

**Interfaces:**
- Consumes: `supabaseClient()`, `cloudUserId()` de `src/lib/cloudSync.js`; `validateAttachmentFile`, `ATTACHMENT_MAX_BYTES` de `src/lib/attachments.js`; `ATTACHMENTS_STORE`, `openMediaDatabase`, `runStoreTransaction` de `src/lib/mediaDb.js`; `createId` de `src/domain.js`.
- Produces:
  - `listarCuradoriasDoAluno()` → `{ ok: true, professorId: string|null, byCatalogId: object } | { ok: false, error }`
  - `listarMinhasCuradorias()` → `{ ok: true, curations: Array } | { ok: false, error }`
  - `buscarCuradoria(catalogId)` → `{ ok: true, curation: object|null } | { ok: false, error }`
  - `salvarCuradoria(catalogId, { description = "", videos = null, attachments = [] })` → `{ ok: true, curation: object|null } | { ok: false, error }`
  - `removerCuradoria(catalogId, attachments = [])` → `{ ok: true } | { ok: false, error }`
  - `uploadCurationFile(catalogId, file)` → `{ ok: true, attachment: { id, name, type, size, path } } | { ok: false, error }`
  - `deleteCurationFile(path)` → `{ ok: true } | { ok: false, error }`
  - `loadCurationFile(attachment)` → `{ ok: true, blob: Blob } | { ok: false, error }`

- [ ] **Step 1: Escrever o teste do guarda de arquivo sem caminho**

Acrescentar em `src/lib/curation.test.js`:

```js
import { loadCurationFile } from "./curation.js";

test("loadCurationFile recusa anexo sem caminho antes de tocar na rede", async () => {
  const result = await loadCurationFile({ id: "att_1", name: "x.pdf" });
  assert.equal(result.ok, false);
  assert.match(result.error, /partitura/i);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test src/lib/curation.test.js`
Expected: FAIL (export ausente).

- [ ] **Step 3: Implementar as operações**

Contrato de cada uma:

- `listarCuradoriasDoAluno`: `select("*")` em `piece_curations`; normaliza cada linha; monta `byCatalogId` com o `catalogId` como chave; `professorId` = `professor_id` da primeira linha válida ou `null`. Erro de rede/Supabase → `{ ok: false, error }`.
- `listarMinhasCuradorias`: `select("*").eq("professor_id", userId)`; devolve `curations` normalizadas.
- `buscarCuradoria(catalogId)`: `select("*").eq("professor_id", userId).eq("catalog_id", catalogId).maybeSingle()`; normaliza; `curation` é `null` quando não há linha.
- `salvarCuradoria`: texto trimado → `null` se vazio; valida `videos` como `null` ou array de itens com `id`/`title`/`url`; se `curationIsEmpty` chamar `removerCuradoria(catalogId, attachments)` e devolver `{ ok: true, curation: null }`; senão `upsert` com `onConflict: "professor_id,catalog_id"` e `updated_at: new Date().toISOString()`, devolvendo a linha normalizada.
- `removerCuradoria`: `delete` por `professor_id` + `catalog_id`; depois `Promise.allSettled` de `deleteCurationFile` para cada anexo com `path` (falha de arquivo não derruba a remoção da linha).
- `uploadCurationFile`: `validateAttachmentFile`; id `createId("att")`; `path = `${userId}/${catalogId}/${id}``; `storage.from("curadoria").upload(path, file, { upsert: false })`; devolve `{ id, name, type, size, path }`.
- `deleteCurationFile`: `storage.from("curadoria").remove([path])`; sem `path`, `{ ok: true }`.
- `loadCurationFile`: sem `attachment.path` → `{ ok: false, error: "Não foi possível abrir a partitura do professor." }`; tenta o IndexedDB (`attachments`) por `id`; senão baixa do bucket pelo `path`, grava no IndexedDB com nome/tipo/tamanho do metadado e devolve o blob; erro de download → `{ ok: false, error: "Conecte-se para baixar a partitura do professor." }`.

- [ ] **Step 4: Rodar os testes e o lint**

Run: `node --test src/lib/curation.test.js && npm run lint`
Expected: PASS; lint sem erro.

- [ ] **Step 5: Commit (somente com autorização do João)**

```bash
git add src/lib/curation.js src/lib/curation.test.js
git commit -m "feat: nuvem e arquivos da curadoria"
```

---

### Task 5: Sincronização no app e ciclo de vida do cache

**Files:**
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `cacheForStudent`, `clearCurationCache`, `listarCuradoriasDoAluno`, `readCurationCache`, `writeCurationCache` de `./lib/curation.js`; `cloudUserId` já importado.
- Produces: estado `curadorias` (formato `{ studentId, professorId, updatedAt, byCatalogId }|null`) e a prop `curation` entregue ao `PieceDetailScreen` na Task 6.

- [ ] **Step 1: Ligar o estado e a busca**

Em `src/App.jsx`:

- Importar as cinco funções de `./lib/curation.js`.
- Criar `const [curadorias, setCuradorias] = useState(null);`.
- Criar `carregarCuradorias` com `useCallback`:

```js
const carregarCuradorias = useCallback(async () => {
  const userId = await cloudUserId();
  if (!userId) {
    clearCurationCache();
    setCuradorias(null);
    return;
  }
  const cached = cacheForStudent(readCurationCache(), userId);
  if (cached) setCuradorias(cached);
  if (cloud.status !== "conectado" || cloud.type === "professor") return;
  const result = await listarCuradoriasDoAluno();
  if (!result.ok) return;
  const entry = {
    studentId: userId,
    professorId: result.professorId,
    updatedAt: new Date().toISOString(),
    byCatalogId: result.byCatalogId,
  };
  writeCurationCache(entry);
  setCuradorias(entry);
}, [cloud.status, cloud.type]);
```

- `useEffect(() => { carregarCuradorias(); }, [carregarCuradorias]);`

- [ ] **Step 2: Limpar nos eventos de conta**

- Início de `nuvemEntrar`: `clearCurationCache(); setCuradorias(null);`.
- Em `nuvemSair`, depois do logout: `clearCurationCache(); setCuradorias(null);`.
- Em `nuvemApagarConta`, junto de `clearAttachments()`: `clearCurationCache(); setCuradorias(null);`.
- No bloco de "Apagar tudo" (onde há `clearAttachments()`/`clearState()` no fluxo de reset): o mesmo par.
- Em `importBackup`, depois da confirmação e antes de aplicar o backup: `clearCurationCache();` e, ao final, `await carregarCuradorias();` para repuxar do professor atual.

- [ ] **Step 3: Passar a curadoria para o detalhe da peça**

No `case "peca"`, acrescentar a prop:

```jsx
curation={
  viewingPiece?.catalogId
    ? curadorias?.byCatalogId?.[viewingPiece.catalogId] ?? null
    : null
}
```

- [ ] **Step 4: Verificar**

Run: `npm test && npm run lint && npm run build`
Expected: tudo verde. Sem teste novo (é ligação de estado), mas o cache puro já está coberto na Task 3.

- [ ] **Step 5: Commit (somente com autorização do João)**

```bash
git add src/App.jsx
git commit -m "feat: aluno baixa e guarda as curadorias do professor"
```

---

### Task 6: Detalhe da peça para o aluno

**Files:**
- Modify: `src/screens/PieceDetailScreen.jsx`
- Modify: `src/components/ReferenceVideos.jsx`
- Modify: `src/components/ScoreViewer.jsx`

**Interfaces:**
- Consumes: `curationForPiece` de `../lib/curation.js`; `loadCurationFile` de `../lib/curation.js`; props já existentes.
- Produces: `PieceDetailScreen` aceita `curation`; `ReferenceVideos` aceita `origin`; `ScoreViewer` aceita `load`.

- [ ] **Step 1: Adicionar o selo em `ReferenceVideos`**

- Assinatura: `export function ReferenceVideos({ videos, origin = null })`.
- Importar `Badge` de `./ui.jsx`.
- No cabeçalho, ao lado do título, `{origin ? <Badge tone="blue">{origin}</Badge> : null}`.

- [ ] **Step 2: Adicionar o carregador opcional em `ScoreViewer`**

- Assinatura do componente: acrescentar `load = loadAttachment` às props.
- Na linha que hoje chama `loadAttachment(attachmentId)`, chamar `load(attachmentId)`.
- Manter o resto igual; o `attachmentUrl` continua tendo prioridade.

- [ ] **Step 3: Aplicar a curadoria em `PieceDetailScreen`**

- Nova prop `curation = null`.
- `const merged = curationForPiece(piece, curation);` e trocar `const videoRefs = videoRefsForPiece(piece);` por `const videoRefs = merged.videos;` (remover o import de `videoRefsForPiece` se ficar sem uso).
- Descrição: usar `merged.description`; dentro do card, `{merged.descriptionFromTeacher ? <Badge tone="blue">Do seu professor</Badge> : null}`.
- Vídeos: `<ReferenceVideos videos={videoRefs} origin={merged.videosFromTeacher ? "Do seu professor" : null} />` quando `videoRefs.length > 0`.
- `loadPieceFile(attachment)`:

```js
const loadPieceFile = (attachment) =>
  attachment?.path ? loadCurationFile(attachment) : loadAttachment(attachment.id);
```

- `handleDownloadAttachment` passa a usar `loadPieceFile(attachment)`.
- `handlePlayMidi` passa a receber o anexo (`handlePlayMidi(attachment)`) e usar `loadPieceFile(attachment)`; o botão do MIDI do aluno chama `handlePlayMidi(midiAttachment)`.

- [ ] **Step 4: Card "Partituras do professor"**

Acima do card "Partitura ou foto", quando `merged.attachments.length > 0`:

- Lista com nome, `attachmentTypeLabel`, `formatAttachmentSize`;
- Botão de download por arquivo (`handleDownloadAttachment`);
- MIDI: botão "Tocar esta partitura" (`handlePlayMidi(attachment)`);
- PDF/imagem: `<ScoreViewer attachments={merged.attachments.filter(isReadableAttachment)} title={piece.title} load={(id) => loadCurationFile(merged.attachments.find((a) => a.id === id))} />`;
- Texto curto: "Arquivos enviados pelo seu professor." sem botão de remover.

- [ ] **Step 5: Verificar**

Run: `npm test && npm run lint && npm run build`
Expected: verde.

- [ ] **Step 6: Commit (somente com autorização do João)**

```bash
git add src/screens/PieceDetailScreen.jsx src/components/ReferenceVideos.jsx src/components/ScoreViewer.jsx
git commit -m "feat: aluno ve texto, videos e partituras do professor na peca"
```

---

### Task 7: Aba Curadoria, lista e editor do professor

**Files:**
- Create: `src/screens/CuradoriaEditorScreen.jsx`
- Modify: `src/screens/ProfessorScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `listarMinhasCuradorias`, `buscarCuradoria`, `salvarCuradoria`, `removerCuradoria`, `uploadCurationFile`, `deleteCurationFile`, `orderVideosWithMain`, `videoFromUrl`; `validateAttachmentFile`; `getCatalogPiece`, `PIECE_CATALOG`, `normalizePieceSearch`; `videoRefsForPiece`.
- Produces: `ProfessorScreen` aceita `onOpenCuration(piece)`; view `"curadoria-peca"` no `App.jsx`.

- [ ] **Step 1: Criar o esqueleto da tela e carregar a curadoria**

`src/screens/CuradoriaEditorScreen.jsx`, props `{ catalogId, onBack, requestConfirm }`:

- `const catalogPiece = getCatalogPiece(catalogId);`
- `const catalogueVideos = videoRefsForPiece({ catalogId });`
- Estado: `loading`, `error`, `saved`, `busy`, `description`, `videosOverride`, `videos`, `mainVideoId`, `attachments`, `newFiles`, `original` (texto, vídeos e anexos carregados).
- Ao montar: `buscarCuradoria(catalogId)`; preencher com `description ?? ""`; `videosOverride = Array.isArray(curation?.videos)`; `videos = Array.isArray(curation.videos) ? curation.videos : catalogueVideos`; `mainVideoId = curation?.videos?.[0]?.id ?? null`; `attachments = curation?.attachments ?? []`.

- [ ] **Step 2: Montar os campos de texto, vídeos e arquivos**

- Textarea "Texto para a escola" (máx. 600), com o texto do catálogo exibido como referência.
- Interruptor "Substituir os vídeos do catálogo".
- Lista de vídeos (radio "abre no player", remover) e formulário de adicionar: URL, título, canal; ao adicionar, normalizar, tentar oEmbed (`https://www.youtube.com/oembed?url=<url>&format=json`, campos `title` e `author_name`), preencher vazios, e usar `videoFromUrl`.
- Arquivos: input `multiple` com `accept="application/pdf,image/*,.mid,.midi"`; validar cada um com `validateAttachmentFile`; mostrar existentes + novos; remover.

- [ ] **Step 3: Implementar salvar e voltar ao padrão**

- "Salvar curadoria":
  1. Subir cada `newFiles` com `uploadCurationFile`; se um falhar, apagar os já subidos nessa tentativa e mostrar o erro.
  2. `videos = videosOverride ? orderVideosWithMain(videos, mainVideoId) : null`.
  3. `salvarCuradoria(catalogId, { description, videos, attachments: [...attachments, ...novos] })`.
  4. Se falhar, apagar os novos e mostrar o erro; se der certo, apagar os arquivos removidos (diff com `original.attachments`) e atualizar a linha de base.
  5. Mensagem "Salvo — os alunos veem na próxima sincronização"; se `curation === null`, "A peça voltou ao padrão do catálogo."
- "Voltar ao padrão do catálogo" (com `requestConfirm`): `removerCuradoria(catalogId, original.attachments)` e `onBack()`.

- [ ] **Step 4: Ligar a navegação no `App.jsx`**

- `const [viewingCurationId, setViewingCurationId] = useState(null);`
- `const openCuration = (piece) => { setViewingCurationId(piece.id); pushTo("curadoria-peca"); };`
- `const closeCuration = () => { setViewingCurationId(null); back(); };`
- `case "curadoria-peca": return viewingCurationId ? <CuradoriaEditorScreen catalogId={viewingCurationId} requestConfirm={requestConfirm} onBack={closeCuration} /> : null;`
- No `case "professor"`, passar `onOpenCuration={openCuration}`.

- [ ] **Step 5: Aba e lista em `ProfessorScreen`**

- Nova prop `onOpenCuration`.
- Estado `curadorias` e `buscaCuradoria`.
- Em `carregar`, incluir `listarMinhasCuradorias()` no `Promise.all` e guardar em `curadorias`.
- Aba `{ id: "curadoria", label: "Curadoria", icon: <ícone de partitura/livro> }`.
- Painel: input de busca, contagem de peças com curadoria, lista de `PIECE_CATALOG` filtrada por `normalizePieceSearch` (título + compositor), cada item um botão com título, compositor e `Badge` "Com curadoria" quando houver linha; clique chama `onOpenCuration(piece)`.
- Estado vazio: "Nenhuma peça encontrada."; sem conexão: "Conecte-se para editar a curadoria."

- [ ] **Step 6: Verificar**

Run: `npm test && npm run lint && npm run build`
Expected: verde.

- [ ] **Step 7: Teste manual com duas contas**

Com o schema aplicado no Supabase:

1. Professor edita o texto da "Ode à Alegria", troca o vídeo principal e envia um PDF.
2. Aluno vinculado abre a peça: vê texto, player novo e o PDF baixa/abre.
3. Professor tira todos os vídeos: o aluno fica sem o card.
4. Professor usa "Voltar ao padrão": o aluno volta ao catálogo.
5. Aluno mantém anotações/estágio/arquivos.
6. Aluno de outro professor não vê nada.

- [ ] **Step 8: Commit (somente com autorização do João)**

```bash
git add src/screens/CuradoriaEditorScreen.jsx src/screens/ProfessorScreen.jsx src/App.jsx
git commit -m "feat: professor cura texto, videos e partituras das pecas"
```

---

### Task 8: Verificação final

**Files:**
- Nenhum (verificação).

- [ ] **Step 1: Rodar a suíte completa**

Run: `npm test`
Expected: todos os testes passam, incluindo `curation.test.js` e `schema.test.mjs`.

- [ ] **Step 2: Lint e build**

Run: `npm run lint && npm run build`
Expected: 0 erros; build conclui.

- [ ] **Step 3: Revisar os critérios de aceite do desenho**

Conferir um a um os 10 critérios de `docs/superpowers/specs/2026-11-30-curadoria-de-pecas-design.md`. Qualquer um que falhe volta para a tarefa que o cobre.

---

## Self-Review (feito antes de entregar)

- **Cobertura do desenho:** schema e bucket (Task 1), mesclagem e semântica de vídeos (Task 2), vídeos e cache (Task 3), arquivos e nuvem (Task 4), sincronização/limpeza (Task 5), tela do aluno (Task 6), telas do professor (Task 7), aceite (Task 8). Sem lacunas conhecidas.
- **Consistência de nomes:** `curationForPiece`, `normalizeCurationRow`, `curationIsEmpty`, `videoFromUrl`, `orderVideosWithMain`, `CURATION_CACHE_KEY`, `readCurationCache`, `writeCurationCache`, `clearCurationCache`, `cacheForStudent`, `listarCuradoriasDoAluno`, `listarMinhasCuradorias`, `buscarCuradoria`, `salvarCuradoria`, `removerCuradoria`, `uploadCurationFile`, `deleteCurationFile`, `loadCurationFile` — usados com os mesmos nomes em todas as tarefas.
- **Foco de revisão:** cada linha tem teste na tarefa dona do código (cache e `videos` na Task 2/3, `loadCurationFile` na Task 4, linha malformada na Task 2).
- **Proporção:** o plano descreve decisões e testes; os corpos ficam com o implementador, exceto o SQL e os trechos de teste, que são contrato.
