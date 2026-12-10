# Módulo MIDI — teclado com teclas de tamanho fixo + layout estável

**Data:** 2026-12-06
**Branch:** `feat/modulo-midi-apresentavel`
**Status:** design curto para aprovação

## Contexto

Dois incômodos reais no módulo MIDI (Pentagrama, Partitura completa, Notas
caindo, Grade, Loop, Teclado):

1. Ao alargar a janela, o teclado virtual **alarga as teclas** em vez de
   mostrar mais oitavas. Hoje `octavesTeclado = clamp(3..5, floor(largura /
   160))`: até 5 oitavas as teclas esticam (numa janela larga chega a ~42 px
   por tecla); o número de oitavas só cresceria acima disso.
2. Os controles **mudam de posição** durante a execução. A barra é uma única
   fileira `flex-wrap` com itens condicionais e rótulos que mudam. Medido em
   456 px: parado, o botão "Conectar teclado MIDI" fica em `y=4` e o status em
   `y=97`; ao tocar, "Pausar" aparece, "Começar" vira "Parar" e o botão salta
   para `y=56` (status para `y=149`). O texto do status também muda de largura
   (110 px → 45 px) e empurra o vizinho.

## Objetivos

- Teclas com largura fixa de **28 px** no desktop; mais largura = **mais
  teclas/oitavas visíveis**, com teto no piano inteiro (52 teclas brancas,
  A0–C8).
- Em telas estreitas, as teclas encolhem **só o necessário** para manter
  **2 oitavas visíveis** (14 teclas brancas) — nunca menos que isso.
- Nenhum controle muda de posição (vertical ou horizontal) quando o texto do
  status, o botão Pausar/Continuar ou o rótulo do MIDI mudam.
- Manter alinhamento notas caindo ↔ teclado e a janela inicial ancorada na
  faixa da peça — sem deslize automático durante a execução; só as setas ‹ ›
  movem a janela.

## Não-objetivos

- Não mexer no áudio, no transporte, no VexFlow nem no PDF.
- Não reescrever `Pattern`/`patternPlayer`.
- Não mudar o comportamento do modo Esperar/Ouvir.

## Abordagens consideradas

- **A — contagem de teclas brancas derivada da largura (escolhida).**
  Largura de tecla fixa; `whiteCount` vem da largura medida. Telas largas
  mostram mais oitavas; telas estreitas garantem 2 oitavas encolhendo a tecla.
- **B — 28 px sempre.** No celular mostraria ~1 oitava. Mais simples, mas
  piora a leitura da peça no telefone.
- **C — 24 px sempre.** Mais oitavas em todo lugar, teclas menores.
- **D — só elevar o teto de 5 oitavas.** Mudança mínima; as teclas continuam
  variando ~23–30 px e o celular fica como hoje (3 oitavas, teclas ~9 px).

Escolha do dono: **A**.

## Design

### Teclado

Constantes em `src/lib/keyboardGeometry.js`:

- `PIANO_KEY_WIDTH = 28` (px, tecla branca).
- `MIN_VISIBLE_WHITE_KEYS = 14` (2 oitavas).
- `MAX_WHITE_KEYS = 52` (piano inteiro, A0–C8).

Função pura `teclasVisiveis(largura)`:

- `largura` inválida/0 → `{ keyWidth: PIANO_KEY_WIDTH, whiteCount: 14 }`.
- Se `largura >= 14 * 28` → `whiteCount = min(52, floor(largura / 28))` e
  `keyWidth = 28` (a tecla real fica entre 28 e ~28,9 px porque o container é
  preenchido por inteiro; sem vãos mortos).
- Senão → `whiteCount = 14` e `keyWidth = largura / 14` (preenche a largura
  com 2 oitavas).

Função pura `buildKeysForWhiteCount(startMidi, whiteCount)`:

- Devolve exatamente `whiteCount` teclas brancas a partir da primeira branca
  ≥ `startMidi`, mais as pretas **entre** a primeira e a última branca
  (inclui preta antes da primeira, como hoje, via recuo da geometria).
- `buildKeys(startMidi, octaves)` continua existindo (compatibilidade e
  testes); a nova função é usada pelo teclado e pelas notas caindo.

`PianoKeyboard` e `FallingNotes` passam a receber `whiteCount` (em vez de
`octaves`). A geometria percentual existente continua válida: como o container
é preenchido por `whiteCount` teclas, a porcentagem vira a largura fixa. O
alinhamento notas↔teclado (medição de `getBoundingClientRect`) não muda.

Janela e navegação:

- `startTeclado` continua vindo da peça/checkpoint, mas o limite direito passa
  a considerar a última branca da faixa (nunca passa de C8/108).
- `moverTeclado(±12)` mantém o clamp dinâmico (21 até o início máximo que ainda
  cabe a faixa visível), em vez do `61` fixo.
- O caso especial `octaves >= 7` vira “faixa cobre o piano inteiro”.
- A janela inicial ancora na faixa da peça: usa até uma oitava de margem
  abaixo só quando a peça cabe nas 14 brancas mínimas e, quando não cabe,
  começa na nota mais grave — a primeira nota/checkpoint nunca fica fora do
  teclado.

### Layout dos controles

Trocar a fileira única por blocos estáveis:

- **Linha 1:** modo (Ouvir/Esperar), mãos (quando houver), loop. Rótulos não
  mudam durante a execução.
- **Linha 2:** andamento, volume, zoom, **slot fixo de Pausar/Continuar**,
  Começar/Parar e MIDI. O slot de pausa é sempre renderizado (invisível quando
  não se aplica) e os rótulos dinâmicos ganham largura mínima
  (`min-w`) para "Começar/Parar" e "Conectar/Desconectar teclado MIDI".
- **Status:** linha própria, fora das linhas de controle, com altura reservada
  (`min-h`) e `role="status"`; o texto pode mudar sem mexer em nada acima.

O card do conteúdo (pentagrama/notas/grade) fica abaixo com altura mínima
existente; como as linhas acima têm altura estável, ele não sobe nem desce.

## Testes

- Unitários: `teclasVisiveis` (larguras 197/312/744/984/1464/0/inválida) e
  `buildKeysForWhiteCount` (contagem exata, pretas dentro da faixa, borda).
- SSR: `PianoKeyboard` com `whiteCount` renderiza N brancas; o slot de pausa
  existe sempre; status tem `min-h`; botões dinâmicos têm `min-w`.
- Smoke no navegador: em 456/1200/1920, medir largura das teclas (~28 px) e
  contar oitavas; medir `y` do botão MIDI e do status em repouso/tocando/
  esperando — devem ser idênticos; conferir alinhamento notas caindo.

## Riscos e limites

- A tecla real no desktop fica entre 28 e ~28,9 px (container preenchido), não
  exatamente 28,000 px — escolha para não deixar vão morto na borda.
- Em 390 px o teclado mostra 2 oitavas com teclas de ~14 px: mais confortável
  que os ~9 px de hoje, mas ainda abaixo de 44 px (limite prático de um piano
  de 14 teclas numa tela de 390 px).
- O layout fica estável por construção (slots fixos); qualquer novo controle
  dinâmico no futuro deve seguir a mesma regra.
