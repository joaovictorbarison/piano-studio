# Módulo MIDI "apresentável, sem falhas" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar o módulo MIDI (Pentagrama + Partitura completa gerada do MIDI + Notas Caindo + Grade + Loop + Teclado virtual) apresentável, sem falhas e sem partes "meio funcionando", corrigindo 5 itens concretos + som sem estouro + controle de volume + limpeza de texto + QA.

**Architecture:** Manter arquitetura existente (opção A; sem reescrever). `.mid`→`midiFile.parseSmf`→`midiToPattern`→`Pattern`→`patternToStaff/patternToGrid/patternToFalling/patternToEvents`→`patternPlayer` transport + `ScoreView`(VexFlow `Pentagrama` + `layout="page"` Partitura completa) + `FallingNotes` + `PatternGrid` + `PianoKeyboard` + `pianoPlayer`(samples CC0)/`pianoSynth`(fallback) + shared `audioContext`. Extrair helpers puros testáveis. TDD + systematic-debugging (reprodução + teste vermelho antes de fix).

**Tech Stack:** React 19, Vite 8, **VexFlow 5** (`vexflow/core`, Bravura local), Web Audio API (`AudioContext`, `GainNode`, `DynamicsCompressorNode`), node `node:test`, **node --test** (`npm test`), oxlint. `.mid` parser próprio. **Sem nova dependência.** pt-BR. Tailwind v4. Sem partitura PDF (`ScoreViewer` intocado). **Web MIDI USB separado** (`midiInput`, fora deste plano).

**Spec:** `docs/superpowers/specs/2026-12-06-modulo-midi-apresentavel-design.md`

## Global Constraints
- `npm test` (node --test) verde; `npm run lint`; `npm run build`. 
- **TDD**: escrever teste que falha → rodar → implementar mínimo → rodar → passar. 
- **systematic-debugging**: **causa-raiz + reprodução** antes de qualquer fix; **3+ fixes que não resolvem → reconsiderar arquitetura**. 
- **Não reescrever** `Pattern`/`patternPlayer`/VexFlow; não tocar partitura PDF; não remover volume existente. 
- **Não entra:** F6-05 partitura sincronizada; correção de notas em tempo real; OMR; Web MIDI USB; nova dependência. 
- **Laranja `#f59e0b`**; **nota inteira + acorde**; **pt-BR**; **44px**; sem scroll horizontal; **390px + landscape**; mobile-first; offline-first. 
- **`Pattern` canônico inalterado**; `midis: number[]`, nota sem altura `midis: []` (`ehLeituraRitmica`) **não** recebe highlight. 
- **Módulo MIDI** ≠ partitura PDF. 
- **No git commit/push/PR without owner consent** (AGENTS/projeto). Passos de commit são executados **só com consentimento do dono**. 

## Review Focus
1. **Acorde na mesma posição** (múltiplas notas `midis`, mais de uma mão): **todas** ficam laranja juntas; não só uma; nota preta/nota soando. 
2. **Passos de duração variável / swing / loop / pré-roll / pausa-resume**: linha laranja **não acelera/desacelera**; sincronizada ao tempo real; pausa no Esperar. 
3. **Modo Esperar (Opção Y)**: app toca **antes** do checkpoint, **não toca a nota do checkpoint**; **`pressMidi` correto E errado sempre soa** (aluno); `checkpointIndex`/`pending`; pausa→retomar. 
4. **Nota sem altura** (`midis: []`, leitura rítmica/rests) e **nota `pitchless`**: não fica laranja, não quebra. 
5. **Clipping**: acorde + notas sobrepostas + `velocity`, **amostra faltando→fallback synth**, `partials`, `gain≤1`, **master + limiter**, **volume do usuário**; nunca silencia total. 

---

### Task 1: (#1) Próxima nota + acorde laranja no Pentagrama

**Files:**
- Modify: `src/components/ScoreView.jsx` (`HIGHLIGHT_COLOR` L51; efeito de recolor ~L176-199; `noteElements.push` ~L510)
- Create: `src/lib/noteHighlight.js` (helper puro)
- Test: `src/lib/noteHighlight.test.js`, `src/components/ScoreView.test.js`

**Interfaces:**
- Consumes: `renderInfo.noteElements`, `highlight`, `highlightStep`, `pending`, `pendingStep`, `matchCheckpoint`.
- Produces: `isNoteHighlighted(item, destaques:Set<number>, highlightStep:number|null): boolean`; `applyNoteHighlight(el, on:boolean, HIGHLIGHT_COLOR:string, STROKE_COLOR:string): void`. `HIGHLIGHT_COLOR = "#f59e0b"`.

- [ ] **Step 1: Reproduzir** (`npm run dev`, webapp-testing/smoke): Pentagrama em **Esperar e Tocar**; ver próxima nota/acorde **preta** + só linha laranja. Registrar concreto (peça + print). 
- [ ] **Step 2: Write the failing test** `noteHighlight`: `isNoteHighlighted` **acorde** (`midis` múltiplos, `destaques` todos, `globalStep===highlightStep`); `highlightStep===null`; **nota sem altura** `midis:[]` → `false`; `applyNoteHighlight` seta `fill`+`stroke` em `path/rect/ellipse` p/ `#f59e0b` e reverte `#1f2937`, em objeto `el` fake `{querySelectorAll}`. 
- [ ] **Step 3: Run test to verify it fails** `npm test` (node:test). Expected FAIL (módulo/fn inexistente). 
- [ ] **Step 4: Implement `src/lib/noteHighlight.js`** e usar no efeito `ScoreView`. Garantir `pending`/`highlightStep`/`globalStep` alinhados (`patternCheckpoints`/`matchCheckpoint`/`pendentes`/`checkpointIndex`); recolor **nota inteira** (notehead+haste+acidente). Se causa for matching, corrigir **na fonte**. 
- [ ] **Step 5: Run test to verify it passes** `npm test`. 
- [ ] **Step 6: Smoke** real: próxima nota + acorde **laranja**; Esperar + Tocar; rests não. 
- [ ] **Step 7: Commit** *(só com consentimento do dono)* `git add ... && git commit -m "fix(midi): próxima nota e acorde laranja no pentagrama"`.

### Task 2: (#2) Linha laranja com velocidade constante sincronizada ao tempo real

**Files:**
- Modify: `src/components/ScoreView.jsx` (`Math.round(currentStep)` ~L233; `transition` L273/L283; `stepX` ~L324/L621; `passoAtual` caller `PartituraScreen` ~L302-312)
- Create: `src/lib/playhead.js`; Test: `src/lib/playhead.test.js`

**Interfaces:**
- Produces: `cursorXForStep(stepX:Map<number,number>, currentStep:number, totalSteps?:number): number|null` — **sem `Math.round`**, interpolação linear contínua entre chaves inteiras; `null` se vazio. 
- Consumes `passoAtual = stepAtTime(pattern,bpm,elapsedMs/1000)` (já fracionário real-time).

- [ ] **Step 1: Write failing test** `playhead`: `currentStep` fracionário **não arredonda**; interpola entre `stepX[n]`/`stepX[n+1]`; **não acelera/desacelera** em stepping uniforme (Δx/Δt constante); vazio→`null`. 
- [ ] **Step 2: Run test to verify it fails** `npm test`. 
- [ ] **Step 3: Implement `cursorXForStep`** e substituir `Math.round(currentStep)`+snap; **remover `transition` fixa 0.16s** (`transition: "none"`, mover por `left/transform` a cada frame); `progress` fallback linear; **pausa Esperar**; constante entre esperas; sincronização `stepAtTime`. 
- [ ] **Step 4: Run test to verify it passes** `npm test`. 
- [ ] **Step 5: Smoke** duração variável + swing + `loop` + pausa/retomar + BPM realtime; verificar **sem acelerar/desacelerar**; `scroll` 28%. 
- [ ] **Step 6: Commit** *(consentimento)* `fix(midi): linha laranja com velocidade constante sincronizada ao tempo real`.
> Nota honesta: velocidade **px/s** estritamente constante requer `stepX` (px/passo) e `step→time` (s/passo) uniformes; com layout de duração variável, garantimos **não acelerar/desacelerar por arredondar/transição** + **sincronização real-time**; revalidar no smoke. Não afirmar px/s constante sem medição.

### Task 3: (#3 Opção Y) Modo Esperar não toca a nota do checkpoint

**Files:**
- Modify: `src/lib/patternPlayer.js` (`tick()` ~L740-750; `tocar` L361; `pausar` L500; `retomar` L519; `pressMidi` L808-815; `VELOCIDADE_ALUNO` L36)
- Test: `src/lib/patternPlayer.test.js`

**Interfaces:** `tick()` `modo==='wait'`: antes `if (evento.timeSec > parada) break; tocar(...)`. Mudar para **não `tocar` evento `evento.timeSec === parada`** em `wait`, **mantendo** `ponteiro++` e `agendados`, **mantendo** `tocar` para `evento.timeSec < parada`. `pressMidi` **sempre** `tocar`. 
**Opção Y:** app toca o que vem **antes** do checkpoint; **não toca a nota do checkpoint**; no checkpoint só aluno.

- [ ] **Step 1: Write failing test** `no modo espera o app não toca a nota do checkpoint`: `createPatternTransport({mode:'wait', playNote})`; `start`; `ctx.advance(...)`; `tick()`; capturar `tocadas`; assert **não** `tocar` midi do checkpoint **automaticamente**; `status==='paused'`; `pending` contém; **app tocou evento anterior**; `pressMidi(correto)`→`tocar` + `complete` + `retomar`; `pressMidi(errado)`→`tocar` + não completa. 
- [ ] **Step 2: Run test to verify it fails** `npm test`. 
- [ ] **Step 3: Implement minimal change** em `tick()` (não `tocar` evento `===parada` em `wait`; preservar `ponteiro++`/`agendados`/`pausar`). 
- [ ] **Step 4: Run test to verify it passes** `npm test`. (Garantir testes existentes `no modo espera...` continuam.) 
- [ ] **Step 5: Smoke** Esperar + nota caindo; só aluno toca no checkpoint; antes toca. 
- [ ] **Step 6: Commit** *(consentimento)* `fix(midi): esperar não toca a nota do checkpoint`.

### Task 4: (#4) Teclado virtual sem teto de largura no módulo MIDI

**Files:**
- Modify: `src/App.jsx` (`main` L2437 `max-w-5xl`); `src/screens/PartituraScreen.jsx` (keyboard `Card` L870; `PianoKeyboard` ~L963; `min-w-0 flex-1`; `max-w-5xl` L1012 não é o teclado); `src/components/PianoKeyboard.jsx` (`w-full` L145/L153); `src/components/FallingNotes.jsx` (alinhamento); `src/lib/keyboardGeometry.js`
- Test: `src/lib/keyboardGeometry.test.js`, `src/screens/PartituraScreen.ssr.test.mjs`

**Interfaces:** `main` `max-w-5xl`→`max-w-none` **só quando `screen==="partitura"`**; `PianoKeyboard` `w-full`, `flex-1`, sem `max-width`; **remover teto total no módulo MIDI**; manter `marginLeft/width` `ResizeObserver` `estiloCaindo` + `keyboardGeometry`. 

- [ ] **Step 1: Write failing test** `keyboardGeometry` largura proporcional; snapshot SSR sem `max-w-5xl` no módulo; alinhamento `posicaoBranca/posicaoPreta`. 
- [ ] **Step 2: Run test to verify it fails** `npm test`. 
- [ ] **Step 3: Implement** `main` condicional `max-w-none` p/ `partitura`; keyboard `w-full`, sem cap; `Card` full; **manter alinhamento notas↔teclado**. 
- [ ] **Step 4: Run test to verify it passes** `npm test`. 
- [ ] **Step 5: Smoke** 390px, 768, **landscape mobile (horizontal)**, largo; teclado ocupa **máximo da largura lateral**; notas caindo alinhadas. 
- [ ] **Step 6: Commit** *(consentimento)* `feat(midi): teclado virtual sem teto de largura`.

### Task 5: (#5) Som sem estouro + controle de volume no módulo MIDI

**Files:**
- Create: `src/lib/pianoOutput.js` (master `GainNode` + `DynamicsCompressorNode` por context; `setPianoVolume`, `getPianoVolume`, persist `localStorage`; clamp). Test `src/lib/pianoOutput.test.js`.
- Modify: `src/lib/pianoSynth.js` (`PARTIALS` L31; `ganho.gain.value` L130; `ctx.destination` L120; `DEFAULT_VELOCITY`); `src/lib/pianoPlayer.js` (`scheduleSample` L237-253; `ganho.gain.value=velocity` L250; `context.destination` L253; `DEFAULT_VELOCITY` L55; `VELOCIDADE_ALUNO`); `src/lib/patternPlayer.js` (`VELOCIDADE_ALUNO`); `src/lib/audioContext.js`; `src/screens/PartituraScreen.jsx` (controle UI). Tests `src/lib/pianoPlayer.test.js`, `src/lib/pianoSynth.test.js`. 

**Interfaces:**
- `pianoSynth.playSynthNote`: reduzir somatório `PARTIALS` (escalar p/ `sum(gains)≤1` ou master) + `ganho.gain.value=clamp(parcial.gain*velocity,0,1)`; `velocity` normalizado `[0,1]`. 
- `pianoPlayer.scheduleSample`: `ganho.gain.value=clamp(velocity*masterVolume,0,1)`. 
- `pianoOutput.getPianoOutput(ctx)` → `input`; **`input → DynamicsCompressorNode → masterGain(≤1) → destination`**; pianoSynth + pianoPlayer **conectam em `input`**, não `destination`. 
- `setPianoVolume(v 0..1)` persist; `getPianoVolume`. 

- [ ] **Step 1: Write failing test** `pianoOutput` compressor + master clamp + volume persist; `pianoSynth` peak `sum≤1`; `pianoPlayer` `gain≤1` + fallback; nunca silencia total; amostra faltando→synth. 
- [ ] **Step 2: Run test to verify it fails** `npm test`. 
- [ ] **Step 3: Implement** `pianoOutput`; rotear ambos; **consertar clipping**; **controle de volume no módulo MIDI** (slider 0–100%, default conservador, persist). **Não** mexer metrônomo/`AudioTrack`. 
- [ ] **Step 4: Run test to verify it passes** `npm test`. 
- [ ] **Step 5: Smoke** acorde + overlap + `velocity`; nível sem estouro; volume 0..100%. 
- [ ] **Step 6: Commit** *(consentimento)* `feat(midi): volume + sem estouro`.

### Task 6: Limpeza "apresentável" no módulo MIDI

**Files:** `src/screens/PartituraScreen.jsx`, `src/components/*` módulo, `src/screens/SoonScreen.jsx`, strings; `docs`. 

- [ ] Varrer `em breve`/`soon`/placeholder/debug/**texto perdido** no módulo; **só remover do módulo MIDI** (não afetar Fase7). 
- [ ] Estados vazios/erro/loading; pt-BR consistente; a11y 44px; sem scroll horizontal. 
- [ ] `npm test` verde. **Commit** *(consentimento)*.

### Task 7: QA / verificação antes de concluir

**Use superpowers:verification-before-completion.** 
- [ ] `npm test`, `npm run lint`, `npm run build`. 
- [ ] Smoke real módulo MIDI (Pentagrama/Partitura completa/Notas caindo/Grade/Loop/Teclado; `.mid` real; Esperar+Tocar; volume; 390px+landscape; pt-BR). 
- [ ] Reportar o que **não** foi verificado (runtime não rodado no plano; reprodução na execução). **Nada construído antes da aprovação.** 

---

## Self-Review
- **Spec coverage:** 5 itens→Tasks1-5; definição módulo; Opção Y; sem reescrever; sem PDF; sem F6-05/RT/OMR; Web MIDI separado; apresentável→T6/T7; volume→T5. ✓
- **Review Focus:** acorde; duração variável/swing/loop/pré-roll/pausa; Esperar Y + pressMidi ±; pitchless/rests; clipping+fallback+volume — testes nos tasks donos. ✓
- **Type consistency:** `isNoteHighlighted`, `applyNoteHighlight`, `cursorXForStep`, `setPianoVolume/getPianoVolume`, `getPianoOutput`, `PARTIALS`, `VELOCIDADE_ALUNO`, `pending/pendingStep`, `globalStep`. ✓
- **Proportion:** conciso; decisões não-triviais. 
- **Honesty:** causas-raiz marcadas hipótese→**reprodução+teste vermelho**; #2 px/s constante **não afirmado sem medição**; runtime não verificado no plano. 
- **Commits:** gated por consentimento. 

## Execution Handoff
Plan complete and saved to `docs/superpowers/plans/2026-12-06-modulo-midi-apresentavel.md`. Please review. 

**Execution approach:** user picked opção **A**; not explicitly picked subagent-driven vs native. Recommend **subagent-driven** (`superpowers:subagent-driven-development`) because tasks are many + TDD + independent review; else **native** (`superpowers:executing-plans`). **Not starting** without review + execution choice.