# Design — Módulo MIDI "apresentável, sem falhas" (2026-12-06)

> **Status:** rascunho aguardando aprovação. **Aprovação = opção A + respostas do dono.**
> Este doc é planejamento; **nada é construído antes da aprovação**.

## Intenção e o porquê

Tornar o **módulo MIDI** (definição do dono) **apresentável, sem falhas, sem partes
"funcionando mais ou menos"**, corrigindo **5 melhorias concretas** já identificadas,
**sem reescrever** a arquitetura e **sem tocar partitura PDF**. App pessoal offline-first,
pt-BR, mobile-first 390px + desktop.

**Módulo MIDI** (≠ partitura PDF `ScoreViewer`/`pdf.js`):
**Pentagrama** + **Partitura completa (gerada a partir do MIDI)** + **Notas Caindo** +
**Grade** + **Loop** + **Teclado virtual**.

**Arquitetura existente (mantida):** `.mid` → `midiFile.parseSmf` → `midiToPattern` →
**`Pattern`** canônico → `patternToStaff`/`patternToGrid`/`patternToFalling`/`patternToEvents` →
`patternPlayer` transport + `ScoreView`(VexFlow **Pentagrama** + `layout="page"` **Partitura completa**)
+ `FallingNotes` + `PatternGrid` + `PianoKeyboard` + `pianoPlayer`(samples CC0)/`pianoSynth`(fallback).
**Loop** em `patternPlayer`. **Web MIDI USB** `midiInput` — **separado** (não neste escopo).

## Objetivos
1. **#1** Próxima nota a ser tocada (**ou todas as notas na mesma posição — acorde**) no
   **Pentagrama** fica **laranja** (não só a linha; nota preta hoje). **Esperar + Tocar.**
2. **#2** Linha laranja de avanço no Pentagrama com **velocidade constante sincronizada ao
   tempo real** da música; **nunca acelera/desacelera**; **no Esperar pausa**; constante
   **entre uma espera e outra**.
3. **#3** **Modo Esperar (Opção Y):** app **continua tocando automaticamente o que vem antes
   do checkpoint**, mas **não toca a nota do checkpoint**; no checkpoint **só o aluno toca**;
   `pressMidi` (aluno) sempre soa. *(Corrige só o som extra da nota esperada.)*
4. **#4** **Teclado virtual sem teto de largura** no módulo MIDI; `w-full`; **alinhamento
   notas↔teclado preservado**; **mobile-first 390px + landscape** (ocupar máximo da largura).
5. **#5** **Som do piano virtual sem "estouro" (clipping)** + **controle de volume no módulo
   MIDI** (usuário controla).
6. **Sem partes meio funcionando** no módulo; sem `em breve`/placeholder/texto residual;
   estados vazios/erro; pt-BR; `npm test` + lint + build + smoke.

## Não-objetivos / anti-objetivos
- **Não reescrever** `Pattern`/`patternPlayer`/VexFlow/arquitetura (opção A). 
- **Não** tocar **partitura PDF**. **Web MIDI USB separado.** 
- **Não entra:** **F6-05 partitura sincronizada**, **correção de notas em tempo real**, **OMR**.
- Não mudar PDF; não remover volume existente; não inventar nova fonte de áudio.

## Constraints
- `npm test` (node --test) verde; `npm run lint`; `npm run build`. **TDD**: teste vermelho →
  menor fix → verde → smoke. **systematic-debugging**: **causa-raiz + reprodução** antes de fix.
- **VexFlow 5**; `pianoPlayer`+`pianoSynth`; Web Audio shared `audioContext`.
- Offline-first; sem nova dependência sem necessidade; 44px; sem scroll horizontal; pt-BR.

## Causa-raiz (hipóteses a confirmar com teste vermelho + reprodução; não afirmado como runtime-provado)
- **#1** `ScoreView`: `noteElements.push({staveNote,midis,globalStep})`; recolor
  `querySelectorAll('path,rect,ellipse')` só se `midi∈highlight` **e** `globalStep===highlightStep`;
  `highlight=pending`/`highlightStep=pendingStep`; `pending=matchCheckpoint(...).missing`.
  Suspeitas: `highlightStep`/`globalStep` mismatch; `pending` vazio; **VexFlow fill/stroke**
  não atingido; `noteElements` exclui rests/ties/partes; **sem teste de recolor**. Só a
  **linha** `bg-amber-500/70` aparece.
- **#2** `ScoreView strip`: `Math.round(currentStep)` + `stepX` inteiro + `translateX` +
  **`transition 0.16s linear`** + linha `left` `transition`; `passoAtual=stepAtTime`;
  **passos de duração variável/swing**; `progress` fallback; pausa checkpoint → saltos.
- **#3** `patternPlayer.tick()` `modo==='wait'`: `if (evento.timeSec > parada) break; tocar(...)`
  → **evento do checkpoint tocado** antes `pausar()`. (`pressMidi`→`tocar`.)
- **#4** `main mx-auto w-full max-w-5xl` (1024px) + `Card`; `PianoKeyboard w-full flex-1`;
  `keyboardGeometry` %; `octavesTeclado`; `FallingNotes` `ResizeObserver`. → teto.
- **#5** `pianoSynth` partials **1+0.35+0.12=1.47×velocity**, envelope pico 1; `pianoPlayer
  scheduleSample gain=velocity`; **sem master gain/`DynamicsCompressor`/limiter/clamp**;
  `VELOCIDADE_ALUNO=0.8`, `DEFAULT_VELOCITY=0.8`, `note.vel`, acordes+overlap; sem volume piano.

## Approaches consideradas
- **A (ESCOLHIDO): estabilizar incremental + testes.** Manter arquitetura; reproduzir→teste
  vermelho→menor fix→verde→`npm test`+smoke. Menor risco.
- **B: reescrever camada visual/sincronização.** Novo engine + relógio único + master; mais
  risco; só se A revelar arquitetura ruim (3+ fixes → reconsiderar).
- **C: restringir módulo.** Esconder meio-funcionando. Contradiz objetivo; descartado.
- *(Web MIDI USB, partitura PDF, F6-05, correção RT, OMR, reescrita: descartados/separados.)*

## Plano de implementação (TDD; ordem sugerida; `writing-plans` vai detalhar)
1. **Reprodução + testes vermelhos** dos 5 (`ScoreView`, `patternPlayer`, `PianoKeyboard`,
   `pianoPlayer/pianoSynth`, `keyboardGeometry`, `PartituraScreen`).
2. **#1** recolor nota inteira + acorde na mesma posição laranja `#f59e0b`; corrigir matching
   `pending`/`highlightStep`/`globalStep`/VexFlow; Pentagrama (+manter linha). 
3. **#2** posicionar linha como **f(tempo real)→px constante**, sem `Math.round`+`stepX`+
   `transition` fixa; pausa Esperar; constante entre esperas; smoke duração variável/swing/loop.
4. **#3** `modo==='wait'`: **não `tocar()` a nota do checkpoint** (Opção Y); antes continua; aluno sempre.
5. **#4** remover `max-w-5xl` no módulo MIDI (+`Card`); `w-full`; manter `keyboardGeometry`/
   `ResizeObserver`; mobile landscape. 
6. **#5** controle de volume no módulo + consertar clipping (master `GainNode` + `DynamicsCompressor`/
   limiter + clamp `gain≤1` + `velocity` normalizada + reduzir partials; persistir volume). 
7. **Limpeza apresentável:** sem `em breve`/placeholder/debug no módulo; pt-BR; estados. 
8. **QA:** `npm test`, lint, build; smoke `.mid` + (separado Web MIDI) + 390px/landscape. 

## Minhas escolhas (o builder pode decidir; sinalizadas para o dono corrigir)
- Laranja **`#f59e0b`**; nota inteira + acorde; só Pentagrama.
- `wait` Opção **Y**. Linha px/tempo real; pausa Esperar; loop/BPM realtime ok.
- Volume **0–100%** persistido, default conservador; master + limiter + clamp. 
- Web MIDI USB separado. Sem `em breve`. 

## Deixado ao builder
Estrutura de código, nomes, testes, **valores exatos** (px, gain, volume default, transição
removida/substituída), ordem micro, detalhes de VexFlow. 

## O que precisa do dono (não decidido aqui)
Nada crítico além da **aprovação**; pontos finos acima podem ser corrigidos.
