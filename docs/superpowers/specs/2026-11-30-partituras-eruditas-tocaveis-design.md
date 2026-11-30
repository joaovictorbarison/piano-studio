# Partituras eruditas tocáveis no app

**Data:** 2026-11-30
**Status:** aprovado pelo João em 2026-11-30 (inclusive MIDI como fonte e sem PDF nesta fatia).

## Intent

As seis peças eruditas adicionadas ao catálogo em `18f65dc` hoje só têm
metadados e um link externo. O João quer abrir a peça no repertório, ver a
partitura dentro do app e tocá-la com a mão no piano. Dinâmicas e pedal podem
ficar de fora; **armadura de bemóis não pode** — Sol menor e Fá maior têm de
aparecer com bemóis, não com sustenidos. Ele também perguntou se as partituras
de domínio público podem ser embutidas: podem, e é isso que esta fatia faz.

Escolha do João: **caminho 2 — converter a fonte estruturada para `Pattern` e
usar o motor de partitura que já existe**, em vez de só embarcar PDF+MIDI ou
transcrever à mão.

## Goals

- As seis peças do lote erudito passam a ter partitura tocável dentro do app:
  `preludio-em-do-bwv-846`, `traumerei`, `gymnopedie-no-1`,
  `cotovia-as-estacoes`, `cancao-francesa-antiga`, `marcha-dos-soldados-op68`.
- A armadura escrita no pentagrama corresponde ao tom da peça, com bemóis onde
  o tom pede bemóis (Fá maior, Sol menor) e sustenidos onde pede sustenidos
  (Ré maior, Sol maior).
- As duas mãos aparecem nos pentagramas corretos: nenhuma peça abre com o
  pentagrama inferior vazio.
- A partitura abre na tela `PartituraScreen` já existente, com as abas
  Pentagrama / Notas caindo / Grade e os modos Ouvir / Esperar.
- Arquivos de partitura de domínio público ou licenciados ficam embutidos no
  bundle, sem depender de rede, com crédito e licença registrados no app.
- Nenhuma entrada antiga do catálogo, nenhuma peça pessoal já salva e nenhum
  comportamento de MIDI pessoal do aluno muda.

## Non-goals / anti-goals

- Não renderizar dinâmicas, pedal, ligaduras de frase, textos expressionistas
  nem a diagramação original da edição. O pentagrama do app é o do motor.
- Não embarcar PDFs nesta fatia. O PDF é referência visual; o objetivo aqui é
  a partitura **tocável**, e o `ScoreViewer` hoje só lê anexos do IndexedDB.
- Não substituir o fluxo de MIDI pessoal do aluno (`handlePlayMidi`).
- Não alterar `pieceCatalog.js` (metadados/licença já aprovados no lote anterior),
  `AppState`, backup JSON nem o esquema do Supabase.
- Não mudar `parseSmf()`: o tom musical já está no catálogo e o meta `0x59`
  nem sempre concorda com ele (ver "Fontes conferidas"), então o meta não
  decide a armadura escrita nesta fatia.
- Não converter para MusicXML. Não há exportador LilyPond → MusicXML no repo;
  o MusicXML não está disponível para as seis peças nas fontes consultadas.
- Falha que tornaria a mudança um fracasso: armadura com sustenido onde devia
  haver bemol, pentagrama de uma mão vazio, partitura que abre muda/sem som,
  arquivo sem licença clara ou crédito ausente.

## Constraints e estado atual

- `pieceCatalog.js` guarda `key` em português ("Sol menor"); o `Pattern` guarda
  `tonic` ASCII ("G") e `mode` ("minor") — `pattern.js:353-359` os preserva e
  `patternViews.js:168` repassa `key: { tonic, mode }` ao `ScoreView`.
- `ScoreView.jsx:403-407` já chama `addKeySignature(chave)` via
  `chaveParaVexflow(staff?.key)` (`ScoreView.jsx:74-78`), que entende "Gm",
  "F", "D" e "G". O problema é que `midiParaChave()`
  (`scoreViewConversion.js:113-117`) sempre escreve nomes com sustenido
  (`a#/4`), e `midiToPattern()` (`midiToPattern.js:119-130`) nunca preenche
  `tonic`/`mode`. Resultado: bemol nenhum.
- `midiToPattern()` (`midiToPattern.js:65-101`) manda a faixa 0 para a mão
  esquerda e todas as outras para a direita. Nos seis MIDIs a faixa 0 é de
  controle/título, sem notas: sem um mapa explícito, **todas** as notas caem na
  mão direita e o pentagrama inferior fica vazio. O mapa por peça está abaixo.
- `PieceDetailScreen.jsx:179-205` já sabe ler MIDI, converter e chamar
  `onOpenPatternDraft`. O botão "Ver partitura tocável" hoje depende de
  `piece.patternId` (`PieceDetailScreen.jsx:304-317`), que as seis peças não têm.
- A peça pessoal guarda `catalogId` (`domain.js:139-163`), então a tela de
  detalhe consegue encontrar a partitura embutida sem acrescentar campo novo à
  peça salva nem ao backup.
- Os MIDIs são pequenos (2–7 KB); Vite copia `public/` para `dist/`, então
  arquivos em `public/scores/` funcionam offline e no build.

## Fontes conferidas

Baixei e parsei os MIDIs em 2026-11-30 com o próprio `parseSmf()` do repo.
`sf` é o byte de quintas do meta `0x59` (negativo = bemóis); `mi=1` = menor.

| Peça | Fonte | MIDI conferido | `0x59` | Armadura escrita | Licença da edição |
|---|---|---|---|---|---|
| Prelúdio BWV 846 | [Mutopia 5](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5) | 4/4, 384 tpq, 549 notas | ausente | Dó maior (0) | Domínio público |
| Träumerei | [Mutopia 504](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504) | 4/4, 384 tpq, 339 notas | `sf=-1, mi=0` | Fá maior (1 bemol) | Domínio público |
| Gymnopédie nº 1 | [Mutopia 37](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37) | 3/4, 384 tpq, 282 notas | `sf=2, mi=1` (Si menor) | Ré maior (2 sustenidos) | Domínio público |
| Canção da Cotovia | [piano-midi.de](https://www.piano-midi.de/tschai.htm) (`ty_maerz.mid`) | 2/4, 480 tpq, 597 notas | `sf=-2, mi=0` (Si♭ maior) | Sol menor (2 bemóis) | CC BY-SA 3.0 DE — Bernd Krueger / piano-midi.de |
| Canção Francesa Antiga | [Mutopia 2080](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2080) | 2/4, 384 tpq, 188 notas | `sf=-2, mi=1` (Sol menor) | Sol menor (2 bemóis) | Domínio público |
| Marcha dos Soldados | [Mutopia 650](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=650) | 2/4, 384 tpq, 312 notas | `sf=1, mi=0` | Sol maior (1 sustenido) | CC BY-SA 2.5 — Mutopia / Philippe Hézaine |

Em três peças o `mi` do MIDI diverge do tom do catálogo, mas a **quantidade
de acidentes é a mesma** (Gymnopédie: Si menor vs. Ré maior; Cotovia e Canção
Francesa: Si♭ maior vs. Sol menor — pares relativos). Como o catálogo foi
aprovado com os tons musicais corretos, ele manda no `tonic`/`mode` gerado; o
meta `0x59` serve só como conferência da quantidade de acidentes.

A Mutopia permite copiar, distribuir e modificar mediante crédito; as edições
marcadas "Public Domain" não exigem crédito, mas vamos creditar todas
uniformemente. CC BY-SA exige crédito, link para a licença e redistribuir
adaptações sob a mesma licença: o crédito aparece na tela da peça e num
`docs/CREDITOS-PARTITURAS.md`, e os `Pattern`s derivados desses MIDIs ficam
registrados como adaptações sob CC BY-SA 3.0 DE / 2.5 conforme a fonte.
O site kunstderfuge.com proíbe redistribuição dos MIDIs, por isso não foi
usado. O IMSLP não permitiu download automatizado; a partitura em PDF continua
linkada no catálogo.

**Decisão minha (não combinada com o João):** usar o MIDI como fonte
estruturada, e não MusicXML/LilyPond. É o formato que existe para as seis
peças, já tem parser no app e traz a armadura no meta `0x59` como conferência.
O LilyPond da Mutopia tem três vozes na mão esquerda e exige tratamento bem
maior; como dinâmicas e pedal estão fora de escopo, o MIDI atende ao pedido
com menos risco e menos código. O PDF não é embarcado nesta fatia pelo mesmo
motivo.

## Approaches consideradas

1. **A — PDF + MIDI embarcados.** Exibe a edição exata no `ScoreViewer` e toca
   o MIDI, mas o pentagrama tocável do app continuaria com a armadura errada.
   Fidelidade visual alta, resultado musical baixo; descartada.
2. **B — fonte estruturada → `Pattern` → motor (escolhida pelo João; MIDI como
   fonte, decisão minha).** Uma conversão, quatro vistas já existentes,
   armadura escrita a partir do tom aprovado no catálogo. Custo: escrever a
   grafia sensível a bemóis e o mapa de faixas. É a que entrega "ver e tocar"
   de verdade.
3. **C — transcrição manual no campo `notation`.** Não é a partitura da fonte,
   perde polifonia e dá mais trabalho; descartada.

## Como vai ser (decisões tomadas)

### 1. Arquivos embutidos

- Seis MIDIs em `public/scores/` com nomes ASCII estáveis, um por peça
  (ex.: `bach-bwv-846.mid`, `cotovia-as-estacoes.mid`).
- Novo módulo puro `src/data/eruditeScores.js` com
  `getEruditeScore(catalogId)` e uma tabela fixa por peça: `src`, `tonic`,
  `mode`, `bpm`, `handMap`, `credit`, `license`, `licenseUrl`, `sourceUrl`.
  - `tonic`/`mode`: os mesmos do catálogo, em ASCII (`F/minor`, `G/minor`,
    `D/major`, `G/major`, `C/major`). São a fonte autoritativa da armadura.
  - `bpm`: o BPM de estudo já fixado no catálogo (80/66/60/108/100/112),
    não o BPM gravado no MIDI — o da Cotovia vem como 37 no arquivo.
  - `handMap`: mapa de índice de faixa → `left`/`right`/`ignore` (tabela abaixo).
- Nada é salvo no IndexedDB: o arquivo é lido com `fetch(src)` no momento em
  que o aluno clica em "Ver partitura tocável".

### 2. Mapa de faixas por peça

Conferido com `parseSmf()`: a faixa 0 é sempre controle/título, sem notas.
`handMap` é passado a `midiToPattern(parsed, options)`; quando ele existe,
**só as faixas listadas são usadas** e as demais são ignoradas. Sem `handMap`,
o comportamento atual do MIDI pessoal fica exatamente como está (faixa 0 →
esquerda, outras → direita; faixa única → divisão por registro).

| Peça | Faixas com notas | `handMap` |
|---|---|---|
| Prelúdio BWV 846 | 1=`lower`, 2=`upper` | `{0:"ignore", 1:"left", 2:"right"}` |
| Träumerei | 1=`up`, 2=`down` | `{0:"ignore", 1:"right", 2:"left"}` |
| Gymnopédie nº 1 | 1=`treble`, 2=`bass` | `{0:"ignore", 1:"right", 2:"left"}` |
| Canção da Cotovia | 1=`Piano right`, 2=`Piano left` (3–9 vazias) | `{0:"ignore", 1:"right", 2:"left"}` |
| Canção Francesa Antiga | 1=`upper`, 2=`lower` | `{0:"ignore", 1:"right", 2:"left"}` |
| Marcha dos Soldados | 1=`upper`, 3=`lower` (2 vazia) | `{0:"ignore", 1:"right", 2:"ignore", 3:"left"}` |

A sola de mão esquerda com várias vozes é achatada em `left` pela regra atual
de `midiToPattern` — aceito, como as dinâmicas e o pedal.

### 3. Armadura e grafia dos acidentes

- `parseSmf()` **não muda**. A tonalidade escrita vem de `eruditeScores` via
  `options.tonic`/`options.mode`; `options.bpm` vence o BPM do arquivo.
- Grafia sensível à armadura: `midiParaChave(midi, key)` passa a receber o
  `key` de `staff` (`{ tonic, mode }`) e escolhe entre o nome com sustenido e
  o nome com bemol. A regra é **só usar bemol quando a letra alterada faz
  parte da armadura**; acidente cromático fora da armadura mantém a grafia
  com sustenido, como hoje.
  - Dó maior (0): sem alterações; nomes atuais (`f#/4`, `a#/4`…).
  - Fá maior (−1: só Si♭): MIDI 70 → `bb/4`; MIDI 63 → `d#/4` (E♭ não está
    na armadura de Fá maior); MIDI 66 → `f#/4`.
  - Sol menor (−2: Si♭ e Mi♭): MIDI 58 → `bb/3`; MIDI 63 → `eb/4`;
    MIDI 70 → `bb/4`; MIDI 66 → `f#/4` (F♯ cromático, não G♭).
  - Sol maior (+1: só F♯) e Ré maior (+2: F♯, C♯): nomes com sustenido
    (`f#/4`, `c#/4`), MIDI 63 → `d#/4` (cromático).
  - O exemplo antes escrito no doc, "MIDI 58 vira `ab/4`", estava errado:
    58 é A♯/B♭, nunca A♭. A tabela acima corrige isso.
- `ScoreView.jsx:306` passa `staff?.key` a `midiParaChave` para cada nota;
  `chaveParaVexflow(staff?.key)` permanece como está e continua desenhando a
  armadura nos dois pentagramas (`ScoreView.jsx:403-407`).
- O builder valida no navegador que o VexFlow não desenha acidente duplicado
  ao lado da armadura; se desenhar, aplica `Accidental.applyAccidentals` ou
  suprime o acidente explícito — sem mudar o contrato dos dados.
- Pausas, acordes, ligaduras, cifras e Swing continuam como hoje.

### 4. Tela e interação

- `PieceDetailScreen` consulta `getEruditeScore(piece.catalogId)`. Quando há
  entrada, mostra o botão "Ver partitura tocável" (mesmo rótulo de hoje), com
  ícone `Music`. O botão existente baseado em `piece.patternId` continua valendo
  para as peças antigas; se os dois existirem, a partitura embutida vence.
- Ao clicar: `fetch` do MIDI → `arrayBuffer()` → `parseSmf` →
  `midiToPattern(parsed, { title: piece.title, ...score })` →
  `onOpenPatternDraft(pattern)`. Enquanto carrega, o botão mostra "Abrindo
  partitura…"; erro de fetch/parse aparece no mesmo bloco de erro do anexo,
  nunca numa tela quebrada.
- Debaixo dos metadados da peça, quando há partitura embutida, aparece uma linha
  pequena de crédito: "Partitura: {credit} · {license}" com link para
  `licenseUrl`. Isso cumpre CC BY-SA sem exigir nova tela.
- `docs/CREDITOS-PARTITURAS.md` lista as seis fontes, licenças, links e a
  observação de que os `Pattern`s gerados são adaptações das edições.

### 5. Testes (TDD, RED → GREEN)

- `midiToPattern.test.js`: `tonic`/`mode`/`bpm` saem de `options`;
  `handMap` manda cada faixa para `left`/`right`/`ignore` e nunca deixa uma
  mão vazia nas seis configurações da tabela; sem `options`, o comportamento
  atual (MIDI pessoal) fica idêntico; compassos 2/4, 3/4, 4/4 continuam.
- `scoreViewConversion.test.js` (já existente; estender): a tabela de grafia da seção 3,
  incluindo `midiParaChave(58, {tonic:"G",mode:"minor"}) === "bb/3"`,
  `midiParaChave(63, {tonic:"F",mode:"major"}) === "d#/4"`,
  `midiParaChave(66, {tonic:"G",mode:"minor"}) === "f#/4"`,
  `midiParaChave(61, {tonic:"D",mode:"major"}) === "c#/4"`, e
  durações/pausas inalteradas.
- `eruditeScores.test.js` (novo): seis ids, `src` único e arquivo existente em
  `public/scores/`, `credit`/`license`/`licenseUrl`/`sourceUrl` não vazios,
  `tonic`/`mode`/`bpm` iguais aos do catálogo, `handMap` cobrindo todas as
  faixas com notas.
- Teste de tela (SSR ou equivalente no padrão do repo): peça com `catalogId`
  erudito renderiza o botão e o crédito; peça sem partitura não renderiza.
- `midiFile.test.js` **não muda**: `parseSmf()` segue como está.

## Verificação

- `node --test src/lib/midiToPattern.test.js src/lib/scoreViewConversion.test.js
  src/data/eruditeScores.test.js` (RED antes da implementação, GREEN depois).
- `npm test` (todos), `npm run lint` (0 erros), `npm run build` (✓).
- `npm run build` e checar que os seis `.mid` foram copiados para `dist/scores/`.
- No navegador, em `http://localhost:5173/` e `http://192.168.15.18:5173/`
  (ambos 200): adicionar cada uma das seis peças ao repertório, abrir, clicar
  em "Ver partitura tocável", conferir armadura (2 bemóis em Cotovia/Canção
  Francesa, 1 bemol em Träumerei, 2 sustenidos em Gymnopédie, 1 em Marcha,
  nenhuma em BWV 846), conferir que as duas mãos soam nos dois pentagramas,
  tocar e ouvir som nas quatro vistas.
- Conferir no app que o crédito/licença aparece nas seis peças, inclusive as
  duas CC BY-SA.
- `docs/ROTEIRO-TESTE.md` só ganha checkboxes depois de confirmação do João.
- Sem commit, push ou PR sem consentimento explícito.
