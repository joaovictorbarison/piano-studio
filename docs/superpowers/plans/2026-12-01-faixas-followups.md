# Follow-ups da fatia faixas (revisão da UI unificada)

Data: 2026-12-01

## FU-1: BackingSelector dentro do Metronome ignora download sob demanda

**Problema:** `Metronome.jsx` renderiza um `BackingSelector` que lista grooves + `mergedTracks`. Se o aluno seleciona uma faixa do professor via esse selector, não roda `baixarFaixaDoProfessor`, e a reprodução falha com "Arquivo não está neste aparelho." — enquanto a lista unificada abaixo baixa primeiro.

**Decisão:** Como o `BackingSelector` é compartilhado com outras telas (SessionScreen etc.), não vou desabilitá-lo globalmente. Em vez disso, vou adicionar ao `Metronome` uma prop opcional `backingSelectorDisabled` (default `false`, mantém comportamento existente) e passar `true` na `BackingTracksScreen`. Assim a lista unificada (que já baixa sob demanda) é o único caminho ativo nesta tela.

**Arquivos:** `src/components/Metronome.jsx`, `src/screens/BackingTracksScreen.jsx`

## FU-2: ProfessorScreen — lista compartilhada stale após upload

**Problema:** Após enviar uma faixa compartilhada pelo formulário da aba "Faixas", `sharedFaixas` não é recarregada; o contador e a lista só atualizam ao remountar.

**Decisão:** Após `onAddSharedTrack` ok, chamar `listarMinhasFaixas()` novamente e atualizar `sharedFaixas`.

**Arquivos:** `src/screens/ProfessorScreen.jsx`

## FU-3: ProfessorScreen — remoção não usa o prop declarado

**Problema:** `onRemoveSharedTrack` é declarado na prop mas nunca passado pelo `App.jsx`; a remoção chama `removerFaixaCompartilhada` diretamente e não limpa o estado local (`sharedTracks` prop também não é usada para exibição — usa `sharedFaixas`).

**Decisão:** Passar `onRemoveSharedTrack` do `App.jsx` (remove nuvem + estado local) e usá-lo na tela. Manter `sharedTracks` ignorada (usa `sharedFaixas`).

**Arquivos:** `src/App.jsx`, `src/screens/ProfessorScreen.jsx`

## Critérios de aceite

- Selecionar faixa do professor pelo BackingSelector (se exposto) não quebra; na BackingTracksScreen só a lista unificada baixa e toca.
- Após upload compartilhado do professor, a lista "Faixas compartilhadas" mostra a nova faixa sem remount.
- Remover faixa compartilhada do professor some da lista local e da nuvem.
- `npm test`, `npm run lint`, `npm run build` passam.
