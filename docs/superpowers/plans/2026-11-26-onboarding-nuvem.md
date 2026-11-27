# Onboarding com nuvem e atalho no Hoje Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar duas trilhas claras no primeiro uso — local ou nuvem — e um atalho visível no Hoje para quem começou sem nuvem entrar depois e puxar dados e escola.

**Architecture:** Mantemos `nuvemEntrar`/`nuvemCriarConta`, o pull/merge e a hidratação de nome existentes. O onboarding só ganha uma troca de etapa e wrappers que concluem o onboarding após sucesso; o Hoje ganha um card condicional que navega para Configurações.

**Tech Stack:** React 19, Vite 8, Tailwind 4, `node:test`, esbuild para testes SSR.

**Spec:** `docs/superpowers/specs/2026-11-26-onboarding-nuvem-design.md`

## Global Constraints

- **Nenhum `git commit`, `git push` ou PR sem consentimento explícito do João.**
- Rótulos exatos: **“Continuar sem nuvem”**, **“Entrar na nuvem”**, **“Recupere seus dados e sua escola na nuvem”**, **“Criar conta”**, **“Voltar”**. Não usar “Continuar neste aparelho”.
- Não criar nova lógica de login, cadastro, merge, RLS ou RPC. Reaproveitar os callbacks e a hidratação de `profiles.display_name` já existentes.
- Não mexer em MIDI real da Biblioteca, Comunidade, Professor, “Entrar em turma”, backup manual, sync ou F7D.
- Com nuvem conectada, `profiles.display_name` prevalece; com perfil vazio, a hidratação existente semeia com o nome local. Falha de busca de nome não desfaz o nome local.
- App precisa continuar em `http://localhost:5173/` e `http://192.168.15.18:5173/`.
- Antes de declarar pronto: `npm test`, `npm run lint` (0 erros) e `npm run build` (✓).
- Checkboxes manuais em `docs/ROTEIRO-TESTE.md` só são marcados após confirmação do João.

## Review Focus

- Nome vazio no caminho local deve entrar com nome genérico, sem erro. Teste: `nomeOnboardingLocal("")` em Task 1 Step 1.
- Falha de login/cadastro/merge no onboarding não pode concluir o onboarding. Teste: `deveConcluirOnboardingNuvem({ ok: false })` em Task 1 Step 1.
- Sucesso na nuvem não pode criar rotina de exemplo nem trocar o nome local/perfil. Teste: `estadoPosOnboardingNuvem` em Task 1 Step 1.
- Cartão do Hoje sem nuvem deve levar exatamente a `config`; com nuvem conectada, deve desaparecer. Testes: `destinoAtalhoNuvem()` em Task 1 Step 1 e SSR em Task 4 Step 1.
- Erro de nuvem vindo do onboarding precisa aparecer no próprio formulário e não vazar para o card do Hoje. Testes: erro no SSR de Task 2 Step 1 e `cloudConectado` derivado de `cloud.status` em Task 4 Step 3.

## File Structure

- `src/lib/onboardingNuvem.js` — decisões puras do fluxo: normalizar nome local, decidir conclusão, montar estado pós-login e destino do atalho.
- `src/screens/OnboardingScreen.jsx` — duas trilhas visuais, com o formulário de nuvem reaproveitando os callbacks do App.
- `src/App.jsx` — wrappers finos que ligam os callbacks de nuvem ao fim do onboarding e passam `cloudConectado` para o Hoje.
- `src/screens/HomeScreen.jsx` — card condicional sem nuvem.
- `docs/TELAS.md` e `docs/ROTEIRO-TESTE.md` — mapa de telas e smoke manual novo.

---

### Task 1: Regras puras do onboarding

**Files:**
- Create: `src/lib/onboardingNuvem.js`
- Test: `src/lib/onboardingNuvem.test.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `nomeOnboardingLocal(nome: string | null | undefined) -> string` — aparado; vazio quando não há nome.
  - `deveConcluirOnboardingNuvem(resultado: { ok?: boolean } | null | undefined) -> boolean`.
  - `estadoPosOnboardingNuvem(state: object) -> object` — cópia com `settings.onboardingDone === true`, sem tocar em `settings.userName` nem em `routines`.
  - `destinoAtalhoNuvem() -> "config"`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/onboardingNuvem.test.js` com estas asserções:

```js
import { nomeOnboardingLocal, deveConcluirOnboardingNuvem, estadoPosOnboardingNuvem, destinoAtalhoNuvem } from "./onboardingNuvem.js";

test("nome local é aparado e vazio continua vazio", () => {
  assert.equal(nomeOnboardingLocal("  João  "), "João");
  assert.equal(nomeOnboardingLocal("   "), "");
  assert.equal(nomeOnboardingLocal(undefined), "");
});

test("só resultado.ok conclui o onboarding pela nuvem", () => {
  assert.equal(deveConcluirOnboardingNuvem({ ok: true }), true);
  assert.equal(deveConcluirOnboardingNuvem({ ok: false, error: "x" }), false);
  assert.equal(deveConcluirOnboardingNuvem({}), false);
});

test("concluir pela nuvem não cria rotina nem troca o nome", () => {
  const state = {
    settings: { userName: "João", onboardingDone: false },
    routines: [],
    updatedAt: "2026-11-26T00:00:00.000Z",
  };
  const resultado = estadoPosOnboardingNuvem(state);

  assert.equal(resultado.settings.onboardingDone, true);
  assert.equal(resultado.settings.userName, "João");
  assert.deepEqual(resultado.routines, []);
  assert.notEqual(resultado, state);
});

test("atalho do Hoje abre Configurações", () => {
  assert.equal(destinoAtalhoNuvem(), "config");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/lib/onboardingNuvem.test.js`
Expected: FAIL com módulo não encontrado.

- [ ] **Step 3: Implement `src/lib/onboardingNuvem.js`**

Siga o padrão de `src/lib/nomeIdentity.js`: funções pequenas, sem classe, sem dependência de React/Supabase.

- `nomeOnboardingLocal`: `String(valor ?? "").trim()`.
- `deveConcluirOnboardingNuvem`: `Boolean(resultado?.ok)`.
- `estadoPosOnboardingNuvem`: espalha `state`, espalha `state.settings`, força apenas `onboardingDone: true`; não chama `createStarterRoutine` nem `saveName`.
- `destinoAtalhoNuvem`: devolve a string literal `"config"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/lib/onboardingNuvem.test.js`
Expected: PASS.

---

### Task 2: Onboarding com duas trilhas

**Files:**
- Modify: `src/screens/OnboardingScreen.jsx`
- Test: `src/screens/OnboardingScreen.ssr.test.mjs`

**Interfaces:**
- Consumes: `nomeOnboardingLocal` de Task 1.
- Produces: `OnboardingScreen({ initialName = "", cloud = { status: "sem_conta", busy: false, error: "" }, modoInicial = "local", onStart, onNuvemEntrar, onNuvemCriarConta, onLimparErroNuvem = () => {} })`.
- `modoInicial` existe apenas para o teste SSR; produção não o passa.
- `onStart(nomeLocalNormalizado)` substitui o antigo `onStart`/`onSkip`.
- `onNuvemEntrar(email, senha)` e `onNuvemCriarConta(email, senha, tipo)` recebem os valores crus dos campos.
- `onLimparErroNuvem()` é chamado ao trocar de trilha nos dois sentidos.

- [ ] **Step 1: Write the failing test**

Create `src/screens/OnboardingScreen.ssr.test.mjs`. Copie o helper `bundleAndRun` de `src/screens/HomeScreen.ssr.test.mjs` e defina:

```js
function renderOnboarding(modoInicial, cloud = { status: "sem_conta", busy: false, error: "" }) {
  // monta entry esbuild, renderToString de OnboardingScreen com as props acima
  // e devolve o HTML; inclua callbacks vazios.
}

test("trilha local mostra nome e Continuar sem nuvem, sem formulário de nuvem", () => {
  const html = renderOnboarding("local");
  assert.match(html, /Como você quer ser chamado\?/);
  assert.match(html, /Continuar sem nuvem/);
  assert.match(html, /Entrar na nuvem/);
  assert.doesNotMatch(html, /E-mail para a nuvem/);
  assert.doesNotMatch(html, /Pular por agora/);
});

test("trilha de nuvem mostra e-mail, senha, tipo, Entrar, Criar conta e Voltar", () => {
  const html = renderOnboarding("nuvem");
  assert.match(html, /E-mail para a nuvem/);
  assert.match(html, /Senha/);
  assert.match(html, /Aluno/);
  assert.match(html, /Professor/);
  assert.match(html, />Entrar</);
  assert.match(html, /Criar conta/);
  assert.match(html, /Voltar/);
  assert.doesNotMatch(html, /Continuar sem nuvem/);
});

test("erro da nuvem aparece no onboarding", () => {
  const html = renderOnboarding("nuvem", { status: "sem_conta", busy: false, error: "Senha inválida." });
  assert.match(html, /Senha inválida\./);
  assert.match(html, /role="alert"/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/OnboardingScreen.ssr.test.mjs`
Expected: FAIL porque o componente ainda não aceita `modoInicial`, `cloud` e os callbacks novos.

- [ ] **Step 3: Implement a tela**

Em `src/screens/OnboardingScreen.jsx`:

- Troque `onSkip` por `cloud`, `modoInicial`, `onNuvemEntrar`, `onNuvemCriarConta` e `onLimparErroNuvem` na assinatura.
- Mantenha o hero (`12 Notas`, “Seu estúdio de piano”), os três cards de benefícios e o `Toast` externo intactos.
- Use `const [modo, setModo] = useState(modoInicial)` e `const [nome, setNome] = useState(initialName)`.
- No modo `local`: mantenha o input “Como você quer ser chamado?”, remova a validação de nome obrigatório e o botão “Pular por agora”; o botão primário passa a dizer **“Continuar sem nuvem”** e chama `onStart(nomeOnboardingLocal(nome))`. Abaixo dele, botão secundário **“Entrar na nuvem”** chama `onLimparErroNuvem()` e troca para `modo === "nuvem"`.
- No modo `nuvem`: campos com `aria-label` exatos **“E-mail para a nuvem”** e **“Senha”**, seletor `Aluno`/`Professor` (padrão `aluno`), botões **“Entrar”**, **“Criar conta”** e **“Voltar”**. Desabilite os dois botões de ação quando `cloud.busy` ou quando e-mail/senha estiverem vazios.
- No botão **“Voltar”**, chame `onLimparErroNuvem()` e volte para `modo === "local"`.
- Exiba `cloud.error` com `role="alert"` no modo `nuvem`.
- Ajuste o aviso com ícone `Shield`: no modo local diga que os dados ficam neste aparelho e que é possível entrar na nuvem depois em Configurações; no modo nuvem diga que os dados são mesclados com a nuvem e o mais recente prevalece. Não use “Continuar neste aparelho”.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/screens/OnboardingScreen.ssr.test.mjs`
Expected: PASS.

---

### Task 3: Fiação dos callbacks de nuvem no App

**Files:**
- Modify: `src/App.jsx` (imports, região após `nuvemCriarConta` em ~1406, render de `OnboardingScreen` em ~1765)

**Interfaces:**
- Consumes: `deveConcluirOnboardingNuvem` e `estadoPosOnboardingNuvem` de Task 1; `nuvemEntrar`/`nuvemCriarConta` já existentes; `cloud` de `App.jsx`.
- Produces:
  - `entrarNuvemNoOnboarding(email, senha) -> Promise<{ ok: boolean, error?: string }>`
  - `criarContaNuvemNoOnboarding(email, senha, tipo = "aluno") -> Promise<{ ok: boolean, error?: string }>`
- Nenhum wrapper chama `completeOnboarding` nem `saveName`.

- [ ] **Step 1: Adicionar os wrappers**

Após a definição de `nuvemCriarConta`, implemente `finalizarOnboardingNuvem()` e os dois wrappers:

- `finalizarOnboardingNuvem`: `setState(estadoPosOnboardingNuvem)`, `pushTo("hoje")` e toast curto de sucesso (“Conectado” / “Seus dados e sua escola estão disponíveis.”).
- Cada wrapper: chama o callback correspondente, guarda `resultado`, e só chama `finalizarOnboardingNuvem()` quando `deveConcluirOnboardingNuvem(resultado)`. Devolve `resultado` intacto para o formulário mostrar `cloud.error`.

Não envolva os callbacks em `try/catch` novo: `cloudSync` já segue o contrato `{ ok, error }`.

- [ ] **Step 2: Trocar as props do onboarding**

No render condicional de `!state.settings.onboardingDone`, substitua `onStart`/`onSkip` por:

```jsx
<OnboardingScreen
  initialName={state.settings.userName}
  cloud={cloud}
  onStart={completeOnboarding}
  onNuvemEntrar={entrarNuvemNoOnboarding}
  onNuvemCriarConta={criarContaNuvemNoOnboarding}
  onLimparErroNuvem={() => setCloud((prev) => ({ ...prev, error: "" }))}
/>
```

- [ ] **Step 3: Verificar a fiação**

Run: `npm run lint`
Expected: 0 erros.

Run: `node --test src/lib/onboardingNuvem.test.js src/screens/OnboardingScreen.ssr.test.mjs`
Expected: PASS; as decisões de conclusão/erro já estão travadas nos testes de Task 1 e Task 2.

---

### Task 4: Cartão de nuvem no Hoje

**Files:**
- Modify: `src/screens/HomeScreen.jsx`
- Modify: `src/screens/HomeScreen.ssr.test.mjs`
- Modify: `src/App.jsx` (duas chamadas de `<HomeScreen>` em ~1813 e ~2078)

**Interfaces:**
- Consumes: `destinoAtalhoNuvem` de Task 1; `onNavigate` existente.
- Produces: `HomeScreen` aceita `cloudConectado = false`. `App.jsx` passa `cloudConectado={cloud.status === "conectado"}`.

- [ ] **Step 1: Write the failing test**

Em `src/screens/HomeScreen.ssr.test.mjs`, mude `renderHome(resumoEscola)` para `renderHome(resumoEscola, cloudConectado = false)` e inclua `cloudConectado` nas props do entry. Acrescente:

```js
test("sem nuvem, o Hoje oferece atalho para recuperar dados e escola", () => {
  const html = renderHome(undefined, false);
  assert.match(html, /Recupere seus dados e sua escola na nuvem/);
  assert.match(html, /Entrar na nuvem/);
});

test("com nuvem conectada, o atalho de nuvem desaparece", () => {
  const html = renderHome(undefined, true);
  assert.doesNotMatch(html, /Recupere seus dados e sua escola na nuvem/);
  assert.doesNotMatch(html, /Entrar na nuvem/);
});
```

Mantenha os testes existentes de `resumoEscola` sem alterar as asserções.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/screens/HomeScreen.ssr.test.mjs`
Expected: FAIL no teste novo de sem nuvem.

- [ ] **Step 3: Implement the card and wiring**

- Em `HomeScreen.jsx`, importe `Cloud` de `lucide-react` e `destinoAtalhoNuvem` de `../lib/onboardingNuvem.js`.
- Aceite `cloudConectado = false` nas props.
- Logo depois do bloco do card da Escola (atualmente ~150), renderize quando `!cloudConectado` um botão com `min-h-11`, ícone `Cloud`, o texto exato **“Recupere seus dados e sua escola na nuvem”** e o CTA **“Entrar na nuvem”**. O `onClick` deve ser `onNavigate(destinoAtalhoNuvem())`. Use o mesmo vocabulário `slate`/`amber` dos cards vizinhos; não crie badge nem número.
- Em `App.jsx`, passe `cloudConectado={cloud.status === "conectado"}` nas duas chamadas de `<HomeScreen>`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/screens/HomeScreen.ssr.test.mjs`
Expected: PASS.

---

### Task 5: Documentação e verificação final

**Files:**
- Modify: `docs/TELAS.md`
- Modify: `docs/ROTEIRO-TESTE.md`

**Interfaces:**
- Consumes: textos exatos das Tasks 2 e 4.
- Produces: documentação atualizada; nenhuma nova API.

- [ ] **Step 1: Atualizar `docs/TELAS.md`**

- No mapa geral, acrescentar o onboarding com as duas trilhas antes de “Hoje”.
- Em “Hoje”, acrescentar o atalho de nuvem quando não houver conta conectada, com destino Configurações.
- Ajustar a linha de Configurações para refletir que ela também é o destino do atalho (não só “offline”).

- [ ] **Step 2: Atualizar `docs/ROTEIRO-TESTE.md`**

- Substituir o item “‘Começar’ sem nome mostra ‘Digite seu nome...’” pela nova regra: “Continuar sem nuvem” com nome vazio entra com nome genérico.
- Acrescentar uma seção “Smoke pendente — Onboarding com nuvem” com itens **desmarcados** para: trilha local; erro de login mantendo o onboarding; login com merge bem-sucedido indo ao Hoje sem duplicar rotina; cartão do Hoje abrindo Configurações e desaparecendo após conexão.
- Não marcar nenhum checkbox sem confirmação do João.

- [ ] **Step 3: Rodar os gates**

Run: `npm test`
Expected: todos os testes passando, sem falhas.

Run: `npm run lint`
Expected: 0 erros.

Run: `npm run build`
Expected: build concluído (✓).

- [ ] **Step 4: Checagem manual nas duas URLs**

Abra `http://localhost:5173/` e `http://192.168.15.18:5173/` e confirme os quatro cenários do smoke novo. Só marque os checkboxes depois que o João confirmar. Não faça commit, push nem PR sem consentimento explícito.
