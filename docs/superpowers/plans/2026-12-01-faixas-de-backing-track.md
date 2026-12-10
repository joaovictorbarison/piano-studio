# Faixas de backing track compartilhadas pelo professor — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que o professor envie faixas de áudio para a escola e que os alunos vinculados as vejam em "Minhas faixas", com selo "Do professor", podendo tocá-las (download sob demanda, offline depois).

**Architecture:** Tabela `backing_tracks` + bucket privado `faixas` no Supabase. O aluno baixa os metadados na sincronização e guarda em cache separado (não entra no `AppState`); o Blob baixa sob demanda e fica no `AUDIO_STORE`. O professor envia pela mesma tela de "Minhas faixas" (interruptor "Compartilhar com a escola") e pela aba "Faixas" do ProfessorScreen — mesma fonte.

**Tech Stack:** React 19 + Vite, Supabase (PostgREST, RLS, Storage), lucide-react, Tailwind; testes com `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-01-faixas-de-backing-track-design.md`

## Global Constraints

- UI em português do Brasil, identidade visual mantida.
- Áudio somente nos formatos aceitos (`validateAudioFile`): MP3/M4A/WAV/OGG/AAC/FLAC, até 25 MB.
- Bucket `faixas` privado; caminho `<professorId>/<trackId>`.
- Cache local na chave `12notas:faixas:v1`; **não** entra no `AppState`, no backup nem no merge. Sem bump de `APP_VERSION`.
- Toda `CREATE POLICY` no `schema.sql` precisa de `DROP POLICY IF EXISTS` antes.
- Operações de nuvem devolvem `{ ok, ... }` e nunca lançam.
- Faixas do professor são read-only para o aluno.
- `npm test`, `npm run lint`, `npm run build` verdes ao fim de cada tarefa.
- Sem commit, push ou PR sem consentimento explícito do João.

## File Structure

- `supabase/schema.sql` + `supabase/schema.test.mjs` — tabela, RLS, bucket.
- `src/lib/backingTracksCloud.js` (novo) — operações de nuvem + cache local.
- `src/lib/backingTracksCloud.test.js` (novo) — testes puros (cache, normalização).
- `src/App.jsx` — estado `professorAudioTracks`, sync, props.
- `src/screens/BackingTracksScreen.jsx` — mescla e selo "Do professor", download sob demanda.
- `src/screens/ProfessorScreen.jsx` — aba "Faixas".

## Task F1: Schema, bucket e guarda

**Files:** `supabase/schema.sql`, `supabase/schema.test.mjs`

- [ ] **Step 1:** Acrescentar testes de guarda (tabela `backing_tracks`, `UNIQUE (professor_id, id)`, bucket `faixas` privado, políticas com `DROP` prévio).
- [ ] **Step 2:** Rodar `node --test supabase/schema.test.mjs` → RED.
- [ ] **Step 3:** Acrescentar o SQL no fim do arquivo (tabela + RLS professor/aluno + bucket + Storage policies).
- [ ] **Step 4:** Rodar → GREEN; `npm test`.
- [ ] **Step 5:** Commit (com autorização).

## Task F2: Operações de nuvem e cache

**Files:** `src/lib/backingTracksCloud.js`, `src/lib/backingTracksCloud.test.js`

- [ ] **Step 1:** Escrever testes do cache (round-trip, `studentId` diferente → null, JSON inválido) e de `normalizeBackingTrackRow`.
- [ ] **Step 2:** Rodar RED.
- [ ] **Step 3:** Implementar:
  - `BACKING_TRACKS_CACHE_KEY = "12notas:faixas:v1"`
  - `readBackingTracksCache` / `writeBackingTracksCache` / `clearBackingTracksCache` / `cacheForStudent`
  - `normalizeBackingTrackRow(row)`
  - `listarFaixasDoProfessor()`
  - `listarMinhasFaixas()`
  - `enviarFaixaCompartilhada(file, metadata)` — valida, sobe para `<userId>/<id>`, insere linha
  - `removerFaixaCompartilhada(id)` — delete row + arquivo (best-effort)
  - `baixarFaixaDoProfessor(track)` — download + cache no `AUDIO_STORE`; sem `path` → falha antes de rede
- [ ] **Step 4:** Rodar testes + lint.
- [ ] **Step 5:** Commit.

## Task F3: Sincronização no aluno

**Files:** `src/App.jsx`

- [ ] **Step 1:** Estado `professorAudioTracks` + `carregarFaixasProfessor` (useCallback) + effect.
- [ ] **Step 2:** Limpeza em `nuvemEntrar`, `nuvemSair`, `nuvemApagarConta`, "Apagar tudo", `importBackup` (igual à curadoria).
- [ ] **Step 3:** Passar `professorTracks={professorAudioTracks}` para `BackingTracksScreen` (nas duas renderizações: `case "backing"` e a que usa `audioTracks`).
- [ ] **Step 4:** `npm test && npm run lint && npm run build`.
- [ ] **Step 5:** Commit.

## Task F4: UI do aluno (mescla + download sob demanda)

**Files:** `src/screens/BackingTracksScreen.jsx`

- [ ] **Step 1:** Aceitar prop `professorTracks = []`. Mesclar com `audioTracks` para exibição, marcando `origin: "professor"`.
- [ ] **Step 2:** Selo "Do professor" no card; desabilitar renomear/apagar/reenviar para faixas do professor.
- [ ] **Step 3:** Disponibilidade: faixas do professor são "disponíveis" (download na primeira vez que toca). Botão "Baixar" quando o Blob não está no aparelho.
- [ ] **Step 4:** `loadAudioTrack` estendido para aceitar `{ path }` e baixar do bucket quando ausente (ou função `loadProfessorAudioTrack`).
- [ ] **Step 5:** Testes manuais + suite.
- [ ] **Step 6:** Commit.

## Task F5: UI do professor (upload com compartilhamento + aba)

**Files:** `src/screens/BackingTracksScreen.jsx`, `src/screens/ProfessorScreen.jsx`

- [ ] **Step 1:** Interruptor "Compartilhar com a escola" no formulário de envio; quando ligado, chama `enviarFaixaCompartilhada`.
- [ ] **Step 2:** Na aba "Faixas" do ProfessorScreen: lista compartilhadas + formulário de envio (mesma função) + remover compartilhamento.
- [ ] **Step 3:** Suite + lint + build.
- [ ] **Step 4:** Commit.

## Task F6: Verificação final

- [ ] **Step 1:** `npm test && npm run lint && npm run build`.
- [ ] **Step 2:** Teste manual com professor + aluno.
- [ ] **Step 3:** Revisão final.

## Self-Review

- Cobertura do desenho: schema (F1), ops+cache (F2), sync (F3), UI aluno (F4), UI professor (F5), aceite (F6).
- Nomes: `listarFaixasDoProfessor`, `listarMinhasFaixas`, `enviarFaixaCompartilhada`, `removerFaixaCompartilhada`, `baixarFaixaDoProfessor`, `BACKING_TRACKS_CACHE_KEY`, `readBackingTracksCache`, `writeBackingTracksCache`, `clearBackingTracksCache`, `cacheForStudent`, `normalizeBackingTrackRow`.
