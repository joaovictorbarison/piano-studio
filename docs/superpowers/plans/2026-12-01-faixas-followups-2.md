# Follow-ups 2 — feedback do usuário na fatia faixas

Data: 2026-12-01

## F2-1: Metrônomo sem acompanhamento (nenhum)

**Problema:** Não há como tocar o metrônomo sozinho. O transport sempre tem um acompanhamento ativo (groove padrão ou faixa).

**Decisão:** Adicionar um botão/opção "Nenhum" (ou "Somente metrônomo") no transport que limpa `activeAudioTrackId` e `activeGrooveId`, deixando só o clique do metrônomo.

**Arquivos:** `src/components/Metronome.jsx` (ou `src/screens/BackingTracksScreen.jsx`)

## F2-2: Botão "Usar" → "Em uso"

**Problema:** O usuário prefere que o botão "Usar" mude para "Em uso" (com a cor do chip "Em uso") quando o item está ativo, em vez de um chip separado na lista.

**Decisão:** Na lista unificada da `BackingTracksScreen`, o botão de cada item mostra "Em uso" (cor verde/amber do chip ativo) quando aquele item é o que está tocando no transport. Caso contrário, mostra "Usar".

**Arquivos:** `src/screens/BackingTracksScreen.jsx`

## F2-3: Faixa do professor não acompanha o BPM do metrônomo

**Problema:** Quando o aluno altera o BPM no metrônomo, a faixa do professor continua na velocidade original. O `TrackPlayer.setBpm` já existe e chama `applyPlan`, mas se o modo da faixa for `"original"` (padrão ao subir), `getPlaybackPlan` retorna `rate: 1` e não acelera.

**Decisão:** Adicionar um controle no `TrackPlayer` (visível apenas quando há uma faixa ativa) para alternar entre "Seguir metrônomo" e "Tempo original". Quando "Seguir metrônomo", a faixa acelera/retarda com o BPM do metrônomo (modo `follow`). Quando "Tempo original", toca na velocidade gravada. O modo salvo pelo professor é o inicial, mas o aluno pode sobrescrever na hora de tocar.

**Arquivos:** `src/components/TrackPlayer.jsx`, `src/components/Metronome.jsx`

## Critérios de aceite

- Metrônomo toca sozinho sem bateria/faixa (opção "Nenhum").
- Botão "Usar" vira "Em uso" (cor ativa) quando o item está tocando.
- Faixa do professor acelera/retarda com o BPM do metrônomo quando "Seguir metrônomo" está ligado.
- `npm test`, `npm run lint`, `npm run build` passam.
