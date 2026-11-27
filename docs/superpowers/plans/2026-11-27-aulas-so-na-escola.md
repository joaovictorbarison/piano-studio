# Aulas só na Escola Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remover a entrada duplicada de “Aulas” da Biblioteca, mantendo-a apenas na Escola e sem alterar a tela, a rota ou o mapeamento de aba.

**Architecture:** Uma tela de produção muda: `LIBRARY_ITEMS` perde o item `aulas`, o import `Video` e as menções em texto. O teste SSR da Biblioteca passa a exigir cinco áreas e a ausência de “Aulas”; `docs/TELAS.md` deixa de listar Aulas sob Biblioteca. `EscolaScreen`, `AulasScreen`, `App.jsx` e `navMap.js` não mudam.

**Tech Stack:** React 19, Vite, Tailwind, `node:test` com bundle esbuild para SSR.

**Spec:** `docs/superpowers/specs/2026-11-27-aulas-so-na-escola-design.md`

## Global Constraints

- Sem `git commit`, `git push` ou PR sem consentimento explícito do João.
- `npm test` passa; `npm run lint` com 0 erros; `npm run build` com ✓.
- App segue servindo em `http://localhost:5173/` e `http://192.168.15.18:5173/`.
- Textos em português claro; nenhuma outra entrada da Biblioteca muda.
- Rota `aulas`, `AulasScreen`, `EscolaScreen` e `SCREEN_TO_TAB.aulas` intactos.

## Review Focus

- O aluno não pode perder o acesso a Aulas: o SSR da Escola continua exigindo “Aulas” (`EscolaScreen.ssr.test.mjs`, teste existente) e a rota `case "aulas"` em `App.jsx` não é tocada.
- A Biblioteca não pode continuar anunciando aulas: o teste SSR exige `assert.doesNotMatch(html, /Aulas/)`.
- O subtítulo visível não pode prometer o que saiu: o teste SSR também exige `assert.doesNotMatch(html, /teoria e aulas/)`.
- O card de “Abrir MIDI” e as quatro áreas restantes não podem cair junto: o teste SSR exige os cinco títulos restantes + “Abrir MIDI”.
- O mapa de telas não pode contradizer a UI: `docs/TELAS.md` deixa de listar Aulas em Biblioteca e mantém as duas entradas em Escola.

---

### Task 1: Tirar Aulas da Biblioteca

**Files:**
- Modify: `src/screens/LibraryScreen.jsx:1-3`, `:6-16`, `:50-55`, `:214`
- Modify: `src/screens/LibraryScreen.ssr.test.mjs:64-80`
- Modify: `docs/TELAS.md:22`, `:71`
- Test: `src/screens/LibraryScreen.ssr.test.mjs` (existente)

**Interfaces:**
- Consumes: `LibraryScreen({ onNavigate, onAddMidiPiece })` — assinatura atual, inalterada.
- Produces: mesma assinatura; quatro cartões de área (`catalogo`, `exercicios`, `backing`, `teoria`) com `onNavigate(id)` e o fluxo `pickMidi`/`onAddMidiPiece`.

- [ ] **Step 1: Escrever o teste que falha**

Em `src/screens/LibraryScreen.ssr.test.mjs`, renomeie o teste para “a Biblioteca mostra as cinco áreas sem aulas, marcadores de fase nem card de roadmap”. Na lista de títulos exigidos, remova `"Aulas"` e mantenha `"Catálogo de peças"`, `"Exercícios"`, `"Backing tracks"`, `"Teoria"` e `"Abrir MIDI"`. Acrescente, depois das asserções existentes:

```js
  assert.doesNotMatch(html, /Aulas/);
  assert.doesNotMatch(html, /teoria e aulas/);
```

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `node --test src/screens/LibraryScreen.ssr.test.mjs`
Expected: FAIL em `assert.doesNotMatch(html, /Aulas/)` — o HTML ainda contém o cartão e o subtítulo com “aulas”.

- [ ] **Step 3: Remover o item e o import sem uso**

Em `src/screens/LibraryScreen.jsx`, exclua o objeto com `id: "aulas"` de `LIBRARY_ITEMS` e remova `Video` do import de `lucide-react` (os demais ícones ficam). Não altere os outros quatro objetos nem o mapa de cartões.

- [ ] **Step 4: Ajustar os textos da Biblioteca**

No comentário do topo, troque “levadas, backing tracks, teoria e aulas.” por “levadas, backing tracks e teoria.” No `PageHeader`, troque o subtítulo por:

```jsx
subtitle="Repertório, levadas, partituras, áudio e teoria em um só lugar."
```

- [ ] **Step 5: Atualizar o mapa de telas**

Em `docs/TELAS.md`, linha 22, troque “- **Biblioteca:** partituras, backing tracks, aulas, teoria.” por “- **Biblioteca:** partituras, backing tracks, teoria.” No mapa geral, remova a linha `├─ Aulas ──► Lista de materiais e links do professor` do bloco “Biblioteca” (linha 71) e deixe o `└─ Teoria` como último item. Mantenha intactas as linhas 23 e 74, que descrevem Aulas na Escola.

- [ ] **Step 6: Rodar o teste e confirmar que passa**

Run: `node --test src/screens/LibraryScreen.ssr.test.mjs`
Expected: PASS (1 test).

- [ ] **Step 7: Verificar a suíte, os portões e a Escola**

Run (em sequência): `npm test`, `npm run lint`, `npm run build`, `node --test src/screens/EscolaScreen.ssr.test.mjs`
Expected: testes passando sem falhas (inclusive os da Escola, que continuam exigindo “Aulas”); lint com 0 erros; build com ✓.

- [ ] **Step 8: Conferir as duas URLs**

Run: `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/ http://192.168.15.18:5173/`
Expected: `200` e `200`.

- [ ] **Step 9: Não commitar**

Sem commit: o João autorizou explicitamente o commit anterior, mas não esta fatia. Deixe os arquivos alterados no working tree e relate o resultado.
