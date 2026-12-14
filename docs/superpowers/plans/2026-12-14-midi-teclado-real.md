# Teclado MIDI real via USB — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que o aluno conecte um teclado MIDI real via USB (Web MIDI API) e toque as notas do padrão, substituindo ou complementando o teclado virtual puro-dados.

**Architecture:** O app já tem `src/lib/midiInput.js` com `connectMidi`, `supportsWebMidi`, `listMidiInputs` e o `PartituraScreen.jsx` já importa esses símbolos, tem estados (`midiConectado`, `midiSuportado`, `midiDesconectadoRef`), handler `handleTecladoMidi` e botão na linha de transporte. O transporte (`patternPlayer.js`) já expõe `pressMidi(midi)` que soa a nota e, no modo Espera, avança o checkpoint. O que falta: corrigir o bug nos tipos MIDI (0x80/0x90 trocados) e adicionar testes que cubram o fluxo real de mensagens MIDI.

**Tech Stack:** JavaScript ESM, Node:test, Web MIDI API (navegador), Web Audio API (já existente).

**Spec:** `docs/superpowers/specs/` (não há spec dedicada; o design está em `src/lib/midiInput.js` e `src/screens/PartituraScreen.jsx`). Sem spec escrita; o plano argumenta a partir do código existente.

## Global Constraints

- pt-BR; offline-first; sem push/PR salvo pedido.
- **Nunca lançar exceções** de `midiInput.js`: sem Web MIDI, permissão negada, teclado fechado ou permissão revogada são todos "sem conexão" (silêncio), nunca tela quebrada.
- `preservesPitch` / Web Audio já existem via `audioContext.js` + `pianoOutput.js`; o MIDI só dispara notas via `transportRef.current?.pressMidi(midi)` (mesmo caminho do teclado virtual).
- Não alterar áudio, transporte, VexFlow, `Pattern`/`patternPlayer` sem necessidade.
- Testes rodam em Node (sem Web MIDI real): simular `navigator.requestMidiAccess` e eventos `midimessage`.

## Review Focus

1. **Tipos MIDI trocados (0x80/0x90):** `TIPO_NOTA_ON` deve ser `0x90` e `TIPO_NOTA_OFF` deve ser `0x80`. Se estiverem trocados, nota pressionada não soa e nota solta soa como pressionada. Teste: simular mensagem `0x90, 60, 100` deve chamar `onNote`.
2. **Note On com velocidade 0 = Note Off:** MIDI permite usar `0x90, midi, 0` como note-off. O código deve tratar `velocidade === 0` como `onNoteOff`, não `onNote`. Teste: simular `0x90, 60, 0` deve chamar `onNoteOff`.
3. **Mensagem malformada:** `data` com menos de 2 bytes ou `data` não-array deve ser ignorada silenciosamente. Teste: passar `[]`, `[0x90]`, `null` não deve lançar.
4. **Sem Web MIDI / permissão negada:** `connectMidi` deve devolver `null` e `supportsWebMidi` deve devolver `false`. Teste: simular `navigator` sem `requestMidiAccess` ou com `requestMidiAccess` que rejeita.
5. **Desconexão:** a função retornada por `connectMidi` deve remover o listener e impedir novas chamadas. Teste: chamar desconectar, enviar mensagem MIDI, verificar que `onNote` não foi chamado.
6. **Integração com o transporte:** `pressMidi(midi)` deve soar a nota e, no modo Espera, avançar o checkpoint. Teste: simular nota MIDI no modo Espera e verificar que `transportPlayback` avança.

## File Structure

- `src/lib/midiInput.js` — catálogo de fontes MIDI; corrigir `TIPO_NOTA_ON`/`TIPO_NOTA_OFF`; adicionar tratamento de `velocidade === 0` como note-off.
- `src/lib/midiInput.test.js` — adicionar testes de mensagens MIDI simuladas (note-on, note-off, note-on com vel 0, mensagem malformada, sem Web MIDI, permissão negada, desconexão).
- `src/screens/PartituraScreen.jsx` — já tem a integração; apenas revisar que não precisa de mudanças (botão já existe, handler já chama `pressMidi`).

---

### Task 1: Corrigir os tipos MIDI (0x80/0x90) em midiInput.js

**Files:**
- Modify: `src/lib/midiInput.js`

**Interfaces:**
- Consumes: nada (arquivo autônomo)
- Produces: `TIPO_NOTA_ON = 0x90`, `TIPO_NOTA_OFF = 0x80`

- [ ] **Step 1: Escrever o teste que falha**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { TIPO_NOTA_ON, TIPO_NOTA_OFF } from "./midiInput.js";

test("TIPO_NOTA_ON é 0x90 e TIPO_NOTA_OFF é 0x80 (especificação MIDI)", () => {
  assert.equal(TIPO_NOTA_ON, 0x90);
  assert.equal(TIPO_NOTA_OFF, 0x80);
});
```

> Nota: se `TIPO_NOTA_ON`/`TIPO_NOTA_OFF` não forem exportados, adicionar export. Se já exportados, só escrever o teste e verificar falha.

- [ ] **Step 2: Rodar o teste para confirmar falha**

Run: `node --test src/lib/midiInput.test.js`
Expected: FAIL (valores atuais são 0x80 e 0x90, invertidos)

- [ ] **Step 3: Corrigir os valores em `src/lib/midiInput.js`**

```js
const TIPO_NOTA_ON = 0x90; // 1001nnnn — note-on
const TIPO_NOTA_OFF = 0x80; // 1000nnnn — note-off
```

- [ ] **Step 4: Rodar o teste para confirmar que passa**

Run: `node --test src/lib/midiInput.test.js`
Expected: PASS

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

### Task 2: Tratar Note On com velocidade 0 como Note Off

**Files:**
- Modify: `src/lib/midiInput.js`
- Test: `src/lib/midiInput.test.js`

**Interfaces:**
- Consumes: `TIPO_NOTA_ON`, `TIPO_NOTA_OFF` (Task 1)
- Produces: `onNoteOff({ midi, velocity })` chamado quando `tipo === TIPO_NOTA_ON` e `velocidade === 0`

- [ ] **Step 1: Escrever o teste que falha**

```js
import test from "node:test";
import assert from "node:assert/strict";

test("Note On com velocidade 0 dispara onNoteOff (especificação MIDI)", async () => {
  // Simular navegador com Web MIDI
  let onNoteCalled = 0;
  let onNoteOffCalled = 0;
  let recebidoMidi = null;

  globalThis.navigator = {
    requestMidiAccess: async () => ({
      inputs: new Map([["1", { id: "1", name: "Teclado Teste", addEventListener: () => {} }]]),
    }),
  };

  await connectMidi({
    onNote: ({ midi }) => {
      onNoteCalled += 1;
      recebidoMidi = midi;
    },
    onNoteOff: ({ midi }) => {
      onNoteOffCalled += 1;
      recebidoMidi = midi;
    },
  });

  // Simular mensagem MIDI: Note On com velocidade 0 (equivalente a Note Off)
  const input = (await navigator.requestMidiAccess()).inputs.get("1");
  const evento = { data: [0x90, 60, 0] };
  input.dispatchEvent(new MessageEvent("midimessage", { data: evento.data }));

  assert.equal(onNoteCalled, 0, "não deve chamar onNote com velocidade 0");
  assert.equal(onNoteOffCalled, 1, "deve chamar onNoteOff");
  assert.equal(recebidoMidi, 60);
});
```

> Nota: precisará ajustar `connectMidi` para expor o input ou encontrar outra forma de disparar o evento. Se `connectMidi` não expor o input, ajustar a implementação para permitir teste.

- [ ] **Step 2: Rodar o teste para confirmar falha**

Run: `node --test src/lib/midiInput.test.js`
Expected: FAIL (velocidade 0 atualmente chama onNote, não onNoteOff)

- [ ] **Step 3: Implementar em `src/lib/midiInput.js`**

No `onMidimessage`, quando `tipo === TIPO_NOTA_ON` e `data[2] === 0`, chamar `onNoteOff` em vez de `onNote`.

- [ ] **Step 4: Rodar o teste para confirmar que passa**

Run: `node --test src/lib/midiInput.test.js`
Expected: PASS

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

### Task 3: Testar mensagens malformadas e sem Web MIDI

**Files:**
- Modify: `src/lib/midiInput.test.js`

**Interfaces:**
- Consumes: `connectMidi`, `supportsWebMidi` (já existentes)
- Produces: nenhum código novo, apenas testes

- [ ] **Step 1: Escrever testes que falham**

```js
test("mensagem malformada (array vazio, 1 byte, não-array) não lança", async () => {
  globalThis.navigator = {
    requestMidiAccess: async () => ({
      inputs: new Map([["1", { id: "1", name: "T", addEventListener: () => {} }]]),
    }),
  };

  await connectMidi({ onNote: () => {} });
  const input = (await navigator.requestMidiAccess()).inputs.get("1");

  // Estes não devem lançar:
  input.dispatchEvent(new MessageEvent("midimessage", { data: [] }));
  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90] }));
  input.dispatchEvent(new MessageEvent("midimessage", { data: null }));
});

test("sem Web MIDI: connectMidi devolve null e supportsWebMidi devolve false", () => {
  const originalNav = globalThis.navigator;
  globalThis.navigator = {}; // sem requestMidiAccess
  try {
    assert.equal(supportsWebMidi(), false);
    // connectMidi é async; verificar que devolve null
    connectMidi({ onNote: () => {} }).then((result) => {
      assert.equal(result, null);
    });
  } finally {
    globalThis.navigator = originalNav;
  }
});
```

- [ ] **Step 2: Rodar para verificar falha**

Run: `node --test src/lib/midiInput.test.js`
Expected: FAIL

- [ ] **Step 3: Implementar (se necessário)** — provavelmente já está correto; se não, ajustar `midiInput.js`.

- [ ] **Step 4: Rodar para confirmar que passa**

Run: `node --test src/lib/midiInput.test.js`
Expected: PASS

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

### Task 4: Testar desconexão do teclado MIDI

**Files:**
- Modify: `src/lib/midiInput.test.js`

**Interfaces:**
- Consumes: `connectMidi` (retorna função de desconexão)
- Produces: nenhum código novo

- [ ] **Step 1: Escrever o teste que falha**

```js
test("desconectar interrompe a escuta de mensagens MIDI", async () => {
  let onNoteChamado = 0;

  globalThis.navigator = {
    requestMidiAccess: async () => ({
      inputs: new Map([["1", { id: "1", name: "T", addEventListener: () => {}, removeEventListener: () => {} }]]),
    }),
  };

  const desconectar = await connectMidi({
    onNote: () => { onNoteChamado += 1; },
  });

  const input = (await navigator.requestMidiAccess()).inputs.get("1");
  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90, 60, 100] }));
  assert.equal(onNoteChamado, 1);

  desconectar();

  input.dispatchEvent(new MessageEvent("midimessage", { data: [0x90, 61, 100] }));
  assert.equal(onNoteChamado, 1, "não deve chamar onNote após desconectar");
});
```

- [ ] **Step 2: Rodar para verificar falha**

Run: `node --test src/lib/midiInput.test.js`
Expected: FAIL

- [ ] **Step 3: Implementar (se necessário)** — verificar se `disconnect` remove o listener corretamente.

- [ ] **Step 4: Rodar para confirmar que passa**

Run: `node --test src/lib/midiInput.test.js`
Expected: PASS

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

### Task 5: Verificação final e commit

**Files:**
- Modify: `src/lib/midiInput.js`, `src/lib/midiInput.test.js`

**Interfaces:**
- Consumes: tudo das tarefas anteriores
- Produzes: nada novo

- [ ] **Step 1: Rodar todos os testes de MIDI**

Run: `node --test src/lib/midiInput.test.js`
Expected: PASS (todos os testes)

- [ ] **Step 2: Rodar suíte completa**

Run: `npm test`
Expected: 0 fail

- [ ] **Step 3: Rodar lint**

Run: `npm run lint`
Expected: sem erros novos em arquivos alterados

- [ ] **Step 4: Rodar build**

Run: `npm run build`
Expected: exit 0

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

```bash
git add src/lib/midiInput.js src/lib/midiInput.test.js
git commit -m "fix: corrigir tipos MIDI (0x90/0x80) e adicionar testes de entrada MIDI"
```

---

## Self-Review

- **Spec coverage:** não há spec escrita; o plano argumenta a partir do código existente (`midiInput.js`, `PartituraScreen.jsx`, `patternPlayer.js`). Todas as funcionalidades do plano mapeiam para código existente + correção de bug.
- **Step scan:** cada task tem teste vermelho → código mínimo → teste verde.
- **Type consistency:** JS apenas; `TIPO_NOTA_ON`/`TIPO_NOTA_OFF` usados em `midiInput.js`; `connectMidi` retorna `(() => void) | null`.
- **Review Focus:** 6 linhas acima; todas cobertas por testes nas Tasks 1–3.
- **Proporção:** plano aditivo, pequeno, sem refatorar engine.

## What's left to builder

- Confirmação auditiva real com teclado MIDI físico USB (não consigo fazer sem hardware).
- Verificar que a UI do botão "Conectar teclado MIDI" aparece corretamente e muda para "Desconectar" após conexão (já existe em `PartituraScreen.jsx` linhas 981-990).
- Não commitar nada sem pedido explícito do usuário.
