# Aulas só na Escola

**Data:** 2026-11-27
**Status:** aprovado pelo João em 27/11/2026.

## Intent

“Aulas” aparece ao mesmo tempo na Biblioteca e na Escola, apontando para a
mesma tela. O aluno encontra duas entradas para o mesmo destino e a Biblioteca
promete um conteúdo que agora tem casa própria na Escola.

## Goals

- Manter a entrada de Aulas apenas em `EscolaScreen`.
- Biblioteca com cinco entradas: Catálogo de peças, Exercícios, Backing tracks,
  Teoria e Abrir MIDI.
- Tela `AulasScreen`, rota `aulas` em `App.jsx` e mapeamento de aba em
  `navMap.js` intactos.
- Textos da Biblioteca sem a promessa de aulas.
- Teste SSR da Biblioteca e mapa de telas (`docs/TELAS.md`) coerentes com a UI.

## Non-goals / anti-goals

- Não alterar `AulasScreen`, `EscolaScreen`, a rota ou os dados dos materiais.
- Não renomear nem mover “Aulas” dentro da Escola.
- Não reescrever specs/plans históricos que citam a entrada antiga.
- Falha que tornaria a mudança um fracasso: o aluno perder o acesso a Aulas ou
  a Biblioteca continuar anunciando aulas.

## Constraints e estado atual

- `src/screens/LibraryScreen.jsx` define `LIBRARY_ITEMS` com `id: "aulas"` e
  importa `Video` só para esse card. O subtítulo diz “...teoria e aulas em um só
  lugar.” e o comentário do topo também cita aulas.
- `src/screens/EscolaScreen.jsx` já tem `ESCOLA_ITEMS` com `id: "aulas"`,
  descrição “Materiais e links publicados pelo seu professor” e ícone `BookOpen`.
- `src/App.jsx` tem uma única rota `case "aulas"`; `src/lib/navMap.js` mapeia
  `aulas` para a aba `escola`.
- `src/screens/LibraryScreen.ssr.test.mjs` exige seis áreas, incluindo “Aulas”.
- `docs/TELAS.md` lista Aulas em “Biblioteca” (linhas 22 e 71) e em “Escola”
  (linhas 23 e 74).

## Approaches consideradas

1. **A — recorte na Biblioteca (escolhida).** Remover o item, o import sem uso e
   as menções em texto; ajustar teste e mapa de telas. Uma tela de produção,
   nenhuma mudança de navegação.
2. **B — esconder por flag/config.** Mais estado e uma opção sem caso de uso
   além deste; não atende ao pedido de forma mais simples.
3. **C — fundir Biblioteca e Escola.** Contrário ao pedido e muito mais extenso.

## Como vai ser (decisões tomadas)

- Excluir o objeto `id: "aulas"` de `LIBRARY_ITEMS` e o import `Video`.
- Trocar o subtítulo para “Repertório, levadas, partituras, áudio e teoria em um
  só lugar.” e o comentário do topo para não citar aulas.
- No teste SSR da Biblioteca, exigir as cinco áreas restantes + “Abrir MIDI” e
  acrescentar `assert.doesNotMatch(html, /Aulas/)`.
- Em `docs/TELAS.md`, retirar “aulas” da descrição da Biblioteca e a linha
  “Aulas” do mapa da Biblioteca; manter as duas linhas da Escola.
- Nenhuma alteração em `App.jsx`, `navMap.js`, `AulasScreen.jsx` ou
  `EscolaScreen.jsx`.

## Verificação

- `npm test`, `npm run lint` (0 erros) e `npm run build` (✓).
- Conferir que `Aulas` continua no SSR da Escola e que o teste da Biblioteca
  reprova a presença da palavra.
- URLs `http://localhost:5173/` e `http://192.168.15.18:5173/` respondendo 200.
- Sem commit, push ou PR sem consentimento explícito do João.
