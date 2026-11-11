# Conteúdo pianochord.org — integração às 12 trilhas: desenho

**Data:** 10/11/2026
**Status:** aguardando aprovação
**Escopo:** enriquecer as 12 trilhas do 12 Notas com o conteúdo do
[pianochord.org](https://www.pianochord.org) — referência, lições e exercícios.
**Relação:** complementa o design do **motor de partitura tocável**
(`docs/superpowers/specs/2026-11-10-motor-de-partitura-tocavel-design.md`) e o
`docs/PLANO-DESENVOLVIMENTO.md`. **Não** cria tela nova, **não** muda
`APP_VERSION`, **não** cria segundo currículo e **não** copia texto ou imagens.

---

## 1. Contexto e intenção

O app já planeja **12 trilhas** (Lote 3 do motor), derivadas do mapa do
Terra da Música: fundamentos, ritmo e leitura, acordes e cifras, escalas, campo
harmônico, progressões, rearmonização, acorde-escala, voicings, levadas,
improvisação e repertório.

O pianochord.org é uma fonte profunda e específica de **acordes e harmonia**:
taxonomia completa, fórmulas em semitons, inversões, voicings, progressões,
técnicas de acompanhamento e treino de ouvido.

**Intenção:** usar o pianochord para **preencher lacunas** das 12 trilhas,
adicionar **referência** (dicionário de acordes, biblioteca de progressões,
guia de símbolos) e **mais exercícios**. O objetivo é ampliar o 12 Notas, não
criar um curso paralelo.

**Decisões já tomadas com o aluno:**

- **Opção A:** integrar ao currículo existente.
- Conteúdo **reescrito em português**, com atribuição; nada copiado.
- O conteúdo alimenta o **Lote 3 (Aulas)** e os dados de referência do app.
- **Não** mexer em `APP_VERSION` (o motor reserva o 4 para `patternProgress`).
- **Reusar** o `PianoKeyboard` do motor; não criar `ChordKeyboard`.

---

## 2. Objetivos

- Mapear o conhecimento do pianochord para as 12 trilhas e apontar lacunas.
- Criar **dados de referência** apurados: dicionário de acordes, biblioteca de
  progressões e guia de símbolos.
- Acrescentar **exercícios** ao catálogo, cobrindo o que hoje não existe.
- Escrever **briefings de conteúdo** por trilha, prontos para o Lote 3.
- Reaproveitar o que já existe (`theory.js`, `exerciseCatalog.js`,
  `patternBuilders.js`).

### Não objetivos

- Nova tela (a tela de Aulas já está planejada no Lote 3).
- Mudar `APP_VERSION` ou o modelo de estado.
- Criar um segundo currículo ou segundo teclado.
- Copiar texto, diagramas ou imagens do site.
- Substituir o conteúdo vindo do Terra da Música.

### Anti-objetivos

- Conteúdo que só repete o que o Terra da Música já cobre.
- Dados de acorde escritos à mão, passíveis de erro de enarmonia.
- Exercício sem categoria, orientação e vínculo com o catálogo.

---

## 3. O que o pianochord tem que as 12 trilhas não têm

| Tema | O que o pianochord traz | Trilhas que ganham |
|---|---|---|
| Enarmonia e teclado | C# = Db, padrão de 12 notas, posição no meio do teclado | 1 |
| Dedilhado de tríades | 1-3-5 (direita) e 5-3-1 (esquerda); evitar polegar em tecla preta | 1, 3 |
| Taxonomia de acordes | Tríades, sétimas, extensões, suspensos, adicionados, alterados | 3, 8, 9 |
| Fórmulas em semitons | 4+3 (maior), 3+4 (menor), 4+3+3 (dominante) etc. | 3 |
| Símbolos de cifra | C, Cm, C7, Cmaj7, C°, Cø, C△, C/E, no3, OMIT, alt, +, - | 3 |
| Notas omitidas | O que tirar de 9/11/13 para caber na mão | 8, 9 |
| Roman numerals | I, ii, iii, IV, V, vi, vii° e funções tonais | 5, 6 |
| Progressões | I-V-vi-IV, I-iii-vi-IV-V-I, ii-V-I, I-vi-ii-V | 6 |
| Passing chords | Secundários, diminutos, linhas de baixo | 6, 7 |
| Blues | O blues de 12 compassos e a variante jazz | 6, 10 |
| Substituições | Estendidos, alterados e melódicas | 7 |
| Inversões | Tríades (2) e sétimas (3), voice leading | 9 |
| Voicings | Fechado/aberto, shell, rootless, duas mãos | 9 |
| Acordes quebrados | Arpejo, baixo de Alberti, valsa | 9, 10 |
| Técnicas | Rolled, split, stab, root+fifth, pedal tone, grace-note | 9 |
| Treino de ouvido | Qualidades (maior/menor/dim/aug), play by ear | 2, 11 |
| Exercícios | Arpejos, block chords, melodia, blues, drill | todas |

---

## 4. Mapa de integração por trilha

Para cada trilha: o que o Terra da Música já cobre, a lacuna que o pianochord
preenche e o que acrescentar de concreto.

### Trilha 1 — Fundamentos do Teclado

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Notas nas teclas, dedilhado, regiões, postura, coordenação | Enarmonia, padrão de 12 notas, posição das mãos, dedilhado de tríades | 2 lições de referência + 1 exercício |

**Conteúdo:**
- `l-enarmonia`: teclas brancas e pretas, C# = Db, quando usar cada grafia.
- `l-maos-no-teclado`: o padrão que se repete, tocar no meio, não olhar para o
  teclado.
- Exercício: **"Dedilhado de tríades"** (1-3-5 e 5-3-1).

### Trilha 2 — Ritmo e Leitura

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Figuras rítmicas, compasso, leitura rítmica, claves | Ponte entre leitura e cifra | 1 lição de ponte |

**Conteúdo:**
- `l-cifras-para-leitura`: como ler uma cifra ao lado da partitura; o que o
  diagrama mostra.

### Trilha 3 — Acordes e Cifras

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Tríades, tétrades, 5 tétrades, inversões, encadeamentos | Taxonomia completa, fórmulas, símbolos raros, notas omitidas | 4 lições + dicionário + guia de símbolos |

**Conteúdo:**
- `l-taxonomia`: tríade, tétrade, extensão, suspenso, adicionado, alterado.
- `l-formulas`: as fórmulas em semitons (4+3, 3+4, 4+3+3…).
- `l-simbolos`: o guia completo de símbolos de cifra.
- `l-omissao`: o que omitir em 9/11/13.
- Dados: `src/data/chords.js` e `src/data/chordSymbols.js`.

### Trilha 4 — Escalas e Dedilhado

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Escalas maiores, modais, dedilhado, Hanon | Polegar sob os dedos, relação escala-acorde | 1 lição + 1 exercício |

**Conteúdo:**
- `l-polegar`: o polegar passa por baixo após o 3º dedo; a escala de dó.
- Exercício: **"Escala de dó com polegar"**.

### Trilha 5 — Campo Harmônico e Funções

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Harmonia funcional 1 (mód. 3–4) | Roman numerals, funções, transposição, resolução | 2 lições + referência |

**Conteúdo:**
- `l-romanos`: I, ii, iii, IV, V, vi, vii° e as funções tonais.
- `l-transposicao`: mudar de tom mantendo as relações; cadência V→I.
- Referência: o campo harmônico e o ciclo das quintas já existem no app.

### Trilha 6 — Progressões e Clichês

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Harmonia funcional 1 (mód. 5–8, 13) | Progressões comuns, passing chords, blues, substituições | 4 lições + biblioteca |

**Conteúdo:**
- `l-prog-comuns`: I-V-vi-IV, I-iii-vi-IV-V-I.
- `l-prog-jazz`: ii-V-I e I-vi-ii-V.
- `l-passing`: passing chords e linhas de baixo.
- `l-blues`: o blues de 12 compassos.
- Dados: `src/data/progressions.js` (biblioteca de ~24 progressões).

### Trilha 7 — Rearmonização e Análise

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Harmonia funcional 1 (mód. 9, 11), harmonização | Substituições, empréstimo modal | 2 lições + tabelas |

**Conteúdo:**
- `l-substituicoes`: estendidos, alterados e melódicas.
- `l-emprestimo`: o acorde que vem do modo oposto (I→i).
- Dados: tabelas de substituição por família.

### Trilha 8 — Acorde-Escala e Tensão

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Harmonia funcional 1 (mód. 10, 12), funcional 2–4 | Tensões 9/11/13, relação 9=2, 11=4, 13=6 | 2 lições |

**Conteúdo:**
- `l-tensoes`: as tensões e suas relações com graus da escala.
- `l-alterados`: 7b5, 7#5, 7b9, 7#9.

### Trilha 9 — Acordes Coloridos e Voicings

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Harmonia quartal, voicings one hand, Barry Harris | Inversões, voice leading, shell/rootless, quebrados | 4 lições + exercícios |

**Conteúdo:**
- `l-inversoes`: tríades e sétimas, voice leading.
- `l-voicings`: fechado/aberto, shell, rootless, duas mãos.
- `l-quebrados`: arpejo, baixo de Alberti, valsa.
- `l-tecnicas`: rolled, split, stab, root+fifth, pedal tone, grace-note.
- Exercícios: **"Baixo de Alberti"**, **"Arpejo de sétima"**, **"Voice leading"**.

### Trilha 10 — Levada por Estilo

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Bossa, samba, chorinho, baião, blues, jazz | Quebrados como acompanhamento, técnicas | 1 lição |

**Conteúdo:**
- `l-quebrados-levada`: como usar arpejo/Alberti no acompanhamento.

### Trilha 11 — Improvisação e Composição

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Improvisação e composição melódica | Pentatônica, play by ear | 1 lição |

**Conteúdo:**
- `l-penta`: pentatônica sobre progressões; play by ear.

### Trilha 12 — Repertório

| Já existe (Terra) | Lacuna | Acrescentar |
|---|---|---|
| Repertório para piano, bossa, jazz | Músicas para tocar por ouvido, progressão de dificuldade | 1 lição + lista |

**Conteúdo:**
- `l-ouvir-tocar`: músicas ordenadas por complexidade (número de notas).

---

## 5. Dados de referência

### 5.1 Dicionário de acordes — `src/data/chords.js`

Fonte única da verdade para tipos e fórmulas. Alimenta o
`patternBuilders.chordTones` do motor (hoje uma tabela local) e a Teoria.

| Tipo | Símbolo | Semitons | Família |
|---|---|---|---|
| Maior | (vazio) | 0, 4, 7 | Tríade |
| Menor | m | 0, 3, 7 | Tríade |
| Diminuto | ° | 0, 3, 6 | Tríade |
| Aumentado | aug | 0, 4, 8 | Tríade |
| Dominante 7 | 7 | 0, 4, 7, 10 | Sétima |
| Maior 7 | maj7 | 0, 4, 7, 11 | Sétima |
| Menor 7 | m7 | 0, 3, 7, 10 | Sétima |
| Menor maior 7 | mM7 | 0, 3, 7, 11 | Sétima |
| Diminuto 7 | dim7 | 0, 3, 6, 9 | Sétima |
| Meio-dim 7 | m7b5 | 0, 3, 6, 10 | Sétima |
| Aumentado 7 | aug7 | 0, 4, 8, 10 | Sétima |
| Maior 6 | 6 | 0, 4, 7, 9 | Sexta |
| Menor 6 | m6 | 0, 3, 7, 9 | Sexta |
| Dominante 9 | 9 | 0, 4, 7, 10, 14 | Extensão |
| Maior 9 | maj9 | 0, 4, 7, 11, 14 | Extensão |
| Menor 9 | m9 | 0, 3, 7, 10, 14 | Extensão |
| Dominante 11 | 11 | 0, 4, 7, 10, 14, 17 | Extensão |
| Dominante 13 | 13 | 0, 4, 7, 10, 14, 17, 21 | Extensão |
| Maior 13 | maj13 | 0, 4, 7, 11, 14, 17, 21 | Extensão |
| Menor 13 | m13 | 0, 3, 7, 10, 14, 17, 21 | Extensão |
| Sus2 | sus2 | 0, 2, 7 | Suspenso |
| Sus4 | sus4 | 0, 5, 7 | Suspenso |
| Dominante 7 sus4 | 7sus4 | 0, 5, 7, 10 | Suspenso |
| Add2 | add2 | 0, 2, 4, 7 | Adicionado |
| Add9 | add9 | 0, 4, 7, 14 | Adicionado |
| Add11 | add11 | 0, 4, 7, 17 | Adicionado |
| Menor 11 | m11 | 0, 3, 7, 10, 14, 17 | Extensão |
| Maior 6/9 | 6/9 | 0, 4, 7, 9, 14 | Sexta |
| 7 b5 | 7b5 | 0, 4, 6, 10 | Alterado |
| 7 #5 | 7#5 | 0, 4, 8, 10 | Alterado |
| 7 b9 | 7b9 | 0, 4, 7, 10, 13 | Alterado |
| 7 #9 | 7#9 | 0, 4, 7, 10, 15 | Alterado |
| 7 #11 | 7#11 | 0, 4, 7, 10, 14, 18 | Alterado |
| 13 b9 | 13b9 | 0, 4, 7, 10, 13, 21 | Alterado |

**API** (alinhada com o vocabulário do `patternBuilders.chordTones` do motor):

- `typeId` = `"maj"`, `"min"`, `"dim"`, `"aug"`, `"dom7"`, `"maj7"`, `"min7"`,
  `"mM7"`, `"dim7"`, `"m7b5"`, `"aug7"`, `"maj6"`, `"min6"`, `"dom9"`,
  `"maj9"`, `"min9"`, `"dom11"`, `"dom13"`, `"maj13"`, `"min13"`, `"m11"`,
  `"sus2"`, `"sus4"`, `"7sus4"`, `"add2"`, `"add9"`, `"add11"`, `"7b5"`,
  `"7#5"`, `"7b9"`, `"7#9"`, `"7#11"`, `"13b9"`.
- `buildChord(root, typeId)` → `{ symbol, notes, quality, semitones }`.
  `root` é o nome da nota em ASCII (`"C"`, `"F#"`, `"Bb"`).
- **Grafia por letra:** o nome de cada nota é gerado avançando duas letras na
  escala (C→E→G→B→D…), então a grafia é sempre musicalmente correta sem
  nenhuma opção: `C7` → C, E, G, Bb; `F#7` → F#, A#, C#, E;
  `Db7` → Db, F, Ab, Cb; `Bdim` → B, D, F. A grafia da raiz determina a do
  acorde.
- **Slash e omissão são modificadores, não tipos:** `C/E` é um `maj` com baixo
  `E`; `Cno3` é um `maj` sem a terça. O guia de símbolos explica a notação.
- Testado para as 12 raízes; a grafia segue a armação da tonalidade quando o
  acorde vem de uma progressão.
- **Correção em relação à fonte:** o site lista fórmulas incompletas para
  `m11`/`m13`; este app usa as corretas (m11 = 0, 3, 7, 10, 14, 17) e
  registra a diferença no teste.

### 5.2 Guia de símbolos — `src/data/chordSymbols.js`

- Convenções: letra maiúscula = raiz; `m`/`min` = menor; `7`/`maj7`/`m7`;
  `°` = diminuto; `ø` = meio-dim; `△` = maior; `/` = baixo alternativo;
  `no3`/`OMIT` = nota omitida; `alt` = alterado; `+` = `#` ou aumentado;
  `-` = bemol ou menor.
- Serve de referência para a lição `l-simbolos`.
- **É somente dados.** A integração com o quiz do app fica fora deste plano.

### 5.3 Biblioteca de progressões — `src/data/progressions.js`

```js
{
  id: "p-1-5-6-4",
  name: "I–V–vi–IV",
  style: "Pop/Rock",
  level: "iniciante",
  numerals: ["I", "V", "vi", "IV"],
  description: "A progressão mais comum do pop contemporâneo.",
  source: { label: "pianochord.org", url: "..." },
}
```

- ~24 progressões: básicas, jazz, passing chords, linhas de baixo, blues de 12
  compassos, cadências e modulação.
- **Transponível:** o app monta os acordes a partir dos numerais e do tom.
- **Gramática dos numerais:** maiúscula = maior, minúscula = menor, `°` =
  diminuto, `ø` = meio-dim, sufixo = extensão (`7`, `9`, `11`, `13`, `maj7`,
  `m7`), acidente antes = `bVII`, `#iv`.
- `buildProgressionChords(progression, tonic, mode)` → lista de
  `{ numeral, symbol, notes }`, puro e testável.
- Este plano entrega **dados e funções puras**; o `progressionPattern` e o
  `cadencePattern` do motor passam a consumi-los no Lote 2/3, **sem refatorar
  o Lote 1**.

---

## 6. Exercícios novos

Acrescentar ao `src/data/exerciseCatalog.js` (que já ganha `patternId` no
plano do motor). Todos com categoria, minutos e orientação. Os exercícios novos
entram **sem `patternId`**; o Lote 2/3 preenche quando o padrão existir.

| Nome | Categoria | Orientação |
|---|---|---|
| Dedilhado de tríades | Técnica | 1-3-5 na direita, 5-3-1 na esquerda; evite o polegar nas teclas pretas. |
| Escala de dó com polegar | Técnica | O polegar passa por baixo após o 3º dedo. |
| Arpejo de sétima | Técnica | Tônica, terça, quinta e sétima, subindo e descendo. |
| Baixo de Alberti | Técnica | Baixo, agudo, médio, agudo — em colcheias. |
| Valsa (3/4) | Técnica | Baixo no 1, acorde no 2 e no 3. |
| Voice leading | Técnica | Mova o mínimo entre dois acordes; use inversões. |
| Shell voicing | Técnica | Root + 3ª + 7ª; omita a 5ª. |
| Rootless voicing | Técnica | 3ª + 7ª + 9ª; sem a fundamental. |
| Acorde quebrado com pedal | Técnica | Use o pedal de sustain para ligar as notas. |
| Passing chord | Técnica | Um acorde cromático entre dois acordes da tonalidade. |
| Reconhecer qualidades | Teoria | Ouça e identifique maior, menor, diminuto e aumentado. |
| Reconhecer inversões | Teoria | Ouça e identifique a posição do baixo. |
| Montar progressão | Teoria | Dados os numerais, monte os acordes no tom pedido. |
| Substituir acordes | Teoria | Troque um acorde por um substituto válido. |
| Tocar por ouvido | Criatividade | Melodia simples com a mão direita, sem partitura. |

---

## 7. Como o conteúdo entra nas trilhas

- **Lote 3 (Aulas)** escreve as 12 trilhas. Este documento é o **insumo de
  conteúdo** — cada item da Seção 4 vira uma lição escrita por nós.
- **Formato da lição:** título, nível, minutos, blocos (texto, exemplo em
  `Pattern`, exercício do catálogo, referência). O formato final é o que o
  Lote 3 definir; este documento não o antecipa.
- **Exemplos:** os exemplos de acorde e progressão são descritos pelos dados
  (`chords.js`, `progressions.js`). Os `Pattern`s que os tornam tocáveis são
  criados no Lote 2/3 do motor, **não neste plano**.
- **Exercícios:** cada lição aponta para um exercício do catálogo. O
  `patternId` será preenchido pelo Lote 2/3.
- **Plano de estudo:** a sequência das 12 trilhas e o gerador de rotinas
  (Fase 4) já cobrem o "plano de estudo"; o pianochord o enriquece.

---

## 8. Licenciamento e atribuição

- O pianochord.org é **referência**, não fonte copiada. Texto próprio em
  português; diagramas próprios (o `PianoKeyboard` do motor).
- `docs/LICENCAS.md` ganha uma seção "Conteúdo de referência" com a fonte, a
  licença (uso educacional não-comercial com atribuição) e a data de acesso.
- Cada lição e cada dado de referência registra `source` com o rótulo e a URL.
- Nenhuma imagem, áudio ou trecho literal do site entra no repositório.
- Se um dia o app deixar de ser pessoal/não-comercial, este conteúdo precisa ser
  revisado antes.

---

## 9. Fora do escopo

- Tela nova (Aulas já planejada).
- Mudança de `APP_VERSION` ou de estado.
- Cópia de texto/imagens do site.
- Ferramentas interativas do site (conversor, gerador de substituições, quiz de
  ouvido) — podem vir depois, como P2.
- Substituir o conteúdo do Terra da Música.

---

## 10. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Conteúdo duplicado com o Terra da Música | A Seção 4 marca a lacuna; só entra o que complementa |
| Copiar o site sem querer | Texto próprio; crédito em cada lição e dado |
| Erro de enarmonia | Fórmulas testadas para as 12 raízes; diferença registrada |
| Divergir do modelo do motor | `chords.js` e `progressions.js` são dados puros, consumidos pelo motor |
| Exercício sem vínculo | Todo exercício novo entra no catálogo com categoria e orientação |
| Conteúdo grande demais para o Lote 3 | O Lote 3 já é um lote grande; o pianochord é insumo, não lote novo |

---

## 11. Critérios de aceite

1. As 12 trilhas têm, no mapa de conteúdo, as lacunas preenchidas pelo
   pianochord (Seção 4).
2. `chords.js` cobre a taxonomia completa e `buildChord` está correto para as 12
   raízes.
3. `chordSymbols.js` explica todos os símbolos usados nas lições.
4. `progressions.js` cobre ~24 progressões e é transponível.
5. Os 15 exercícios novos estão no catálogo, com categoria e orientação.
6. `docs/LICENCAS.md` registra a fonte e a licença.
7. Nada de novo em `APP_VERSION`, telas ou teclado.
8. `npm test`, `npm run lint` e `npm run build` passam.

---

## 12. Ordem de implementação

1. **Dados de acordes** — `chords.js`, `buildChord`, testes.
2. **Guia de símbolos** — `chordSymbols.js`, testes.
3. **Biblioteca de progressões** — `progressions.js`, testes.
4. **Exercícios novos** — `exerciseCatalog.js`, testes.
5. **Briefings de conteúdo** — as lições da Seção 4, em
   `docs/conteudo-trilhas.md`; o formato em código fica para o Lote 3.
6. **Licenciamento** — `docs/LICENCAS.md`.
7. **Integração com o motor** — depois que o Lote 1 estiver mesclado,
   `patternBuilders.chordTones` e os construtores de progressão passam a
   consumir `chords.js`/`progressions.js`.
8. **Fecho** — testes, lint/build, documentação.

---

## 13. Base e dependência do trabalho

- O **Lote 1 do motor** está num worktree não mesclado
  (`feature/motor-partitura-lote-1`, Task 4b).
- **Decisão:** esperar o Lote 1 mesclar para, então, executar este plano a
  partir de `main`.
- **Trabalho imediato, sem conflito:** os arquivos de dados novos
  (`chords.js`, `chordSymbols.js`, `progressions.js`) e o documento de
  briefings (`docs/conteudo-trilhas.md`) podem ser escritos já — não tocam em
  arquivos do worktree.
- **Trabalho pós-merge:** os 15 exercícios no `exerciseCatalog.js`, a
  integração com `patternBuilders.chordTones` e o preenchimento de `patternId`
  pelo Lote 2/3.

---

## 14. Decisões tomadas (para conferir)

- **Opção A:** integrar ao currículo de 12 trilhas; não criar módulo novo.
- Conteúdo reescrito em PT-BR, com atribuição; nada copiado.
- Sem novo `APP_VERSION`, tela ou teclado; reuso do motor.
- Dicionário de acordes computado por fórmula, como fonte única.
- Guia de símbolos e biblioteca de progressões como dados puros.
- 15 exercícios novos no catálogo existente, sem `patternId` por enquanto.
- O Lote 3 do motor usa este documento como insumo de conteúdo.
- **Base:** esperar o Lote 1 mesclar; dados e briefings podem sair antes.

---

## Anexo — Levantamento do pianochord.org

### Como o site se organiza

- **Acordes por nota:** 12 tonalidades × categorias, com diagrama, notas e
  dedilhado. Ex.: `c.html`, `c-major.html`, `am.html`.
- **Categorias:** maior, menor, sétimas, extensões, sus, dim, aug, add, alterados.
- **Guias teóricos:** tipos de acorde, símbolos, fórmulas por semitons, inversões,
  voicings, duas mãos, substituições, acordes quebrados.
- **Progressões:** exemplos explicados, blues/jazz, Roman numerals, linhas de
  baixo, passing chords.
- **Prática:** exercícios em PDF (arpejos, block chords, melodia, blues), drill
  interativo, reconhecimento de acordes por ouvido e por vista.
- **Cursos:** Piano Mentor (lições por tópico), Piano Essentials, Play By Ear
  (músicas ordenadas por número de notas), repertório com piano interativo.

### Conhecimento extraído (por tema)

| Tema | O que o site ensina |
|---|---|
| Fundamentos | Teclas, enarmonia, posição das mãos, dedilhados, coordenação, escala de dó |
| Tríades | Maior (4+3), menor (3+4), diminuta (3+3), aumentada (4+4) |
| Sétimas | 7, maj7, m7, m7b5, dim7, aug7, mM7 e suas fórmulas |
| Extensões | 6, 6/9, 9, 11, 13; notas omitidas; 9 = 2ª, 11 = 4ª, 13 = 6ª |
| Suspensos/add | sus2, sus4, 7sus, add2, add9, add11 |
| Alterados | b5, #5, b9, #9, #11, b13 |
| Símbolos | C, Cm, C7, Cmaj7, C°, Cø, C△, C/E, no3, OMIT, alt, +, - |
| Técnica | Dedilhados, inversões, voice leading, voicings, shell, rootless, duas mãos |
| Acordes quebrados | Arpejo, baixo de Alberti, valsa, rolled, split, stab, pedal tone |
| Harmonia | Roman numerals, funções, I-V-vi-IV, ii-V-I, passing chords, blues 12, cadências |
| Ouvido | Qualidades (maior/menor/dim/aug), play by ear, músicas por complexidade |

### Licença do site

A página "About" permite **uso educacional não-comercial com crédito à fonte**
e pede link de volta quando o conteúdo é publicado online. Proíbe reprodução em
outros contextos. Por isso este projeto usa o site como referência e reescreve
em português.
