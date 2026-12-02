# BackingTracksScreen: biblioteca unificada (Opção A) — plano

Data: 2026-12-01
Status: aprovado pelo João (Opção A)

## O que muda

A tela de Backing Tracks hoje duplica a escolha de acompanhamento em três
lugares (Metronome + BackingSelector, card "Baterias prontas", card "Minhas
faixas"). A opção A unifica em **uma única biblioteca** abaixo do transport.

## Novo layout da BackingTracksScreen

1. **Topo:** `Metronome` como transport puro (play/pause, volume, BPM, faixa
   ativa) — sem o `BackingSelector` de seleção.
2. **Filtro rápido:** abas/chips "Tudo", "Baterias prontas", "Minhas faixas".
3. **Lista unificada:** grooves (6 nativas) + faixas do aluno + faixas do
   professor (mescladas, com selo "Do professor"/"Compartilhada"). Cada item
   tem botão direto **"Usar"** que define o transport.
   - Faixas do professor: baixam sob demanda (igual hoje), read-only.
   - Faixas do aluno: "Usar", "Enviar novamente" (se faltar), "Remover".
4. **Botão "Faixa" (adicionar):** fica ao lado do filtro "Minhas faixas",
   não no topo distante.
5. Botão de voltar e formulário de envio mantidos.

## Arquivo único

- `src/screens/BackingTracksScreen.jsx` — reestruturação completa.
- `src/components/Metronome.jsx` — opcional: se o BackingSelector não puder
  ser desligado por prop, avaliar se deixa como está (transport ainda funciona
  com a faixa ativa definida pelo remountTransport).

## Critérios de aceite

- Não há duplicação de listas de acompanhamento.
- Clicar "Usar" numa faixa/groove define o transport e toca.
- Faixas do professor aparecem com selo e baixam sob demanda.
- Botão "Faixa" abre o formulário de envio (compartilhada se professor).
- `npm test`, `npm run lint`, `npm run build` passam.
