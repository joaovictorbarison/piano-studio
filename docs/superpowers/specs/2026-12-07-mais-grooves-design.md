# Mais baterias prontas pure-data — desenho curto

Data: 2026-12-07
Status: aguardando aprovação
Abordagem escolhida pelo dono: **A — adicionar mais baterias prontas pure-data**
(sem internet, sem licença nova), conforme recomendação.

## Intenção

Ampliar as backing tracks embutidas. Hoje `GROOVES` (`src/data/grooveCatalog.js`)
tem 6 padrões de bateria 4/4, gerados ao vivo sobre kits CC0 já embutidos:
Jazz (escovas), Blues shuffle, Bossa nova, Rock, Pop, Balada. A BPM já pode
subir/descer 40–220 sem afetar o tom: no `DrumPlayer`, mudar `secondsPerBeat`
reagenda as amostras; nenhum loop é pré-renderizado e `playbackRate` não segue o
BPM (só humanização ±5% por hit). Pedido do dono: mais opções com os mesmos
recursos (ajuste de BPM sem estragar o som).

## O que se acrescenta

4 novos grooves 4/4, dados puros, **sem novo áudio, sem licença nova**, kit
`stick`, `bars: 2`, `swing: 0.5`, eventos com `at` em [0,8), `vel` em [0,1],
só instrumentos já disponíveis: `kick`, `snare`, `hatClosed`, `hatOpen`,
`hatFoot`, `ride`, `crash`, `crossstick`. `EIGHTHS` já existe no módulo.

Faixa de tempos no app permanece 40–220.

### 1. `samba-rock` — Samba-rock

Descrição (nome honesto: **aproximação em bateria**, não transcrição de
samba-batucada): samba-rock 4/4 com caixa nos tempos 2 e 4 e contratempos.
BPM `{ min: 80, default: 100, max: 150 }`.
- `kick`: `[0, 2.5, 4, 6.5]`, vel `.72`, `.45`, `.72`, `.45`
- `snare`: `[1, 3, 5, 7]`, vel `.8`
- `hatClosed`: `EIGHTHS`, vel `.45/.6`, accents em inteiros

### 2. `marcha-popular` — Marcha

Marcha infantil/popular 4/4: bumbo em 1 e 3, caixa em 2 e 4, hi-hat em
colcheias. BPM `{ min: 80, default: 110, max: 160 }`.
- `kick`: `[0, 4]`, vel `.75`
- `snare`: `[1, 3, 5, 7]`, vel `.8`
- `hatClosed`: `EIGHTHS`, vel `.5/.4`
- `crash`: `[0]`, vel `.45`, `every: 8`

### 3. `funk-backbeat` — Funk

Funk 4/4 com síncope no bumbo e caixa em 2 e 4. BPM `{ min: 80, default: 100, max: 130 }`.
- `kick`: `[0, 0.5, 2.5, 4, 4.5, 6.5]`, vel `.72`, `.45`, `.55`, `.72`, `.45`, `.55`
- `snare`: `[1, 3, 5, 7]`, vel `.8`
- `hatClosed`: `EIGHTHS`, vel `.4/.55`, accents em contratempos

### 4. `reggae-one-drop` — Reggae one-drop

Reggae one-drop: bumbo + caixa no tempo 3 (at `2`, `6` em ciclos de 2
compassos), hi-hat em colcheias. BPM `{ min: 60, default: 80, max: 110 }`.
- `kick`: `[2, 6]`, vel `.7`
- `snare`: `[2, 6]`, vel `.75`
- `hatClosed`: `EIGHTHS`, vel `.4`, accents em contratempos

## Não-objetivos / fora de escopo

- Não adicionar faixas de música gravada, loops, packs externos, atribuição ou
  novo material CC0 (Approach B/C descartados por agora; ver pesquisa de
  07/12/2026 com Incompetech CC BY 4.0 verificada como opção futura).
- Não suportar 3/4 (Waltz): `getGrooveEventsForBeat` assume 4 tempos/compasso;
  teste atual exige `timeSignature: "4/4"`.
- Não autenticar Bossa→Samba dentro de `suggestGrooveForLevada`; pode apontar
  `samba-rock` em rodada futura.
- Não mudar `DrumPlayer`, `groove.js`, amostras, BPM clamp, humanização,
  UI além de comentário de contagem, áudio, transporte, VexFlow, patterns.
- Não commitar; não resolver o trabalho pendente dos PDFs.

## Constraints

- `docs/LICENCAS.md` regra 5 vale; mas nenhum asset novo entra. Kits CC0 já
  registrados permanecem; nada a acrescentar na tabela.
- Policy repo: sem criação de feature sem aprovação (este doc). pt-BR.
- Padrões são **aproximações pedagógicas** sobre kit eletrônico CC0, não
  transcrições nota-a-nota de gravações; descrições não devem superestimar
  autenticidade (ex.: samba-rock ≠ samba batucada; marcha ≠ específica).
- BPM padrão `clampBpm`, `MIN_BPM=40`, `MAX_BPM=220`.
- `applySwing` só afeta contratempos quando `swing != 0.5`; aqui `0.5`, reto.
- `humanize` continua determinístico.

## Abordagens consideradas

1. **A — pure-data grooves (escolhida).** Custo baixo, risco zero de licença,
   BPM trivialmente seguro; não entrega faixa de banda completa.
2. **B — embutir backing tracks reais CC BY 4.0 (Incompetech).** Mais conteúdo;
   exige atribuição na UI + `LICENCAS.md`, verificar BPM/compasso/tonalidade/
   loops, tamanho, artefatos; rejeitada por ora.
3. **C — só lista verificada + instruções de importação.** Zero mudança no
   app; rejeitada porque o dono escolheu A.
4. **D — expandir para 3/4 e meter.** Maior mudança estrutural; fora desta
   rodada.

## Arquivos a tocar (só após aprovação)

- `src/data/grooveCatalog.js` — acrescentar 4 entradas; atualizar comentário
  "só o padrão rítmico em tempos absolutos..." permanece; `GROOVE_IDS` deriva.
- `src/data/grooveCatalog.test.js` — trocar trava "seis" por contagem/ids
  atualizados (`GROOVES.length === 10`, ids incluindo os 4); teste novo puro:
  cada `inst` usado existe no kit do groove (ou `shared`), `at` em [0,8),
  `vel` em [0,1]; `pickSample(...)` não retorna `""`.
- `src/screens/BackingTracksScreen.jsx` — comentário interno "os seis grooves
  prontos" → contagem neutra ("os grooves prontos"); sem mudança visual.
- Verificação: `node --test src/data/grooveCatalog.test.js src/lib/drumPlayer.test.js
  src/lib/groove.test.js`, `npm test`, `npm run lint`, `npm run build`.
  (O `npm test` completo tem testes SSR lentos; rodar na verificação final.)

## O que fica para o builder

Ajuste fino de velocidades; descrições finais; confirmação auditiva real;
ajuste de `suggestGrooveForLevada`; eventual `event()` accents; documentação
histórica em `docs/superpowers` antiga **não** se reescreve.
