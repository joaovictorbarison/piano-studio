# Follow-ups 3 — cor do botão Em uso + faixa segue BPM

Data: 2026-12-01

## F3-1: Botão "Em uso" com cor de selecionado do app

**Problema:** O botão "Em uso" não tem cor de seleção visível o suficiente.

**Decisão:** Ajustar as classes CSS do botão "Em uso" (grooves e faixas) para usar um tom âmbar mais intenso, igual ao de itens selecionados em outras partes do app.

**Arquivos:** `src/screens/BackingTracksScreen.jsx`

## F3-2: Faixa segue BPM mesmo sem preservação de tom

**Problema:** `getPlaybackPlan` retorna `rate: 1` quando `pitchSupported` é false, então a faixa do professor não acelera/retarda com o BPM do metrônomo, mesmo com o toggle "Seguir" ligado.

**Decisão:** Quando `mode === "follow"`, aplicar sempre o `rate` calculado por `followRate`. O `preservesPitch` continua baseado no suporte do navegador, mas o `playbackRate` do áudio element é aplicado independentemente. O aviso sobre tom continua sendo mostrado quando não há suporte.

**Arquivos:** `src/lib/audioTracks.js`

## Critérios de aceite

- Botão "Em uso" tem cor âmbar intensa (selecionado).
- Faixa acelera/retarda com o BPM do metrônomo quando "Seguir" está ligado, independentemente do navegador preservar o tom.
- `npm test`, `npm run lint`, `npm run build` passam.
