# Catálogo erudito: primeiro lote

**Data:** 2026-11-27
**Status:** aguardando aprovação do João.

## Intent

O catálogo de peças tem 18 entradas, das quais só cinco são clássicas. O João
quer começar a ampliar o repertório erudito com música em domínio público.
Depois de pesquisar IMSLP e Mutopia e apresentar 22 opções, ele escolheu
entrar primeiro com as básicas/iniciantes mais o Prelúdio BWV 846 de Bach.

## Goals

- Acrescentar exatamente seis peças a `PIECE_CATALOG`:
  1. Prelúdio em Dó maior, BWV 846 — Bach (intermediário)
  2. Träumerei, Op.15 nº7 — Schumann (iniciante)
  3. Gymnopédie nº 1 — Satie (iniciante)
  4. Canção da Cotovia, Op.37a nº3 — Tchaikovsky (iniciante)
  5. Canção Francesa Antiga, Op.39 nº16 — Tchaikovsky (iniciante)
  6. Marcha dos Soldados, Op.68 nº2 — Schumann (iniciante)
- Cada entrada com metadados completos (título, compositor, gênero `Clássico`,
  nível, tom, BPM, compasso, fonte, licença, descrição).
- Link para a partitura em fonte confiável, sem notação embutida e sem arquivos
  binários novos.
- Testes do catálogo atualizados e passando.

## Non-goals / anti-goals

- Não incluir nesta fatia peças avançadas (Chopin Op.28 nº1, Fantaisie-Impromptu,
  Debussy, Liszt, Albéniz, etc.) nem Mignon Op.68 nº35 — ficam para outro lote.
- Não transcrever notação, não embarcar PDF/MIDI, não mudar o motor de partitura
  nem a tela do catálogo.
- Não alterar as 18 entradas existentes nem a ordem da trilha “Brasil de Raiz”.
- Falha que tornaria a mudança um fracasso: entrada com fonte ilegal, link
  quebrado, dado musical errado (tom/compasso) ou teste de contagem deixado
  desatualizado.

## Constraints e estado atual

- `src/data/pieceCatalog.js` é uma lista somente leitura; cada item vira um
  cartão em `PieceCatalogScreen` e uma cópia pessoal via `createPieceFromCatalog`.
- Regra de direitos no cabeçalho do arquivo: obra em domínio público pode ter
  notação embutida; obra protegida entra só como metadados + link. Aqui, mesmo
  sendo domínio público, **não** haverá notação embutida (decisão do João).
- Níveis usados no catálogo: `iniciante`, `basico`, `intermediario`, `avancado`.
- `src/data/pieceCatalog.test.js:65` fixa `PIECE_CATALOG.length === 18` e ids
  únicos; outros testes filtram por gênero, nível e tom, todos compatíveis com
  as novas entradas.
- `PieceCatalogScreen.jsx` deriva o filtro de tons diretamente do catálogo,
  então os novos tons aparecerão sem alteração de código.
- O app entende apenas compassos 2/4, 3/4 e 4/4 na notação em texto; todos os
  seis escolhidos cabem nessa regra.

## Dados conferidos das partituras

| Peça | Tom | Compasso | Fonte |
|---|---|---|---|
| BWV 846 (Prelúdio) | Dó maior | 4/4 | [Mutopia nº 5](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5) — PDF+MIDI, diagramação em domínio público |
| Träumerei Op.15 nº7 | Fá maior | 4/4 | [Mutopia nº 504](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504) — PDF+MIDI, domínio público |
| Gymnopédie nº 1 | Ré maior | 3/4 | [Mutopia nº 37](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37) — PDF+MIDI, domínio público |
| Canção da Cotovia Op.37a nº3 | Sol menor | 2/4 | [IMSLP — As Estações](https://imslp.org/wiki/The_Seasons,_Op.37a_(Tchaikovsky,_Pyotr)) |
| Canção Francesa Antiga Op.39 nº16 | Sol menor | 2/4 | [Mutopia nº 2080](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080) — PDF+MIDI, domínio público |
| Marcha dos Soldados Op.68 nº2 | Sol maior | 2/4 | [IMSLP — Op.68](https://imslp.org/wiki/Album_f%C3%BCr_die_Jugend,_Op.68_(Schumann,_Robert)) |

Compositores em domínio público no Brasil (vida + 70 anos): Bach †1750,
Schumann †1856, Tchaikovsky †1893, Satie †1925. A diagramação do Mutopia é
domínio público ou CC BY-SA; como o app só linka, não distribui a edição.

## Approaches consideradas

1. **A — metadados + link (escolhida pelo João).** Seis entradas no estilo de
   `Für Elise`: `source: "public-domain"`, `notation: ""`, `externalUrl` para
   Mutopia/IMSLP, `externalLabel` e `license` descrevendo a origem. Nenhuma
   dependência ou arquivo novo; o aluno sai do app para ver a partitura.
2. **B — notação embutida nas peças curtas.** Transcrição nota a nota para o
   campo `notation`, como em “Ode à Alegria”. Mais trabalho, perda de polifonia
   e risco de erro; deixada para uma fatia futura.
3. **C — PDF/MIDI embarcados no app.** Exige atribuição das edições CC BY-SA e
   código de anexo; escopo maior, não pedido agora.

## Como vai ser (decisões tomadas)

- IDs em kebab-case, ASCII: `preludio-em-do-bwv-846`, `traumerei`,
  `gymnopedie-no-1`, `cotovia-as-estacoes`, `cancao-francesa-antiga`,
  `marcha-dos-soldados-op68`.
- `genre: "Clássico"`, `source: "public-domain"`, `notation: ""` nas seis.
- `externalUrl` começa com `https://`; `externalLabel` nomeia Mutopia ou IMSLP;
  `license` registra “Domínio público” + compositor (ano da morte) + origem da
  edição quando conhecida.
- BPMs são sugestões de estudo, não tempo original: 80 (BWV 846), 66
  (Träumerei), 60 (Gymnopédie), 108 (Cotovia), 100 (Canção Francesa), 112
  (Marcha dos Soldados).
- Teste em `pieceCatalog.test.js`: atualizar a contagem para 24 e acrescentar
  uma tabela com os seis ids e os valores esperados de `level`, `key`,
  `timeSignature`, `source`, `notation`, `externalUrl`, `externalLabel` e
  `license`. TDD: o teste novo falha antes das entradas existirem.
- Nenhuma alteração em `App.jsx`, `PieceCatalogScreen.jsx`, `domain.js` ou docs
  de tela; nenhum commit, push ou PR sem consentimento explícito do João.

## Verificação

- `node --test src/data/pieceCatalog.test.js` (RED antes das entradas, GREEN
  depois) e `npm test`, `npm run lint` (0 erros), `npm run build` (✓).
- Conferir que as seis peças aparecem no filtro `genre: "Clássico"` e que
  `getCatalogPiece` as encontra pelo id.
- URLs `http://localhost:5173/` e `http://192.168.15.18:5173/` respondendo 200.
- Sem commit, push ou PR sem consentimento.
