# Notas caindo inspirada no Orfeo — desenho (mini-spec)

**Data:** 16/11/2026
**Status:** aprovado pelo dono (16/11/2026; revisão 16/11/2026: linha de
ataque encostada no rodapé)
**Escopo:** enriquecer a vista de notas caindo do 12 Notas com o que há
de melhor no motor do Orfeo (apps/GPLv3 por SquareBow), reescrito por
nós — **nada de código do Orfeo entra no repositório**.

Referência:
[`PianoRoll.tsx`](/Users/joaobarison/Documents/Projeto%20Padrão/Orfeo/src/components/PianoRoll/PianoRoll.tsx)
e [`keyLayout.ts`](/Users/joaobarison/Documents/Projeto%20Padrão/Orfeo/src/utils/keyLayout.ts)
(lido em 16/11/2026). O Orfeo é GPLv3; este spec aproveita **ideias**
(constantes e fórmulas de geometria/tempo) reimplementadas no vocabulário
do 12 Notas.

---

## 1. Intenção

A vista de notas caindo do app já funciona (barras alinhadas à tecla,
pré-roll silencioso, BPM e play/stop). O Orfeo mostra o que falta para
chegar perto de uma "Synthesia" madura: mais janela de leitura, linha de
ataque na proporção certa, barra com dicas visuais de mão e teclas que
acendem quando a nota soa — sem adicionar tecnologia pesada (PixiJS) e
sem copiar uma linha do Orfeo.

## 2. Objetivos / Não objetivos

Incluído nesta adaptação (tudo no `FallingNotes` + `PartituraScreen`):

1. **Linha de ataque encostada no rodapé** — `PLAYHEAD_RATIO = 1`,
   régua âmbar em `bottom: 0`, colada à fileira de teclas (revisão do
   dono em 16/11/2026, descartando a razão 0,8 inicial).
2. **Janela maior e com zoom** — a leitura passa de 1 compasso para
   **N segundos** (padrão proposto: **4 s**), com um controle –/+ com
   estados {2, 4, 6} segundos ("Zoom" na tela, sem persistir).
3. **Faixa de mão na barra** — faixa branca de 2px na barra indicando a
   mão: esquerda à esquerda, direita à direita (alpha ~0,55). Cores por
   mão inalteradas (azul/âmbar).
4. **Tecla acende quando a nota soa** — em `play` e em `wait` depois que
   o checkpoint fecha, a tecla acende equivalente à duração da nota —
   **sem nenhum temporizador**: a tela já lê `elapsedMs` a cada frame;
   a "soando agora" é derivada (pure) dos eventos do padrão.
5. **Linhas de compasso** — linhas horizontais finas (1px) nas fronteiras
   de compasso atrás das barras (posição = `(inícioDoCompasso −
   elapsedMs) × pxPorMs` + offset do pré-roll).
6. **Alturas de barra de verdade** — barra tem altura proporcional à
   duração, com altura mínima (14px hoje, manter) e **canto arredondado
   2px**.

Não incluído:

- Loop region/scrub, velocidade/hit effects (bloom, partículas), grade de
  edição de notas, transposição, metrônomo do arquivo, teclas 88/61/73,
  velocímetro, bar-number pills, atalhos de teclado, PixiJS.
- Qualquer linha do Orfeo copiada. A grade de compassos usa o que o
  `Pattern` já sabe (`bars`, `timeSignature`, `stepsPerBar`).
- Mudança no motor de som, no `patternPlayer`, no modelo `Pattern`, na
  migração de estado (`APP_VERSION` intocado).

## 3. Decisões (com minha chamada, para conferência)

- **Janela padrão de 4 s** — meio termo entre ler muito à frente e não
  esmagar as barras; o zoom resolve quem quiser mais/menos.
- **Sem salvar o zoom no estado** — preferência da sessão apenas.
- **Ataque encostado no rodapé** — a 0,8 inicial o dono achou estranho
  (régua "acima" das teclas); encostada no teclado, como num piano onde
  a barra cai sobre a tecla.
- **Faixa branca 2px** — refência mínima de mão (código de cores já
  existe; contraste para daltônicos).
- **`soando` derivado** — não dirá o intervalo exato de som da tecla
  (piano decai natural), mas acende a tecla durante `durMs`; parede de
  branco de segurar tecla preservada via união com `pressed` manual.
- **Linhas de compasso horizontais, sem texto** — `1px`, cor
  `slate-800` (sem alfa ficam discretas), atrás das notas.

## 4. Como entra no app (dados → vista)

- `src/lib/keyboardGeometry.js` — intocado.
- `src/components/FallingNotes.jsx`:
  - `PLAYHEAD_RATIO = 1`; `janelaMs` vira `janelaSegundos(state)`
    escolhendo 2/4/6 s (padrão 4); `pxPorMs = (height * PLAYHEAD_RATIO)
    / (janelaSegundos * 1000)`.
  - bar border-radius 2px (`rounded-sm` já é 2px — manter até 4px? não;
    manter `rounded-sm`).
  - faixa de mão: `<span>` absoluto 2px, `left/right-0`, alphas via
    `bg-white/55`.
  - linhas de compasso: para cada compasso `b` em `1..pattern.bars`:
    posição `bottom = (inicio(b) − elapsedMs) * pxPorMs + pré-roll`;
    renderiza linha `absolute inset-x-0 h-px bg-slate-800` (atrás das
    barras — `z-0`; barras `z-[1]`).
  - simbolo da pré-roll: `inicio(b)` = `stepTimeSeconds(pattern,
    b * stepsPerBar(pattern), bpm)` em ms.
- `src/screens/PartituraScreen.jsx`:
  - `notasCaindo` já reage a bpm; o estado `zoomIndex` (0,1,2 → 2/4/6 s)
    via botões "−/+" do seletor BPM jogado ao lado; passados ao
    `FallingNotes` (`windowSeconds`).
  - `soandoAgora = useMemo(...)` ou inline: midis dos eventos com
    `startSec <= elapsedSec < startSec + durSec`; `pressedExibidos =
    unique([...pressed, ...soandoAgora])` passado ao `PianoKeyboard`.
- Sem tela nova; controles redistribuem na linha existente.

## 5. Critérios de aceite (quando executar)

1. As notas nascem acima da linha de ataque (encostada no rodapé), não
   coladas nela, e chegam nela no tempo certo do som.
2. A janela padrão mostra ~4 s; os botões −/+ trocam para 2/6 s sem
   recriar o transporte nem reiniciar a peça.
3. A faixa branca aparece na lateral da mão correta de cada barra.
4. Em "Ouvir", as teclas acendem no valor exato em que as notas soam
   (union com o toque manual); em "Esperar" idem quando a nota é própria.
5. Linhas de compasso visíveis (atrás das barras) em 2/4 e 4/4 sem
   vazamento de posição.
6. `npm test`, `npm run lint`, `npm run build` passam; nenhuma árvore
   de estado tocada; `APP_VERSION` intocado; nenhuma dependência nova.

## 6. Riscos / mitigações

| Risco | Mitigação |
|---|---|
| Alinhamento vertical errado com o pré-roll | A fórmula permanece `distancia = (startMs − elapsedMs)*pxPorMs`, usando a `windowSeconds` nova apenas via pxPorMs |
| Zoom confunde o pxPorMs com o BPM | `zoomIndex` é estado da tela; `pxPorMs` deriva de `windowSeconds`, não do bpm |
| "soandoAgora" re-render demais | Leitura via `useMemo` sobre `elapsedMs` (prop muda só com a tela); sem loop |
| Faixa de mão ilegível em barras curtas | `minWidth: 14` persiste; faixa só se `largura ≥ 6px` |
| GPL vazar sem querer | Mini-spec e código registram: técnicas emprestadas; nenhum símbolo/valor copiado do Orfeo |

## 7. Decisões do dono (16/11/2026)

- Janela padrão: **4 s** (com o controle −/+ de 2/4/6, sem persistir).
- Incluir **linhas de compasso** (item 5).
- Incluir **tecla ascendendo com o transporte** (item 4).

## Resumo em uma linha

Ruler-lines + janela 4 s (2/6 opcional) + barra com dicas de mão + tecla
que acende sozinha: três peças pequenas em dois arquivos, nada de motor
novo, nada do Orfeo (GPLv3) copiado.
