# Rondó alla turca no catálogo — design

Data: 2026-11-30
Status: aprovado

## Intenção

Acrescentar ao catálogo a peça "Rondó alla turca" (Sonata nº 11, K.331,
terceiro movimento), de Mozart, como partitura erudita tocável, embutindo um
MIDI de domínio público. A peça passa a ter selo "Partitura tocável" e a abrir
a partitura no player, como as outras 13 partituras embutidas.

## Por que

O João quer ampliar o repertório erudito tocável. O caminho já existe
(`ERUDITE_SCORES` + MIDI em `public/scores/` + `getCatalogPlayback`); basta
registrar mais uma peça nesse fluxo, sem mecanismo novo.

## Goals

- Embutir `public/scores/rondo-alla-turca.mid`, do Mutopia Project #108.
- Registrar a peça em `PIECE_CATALOG` e a partitura em `ERUDITE_SCORES`.
- Atualizar contagens e créditos: catálogo 25 peças, 14 partituras embutidas.
- Cobrir a nova entrada nos testes existentes.

## Non-goals

- Não alterar `parseSmf`, `midiToPattern`, `PieceCatalogScreen`,
  `PieceDetailScreen`, `catalogPlayability`, `AppState`, backups nem Supabase.
- Não usar MusicXML, PDF, LilyPond, dinâmicas, pedal ou ligaduras.
- Não fazer commit, push ou PR sem consentimento explícito do João.

## Constraints

- O catálogo é autoritativo para `tonic`/`mode`; o BPM de estudo vence o do MIDI.
- Compasso 2/4 já suportado pelo conversor.
- `handMap`: faixa 0 `ignore`, faixa 1 `right`, faixa 2 `left`.
- Crédito, licença, URL da licença e URL da fonte visíveis na tela da peça e
  em `docs/CREDITOS-PARTITURAS.md`.

## Approaches

1. **Embutir o MIDI do Mutopia #108 como entrada de `ERUDITE_SCORES`
   (escolhido).** É a fonte pública já compatível com o player e a mesma
   edição IMSLP usada pelo Mutopia. Mantém uma única fonte de verdade.
2. **Deixar a peça só como link legal.** Rejeitado: a obra é de domínio
   público e o pedido é que ela seja tocável no app.
3. **Usar outro MIDI/edição.** Rejeitado: trocaria uma fonte pública já
   verificada por outra sem ganho.

## Fonte e metadados

| Campo | Valor |
|---|---|
| `catalogId` | `rondo-alla-turca` |
| Arquivo | `public/scores/rondo-alla-turca.mid` |
| Fonte (página) | https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=108 |
| MIDI | https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca.mid |
| Edição | Mutopia #108, editoração da edição IMSLP, domínio público |
| `tonic` / `mode` | `A` / `minor` |
| `bpm` | 120 (estudo; MIDI grava 60) |
| Compasso | `2/4` |
| Nível | `intermediario` |

Inspeção do arquivo: formato 1, 384 ppq, 2/4, 3 faixas, 1.614 notas
(faixa 1 = mão direita, 64–88; faixa 2 = mão esquerda, 38–66), ~128 compassos.

## Parts touched

- `public/scores/rondo-alla-turca.mid` (novo).
- `src/data/pieceCatalog.js`: nova peça ao fim da lista.
- `src/data/eruditeScores.js`: nova entrada em `ERUDITE_SCORES`.
- `src/data/pieceCatalog.test.js`: contagem 25 e a nova peça em `ERUDITAS_ESPERADAS`.
- `src/data/eruditeScores.test.js`: contagem 14, tupla esperada e id Mutopia 108.
- `docs/CREDITOS-PARTITURAS.md`: "As quatorze partituras" e nova linha.

## Tests e verificação

- `npm test`: contagens e metadados da nova peça/partitura.
- `npm run lint` e `npm run build`: exit 0.
- `curl -I` no novo MIDI servido: 200 com `Content-Type: audio/midi`.

## What's left to the builder

- Confirmar, na implementação, os índices de faixa já levantados.
- Nome do arquivo segue a tabela; divergência deve ser registrada nos créditos.
