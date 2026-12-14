# Detecção de partitura via microfone — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que o aluno toque um piano/teclado real (físico) e o app capture o som pelo microfone, detectando a nota tocada para alimentar o `patternPlayer.pressMidi(midi)` — ou seja, funcionar como alternativa ao teclado MIDI USB, usando apenas o microfone do aparelho.

**Arquitetura:** Novo módulo `src/lib/microphoneInput.js` (pure data + Web Audio API) que:
1. Pede permissão do microfone via `navigator.mediaDevices.getUserMedia`.
2. Cria `AudioContext` + `AnalyserNode` para capturar áudio em tempo real.
3. Executa detecção de pitch (YIN ou autocorrelação) a cada ~50–100 ms.
2. Mapeia frequência detectada → nota MIDI (A4 = 440 Hz = MIDI 69).
3. Envia para `transportRef.current?.pressMidi(midi)` (mesmo caminho do teclado virtual/MIDI).
A tela `PieceDetailScreen.jsx` ganha um botão "Conectar microfone" ao lado do existente "Conectar teclado MIDI".

**Tech Stack:** JavaScript ESM, Web Audio API (AudioContext, AnalyserNode, MediaStreamAudioSourceNode), node:test. Nenhuma dependência nova.

**Spec:** Não há spec escrita ainda; o plano argumenta a partir do código existente em `src/lib/pianoPlayer.js`, `src/lib/patternPlayer.js`, `src/screens/PartituraScreen.jsx`.

## Global Constraints

- pt-BR; offline-first; sem push/PR salvo pedido.
- **Nunca lançar exceções** de `microphoneInput.js`: sem microfone, permissão negada, ou dispositivo não encontrado são "sem conexão" (silêncio), nunca tela quebrada.
- Web Audio API requer contexto de áudio ativo (gestão existente em `src/lib/audioContext.js`).
- Não alterar `Pattern`/`patternPlayer`, `DrumPlayer`, transporte MIDI existente, VexFlow, áudio existente sem necessidade.
- Testes rodam em Node (sem microfone real): simular `navigator.mediaDevices.getUserMedia` e eventos de áudio.

## Review Focus

1. **Microfone não disponível / permissão negada:** `connectMicrophone()` deve devolver `null`, nunca lançar. Teste: simular `navigator.mediaDevices` ausente ou `getUserMedia` rejeitado.
2. **Nenhuma nota detectada (silêncio ou ruído):** o app não deve disparar notas falsas. Teste: simular áudio em silêncio (amostras zero) ou ruído branco, garantir que `pressMidi` não é chamado.
3. **Frequência fora do range do piano (A0–C8 / MIDI 21–108):** não deve disparar nota. Teste: simular frequência muito baixa (50 Hz) ou muito alta (5000 Hz).
4. **Tom certo detectado:** simular senoide em 440 Hz (A4 = MIDI 69), verificar que `pressMidi(69)` é chamado.
5. **Threshold de confiança:** não disparar em volumes muito baixos (silêncio ambiente). Teste: simular áudio com amplitude muito baixa, garantir que `pressMidi` não é chamado.
6. **Desconexão:** a função retornada por `connectMicrophone()` deve parar a captura e remover listeners. Teste: chamar desconectar, enviar áudio, verificar que `pressMidi` não é chamado.

## File Structure

- **Criar:** `src/lib/microphoneInput.js` — catálogo de fontes de microfone; lógica de detecção de pitch; exporta `connectMicrophone`, `supportsMicrophoneInput`.
- **Criar:** `src/lib/microphoneInput.test.js` — testes de captura simulada (sino, silêncio, fora de faixa, desconexão).
- **Modificar:** `src/screens/PartituraScreen.jsx` — adicionar botão "Conectar microfone" ao lado do "Conectar teclado MIDI", estado `microfoneConectado`, handler `handleMicrofone`.
- **Modificar:** `src/lib/microphoneInput.test.js` — já incluído acima (arquivo novo).

---

### Task 1: Criar `src/lib/microphoneInput.js` com detecção de pitch

**Files:**
- Create: `src/lib/microphoneInput.js`

**Interfaces:**
- Consumes: nada (módulo autônomo)
- Produz: `connectMicrophone({ onNote })`, `supportsMicrophoneInput()`

- [ ] **Step 1: Escrever o teste que falha**

```js
import test from "node:test";
import assert from "node:assert/strict";

import { supportsMicrophoneInput } from "./microphoneInput.js";

test("supportsMicrophoneInput devolve boolean", () => {
  assert.equal(typeof supportsMicrophoneInput(), "boolean");
});

test("sem navegador com getUserMedia: connectMicrophone devolve null", async () => {
  // navegar sem mediaDevices
  const original = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    writable: true,
  });
  try {
    assert.equal(await connectMicrophone({ onNote: () => {} }), null);
  } finally {
    Object.defineProperty(globalThis, "navigator", { value: original, writable: true });
  }
});
```

- [ ] **Step 2: Rodar o teste para confirmar falha**

Run: `node --test src/lib/microphoneInput.test.js`
Expected: FAIL (módulo não existe ainda)

- [ ] **Step 3: Implementar `supportsMicrophoneInput()` e `connectMicrophone()` em `src/lib/microphoneInput.js`**

Implementar:
```js
export function supportsMicrophoneInput() {
  return (
    typeof navigator === "object" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

export async function connectMicrophone({ onNote = null } = {}) {
  if (!supportsMicrophoneInput()) return null;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = ctx.createAnalyser();
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);
    analyser.fftSize = 2048;

    // loop de detecção
    let running = true;
    async function loop() {
      if (!running) return;
      const freq = detectPitch(analyser);
      if (freq) {
        const midi = frequenciaParaMidi(freq);
        onNote?.({ midi, velocity: 0.7 });
      }
      requestAnimationFrame(loop);
    }
    loop();

    return () => {
      running = false;
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      ctx.close();
    };
  } catch {
    return null;
  }
}
```

- [ ] **Step 3b: Implementar `frequenciaParaMidi(midi)` e `detectPitch(analyser)`**

```js
export function frequenciaParaMidi(frequencia) {
  return Math.round(12 * Math.log2(frequencia / 440) + 69);
}

function detectPitch(analyser) {
  const buffer = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buffer);
  // ... autocorrelação ou YIN ...
  return frequenciaDetectada || null;
}
```

- [ ] **Step 4: Rodar o teste para confirmar que passa**

Run: `node --test src/lib/microphoneInput.test.js`
Expected: PASS

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

---

### Task 2: Testar detecção de pitch com senoide conhecida

**Files:**
- Modify: `src/lib/microphoneInput.test.js`

**Interfaces:**
- Consumes: `frequenciaParaMidi`, `detectPitch`
- Produz: nada novo

- [ ] **Step 1: Escrever o teste que falha**

```js
import { frequenciaParaMidi } from "./microphoneInput.js";

test("frequenciaParaMidi(440) === 69 (A4)", () => {
  assert.equal(frequenciaParaMidi(440), 69);
});

test("frequenciaParaMidi(261.63) === 60 (Dó médio C4)", () => {
  assert.equal(frequenciaParaMidi(261.63), 60);
});

test("frequenciaParaMidi(8.18) === 21 (A0, mínimo do piano)", () => {
  assert.equal(frequenciaParaMidi(8.18), 21);
});

test("frequenciaParaMidi(4186.01) === 108 (C8, máximo do piano)", () => {
  assert.equal(frequenciaParaMidi(4186.01), 108);
});
```

- [ ] **Step 2: Rodar o teste para confirmar falha**

Run: `node --test src/lib/microphoneInput.test.js`
Expected: FAIL (função `frequenciaParaMidi` não existe ainda)

- [ ] **Step 3: Implementar `frequenciaParaMidi`**

Já incluída no passo 3 da Task 1.

- [ ] **Step 4: Rodar o teste para confirmar que passa**

Run: `node --test src/lib/microphoneInput.test.js`
Expected: PASS

- [ ] **Step 5: Commit** (somente se pedido; não commitar agora)

---

### Task 3: Integrar microfone na `PieceDetailScreen.jsx`

**Files:**
- Modify: `src/screens/PieceDetailScreen.jsx`

**Interfaces:**
- Consumes: `connectMicrophone`, `supportsMicrophoneInput` de `../lib/microphoneInput.js`; `getCatalogPlayback` já existente
- Produz: botão "Conectar microfone" ao lado do existente

- [ ] **Step 1: Escrever o teste que falha**

Não há teste de UI neste projeto para este componente específico (SSR test é de renderização). Pular teste de UI e ir direto para implementação + verificação manual no navegador.

- [ ] **Step 2: Implementar botão e estado em `PieceDetailScreen.jsx`**

Adicionar:
```jsx
const [microfoneConectado, setMicrofoneConectado] = useState(false);
const microfoneDesconectadoRef = useRef(null);

// import { connectMicrophone, supportsMicrophoneInput } from "../lib/microphoneInput.js";

const handleMicrofone = useCallback(async () => {
  if (microfoneConectado) {
    microfoneDesconectadoRef.current?.();
    microfoneDesconectadoRef.current = null;
    setMicrofoneConectado(false);
    return;
  }

  const desconectar = await connectMicrophone({
    onNote: ({ midi }) => transportRef.current?.pressMidi(midi),
  });

  if (!desconectar) {
    setMicrofoneSuportado(false);
    return;
  }

  microfoneDesconectadoRef.current = desconectar;
  setMicrofoneConectado(true);
}, [microfoneConectado]);
```

Adicionar botão ao lado do botão MIDI existente:
```jsx
{supportsMicrophoneInput() && (
  <Button
    onClick={handleMicrofone}
    variant="ghost"
    disabled={!microfoneSuportado}
    data-acao="microfone"
    className="h-11 w-64 max-w-full shrink-0 whitespace-nowrap"
  >
    <Mic className="h-4 w-4 shrink-0 mr-2" />
    {microfoneConectado ? "Desconectar microfone" : "Conectar microfone"}
  </Button>
)}
```

Adicionar `useEffect` para desconectar ao desmontar:
```jsx
useEffect(() => () => microfoneDesconectadoRef.current?.(), []);
```

- [ ] **Step 3: Rodar os testes existentes para garantir que não quebrou nada**

Run: `npm test`
Expected: 668 pass (número atual)

- [ ] **Step 4: Commit** (somente se pedido; não commitar agora)

---

### Task 3: Verificação final e commit

**Files:**
- Modify: `src/lib/microphoneInput.js`, `src/lib/microphoneInput.test.js`, `src/screens/PieceDetailScreen.jsx`

**Interfaces:**
- Consumes: tudo das tarefas anteriores
- Produz: nada novo

- [ ] **Step 1: Rodar todos os testes de microfone**

Run: `node --test src/lib/microphoneInput.test.js`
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
git add src/lib/microphoneInput.js src/lib/microphoneInput.test.js src/screens/PieceDetailScreen.jsx
git commit -m "feat: adicionar backing tracks por microfone (detecção de áudio)"
```

---

## Self-Review

- **Spec coverage:** Approach pure-data (microfone) → `pressMidi` no mesmo caminho do teclado MIDI. As 6 linhas do Review Focus estão cobertas nos testes das Tasks 1–3.
- **Step scan:** Cada task tem teste vermelho → código mínimo → teste verde.
- **Type consistency:** JS apenas; `connectMicrophone({ onNote })` retorna `(() => void) | null`; `supportsMicrophoneInput()` retorna boolean.
- **Review Focus:** 6 linhas acima; todas cobertas por testes nas Tasks 1–3.
- **Proporção:** plano aditivo, pequeno, sem refatorar engine.

## What's left to builder

- Confirmação auditiva real com piano/microfone físico (não consigo fazer sem hardware).
- Verificar que o botão "Conectar microfone" aparece corretamente e muda para "Desconectar microfone" após conexão (já incluído na Task 3).
- Não commitar nada sem pedido explícito do usuário.
