# Resultado do spike do pentagrama — VexFlow 5 × HTML/CSS próprio

**Data:** 14/11/2026
**Task:** 13 (spike) do Lote 1 — motor de partitura tocável
**Spec de origem:** `docs/superpowers/specs/2026-11-10-motor-de-partitura-tocavel-design.md` (§12, item 10)
**Spike (descartável, fora do git):** `spike/vexflow-spike/`

---

## 1. Resposta curta

**Caminho A — VexFlow 5.**

Os seis itens do spike renderizaram, e a caixa de cada nota é extraível da
API pública (`note.getBoundingBox()`, `note.getAbsoluteX()`, `note.getYs()`).
Pelos critérios fixados na §12 item 10 do spec, o caminho A está decidido.

O VexFlow **não** entrou no `package.json` do app: a Task 14 é quem instala
`vexflow@^5.0.0` e escreve o `ScoreView`.

Três ressalvas que a Task 14 precisa levar em conta (detalhes na §6 e §7):

1. a fonte Bravura entra de forma **assíncrona** — desenhar antes de
   `document.fonts.ready` mostra o pentagrama com a fonte de fallback;
2. a `clef` decide a posição da nota e **só pode ser dada na criação** da nota
   (`new StaveNote({ ..., clef: "bass" })`) — não há `setClef()`;
3. o VexFlow 5 **tirou o `Formatter.draw()`** que existia no 4.x — o desenho é
   `formatter.format(...)` e depois `voice.draw(ctx, stave)`.

E um ponto para o dono decidir: **o peso do bundle**. Com a Bravura embutida,
o `dist` do app cresce **+719 kB brutos** (de 852 kB para 1,57 MB), o que
estoura o "+400 kB" previsto no plano da Task 14 se ele for lido como tamanho
bruto. Com gzip o crescimento é de **+388 kB**, que cabe no orçamento. A §5 traz
os números e as mitigações.

---

## 2. O que foi construído no spike

`spike/vexflow-spike/` (nada disso entra no repositório — `spike/` foi
adicionado ao `.gitignore`):

| Arquivo | O que faz |
|---|---|
| `index.html` | página do spike: o desenho + o quadro de log |
| `main.js` | o teste dos seis itens, com verificação automática lida do SVG gerado |
| `run.sh` | sobe um servidor estático, roda o Chrome headless, imprime o log e salva a captura |
| `size/` | três builds de bundle (`vexflow`, `vexflow/bravura`, `vexflow/core`) para medir o peso |
| `react/` | o mesmo desenho dentro do React 19 com `StrictMode` |

O VexFlow foi instalado **fora** do app:

```bash
npm install --prefix spike/vexflow-spike vexflow@5.0.0
```

A página importa o build ESM por caminho relativo dentro do `node_modules`
local (`./node_modules/vexflow/build/esm/entry/vexflow-bravura.js`) — **sem
CDN, sem rede**. A fonte Bravura vem embutida no próprio pacote, como um
`data:` URL base64 (ver §4).

Verificação feita com Google Chrome headless (`--headless=new --dump-dom
--screenshot`), sem navegador de verdade e sem rede externa (ver §4).

---

## 3. Os seis itens, um a um

| # | Item | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Grand staff (sol em cima, fá embaixo) com chave de agrupamento | **OK** | 4 grupos `vf-stave` no SVG (2 sistemas × 2 pentagramas) + o `path` da chave desenhado entre os pentagramas |
| 2 | Armadura de Ré maior (2 sustenidos) | **OK** | 4 grupos `vf-keysignature` (2 por pentagrama), cada um com 2 glifos de sustenido |
| 3 | Cifras de acorde acima do pentagrama | **OK** | 2 grupos `vf-chordsymbol` com o texto `C` + `maj7` e `A` + `m7`, desenhados **acima** do pentagrama |
| 4 | 3/4 e 4/4 no mesmo desenho | **OK** | 4 grupos `vf-timesignature` — os dois compassos de tempo no **mesmo** SVG, em sistemas diferentes |
| 5a | Nota com haste para baixo | **OK** | `note.setStemDirection(Stem.DOWN)` — a nota `c/2` do pentagrama de baixo aparece com a haste para baixo (e o VexFlow teria escolhido para cima) |
| 5b | Ligadura atravessando a barra | **OK** | grupo `vf-stavetie` ligando a nota do compasso 1 à nota do compasso 2, **por cima** da barra desenhada no meio do sistema |
| 6 | Caixa de cada nota, extraível da API | **OK** | `note.getBoundingBox()` devolve `{x, y, w, h}` finito para as 18 notas; `getAbsoluteX()` e `getYs()` também |

Resumo automático do spike:

```
=== VERIFICAÇÃO DOS 6 ITENS ===
OK    — 1. grand staff (2 pentagramas + chave de agrupamento)
OK    — 2. armadura de Ré maior (2 sustendidos)
OK    — 3. cifres de acorde (Cmaj7, Am7)
OK    — 4. 3/4 e 4/4 no mesmo desenho
OK    — 5a. nota com haste para baixo
OK    — 5b. ligadura atravessando a barra
OK    — 6. caixa de cada nota extraível da API

RESULTADO: todos os seis itens renderizaram.
```

### Amostra das caixas (saída real do spike)

```
nota                         bbX     bbY    bbW    bbH    absX             headY                ys  stem
c/5+e/5+g/5+b/5            178.5    -1.5   59.8   91.5   178.5        28.5..55.0  [55.0, 45.0, 35.0, 25.0]  down
f/4                         367.7    40.0   28.9   35.0   367.7        48.5..75.0            [75.0]  up
f/4                         525.4    40.0   59.8   35.0   525.4        48.5..75.0            [75.0]  up
a/4+c/5+e/5+g/5            714.5     8.5   48.4   91.5   714.5        38.5..65.0  [65.0, 55.0, 45.0, 35.0]  down
c/3                         178.5   120.0   28.9   35.0   178.5      128.5..155.0           [155.0]  up
c/2                         620.0   163.5   28.9   61.5   620.0      163.5..190.0           [190.0]  down
c/6                         178.5   223.5   59.8   66.5   178.5      223.5..250.0           [250.0]  down
c/2                         178.5   380.0   28.9   40.0   178.5      393.5..420.0           [420.0]  up
```

Leitura da tabela:

- **`absX`** é o que alinha a nota com as **notas caindo**: é o x absoluto da
  nota dentro do SVG do pentagrama. Como o `Formatter` justifica as vozes
  dentro da largura do pentagrama, o `absX` de uma nota é uma função direta do
  passo dela — dá para converter `absX → passo` e casar com
  `patternToFalling()`.
- **`ys`** é a altura (y) de cada cabeça de nota no pentagrama, já com a
  clave e a linha de ledger certainas.
- **`bbY` pode ser negativo** — a caixa da nota inclui os **modificadores**
  (a cifra `Cmaj7` fica acima do pentagrama). Para alinhar só a cabeça de
  nota, use `note.noteHeads[0].getBoundingBox()` ou
  `note.getNoteHeadBounds()` (`yTop`/`yBottom`), como a coluna `headY` da
  tabela.
- As coordenadas são do **SVG**, não da página. Para casar com a posição na
  tela, some o `getBoundingClientRect()` do container.

---

## 4. Offline

**Sim, o VexFlow 5 funciona 100% offline.**

Teste feito com o Chrome headless e **todo host externo bloqueado**:

```
--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"
```

O spike renderizou igual (mesma captura, mesmo log, todos os seis itens OK).

Por quê:

- o pacote `vexflow` traz a fonte Bravura **embutida** no build ESM, como
  `data:font/woff2;base64,…` (329,6 kB de base64 = 247,2 kB de woff2);
- o `Font.load()` recebe essa URL de dados e usa a **FontFace API** — nada é
  buscado na rede;
- a constante `Font.HOST_URL = "https://cdn.jsdelivr.net/npm/@vexflow-fonts/"`
  existe no código, **mas só é usada quando o chamador não passa URL**. Os
  entry points (`vexflow`, `vexflow/bravura`) sempre passam a URL embutida —
  o CDN nunca é tocado.

Uma ressalva importante: **a fonte carrega de forma assíncrona**. Medido no
spike:

```
Estado das fontes logo após o desenho: status=loading, Bravura disponível=false
Depois de document.fonts.ready:        status=loaded,  Bravura disponível=true
```

Ou seja: se o `ScoreView` desenhar no primeiro `useEffect`, o pentagrama
aparece com **glifos de fallback** (clave, armadura, compasso de tempo e as
próprias cabeças de nota viram quadradinhos) e se corrige sozinho quando a
fonte termina de carregar. O SVG é `<text>`, então o navegador redesenha
sozinho — mas o **primeiro quadro** fica feio. A Task 14 deve desenhar só
depois de `await document.fonts.ready` (ou reagir a `document.fonts.onloadingdone`).

---

## 5. Tamanho do bundle

Medido com `vite build` (a mesma versão do app), minificado, uma entrada por
variante, no formato de app (não de biblioteca). Os tamanhos *gzip* foram
medidos com `gzip -9` sobre o arquivo gerado (o número que o próprio Vite
imprime no build é um pouco maior: 242,11 kB para o bundle atual do app).

| Entrada | O que entra | Bruto | gzip |
|---|---|---:|---:|
| `vexflow/bravura` | código + Bravura + Academico (+ bold) | **719.256 B** | **387.547 B** |
| `vexflow` | código + as 6 fontes | 1.119.497 B | 690.586 B |
| `vexflow/core` | código, **sem nenhuma fonte** | 327.706 B | 90.000 B |

E o app hoje:

| | Bruto | gzip |
|---|---:|---:|
| `dist/assets/index-*.js` (hoje) | 852.219 B | 238.746 B |
| `dist/assets/index-*.css` (hoje) | 52.950 B | 9.035 B |

### O que isso significa

| Cenário | JS bruto | JS gzip |
|---|---:|---:|
| App hoje | 852 kB | 239 kB |
| App + `vexflow/bravura` | 1.571 kB (**+719 kB**) | 626 kB (**+388 kB**) |
| App + `vexflow/core` + Bravura como arquivo local | 1.180 kB + 247 kB de fonte | ~329 kB + a fonte servida à parte |

O plano da Task 14 diz: *"o bundle não passa de +400 kB em cima do atual (o
VexFlow com Bravura é o grosso do peso — se passar, avisar o dono)"*.

- Lido como **tamanho bruto** (o que ocupa o disco do aparelho): **passa**,
  em +719 kB. Precisa de aviso ao dono.
- Lido como **tamanho transferido** (gzip, o que a rede entrega): **passa**,
  em +388 kB, por pouco.

O app é offline-first e roda como PWA: o peso bruto pesa mais no **espaço em
disco** do que na rede. É esse número que o dono precisa ver.

### Como reduzir (se o dono achar demais)

1. **`vexflow/core` + a fonte como arquivo local.** `vexflow/core` não tem
   nenhuma fonte (328 kB / 90 kB gzip). A Bravura pode ser servida do próprio
   app: 241 kB de `.woff2` em `public/` + `Font.load("Bravura", "/fonts/bravura.woff2")`.
   Some do JS e vira um asset à parte, cacheado pelo service worker, e continua
   offline (mesma origem). **É a mitigação que eu recomendo.**
2. **Não usar a entrada `vexflow` completa.** `vexflow/bravura` já evita 400 kB
   de fontes que o app nunca vai usar (Petaluma, Gonville, Academico…).
3. **O pacote não declara `"sideEffects": false`**, então o bundler não consegue
   eliminar código morto: `TabStave`, `EasyScore`, `Factory` e o parser entram
   no bundle mesmo sem serem usados. Só um *deep import* (o `exports` do
   pacote bloqueia isso) ou um fork resolveria. Não é recomendado mexer nisso
   agora.

Licença: **MIT** (confirme no `package.json` do pacote: `"license": "MIT"`).
Nenhuma dependência de runtime. Quando a Task 14 instalar, precisa entrar uma
linha nova em `docs/LICENCAS.md` (regra da §11 do spec).

---

## 6. Notas fora do pentagrama (linhas de ledger)

**Funciona, e é automático.** O VexFlow desenha a linha de ledger sozinho
(`StaveNote.drawLedgerLines()`), acima e abaixo do pentagrama, e a altura
(`ys`) sai certa:

| Nota | Pentagrama | Onde cai | Linhas de ledger |
|---|---|---|---|
| `c/6` | sol | 2 acima | 2 |
| `b/5` | sol | 1 acima | 1 |
| `g/2` | fá | 1 abaixo | 1 |
| `c/2` | fá | 2 abaixo | 2 |

A altura da ledger também aparece em `note.getNoteHeadBounds()`, que devolve
`highestLine`/`lowestLine` (a linha traditional, de baixo para cima) e
`highestDisplacedLine`/`lowestDisplacedLine` para as cabeças deslocadas de
acordes. No spike, `c/6` no pentagrama de sol deu `linhas 7..1` — ou seja,
**duas posições acima da linha 5** — e `c/2` no pentagrama de fá deu
`linhas 5..-1`.

Ponto de atenção: **a `clef` decide a linha, e ela só pode ser dada na
criação da nota.** `new StaveNote({ keys, duration, clef: "bass" })`. Não
existe `setClef()` no VexFlow 5, e `setStave()` **não** recalcula a posição da
nota — ele só reposiciona a cabeça já calculada. No primeiro borrador do spike,
as notas da mão esquerda foram criadas sem `clef` e acabaram **no pentagrama
de sol**, com a `ys` errada (255 px em vez de 195 px). A Task 14 tem de passar
`clef: "bass"` para tudo que for da mão esquerda.

---

## 7. Vozes (mão esquerda e mão direita)

**Funciona, e é o caminho natural.** O VexFlow tem `Voice` para cada sequência
de notas e `Formatter` para alinhar várias vozes.

### Duas vozes em pentagramas diferentes (o caso do app)

O `Pattern` do app tem `voices: [{ hand: "left" }, { hand: "right" }]`, e o
`patternToStaff()` devolve `staves: [{ hand: "left" }, { hand: "right" }]`.
O desenho é: **mão esquerda no pentagrama de baixo (clave de fá), mão direita
no pentagrama de cima (clave de sol)** — exatamente o que o grand staff do
spike faz.

Para as duas mãos ficarem **alinhadas na horizontal** (a mesma linha do tempo
atravessa os dois pentagramas), use **um só `Formatter` para as duas vozes** e
depois desenhe cada voz no seu pentagrama:

```js
const formatter = new Formatter();
formatter.joinVoices([rhVoice, lhVoice]);
formatter.format([rhVoice, lhVoice], justifyWidth, { context: ctx, stave: topStave });

rhVoice.setContext(ctx).setStave(topStave).draw();    // pentagrama de sol
lhVoice.setContext(ctx).setStave(bottomStave).draw(); // pentagrama de fá
```

Assim o `x` das notas das duas mãos é o mesmo (o `Formatter` calcula o x de
uma vez para as duas vozes), enquanto o `y` de cada uma sai do pentagrama em
que ela foi desenhada. Se usar um `Formatter` por pentagrama, as mãos saem
desalinhadas.

### Duas vozes no mesmo pentagrama

Também funciona: o spike desenhou duas vozes de mão direita no mesmo
pentagrama de sol (`rhAVoice` com 3 semínimas e `rhBVoice` com uma mínima +
uma semínima) e o VexFlow deslocou as cabeças de nota para que não se
sobreponham (`StaveNote.format()` faz o cálculo de `displaced`). O
deslocamento aumenta a caixa da nota — o `bbW` passa de ~29 px para ~60 px
quando há duas vozes no mesmo pentagrama. Isso é o preço de usar duas vozes
no mesmo pentagrama, e no app provavelmente não vai ser necessário: a mão
direita fica toda no pentagrama de cima.

### A barra no meio do sistema

O VexFlow não tem "compasso" como conceito — ele formata uma sequência de
notas e pronto. Para desenhar a barra que fica no meio do sistema, o truque
do spike foi **formatar primeiro e usar a posição da nota** para saber onde a
barra deve estar:

```js
const barX = firstNoteOfSecondMeasure.getAbsoluteX() - 12;
new Barline(Barline.type.SINGLE).drawVerticalBar(stave, barX, false);
```

O `drawVerticalBar(stave, x)` precisa da `stave` com contexto (`stave.setContext(ctx)`).

---

## 8. O que atrapalha dentro do React 19

O app é React 19 com `StrictMode`. O spike montou o mesmo desenho dentro do
React 19 com `StrictMode` e passou (`spike/vexflow-spike/react/`):

```
[escala-c] desenhado; svgs no container = 1.
[escala-c] primeira nota: x=87.6 y=50.0 absX=87.6
SVGs no container depois do StrictMode: 1 (OK — não duplicou).
```

O que o `ScoreView` precisa fazer, e as armadilhas:

1. **Limpar o container antes de desenhar.** O VexFlow escreve direto no DOM
   (cria `<svg>` dentro da `div`). Se o efeito roda duas vezes sem limpar, os
   SVG se empilham. O `StrictMode` do React 19 monta, desmonta e remonta o
   efeito — por isso `element.innerHTML = ""` no começo do efeito (e no
   cleanup) não é opcional.
2. **Desenhar depois que a fonte carregou** (§4). O jeito testado:
   `document.fonts.ready.then(() => setFontReady(true))` e só desenhar quando
   `fontReady` for verdadeiro.
3. **O VexFlow mede texto**, então precisa de um DOM real. O app é SPA (Vite,
   sem SSR), então não há problema de renderização no servidor. Se um dia
   houver SSR, o `ScoreView` tem de ser `null` no servidor.
4. **O `Renderer` mede a largura do container.** Em React, a largura do
   container depende do layout: se o `ScoreView` for desenhado antes do
   layout final (fonte do sistema carregada, barra de rolagem, etc.), o
   pentagrama sai com a largura errada. Use `useLayoutEffect` (ou
   `ResizeObserver`) para desenhar depois do layout.
5. **A API mudou da v4 para a v5.** Quem conhece o VexFlow 4 vai tropeçar:
   - `Formatter.draw(ctx, stave)` **não existe** no 5.x. O caminho é
     `formatter.format(...)` e depois `voice.draw(ctx, stave)`.
   - `VexFlow.setFonts()` virou `VexFlow.setFonts('Bravura', 'Academico')` no
     entry point e `Font.load()` no core.
   - `StaveNote` recebe a `clef` no construtor, e não tem `setClef()`.
   - `StaveNote` **nasce com a haste para cima** (`Stem.UP`). Para o VexFlow
     escolher, passe `autoStem: true` no construtor — ou force com
     `setStemDirection(Stem.DOWN)`.
   - `Stave.addClef()/addKeySignature()/addTimeSignature()` continuam iguais,
     mas a `stave` precisa de `setContext(ctx)` e de `draw()` antes de
     qualquer coisa.
6. **Nenhuma dependência de React.** O VexFlow é agnóstico: o `ScoreView` é
   um `useEffect` que fala com a `div` por `ref`. Sem wrapper, sem
   `useImperativeHandle`, sem re-render por nota.

### Como acender a nota que está soando (`highlight`)

Testado: `note.setStyle({ fillStyle: "#dc2626", strokeStyle: "#dc2626" })`
**antes do desenho** colore a nota inteira (cabeça + haste). Se o estilo for
aplicado depois do desenho, não acontece nada — o estilo é lido no momento do
`draw()`.

---

## 9. A API que o `ScoreView` vai chamar

Esta é a assinatura que o `ScoreView` vai ter — **a mesma nos dois caminhos**,
para que o resto do app não mude (se amanhã o dono quiser trocar o VexFlow por
HTML/CSS próprio, só este arquivo muda):

```jsx
/**
 * O pentagrama do padrão.
 *
 * @param {object} props
 * @param {Pattern} props.pattern    o padrão (modelo do app)
 * @param {object} props.staff       saída de patternToStaff(pattern)
 * @param {number[]} [props.highlight]  alturas MIDI a acender
 */
export function ScoreView({ pattern, staff, highlight = [] }) { /* ... */ }
```

E a sequência exata de chamadas do VexFlow 5 que a Task 14 vai escrever:

```js
import {
  Barline, ChordSymbol, ChordSymbolVerticalJustify, Formatter,
  Renderer, Stave, StaveConnector, StaveNote, StaveTie, Stem, Voice,
} from "vexflow/bravura";

// 1. Renderer no container (SVG).
const renderer = new Renderer(container, Renderer.Backends.SVG);
renderer.resize(width, height);
const ctx = renderer.getContext();

// 2. Um pentagrama por mão: sol em cima, fá embaixo.
const top = new Stave(x, y, width);
const bottom = new Stave(x, y + 90, width);
top.setContext(ctx);
bottom.setContext(ctx);
top.addClef("treble").addKeySignature("D").addTimeSignature("4/4");
bottom.addClef("bass").addKeySignature("D").addTimeSignature("4/4");
top.draw();
bottom.draw();

// 3. A chave de agrupamento.
new StaveConnector(top, bottom).setType(StaveConnector.type.BRACE).setContext(ctx).draw();

// 4. Uma nota por altura. A CLAVE ENTRA NA CRIAÇÃO.
const note = new StaveNote({
  keys: ["c/5"],        // array = acorde
  duration: "q",       // "w" | "h" | "q" | "8" | "16" | "qr" (pausa)
  clef: "treble",      // "treble" | "bass"  (obrigatório na mão esquerda)
  autoStem: true,      // deixa o VexFlow escolher a haste
});
note.setStemDirection(Stem.DOWN);   // quando o app quiser forçar

// 5. Cifra de acorde (acima do pentagrama).
const chord = new ChordSymbol().addText("C");
chord.addGlyphOrText("maj7");
chord.setVertical(ChordSymbolVerticalJustify.TOP);
note.addModifier(chord, 0);

// 6. Uma voz por mão; as duas no MESMO Formatter para alinharem na horizontal.
const voice = new Voice({ numBeats: 8, beatValue: 4 }).setStrict(false);
voice.addTickables([nota1, nota2, ...]);

const formatter = new Formatter();
formatter.joinVoices([rhVoice, lhVoice]);
formatter.format([rhVoice, lhVoice], justifyWidth, { context: ctx, stave: top });

// 7. Desenhar (no VexFlow 5 o Formatter não desenha).
rhVoice.setContext(ctx).setStave(top).draw();
lhVoice.setContext(ctx).setStave(bottom).draw();

// 8. Ligadura atravessando a barra.
const tie = new StaveTie({
  firstNote: notaDoCompasso1,
  lastNote: notaDoCompasso2,
  firstIndexes: [0],
  lastIndexes: [0],
});
tie.setContext(ctx).draw();

// 9. A barra do meio do sistema (depois de formatar, para saber o x).
new Barline(Barline.type.SINGLE).drawVerticalBar(top, barX, false);

// 10. Onde cada nota está — é isto que alinha as notas caindo.
note.getAbsoluteX();                    // x absoluto no SVG
note.getBoundingBox();                  // { x, y, w, h } (inclui modificadores!)
note.noteHeads[0].getBoundingBox();     // só a cabeça de nota
note.getNoteHeadBounds();               // { yTop, yBottom, highestLine, lowestLine, ... }
note.getYs();                           // y de cada cabeça
note.getStemDirection();                // Stem.UP | Stem.DOWN

// 11. Acender a nota que está soando (antes do desenho).
note.setStyle({ fillStyle: "#dc2626", strokeStyle: "#dc2626" });
```

### Como `staff` (saída do `patternToStaff`) vira VexFlow

| `staff` do app | VexFlow |
|---|---|
| `staff.timeSignature` (`"3/4"`, `"4/4"`) | `stave.addTimeSignature("3/4")` |
| `staff.key.tonic` + `staff.key.mode` | `stave.addKeySignature("D")` — o `keys.js` do app precisa devolver a armadura em ASCII (`"D"`, `"Bb"`, `"F#"`), não em português |
| `staff.staves[0].hand === "left"` | pentagrama de baixo, `clef: "bass"` |
| `staff.staves[1].hand === "right"` | pentagrama de cima, `clef: "treble"` |
| `staff.staves[].notes[].step` / `.dur` / `.midi` / `.tie` | `StaveNote` + `Voice` (o `step` define o **ticks** da voz; `dur` vira a duração) |
| `staff.chords[].symbol` | `ChordSymbol` numa nota do mesmo compasso |

Ponto de atenção: `patternToStaff()` hoje devolve as notas **sem a
conversão de `dur` (passos) para a duração do VexFlow**. O VexFlow trabalha
com durações (`"q"`, `"8"`) e ticks; o app trabalha com passos. A Task 14 vai
precisar dessa conversão (ou a `patternToStaff` precisa passar a devolver
`duration` e `ticks` junto — mudança no `patternViews.js`, que é da Task 14 e
não deste spike).

---

## 10. O que ainda NÃO está resolvido (vai para a Task 14)

1. **A conversão `dur` (passos) → duração do VexFlow.** O
   `patternToStaff()` devolve `{ step, dur, midi, tie }`; o VexFlow quer
   `{ duration, ticks }`. Precisa de uma tabela.
2. **A armadura em ASCII.** `staff.key` devolve `{ tonic: "D", mode: "major" }`
   (o app já usa ASCII no `Pattern`), mas o `addKeySignature()` do VexFlow
   quer o **nome da tonalidade** (`"D"`, `"Bb"`, `"F#"`). O `keys.js` já
   resolve português ↔ ASCII; falta o passo "modo → armadura" (D maior = 2
   sustendidos).
3. **A ligadura.** `patternToStaff()` devolve `tie: "start" | "stop"` por
   nota. O VexFlow quer **um** `StaveTie` ligando a nota de `start` com a de
   `stop` — a Task 14 tem de agrupar as notas por compasso para montar esses
   pares.
4. **A "Swing".** O spec manda mostrar a marcação "Swing" acima do primeiro
   compasso. Testado com `Annotation` (`setVerticalJustification(TOP)`), que
   funcionou.
5. **A largura e a quebra de linha.** O pentagrama tem uma largura fixa por
   padrão (`justifyWidth`); um padrão com 16 compassos não cabe. O
   `Formatter` não quebra linha sozinho: ou a Task 14 desenha um sistema por
   linha (e o app escolhe quantos cabem na tela), ou o pentagrama fica
   rolável.
6. **A cor de acender a nota** está testada, mas o efeito visual final (nota
   acesa em vez de só trocada de cor) é decisão de design.

---

## 11. Decisão

### Caminho A — VexFlow 5 ✅

**Por quê (contra os critérios da §12 item 10 do spec):**

- (a) grand staff de dois pentagramas com LH/RH — **renderizou**;
- (b) armadura — **renderizou**;
- (c) cifres — **renderizaram**;
- (d) 3/4 e 4/4 no mesmo desenho — **renderizaram**;
- (e) a caixa de cada nota é extraível da API — **`note.getBoundingBox()`,
  `getAbsoluteX()`, `getYs()` e `getNoteHeadBounds()` respondem**, com
  coordenadas consistentes entre os quatro pentagramas do teste.

Os seis critérios fechados do spec estão cumpridos, e nenhum item do caminho B
— desenhar a notação à mão — traria alguma coisa que o VexFlow não entregue:
o que o caminho B faz bem é ser leve e previsível, e o custo é reescrever
cifras, armadura, ligadura, ledger e vozes do zero, em HTML/CSS, sem
biblioteca de apoio.

### O que o dono precisa decidir junto

**O peso do bundle.** Com `vexflow/bravura`, o `dist` do app cresce
**+719 kB brutos / +388 kB gzip**. O plano da Task 14 previa "+400 kB"; lido
como tamanho bruto, isso estourou. As saídas:

- **(a)** aceitar +719 kB brutos (o app é offline-first; pesa no espaço em
  disco, não na rede);
- **(b)** usar `vexflow/core` + a Bravura como arquivo local em `public/`
  (+328 kB no JS + 241 kB de fonte servida à parte) — **é a recomendação
  deste spike**, e continua 100% offline;
- **(c)** adiar o pentagrama e ir para o caminho B.

### Recomendação

**Caminho A, com a opção (b) se o dono achar o peso demais.** Instalar
`vexflow@^5.0.0` na Task 14, escrever o `ScoreView` com a API da §9 e
tratar os quatro pontos da §10 antes de dar o pentagrama por pronto.

### Se um dia for preciso voltar atrás

O caminho B continua aberto e barato: a assinatura do `ScoreView` (§9) é a
mesma nos dois caminhos, e a §9 do plano da Task 14 já descreve como o
`ScoreView` seria escrito com `div`s (`repeating-linear-gradient` para as
linhas, cabeça de nota como `div` rotacionada, haste como `div` fina). O
custo de voltar atrás é, hoje, **um arquivo** (`src/components/ScoreView.jsx`)
e o `package.json`.

---

## 12. Como reproduzir

```bash
# 1. Instalar o VexFlow fora do app
npm install --prefix spike/vexflow-spike vexflow@5.0.0

# 2. Rodar o spike (servidor estático + Chrome headless + log + captura)
spike/vexflow-spike/run.sh

# 3. Medir o bundle
cd spike/vexflow-spike/size
SPIKE_ENTRY=entry-bravura.js SPIKE_OUT=dist-bravura vite build --config vite.config.js

# 4. Testar dentro do React 19
cd spike/vexflow-spike/react
vite build --config vite.config.js
```

O `spike/` é descartável e está no `.gitignore` — nada dele entra no
repositório.
