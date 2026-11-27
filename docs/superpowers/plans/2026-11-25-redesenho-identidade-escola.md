# Redesenho — identidade, escola e novidades Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar identidade, acesso à escola e novidades imediatamente visíveis, com uma aba “Escola”, um card no “Hoje” e nome do perfil na nuvem, sem perder funcionalidade existente.

**Architecture:** Decisões puras ficam em módulos pequenos (`navMap`, `nomeIdentity`, `resumoEscola`) testáveis com `node --test`. Telas novas (`EscolaScreen`, `AulasScreen`) são presentacionais ou seguem o padrão SSR existente; `App.jsx` concentra a fiação. A identidade na nuvem usa `profiles.display_name` com leitura privada via RLS e RPCs `SECURITY DEFINER`.

**Tech Stack:** React 19, Vite 8, Tailwind 4, Supabase (Postgres/RLS/RPCs), `node --test`, esbuild para testes SSR.

**Spec:** `docs/superpowers/specs/2026-11-25-redesenho-identidade-escola-design.md`

## Global Constraints

- Toda operação de nuvem retorna `{ ok, error }` e nunca lança.
- Nenhuma funcionalidade existente pode ser removida: `Abrir MIDI` real fica na Biblioteca; Comunidade, Professor, Entrar em turma, backup, sync e F7D continuam.
- `MAIN_NAV` final, nesta ordem: `hoje`, `praticar`, `progresso`, `biblioteca`, `escola`. Rótulo “Escola”, ícone `GraduationCap`. Item “Mais” não aparece na navegação principal.
- Badge de notificações não lidas fica no item `escola`, com `aria-label` “Escola, N notificações não lidas”.
- `assignments` não tem `due_date`: o card mostra `N entregas pendentes`, sem dia da semana. Não criar coluna de prazo.
- Nome: local vale offline; com nuvem conectada e `display_name` preenchido, o nome da nuvem prevalece. Se estiver vazio na primeira conexão, semear com o nome local.
- `profiles.display_name` não é publicamente legível: sem política `SELECT USING (true)` na tabela. Professor lê só nomes dos próprios alunos.
- `schema.sql` continua reaplicável: `DROP POLICY IF EXISTS` antes de cada `CREATE POLICY`; `DROP FUNCTION IF EXISTS` antes de trocar assinatura de RPC.
- Sem dependências novas; testes de componente seguem o padrão SSR com esbuild (`src/screens/*.ssr.test.mjs`).
- Links externos usam `target="_blank" rel="noopener noreferrer"`.
- App continua em `http://localhost:5173/` e `http://192.168.15.18:5173/`.
- Não executar `git commit`, `git push` nem abrir PR sem consentimento explícito do João. Os passos de commit abaixo são opcionais e devem ser pulados por padrão.
- Verificação final obrigatória: `npm test`, `npm run lint` (0 erros), `npm run build` (✓).

## Review Focus

1. **Falha de rede/nuvem ao salvar o nome, ou nome inválido (`null`)** → nome local não pode sumir; a chamada não pode lançar. Teste: `deveGravarNuvem` e `nomeEfetivo` em `src/lib/nomeIdentity.test.js` (Task 4) e `parametrosDefinirNome(null)` em `src/lib/cloudSync.test.js` (Task 2).
2. **Chave anon lendo `profiles` sem sessão** → não pode ver `display_name`. Teste estrutural: ausência de `CREATE POLICY "tipo visível para qualquer pessoa"` e presença das duas políticas restritas em `supabase/schema.test.mjs` (Task 1).
3. **`display_name` vazio no primeiro login** → semear com o nome local em vez de apagar o nome escolhido. Teste: `deveSemearPerfil` e `nomeEfetivo` em `nomeIdentity.test.js` (Task 4).
4. **Aluno sem turma ou sem entregas** → “Minha escola” e `0 entregas pendentes`, sem número inventado, sem dia e sem cartão oco. Testes: `montarResumoEscola` em `src/lib/resumoEscola.test.js` (Task 5) e SSR de `HomeScreen` (Task 9).
5. **Rotas antigas e placeholders** → `mais`/`config`/`sobre`/`privacidade` não acendem aba; `aulas` nunca mostra “em breve”. Testes: `abaAtiva` em `src/lib/navMap.test.js` (Task 3) e SSR de `AulasScreen` (Task 7).

---

## File Structure

- `supabase/schema.sql` **(modificar)** — coluna `display_name`, políticas restritas de leitura, RPCs `definir_meu_nome` e `tipo_da_conta`, grants.
- `supabase/schema.test.mjs` **(modificar)** — asserções estruturais das mudanças de schema.
- `src/lib/cloudSync.js` **(modificar)** — `definirNomeNuvem`, `buscarNomePerfil`, helpers puros, `listarAlunosDoProfessor` com nome.
- `src/lib/cloudSync.test.js` **(modificar)** — testes dos helpers e do mapeamento de nomes.
- `src/lib/navMap.js` **(novo)** — ids/rotulos da navegação, `SCREEN_TO_TAB`, `abaAtiva`. Puro.
- `src/lib/navMap.test.js` **(novo)** — testes do mapa.
- `src/lib/nomeIdentity.js` **(novo)** — decisões de precedência/sincronização do nome. Puro.
- `src/lib/nomeIdentity.test.js` **(novo)** — testes das decisões.
- `src/lib/resumoEscola.js` **(novo)** — composição do resumo do card do “Hoje”. Puro.
- `src/lib/resumoEscola.test.js` **(novo)** — testes do resumo.
- `src/screens/EscolaScreen.jsx` **(novo)** — hub da escola (presentacional).
- `src/screens/EscolaScreen.ssr.test.mjs` **(novo)** — fumaça SSR dos atalhos e do badge.
- `src/screens/AulasScreen.jsx` **(novo)** — lista de materiais reais.
- `src/screens/AulasScreen.ssr.test.mjs` **(novo)** — fumaça SSR, sem placeholder.
- `src/screens/soonData.js` **(modificar)** — remover entrada `aulas`.
- `src/screens/MoreScreen.jsx` **(modificar)** — só Configurações, Sobre e Privacidade.
- `src/screens/MoreScreen.ssr.test.mjs` **(modificar)** — asserções atualizadas.
- `src/screens/HomeScreen.jsx` **(modificar)** — card do resumo escolar.
- `src/screens/HomeScreen.ssr.test.mjs` **(novo)** — fumaça SSR do card.
- `src/App.jsx` **(modificar)** — navegação, avatar, rotas, identidade e fiação do resumo.
- `docs/TELAS.md`, `docs/PLANO-DESENVOLVIMENTO.md`, `docs/ROTEIRO-TESTE.md` **(modificar)** — mapa de telas, registro da fatia e smoke F7D pendente.

---

### Task 1: Banco — nome no perfil com leitura privada

**Files:**
- Modify: `supabase/schema.sql` (bloco de `profiles`, imediatamente após as políticas existentes)
- Test: `supabase/schema.test.mjs`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `profiles.display_name TEXT` (nullable).
  - Políticas: `perfil próprio visível` e `professor vê perfil dos próprios alunos`, ambas `FOR SELECT`.
  - RPCs: `public.definir_meu_nome(p_nome TEXT) RETURNS JSONB`, `public.tipo_da_conta(p_user_id UUID) RETURNS TEXT`.
  - Nenhuma política pública de SELECT em `profiles`.

- [ ] **Step 1: Write the failing tests**

Acrescentar em `supabase/schema.test.mjs`:

```js
test("schema.sql: display_name existe e nome não é público", () => {
  assert.match(schema, /ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name TEXT/);
  assert.match(schema, /CREATE POLICY "perfil próprio visível" ON profiles FOR SELECT USING \(auth\.uid\(\) = user_id\)/);
  assert.match(schema, /CREATE POLICY "professor vê perfil dos próprios alunos" ON profiles FOR SELECT/);
  assert.doesNotMatch(schema, /CREATE POLICY "tipo visível para qualquer pessoa"/);
});

test("schema.sql: RPCs de nome e tipo têm DROP prévio e grant", () => {
  assert.match(schema, /DROP FUNCTION IF EXISTS public\.definir_meu_nome\(TEXT\)/);
  assert.match(schema, /public\.definir_meu_nome\(p_nome TEXT\) RETURNS JSONB/);
  assert.match(schema, /GRANT EXECUTE ON FUNCTION public\.definir_meu_nome\(TEXT\) TO anon/);
  assert.match(schema, /DROP FUNCTION IF EXISTS public\.tipo_da_conta\(UUID\)/);
  assert.match(schema, /public\.tipo_da_conta\(p_user_id UUID\) RETURNS TEXT/);
  assert.match(schema, /GRANT EXECUTE ON FUNCTION public\.tipo_da_conta\(UUID\) TO anon/);
  assert.match(schema, /char_length\(v_nome\) > 60/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test supabase/schema.test.mjs`
Expected: FAIL nos dois testes novos; teste antigo de reaplicação continua PASS.

- [ ] **Step 3: Implementar o SQL em `supabase/schema.sql`**

Manter as políticas de UPDATE/INSERT existentes. Trocar apenas a política de SELECT. Ordem:

```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name TEXT;

DROP POLICY IF EXISTS "tipo visível para qualquer pessoa" ON profiles;
DROP POLICY IF EXISTS "perfil próprio visível" ON profiles;
CREATE POLICY "perfil próprio visível" ON profiles FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "professor vê perfil dos próprios alunos" ON profiles;
CREATE POLICY "professor vê perfil dos próprios alunos" ON profiles FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM professor_students ps
            WHERE ps.professor_id = auth.uid() AND ps.student_id = profiles.user_id)
    OR EXISTS (SELECT 1 FROM classroom_members cm
               JOIN classrooms c ON c.id = cm.classroom_id
               WHERE c.owner_id = auth.uid() AND cm.user_id = profiles.user_id)
  );
```

`definir_meu_nome`: `SECURITY DEFINER`, `SET search_path = public`, recusa `auth.uid()` nulo, `v_nome := btrim(p_nome)`, valida `char_length` entre 1 e 60, faz `UPDATE profiles SET display_name = v_nome WHERE user_id = auth.uid()` e `UPDATE classroom_members SET display_name = v_nome WHERE user_id = auth.uid()`, devolve `jsonb_build_object('ok', true, 'display_name', v_nome)`; erro de validade devolve `{ ok: false, error: 'Nome deve ter entre 1 e 60 caracteres.' }`. `tipo_da_conta`: `SECURITY DEFINER`, SQL simples `SELECT type FROM profiles WHERE user_id = p_user_id LIMIT 1`. Conceder `GRANT EXECUTE ... TO anon` nas duas, seguindo o padrão do arquivo.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test supabase/schema.test.mjs`
Expected: PASS (todos, inclusive o teste de reaplicação).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add supabase/schema.sql supabase/schema.test.mjs
git commit -m "feat: nome no perfil com leitura privada no Supabase"
```

---

### Task 2: Identidade em nuvem no `cloudSync`

**Files:**
- Modify: `src/lib/cloudSync.js` (perto de `cloudUserId`/`ensureCloudProfile` e de `listarAlunosDoProfessor`)
- Test: `src/lib/cloudSync.test.js`

**Interfaces:**
- Consumes: `definir_meu_nome(TEXT)` e RLS de `profiles` da Task 1.
- Produces:
  - `parametrosDefinirNome(nome: string) => { p_nome: string }` (aparado).
  - `alunosComNome(members: Array, profiles: Array) => Array<{ user_id, joined_at, display_name }>`.
  - `definirNomeNuvem(nome: string) => Promise<{ ok: true, nome: string } | { ok: false, error: string }>`.
  - `buscarNomePerfil() => Promise<{ ok: true, nome: string } | { ok: false, error: string }>`.
  - `listarAlunosDoProfessor()` passa a devolver `display_name` do perfil quando houver.

- [ ] **Step 1: Write the failing tests**

```js
test("parametrosDefinirNome apara o nome", () => {
  assert.deepEqual(parametrosDefinirNome("  Ana Souza  "), { p_nome: "Ana Souza" });
  assert.deepEqual(parametrosDefinirNome(null), { p_nome: "" });
});

test("alunosComNome usa display_name do perfil e mantém fallback", () => {
  const members = [
    { user_id: "u1", joined_at: "2026-01-01" },
    { user_id: "u2", joined_at: "2026-01-02" },
  ];
  const perfis = [
    { user_id: "u1", type: "aluno", display_name: "Ana" },
    { user_id: "u2", type: "aluno", display_name: null },
  ];
  assert.deepEqual(alunosComNome(members, perfis), [
    { user_id: "u1", joined_at: "2026-01-01", display_name: "Ana" },
    { user_id: "u2", joined_at: "2026-01-02", display_name: null },
  ]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/cloudSync.test.js`
Expected: FAIL com `parametrosDefinirNome is not a function` (ou erro de import).

- [ ] **Step 3: Implementar em `src/lib/cloudSync.js`**

Exportar os dois helpers puros. Em `listarAlunosDoProfessor()`, selecionar `user_id, type, display_name` de `profiles` e trocar o `map` final por `alunosComNome(members, profs ?? [])`. Implementar `definirNomeNuvem`: `cloudUserId()`, `failure("Sem sessão ativa.")` se ausente; `rpc("definir_meu_nome", parametrosDefinirNome(nome))`; resultado string ou objeto; `ok: true` devolve `{ ok: true, nome }`; erro devolve `failure(error.message)`. Implementar `buscarNomePerfil`: `cloudUserId()`, `.from("profiles").select("display_name").eq("user_id", userId).limit(1)`, devolve `{ ok: true, nome: data?.[0]?.display_name ?? "" }`; qualquer erro vai para `failure(...)`. Nenhuma das duas lança.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/cloudSync.test.js`
Expected: PASS (todos os testes do arquivo).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/cloudSync.js src/lib/cloudSync.test.js
git commit -m "feat: funções de nome do perfil no cloudSync"
```

---

### Task 3: Mapa de navegação puro

**Files:**
- Create: `src/lib/navMap.js`, `src/lib/navMap.test.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `MAIN_NAV_IDS: string[]`.
  - `ROTULOS_NAV: Record<string, string>`.
  - `SCREEN_TO_TAB: Record<string, string>`.
  - `abaAtiva(screen: string) => string | null`.

- [ ] **Step 1: Write the failing tests**

```js
test("MAIN_NAV_IDS termina em Escola e não tem Mais", () => {
  assert.deepEqual(MAIN_NAV_IDS, ["hoje", "praticar", "progresso", "biblioteca", "escola"]);
  assert.equal(ROTULOS_NAV.escola, "Escola");
  assert.equal(ROTULOS_NAV.mais, undefined);
});

test("abaAtiva mapeia telas escolares para escola", () => {
  for (const tela of ["escola", "aulas", "comunidade", "professor", "entrar-turma"]) {
    assert.equal(abaAtiva(tela), "escola", tela);
  }
  assert.equal(abaAtiva("midi"), "biblioteca");
  assert.equal(abaAtiva("sessao"), "praticar");
  assert.equal(abaAtiva("sessao-detalhe"), "progresso");
});

test("abaAtiva não acende aba em telas de ajuste ou desconhecidas", () => {
  for (const tela of ["mais", "config", "sobre", "privacidade", "inexistente"]) {
    assert.equal(abaAtiva(tela), null, tela);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/navMap.test.js`
Expected: FAIL com `Cannot find module './navMap.js'`.

- [ ] **Step 3: Implementar `src/lib/navMap.js`**

Copiar o `SCREEN_TO_TAB` atual de `App.jsx`, trocando: `aulas`, `comunidade`, `professor`, `entrar-turma` → `"escola"`; `midi` → `"biblioteca"`; `mais`, `config`, `sobre`, `privacidade` removidas. Manter `hoje`, `praticar`, `rotina`, `editor`, `sessao`, `progresso`, `sessao-detalhe`, `biblioteca`, `catalogo`, `exercicios`, `peca`, `levada`, `partitura`, `backing`, `teoria` como hoje. `abaAtiva` devolve `SCREEN_TO_TAB[screen] ?? null`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/navMap.test.js`
Expected: PASS (3 testes).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/navMap.js src/lib/navMap.test.js
git commit -m "feat: mapa puro de navegação com aba Escola"
```

---

### Task 4: Decisões de identidade

**Files:**
- Create: `src/lib/nomeIdentity.js`, `src/lib/nomeIdentity.test.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `nomeEfetivo({ local: string, nuvem: string, conectado: boolean }) => string`.
  - `deveSemearPerfil({ local: string, nuvem: string, conectado: boolean }) => boolean`.
  - `deveGravarNuvem({ conectado: boolean, sincronizar: boolean }) => boolean`.

- [ ] **Step 1: Write the failing tests**

```js
test("nomeEfetivo: nuvem vence conectada, local vence offline", () => {
  assert.equal(nomeEfetivo({ local: "João", nuvem: "Ana", conectado: true }), "Ana");
  assert.equal(nomeEfetivo({ local: "João", nuvem: "Ana", conectado: false }), "João");
  assert.equal(nomeEfetivo({ local: "João", nuvem: "", conectado: true }), "João");
  assert.equal(nomeEfetivo({ local: "", nuvem: "Ana", conectado: true }), "Ana");
});

test("deveSemearPerfil: só quando conectado, sem nome na nuvem e com nome local", () => {
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "", conectado: true }), true);
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "Ana", conectado: true }), false);
  assert.equal(deveSemearPerfil({ local: "", nuvem: "", conectado: true }), false);
  assert.equal(deveSemearPerfil({ local: "João", nuvem: "", conectado: false }), false);
});

test("deveGravarNuvem: hidratação não reescreve o perfil", () => {
  assert.equal(deveGravarNuvem({ conectado: true, sincronizar: true }), true);
  assert.equal(deveGravarNuvem({ conectado: true, sincronizar: false }), false);
  assert.equal(deveGravarNuvem({ conectado: false, sincronizar: true }), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/nomeIdentity.test.js`
Expected: FAIL com `Cannot find module './nomeIdentity.js'`.

- [ ] **Step 3: Implementar `src/lib/nomeIdentity.js`**

Funções puras, sem efeito colateral. Aparar strings com `String(valor ?? "").trim()` antes de comparar.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/nomeIdentity.test.js`
Expected: PASS (3 testes).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/nomeIdentity.js src/lib/nomeIdentity.test.js
git commit -m "feat: regras puras de precedência do nome"
```

---

### Task 5: Resumo escolar do card do “Hoje”

**Files:**
- Create: `src/lib/resumoEscola.js`, `src/lib/resumoEscola.test.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `montarResumoEscola({ turmaNome: string|null, naoLidas: number, atribuicoes: Array, posts: Array, materiais: Array }) => { tituloTurma: string, novidades: number, entregasPendentes: number, ultimaPublicacao: { titulo: string } | null }`.

- [ ] **Step 1: Write the failing tests**

```js
test("montarResumoEscola conta pendentes sem prazo e soma notificações", () => {
  const resumo = montarResumoEscola({
    turmaNome: "Turma 7A",
    naoLidas: 2,
    atribuicoes: [
      { id: "a1", title: "Escala", completed_at: null },
      { id: "a2", title: "Feita", completed_at: "2026-11-20T10:00:00Z" },
    ],
    posts: [],
    materiais: [],
  });
  assert.deepEqual(resumo, {
    tituloTurma: "Turma 7A",
    novidades: 3,
    entregasPendentes: 1,
    ultimaPublicacao: null,
  });
});

test("montarResumoEscola usa fallback de turma e pega o item mais recente", () => {
  const resumo = montarResumoEscola({
    turmaNome: null,
    naoLidas: 0,
    atribuicoes: [],
    posts: [{ id: "p1", content: "Antigo", created_at: "2026-01-01T00:00:00Z" }],
    materiais: [{ id: "m1", title: "Escala maior – parte 2", created_at: "2026-11-25T00:00:00Z" }],
  });
  assert.equal(resumo.tituloTurma, "Minha escola");
  assert.deepEqual(resumo.ultimaPublicacao, { titulo: "Escala maior – parte 2" });
  assert.equal(resumo.entregasPendentes, 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/resumoEscola.test.js`
Expected: FAIL com `Cannot find module './resumoEscola.js'`.

- [ ] **Step 3: Implementar `src/lib/resumoEscola.js`**

`entregasPendentes = atribuicoes.filter(a => !a.completed_at).length`. `novidades = naoLidas + entregasPendentes`. `tituloTurma = String(turmaNome ?? "").trim() || "Minha escola"`. `ultimaPublicacao` = título do item mais recente entre posts (`content`) e materiais (`title`), comparando `created_at` como timestamp; `null` se ambos vazios. Não incluir nenhum campo de data/prazo no retorno.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/resumoEscola.test.js`
Expected: PASS (2 testes).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/lib/resumoEscola.js src/lib/resumoEscola.test.js
git commit -m "feat: resumo puro da escola para o Hoje"
```

---

### Task 6: Tela `EscolaScreen`

**Files:**
- Create: `src/screens/EscolaScreen.jsx`, `src/screens/EscolaScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: `PageHeader`, `Card`, `Badge`, `Button` de `../components/ui.jsx`; ícones `BookOpen`, `Users`, `GraduationCap`, `LogIn` de `lucide-react`.
- Produces:
  - `EscolaScreen({ onNavigate: (screen: string) => void, notificationCount: number, turmaNome: string|null, conectado: boolean })`.

- [ ] **Step 1: Write the failing test**

`src/screens/EscolaScreen.ssr.test.mjs` segue o mesmo `entry`/esbuild dos outros testes SSR e renderiza:

```js
const html = renderToString(React.createElement(EscolaScreen, {
  onNavigate: () => {},
  notificationCount: 2,
  turmaNome: "Turma 7A",
  conectado: true,
}));
process.stdout.write(html);
```

Asserções:

```js
assert.match(html, /Escola/);
assert.match(html, /Turma 7A/);
assert.match(html, /Aulas/);
assert.match(html, /Comunidade/);
assert.match(html, /Professor/);
assert.match(html, /Entrar em turma/);
assert.match(html, /aria-label="Comunidade, 2 notificações não lidas"/);
```

Acrescentar segundo teste com `conectado: false` e `turmaNome: null` assertando `Minha escola` e `Configurações`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/EscolaScreen.ssr.test.mjs`
Expected: FAIL com `Cannot find module .../EscolaScreen.jsx`.

- [ ] **Step 3: Implementar `src/screens/EscolaScreen.jsx`**

Componente presentacional, sem importar `cloudSync`. `PageHeader` com eyebrow “Escola” e título `turmaNome || "Minha escola"`. Cards-botão para `aulas`, `comunidade`, `professor`, `entrar-turma`, cada um com `onClick={() => onNavigate(id)}` e ícone. Badge no card de Comunidade com `aria-label` idêntico ao padrão de `MoreScreen`, só trocando “Mais” por “Comunidade”. Quando `conectado` for falso, mostrar card com botão `onNavigate("config")` e texto curto sobre entrar na nuvem. Alvos de toque `min-h-11`, padrão visual dos cards de `MoreScreen`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/screens/EscolaScreen.ssr.test.mjs`
Expected: PASS (2 testes).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/screens/EscolaScreen.jsx src/screens/EscolaScreen.ssr.test.mjs
git commit -m "feat: tela hub da Escola"
```

---

### Task 7: Tela `AulasScreen` com materiais reais

**Files:**
- Create: `src/screens/AulasScreen.jsx`, `src/screens/AulasScreen.ssr.test.mjs`
- Modify: `src/screens/soonData.js` (remover entrada `aulas`)

**Interfaces:**
- Consumes: `listarMateriaisAlunoDireto`, `listarMateriaisProfessorDireto` de `../lib/cloudSync.js`.
- Produces:
  - `AulasScreen({ cloud: { type: "aluno"|"professor"|null }, onBack: () => void })`.

- [ ] **Step 1: Write the failing test**

```js
assert.match(html, /Aulas/);
assert.match(html, /Seu professor ainda não publicou materiais/);
assert.doesNotMatch(html, /em breve/i);
assert.doesNotMatch(html, /Fase 3/);
```

SSR com `cloud: { type: "aluno" }` e `onBack: () => {}`. O estado inicial (efeitos não rodam no SSR) deve mostrar o texto de vazio/carregando definido abaixo — usar exatamente “Seu professor ainda não publicou materiais” como texto de estado vazio inicial.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/AulasScreen.ssr.test.mjs`
Expected: FAIL com `Cannot find module .../AulasScreen.jsx`.

- [ ] **Step 3: Implementar `src/screens/AulasScreen.jsx`**

Estado inicial (para o SSR): `materiais = []`, `erro = ""`, `carregando = false`, renderizando exatamente “Seu professor ainda não publicou materiais”. `useEffect` escolhe a função conforme `cloud.type` (`listarMateriaisProfessorDireto` para professor, `listarMateriaisAlunoDireto` para aluno), liga `carregando` e guarda `{ ok, materials }`. Estados: carregando, vazio, erro com botão “Tentar de novo”. Cada material renderiza título, descrição e, se `url`, link externo com texto visível e `rel="noopener noreferrer"`. Sem upload, sem player, sem `posts`. Em `soonData.js`, remover apenas a entrada `aulas` (manter `midi`, `comunidade`, `professor`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/screens/AulasScreen.ssr.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/screens/AulasScreen.jsx src/screens/AulasScreen.ssr.test.mjs src/screens/soonData.js
git commit -m "feat: Aulas com materiais reais do Supabase"
```

---

### Task 8: `MoreScreen` reduzido a ajustes

**Files:**
- Modify: `src/screens/MoreScreen.jsx`, `src/screens/MoreScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: nada de novo.
- Produces: `MoreScreen({ onNavigate, userName })` — sem `notificationCount`.

- [ ] **Step 1: Write the failing tests**

Trocar as asserções do teste existente por:

```js
assert.match(html, /Configurações/);
assert.match(html, /Sobre/);
assert.match(html, /Privacidade/);
assert.doesNotMatch(html, /MIDI/);
assert.doesNotMatch(html, /Comunidade/);
assert.doesNotMatch(html, /Professor/);
assert.doesNotMatch(html, /Entrar em turma/);
```

Remover `notificationCount: 3` do `React.createElement` no teste.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/MoreScreen.ssr.test.mjs`
Expected: FAIL em `MIDI|Comunidade|Professor` ainda presentes.

- [ ] **Step 3: Implementar em `src/screens/MoreScreen.jsx`**

`MORE_ITEMS` fica só com `config`, `sobre`, `privacidade`. Remover imports de ícones não usados (`Keyboard`, `Users`, `GraduationCap`) e o parâmetro `notificationCount` do componente. Manter o card “Seus dados, suas escolhas” e o eyebrow/título atuais.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/screens/MoreScreen.ssr.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/screens/MoreScreen.jsx src/screens/MoreScreen.ssr.test.mjs
git commit -m "refactor: Mais vira tela de ajustes do avatar"
```

---

### Task 9: Card da Escola no “Hoje”

**Files:**
- Modify: `src/screens/HomeScreen.jsx`
- Create: `src/screens/HomeScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: `montarResumoEscola` (Task 5).
- Produces: `HomeScreen({ ..., resumoEscola })` com `resumoEscola` opcional; quando ausente, o card não renderiza.

- [ ] **Step 1: Write the failing tests**

```js
assert.match(html, /Minha turma · Turma 7A/);
assert.match(html, /3 novidades/);
assert.match(html, /1 entrega pendente/);
assert.match(html, /Escala maior – parte 2/);
assert.doesNotMatch(html, /segunda|terça|quarta|quinta|sexta|sábado|domingo/i);
```

Renderizar com `state` mínimo: `{ settings: { userName: "João" }, routines: [], sessions: [], quiz: {} }`, `onStartRoutine/onNavigate/onOpenSession/onOpenQuiz` noop e `resumoEscola: { tituloTurma: "Turma 7A", novidades: 3, entregasPendentes: 1, ultimaPublicacao: { titulo: "Escala maior – parte 2" } }`. Segundo teste sem `resumoEscola`, assertando que o card não aparece.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/HomeScreen.ssr.test.mjs`
Expected: FAIL — texto do card ausente.

- [ ] **Step 3: Implementar em `src/screens/HomeScreen.jsx`**

Aceitar `resumoEscola` nas props. Se presente, renderizar logo após o `PageHeader` e antes da grade de três estatísticas: um `Card` com `min-h-11`, contendo `Minha turma · {tituloTurma}`, badge `{novidades} novidades`, a linha de `ultimaPublicacao?.titulo` (quando houver) e `` `${resumoEscola.entregasPendentes} entrega${resumoEscola.entregasPendentes === 1 ? "" : "s"} pendente${resumoEscola.entregasPendentes === 1 ? "" : "s"}` `` — sem dia da semana. O card inteiro é um `<button>` que chama `onNavigate("escola")`. Manter todo o restante da tela intacto.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/screens/HomeScreen.ssr.test.mjs`
Expected: PASS (2 testes).

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/screens/HomeScreen.jsx src/screens/HomeScreen.ssr.test.mjs
git commit -m "feat: card da Escola no Hoje"
```

---

### Task 10: Fiação de navegação e avatar no `App.jsx`

**Files:**
- Modify: `src/App.jsx` (imports, `MAIN_NAV`, `activeTab`, `Sidebar`, `MobileHeader`, `MobileNav`, switch de telas)

**Interfaces:**
- Consumes: `MAIN_NAV_IDS`, `ROTULOS_NAV`, `abaAtiva` (Task 3); `EscolaScreen` (Task 6); `AulasScreen` (Task 7).
- Produces: rotas `escola` e `aulas` renderizáveis; avatar abre `mais`; nenhuma aba acesa em telas de ajuste.

- [ ] **Step 1: Write the failing verification**

Não há teste unitário novo aqui; o contrato vem de `src/lib/navMap.test.js` (Task 3) e dos SSRs das Tasks 6 e 7. Verificar o estado atual antes da edição:

Run: `grep -n '"mais"\|MAIN_NAV\|SCREEN_TO_TAB' src/App.jsx`
Expected: `MAIN_NAV` ainda com `mais`, badge em `item.id === "mais"`, sem `case "escola"`/`case "aulas"`.

- [ ] **Step 2: Aplicar as mudanças em `src/App.jsx`**

- Importar `MAIN_NAV_IDS`, `ROTULOS_NAV`, `abaAtiva` de `./lib/navMap.js`; remover o objeto local `SCREEN_TO_TAB`.
- `MAIN_NAV` = `MAIN_NAV_IDS.map((id) => ({ id, label: ROTULOS_NAV[id], icon: ICONES_NAV[id] }))`, com `ICONES_NAV` local (`Home`, `Play`, `BarChart3`, `Library`, `GraduationCap`).
- `const activeTab = abaAtiva(screen);` e ajustar `SidebarNavButton`/`MobileNav` para não marcar nada quando `activeTab === null`.
- Badge: trocar `item.id === "mais"` por `item.id === "escola"` nos dois componentes; atualizar `aria-label` para “Escola, N notificações não lidas”.
- `MobileHeader`: manter o botão de engrenagem para `config` e acrescentar botão com a inicial do nome que chama `onNavigate("mais")` (`aria-label="Abrir menu do perfil"`).
- `Sidebar`: rodapé com nome/inicial passa a chamar `onNavigate("mais")`; manter o texto “Backup manual e nuvem opcional em Configurações.”
- Switch: `case "escola"` → `<EscolaScreen onNavigate={navigate} notificationCount={notificationCount} turmaNome={turmaNome} conectado={cloud.status === "conectado"} />`; `case "aulas"` → `<AulasScreen cloud={cloud} onBack={back} />`, antes do `default` de `SOON_SCREENS`. `case "mais"` continua chamando `MoreScreen` sem `notificationCount`.
- `turmaNome` vem de `useState("")` alimentado por `listarTurmasDoAluno()`/`listarTurmasDoProfessor()` em efeito quando conectado: `resultado.classrooms?.[0]?.name ?? ""`.

- [ ] **Step 3: Run verification**

Run: `npm run lint && npm run build`
Expected: 0 erros de lint e build ✓.

- [ ] **Step 4: Check manual**

Run: `npm run dev` e abrir `http://localhost:5173/`.
Expected: cinco abas com “Escola” no lugar de “Mais”; avatar abre a tela de ajustes; “Aulas” mostra materiais, não “em breve”.

- [ ] **Step 5: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/App.jsx
git commit -m "feat: navegação Escola e avatar no App"
```

---

### Task 11: Identidade e resumo no `App.jsx` + documentação

**Files:**
- Modify: `src/App.jsx` (`saveName`, efeito de hidratação, busca do resumo, props de `HomeScreen`)
- Modify: `docs/TELAS.md`, `docs/PLANO-DESENVOLVIMENTO.md`, `docs/ROTEIRO-TESTE.md`

**Interfaces:**
- Consumes: `definirNomeNuvem`, `buscarNomePerfil`, `cloudUserId`, `meuProfessorId`, `listarPosts`, `listarAtribuicoesAluno`, `listarMateriaisAlunoDireto` de `cloudSync`; `nomeEfetivo`, `deveSemearPerfil`, `deveGravarNuvem` (Task 4); `montarResumoEscola` (Task 5).
- Produces: `saveName(nome, { sincronizar = true } = {})`; `resumoEscola` passado a `HomeScreen`.

- [ ] **Step 1: Write the failing verification**

Run: `grep -n 'saveName\|resumoEscola\|buscarNomePerfil' src/App.jsx`
Expected: `saveName` com assinatura antiga (só um parâmetro) e nenhuma ocorrência de `resumoEscola`/`buscarNomePerfil`.

- [ ] **Step 2: Implementar identidade em `src/App.jsx`**

`saveName(nome, { sincronizar = true } = {})`: gravar `settings.userName` no estado primeiro (como hoje); se `deveGravarNuvem({ conectado: cloud.status === "conectado", sincronizar })`, chamar `definirNomeNuvem(nome)`; em falha, manter o nome local e mostrar toast curto com `result.error`. Efeito de hidratação quando `cloud.status` muda para `conectado`: `buscarNomePerfil()`; se `deveSemearPerfil({ local: state.settings.userName, nuvem: nome, conectado: true })`, chamar `definirNomeNuvem(state.settings.userName)`; depois aplicar `nomeEfetivo(...)` com `saveName(nomeFinal, { sincronizar: false })`. Nenhuma chamada de nuvem substitui o nome local em caso de erro.

- [ ] **Step 3: Implementar o resumo em `src/App.jsx`**

Novo efeito (somente conectado): descobrir `professorId` — `cloud.type === "professor" ? await cloudUserId() : (await meuProfessorId()).professorId`. Buscar em paralelo `listarPosts(professorId)` (se houver), `listarAtribuicoesAluno()`, `listarMateriaisAlunoDireto()`. Montar `resumoEscola = montarResumoEscola({ turmaNome, naoLidas: notificationCount, atribuicoes: ra.assignments ?? [], posts: rp.posts ?? [], materiais: rm.materials ?? [] })`. Falha em qualquer busca não zera as outras: usar `[]` no lugar da parte que falhou. Passar `resumoEscola` a `<HomeScreen>`.

- [ ] **Step 4: Atualizar documentação**

`docs/TELAS.md`: trocar “Mais” por “Escola”, remover marcação “em breve” de Comunidade/Professor/MIDI e descrever o card do Hoje. `docs/PLANO-DESENVOLVIMENTO.md`: registrar a fatia de redesenho e as decisões (A + B, nome privado, sem prazo de entrega). `docs/ROTEIRO-TESTE.md`: manter os 5 passos do smoke F7D e acrescentar checagem do card da Escola e do nome do aluno no painel do professor.

- [ ] **Step 5: Run full verification**

Run: `npm test && npm run lint && npm run build`
Expected: `npm test` com todos os testes passando, lint com 0 erros, build ✓.

- [ ] **Step 6: Commit (opcional — pular sem consentimento explícito)**

```bash
git add src/App.jsx docs/TELAS.md docs/PLANO-DESENVOLVIMENTO.md docs/ROTEIRO-TESTE.md
git commit -m "feat: identidade na nuvem e resumo escolar no Hoje"
```

---

## Self-review

- **Spec coverage:** navegação (T3, T10), aba Escola (T6, T10), Aulas reais (T7, T10), “Mais”/avatar (T8, T10), card do Hoje (T5, T9, T11), identidade híbrida e privacidade (T1, T2, T4, T11), documentação/testes (todas as tasks + T11), smoke F7D separado (T11 mantém o roteiro). Nenhum requisito do spec sem task.
- **Review Focus:** os cinco itens do topo têm teste nomeado na task que possui o código (T4/T2, T1, T4, T5/T9, T3/T7).
- **Types:** `abaAtiva`, `montarResumoEscola`, `definirNomeNuvem`, `buscarNomePerfil`, `nomeEfetivo`, `deveSemearPerfil`, `deveGravarNuvem` e as props de `EscolaScreen`/`AulasScreen`/`HomeScreen` usam os mesmos nomes em todas as tasks.
