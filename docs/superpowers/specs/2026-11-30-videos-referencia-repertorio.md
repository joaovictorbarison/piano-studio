# Vídeos de referência para todo o repertório — desenho curto

Data: 2026-11-30
Status: aprovado pelo João (opção 3)

## Intenção

Toda peça do repertório deve oferecer ao aluno pelo menos um vídeo de
referência no YouTube, mostrado no card "Vídeos de referência" do detalhe da
peça. A curadoria deixa de ser eventual e passa a ser parte de "peça pronta".

## Estado atual

- `src/data/videoRefs.js` mantém `VIDEO_REFERENCES_BY_PIECE`, keyada por
  `catalogId`; o detalhe da peça lê via `videoRefsForPiece(piece)`.
- 18 das 25 peças do catálogo têm vídeos. Faltam 7: `preludio-em-do-bwv-846`,
  `traumerei`, `gymnopedie-no-1`, `cotovia-as-estacoes`,
  `cancao-francesa-antiga`, `marcha-dos-soldados-op68`, `rondo-alla-turca`.
- O projeto já verifica cada URL por oEmbed oficial (título e canal reais).
- Não existe teste que cobre `videoRefs.js`.

## Objetivos

- Preencher as 7 peças sem vídeo com 2 entradas cada: uma performance
  (primeira, vira o player embutido) e um tutorial de estudo.
- Impedir por teste que uma peça nova entre no catálogo sem vídeo.
- Registrar a regra em `AGENTS.md` para valer em sessões futuras.

## Não-objetivos

- Não alterar `ReferenceVideos.jsx`, `YouTubePlayer.jsx`, telas ou o player.
- Não buscar vídeos para peças próprias do aluno (`user-file`), que não têm
  `catalogId`.
- Não persistir metadados de oEmbed no app; eles só confirmam a curadoria.

## Critérios de curadoria

- Título e crédito iguais aos devolvidos pelo oEmbed oficial.
- URL `https://www.youtube.com/watch?v=...` respondendo HTTP 200.
- Uma performance real e um tutorial/versão de estudo, quando existirem.
- Preferir canais reconhecidos e vídeos estáveis a cortes ou shorts.

## Vídeos escolhidos (verificados por oEmbed)

| Peça | Performance | Tutorial |
|---|---|---|
| Prelúdio BWV 846 | `AbIq5S9NCL8` — Glenn Gould - Topic | `4Xt3DSjdFxs` — Classical Piano Made Playable |
| Träumerei | `6z82w0l6kwE` — Adagietto (Horowitz) | `TRZ3pC_2Wx0` — TutorialsByHugo |
| Gymnopédie nº 1 | `_8GWv6mx1XM` — Brooklyn Duo (Marnie Laird) | `tKAio0_-vzg` — Hoffman Academy |
| Canção da Cotovia | `-IR9RobQqRU` — Olga Scheps | `hMXpoJmnmws` — Sonoro Piano (com partitura) |
| Canção Francesa Antiga | `-E0vWaQ_ayc` — Beth Tomlin Piano | `xNC9Twzplis` — Classical Piano Made Playable |
| Marcha dos Soldados | `FGkVdQvugwY` — Tracy Xian | `U4PC2Li1QRc` — Josh Wright |
| Rondó alla turca | `0HhBr0t4VJ0` — medici.tv (Lang Lang) | `K8dSKNB8vSo` — Piano Music Bros. |

## Teste de guarda

`src/data/videoRefs.test.js`:

1. Toda peça de `PIECE_CATALOG` tem ao menos um vídeo em
   `VIDEO_REFERENCES_BY_PIECE`.
2. Em cada lista de vídeos (peças, padrões e levadas): `id`, `title`, `url`,
   `credit` e `source` preenchidos; `srcDoEmbed(url)` não nulo; ids únicos
   dentro da lista.

O teste nasce vermelho com as 7 peças sem vídeo e fica verde com o preenchimento.

## Regra em `AGENTS.md`

Ao adicionar peça ao catálogo:

1. Curar 2 vídeos (performance + tutorial) e verificar por oEmbed.
2. Adicionar em `VIDEO_REFERENCES_BY_PIECE` com título e canal reais.
3. Rodar `npm test`; a peça só está pronta com o teste verde.

## Decisões deixadas ao implementador

- Nomes dos `id` internos das entradas, seguindo o padrão curto existente.
- Ordem dos vídeos dentro de cada lista (performance primeiro).
