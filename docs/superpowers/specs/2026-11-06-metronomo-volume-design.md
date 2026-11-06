# Correção do volume do metrônomo — design

**Data:** 06/11/2026
**Status:** aprovado

## Intenção

Impedir que o gesto de rolagem da página altere o volume do metrônomo sem
querer, e deixar claro quando o som está mudo. O problema aconteceu no Chrome
do Android: ao rolar a tela com o dedo sobre o slider, o volume foi para 0 e o
metrônomo continuou “tocando” em silêncio.

## Objetivos

- Rolagem vertical sobre os sliders de BPM e volume deve rolar a página, não
  mudar o valor.
- Mostrar o volume em percentual.
- Transformar o ícone de volume em botão de mudo/ativar som.
- Ao reativar, voltar ao último volume audível (ou 80% se não houver).
- Manter os alvos de toque de pelo menos 44 px.

## Fora do escopo

- Trocar o motor de áudio.
- Mudar o modelo de dados ou a memória do metrônomo por rotina.
- Redesenhar o painel do metrônomo.
- Criar controle de volume por botões.

## Alternativas consideradas

1. **Proteger os sliders com `touch-action: pan-y` + volume visível e botão de
   mudo (escolhida).** Ataca a causa, mantém o ajuste rápido e melhora o
   feedback.
2. Trocar o slider de volume por botões `−`/`+`. Elimina o risco, mas deixa o
   ajuste mais lento e não protege o slider de BPM.
3. Apenas avisar quando o volume chega a 0. Não impede o acidente.

## Desenho

- Adicionar a classe `touch-pan-y` (Tailwind) aos dois `input[type=range]` do
  metrônomo. Isso define `touch-action: pan-y`: o navegador fica responsável
  pela rolagem vertical, e o slider só reage a arraste horizontal.
- Exibir `Volume` + percentual (`80%`) ao lado do ícone.
- O ícone vira um botão com `aria-label` “Silenciar metrônomo” ou “Ativar som
  do metrônomo”. Ao silenciar, guardar o volume anterior em uma `ref`; ao
  reativar, restaurar esse valor.
- Quando o volume for 0, o percentual e o ícone deixam isso evidente.
- Extrair a regra de alternância para `getNextVolume` em `src/lib/metronome.js`,
  com teste unitário.

## Critérios de aceite

- Arrastar verticalmente sobre o slider de volume rola a página e não muda o
  volume.
- O percentual acompanha o slider.
- Tocar no ícone silencia; tocar de novo restaura o último volume.
- `getNextVolume` tem teste cobrindo silenciar, restaurar e fallback.
- `npm test`, `npm run lint` e `npm run build` continuam passando.
