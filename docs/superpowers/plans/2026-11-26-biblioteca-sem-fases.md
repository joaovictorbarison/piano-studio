# Biblioteca sem marcadores de fase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remover da tela “Biblioteca” os selos de fase e o card final desatualizado, sem alterar navegação nem conteúdo.

**Architecture:** Um único arquivo de tela é editado: `LIBRARY_ITEMS` perde o campo `phase`, os dois pontos que renderizam `Badge` desaparecem e o card final é apagado. Um teste de fumaça SSR novo trava as seis áreas e a ausência de texto de fase.

**Tech Stack:** React 19, Vite, Tailwind, `node:test` com bundle esbuild para SSR.

**Spec:** `docs/superpowers/specs/2026-11-26-biblioteca-sem-fases-design.md`

## Global Constraints

- Sem `git commit`, `git push` ou PR sem consentimento explícito do João.
- `npm test` passa; `npm run lint` com 0 erros; `npm run build` com ✓.
- App segue servindo em `http://localhost:5173/` e `http://192.168.15.18:5173/`.
- Textos em português claro; títulos e descrições dos cartões permanecem idênticos.
- Nenhuma rota, estado ou tela fora de `LibraryScreen.jsx` muda.

## Review Focus

- Seis áreas implementadas devem continuar visíveis e clicáveis — o teste SSR exige os seis títulos no HTML.
- Nenhum selo de fase pode sobrar em nenhum cartão — o teste SSR usa `assert.doesNotMatch(html, /Fase [0-9]/)`.
- O card final inteiro sai, inclusive o texto sobre teoria/aulas “chegando depois” — o teste SSR exige a ausência de “Cada área entra em uma fase” e de “chega com o ciclo das quintas”.
- “Abrir MIDI” tem um `Badge` separado dos demais — o teste cobre o HTML inteiro, e a implementação remove esse ponto também.
- `Badge` pode ficar sem uso após a edição — `npm run lint` com 0 erros fecha essa porta.

---

### Task 1: Limpar a Biblioteca

**Files:**
- Modify: `src/screens/LibraryScreen.jsx:20-61` (import, dados), `:243-272` (badges), `:284-294` (card final)
- Test: `src/screens/LibraryScreen.ssr.test.mjs` (novo)

**Interfaces:**
- Consumes: `LibraryScreen({ onNavigate, onAddMidiPiece })` — assinatura atual, inalterada.
- Produces: mesma assinatura; seis cartões com `onNavigate(id)` para `catalogo`, `exercicios`, `backing`, `teoria`, `aulas` e o fluxo `pickMidi`/`onAddMidiPiece`.

- [ ] **Step 1: Escrever o teste que falha**

Crie `src/screens/LibraryScreen.ssr.test.mjs` seguindo o padrão de `src/screens/MoreScreen.ssr.test.mjs`: helper `bundleAndRun(entry)` com `esbuild` (`--bundle --platform=node --format=cjs --jsx=automatic --jsx-import-source=react`), `mkdtempSync` em `.superpowers/`, limpeza no `finally`, e um entry que faz `renderToString` de `LibraryScreen` com `onNavigate: () => {}` e `onAddMidiPiece: async () => ({ ok: true })`.

```js
test("a Biblioteca mostra as seis áreas sem marcadores de fase nem card de roadmap", { timeout: 60000 }, () => {
  const html = renderLibrary();

  for (const titulo of [
    "Catálogo de peças",
    "Exercícios",
    "Backing tracks",
    "Teoria",
    "Aulas",
    "Abrir MIDI",
  ]) {
    assert.match(html, new RegExp(titulo));
  }
  assert.doesNotMatch(html, /Fase [0-9]/);
  assert.doesNotMatch(html, /Cada área entra em uma fase/);
  assert.doesNotMatch(html, /chega com o ciclo das quintas/);
});
```

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `node --test src/screens/LibraryScreen.ssr.test.mjs`
Expected: FAIL em `assert.doesNotMatch(html, /Fase [0-9]/)` — o HTML ainda contém “Fase 2”, “Fase 3”, “Fase 5” e “Fase 6”.

- [ ] **Step 3: Remover os dados e o uso de `phase`**

Em `src/screens/LibraryScreen.jsx`, exclua as cinco propriedades `phase: "Fase …"` de `LIBRARY_ITEMS` e o parâmetro `phase` no callback de `LIBRARY_ITEMS.map`. O título continua sendo o único texto ao lado do ícone.

- [ ] **Step 4: Remover os dois `Badge` e o import sem uso**

Tire `<Badge tone="slate">Fase 6</Badge>` do cartão “Abrir MIDI” e `<Badge tone="slate">{phase}</Badge>` do mapa de cartões. Se `Badge` não aparecer mais no arquivo, remova-o do import de `../components/ui.jsx` (mantendo `Button`, `Card`, `PageHeader`).

- [ ] **Step 5: Apagar o card final**

Remova o bloco `<Card className="mt-4 border-dashed">…</Card>` por inteiro, incluindo “Cada área entra em uma fase” e o parágrafo seguinte.

- [ ] **Step 6: Rodar o teste e confirmar que passa**

Run: `node --test src/screens/LibraryScreen.ssr.test.mjs`
Expected: PASS (1 test).

- [ ] **Step 7: Verificar a suíte e os portões**

Run (em sequência): `npm test`, `npm run lint`, `npm run build`
Expected: testes passando sem falhas; lint com 0 erros; build com ✓.

- [ ] **Step 8: Conferir as duas URLs**

Run: `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/ http://192.168.15.18:5173/`
Expected: `200` e `200`. Conferir visualmente que os seis cartões seguem clicáveis.

- [ ] **Step 9: Não commitar**

Sem commit: o João pediu consentimento explícito antes de qualquer commit, push ou PR. Deixe os arquivos alterados no working tree e relate o resultado.
