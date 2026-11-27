# Biblioteca sem marcadores de fase

**Data:** 2026-11-26
**Status:** aprovado pelo João em 26/11/2026.

## Intent

A Biblioteca ainda mostra selos “Fase 2/3/5/6” e um card final explicando que
teoria e aulas chegariam depois. Todas as áreas já estão implementadas e ligadas
no app; os rótulos fazem o aluno achar que precisa esperar por algo que já existe.

## Goals

- Retirar os seis selos de fase da tela “Biblioteca” (cinco cartões de área +
  “Abrir MIDI”).
- Remover o card final “Cada área entra em uma fase” e seu texto desatualizado.
- Manter títulos, descrições, ícones e navegação exatamente como estão.

## Non-goals / anti-goals

- Não mexer em rotas, dados, telas filhas nem em outras telas.
- Não renomear áreas nem alterar textos dos cartões que ficam.
- Não tocar nos marcadores de fase de documentação ou de telas “em breve” fora
  da Biblioteca.
- Falha que tornaria a mudança um fracasso: um cartão implementado perder o
  clique ou a descrição ao perder o selo.

## Constraints e estado atual

- `src/screens/LibraryScreen.jsx` define `LIBRARY_ITEMS` com `phase` em cada
  entrada e desenha `<Badge tone="slate">{phase}</Badge>`; “Abrir MIDI” tem um
  `<Badge>` próprio com “Fase 6”.
- `src/App.jsx` liga `catalogo`, `exercicios`, `backing`, `teoria` e `aulas` a
  telas reais, e `onAddMidiPiece` cria a peça com anexo e abre a partitura.
- `docs/TELAS.md` já registra todas essas áreas como implementadas. O único
  conteúdo obsoleto na Biblioteca é o card final.

## Approaches consideradas

1. **A — corte cirúrgico na tela (escolhida).** Remover os campos `phase`, os
   dois pontos de renderização do `Badge` (com o import, se ficar sem uso) e o
   card final. Uma tela, risco mínimo, nenhuma decisão nova de produto.
2. **B — trocar os selos por “Disponível”.** Não atende ao pedido: só substitui
   um rótulo por outro.
3. **C — revisar fases em todo o app.** Fora do escopo e mexeria em documentos e
   telas que não são a Biblioteca.

## Como vai ser (decisões tomadas)

- Em `LIBRARY_ITEMS`, excluir as cinco propriedades `phase`.
- No mapa de cartões, tirar o `<Badge>` do título; se `Badge` não for mais usado
  no arquivo, remover também do import de `../components/ui.jsx`.
- No cartão de “Abrir MIDI”, remover o `<Badge tone="slate">Fase 6</Badge>`.
- Apagar o `<Card className="mt-4 border-dashed">` final por inteiro.
- Nenhuma alteração em `docs/TELAS.md`: o mapa já descreve a Biblioteca como
  implementada.

## Verificação

- `npm test`, `npm run lint` (0 erros) e `npm run build` (✓).
- Conferir `http://localhost:5173/` e `http://192.168.15.18:5173/` (HTTP 200).
- Conferir que os seis cartões continuam clicáveis e sem texto de fase.
- Sem commit, push ou PR sem consentimento explícito do João.
