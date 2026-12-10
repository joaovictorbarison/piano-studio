# Módulo B da trilha Brasil de Raiz — desenho

**Data:** 03/12/2026
**Status:** aguardando aprovação do João
**Escopo:** 19 entradas novas na coleção `brasil-de-raiz` — todas como
fichas de escuta (domínio público, com PDF original para leitura). As
melodias das 14 peças com autor não foram transcritas nota a nota contra
a fonte PD (re-check falhou), então não têm `patternId` nem partitura
tocável do motor. Em vez disso, cada uma tem um PDF original da edição
em domínio público (scan de edição antiga) que o aluno lê no ScoreViewer.
Nenhuma obra protegida nova entra.
**Relação:** complementa `docs/superpowers/specs/2026-11-15-trilha-brasil-de-raiz-design.md`
(Módulos A–D propostos) e estende o Módulo A já embutido (1–5).
**Não toca** em `APP_VERSION`, no modelo de estado, no motor de partitura
nem em telas. Só dados, licenças e os testes que fixam o catálogo.

---

## 1. Intenção

O Módulo A entregou cinco peças (três cantigas/hino medidos na Fase 1 e
Lua Branca + Ó Abre Alas medidos nota a nota na Fase 2). O João pediu o
próximo bloco, começando por uma lista explícita:

> Brejeiro, Odeon, Corta-Jaca, Tico-Tico no Fubá, Jura, Com que roupa?,
> Último desejo, Fita amarela, Palpite infeliz, Cantigas tradicionais.

O Módulo B fecha o arco histórico do Módulo A: sai do folclore e do hino
e entra no maxixe, no tango brasileiro, no choro e no samba primordial —
a genealogia direta da MPB. A maioria é piano-friendly e cai bem como
lead sheet (melodia na direita, cifra como acompanhamento), que é o
formato que o motor já entende.

## 2. Verificação legal: "Último desejo"

O desenho original da trilha avisava: só obras de autor único entram como
PD; parceria com Vadico (†1962) bloquearia a obra até 2033 (ex.:
"Conversa de Botequim").

**Investigação (03/12/2026):** a autoria aparece de forma divergente em
fontes secundárias (alguns posts/listagens citam "Noel Rosa/Vadico"),
mas as fontes primárias/curadas consultadas creditam **só Noel Rosa**:
Wikipédia PT lista "Último desejo" (1937) sem coautor, enquanto as
parcerias com Vadico na mesma lista vêm marcadas "(com Oswaldo Gogliano,
o Vadico)"; Discografia Brasileira (discosdobrasil.com.br) credita
"Noel Rosa"; Musica Brasilis publica a partitura como Noel Rosa; a
gravação original (Aracy de Almeida, 1937) é atribuída a Noel Rosa. Não
há evidência primária de coautoria de Vadico.

**Decisão:** tratar como **domínio público** (Noel Rosa †04/05/1937 →
PD 01/01/2008), em ficha de escuta/link nesta rodada (samba cantado,
forma vocal). Entra como `source: "public-domain"`, **sem `patternId`**,
sem letra, com link para Musica Brasilis. Se aparecer evidência primária
de coautoria, a entrada vira `link` protegido antes de embutir melodia.

## 3. Escopo — as 19 entradas

Todas com `collection: "brasil-de-raiz"` e `genre: "Brasil"` (o subgênero
vai em `tags`/descrição para não inflar a lista de filtros).

### 3. Todas as 19 como ficha de escuta com PDF de domínio público

Todas as 19 entradas entram como `source: "public-domain"`, **sem
`patternId`**, com `externalUrl`, `license`, vídeos e um PDF original da
edição em domínio público. São fichas de escuta/estudo: o aluno vê o
selo de domínio público, o link de fonte externa e um botão "Ver
partitura (PDF)" que abre o ScoreViewer com o PDF da edição-fonte.
O helper `getCatalogPlayback` retorna `{ kind: "pdf", ... }` para essas
peças.

Motivo: o re-check contra a fonte PD revelou que as melodias das 14
peças com autor não foram transcritas nota a nota contra a edição-fonte.
Estavam como escalas maiores genéricas, não como as melodias reais. Foram
rebaixadas para ficha de escuta com PDF para leitura, sem partitura
tocável do motor.

**PDFs:** coloque os arquivos em `public/scores/<id>.pdf`, usando o `id`
da peça do catálogo como nome de arquivo (ex.: `public/scores/brejeiro.pdf`).
Os PDFs devem ser scans de edições antigas em domínio público (IMSLP) ou
edições originais PD. Não baixar nem embutir edições modernas com direitos
próprios (ex.: edições CC BY-SA do Musica Brasilis, exceto se o arranjo
também for PD).

| # | `trailOrder` | `id` | Peça | Compositor | Ano | Subgênero | Tom | Compasso | Nível |
|---|---|---|---|---|---|---|---|---|---|
| 6 | 6 | `brejeiro` | Brejeiro | Ernesto Nazareth | 1893 | maxixe / tango brasileiro | Lá maior | 2/4 | basico |
| 7 | 7 | `tico-tico-no-fuba` | Tico-Tico no Fubá | Zequinha de Abreu | 1917 | choro | Fá maior | 2/4 | intermediario |
| 8 | 8 | `jura` | Jura | Sinhô | 1928 | samba / maxixe | **Mi bemol maior** | 2/4 | iniciante |
| 9 | 9 | `com-que-roupa` | Com que roupa? | Noel Rosa | 1930 | samba | Fá maior | 2/4 | iniciante |
| 10 | 10 | `peixe-vivo` | Peixe Vivo | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 11 | 11 | `o-cravo-e-a-rosa` | O Cravo e a Rosa | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 12 | 12 | `se-esta-rua-fosse-minha` | Se Esta Rua Fosse Minha | Tradicional | — | cantiga de roda | Dó maior | 4/4 | iniciante |
| 13 | 13 | `terezinha-de-jesus` | Terezinha de Jesus | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 14 | 14 | `a-canoa-virou` | A Canoa Virou | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 15 | 15 | `fui-no-tororo` | Fui no Tororó | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 16 | 16 | `sapo-cururu` | Sapo Cururu | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 17 | 17 | `cai-cai-balao` | Cai, Cai, Balão | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| 18 | 18 | `marcha-soldado` | Marcha Soldado | Tradicional | — | marcha infantil | Dó maior | 4/4 | iniciante |
| 19 | 19 | `a-barata-diz-que-tem` | A Barata Diz Que Tem | Tradicional | — | cantiga de roda | Dó maior | 2/4 | iniciante |
| — | 81 | `odeon` | Odeon | Ernesto Nazareth | 1910 | tango brasileiro | Ré maior | 2/4 | intermediario |
| — | 82 | `corta-jaca` | Corta-Jaca (Gaúcho) | Chiquinha Gonzaga | 1895 (publ. 1896) | tango / maxixe | Ré menor | 2/4 | intermediario |
| — | 83 | `fita-amarela` | Fita amarela | Noel Rosa | 1933 | samba | Lá menor | 2/4 | iniciante |
| — | 84 | `palpite-infeliz` | Palpite infeliz | Noel Rosa | 1935 | samba | Dó maior | 2/4 | iniciante |
| — | 85 | `ultimo-desejo` | Último desejo | Noel Rosa | 1937 | samba | Lá menor | 2/4 | iniciante |

Tons, compassos e BPM das cantigas são **decisão de arranjo nosso** (como
no Módulo A), não leitura de fonte. Nas quatro peças de autor, o tom
segue a fonte adotada, declarada na seção 5.

## 4. Ordem da trilha

O `trailOrder` é a única coisa que ordena a coleção na tela do catálogo
(`PieceCatalogScreen`). O desenho mantém os blocos legíveis:

```
1–5     Módulo A (já existe)
6–9     Módulo B — maxixe, choro e samba primordial (4 peças de autor)
10–19   Módulo B — cantigas de roda (10)
81–85   Módulo B — fichas PD para escuta/estudo (sem partitura)
91–94   links protegidos (já existem — nenhum novo)
```

A faixa 8x é nova e fica reservada para fichas de escuta; a 9x continua
sendo "obra protegida". Sobra espaço em 20–79 para módulos futuros sem
renumerar nada.

## 5. Fontes e licenças

Regra do app que não muda: **melodia embutida exige fonte PD ou
transcrição própria a partir de fonte PD**; edição moderna CC BY-SA só
entra com atribuição e share-alike, e preferimos regravar da edição
original.

| Peça | Fonte adotada | Por que é segura |
|---|---|---|
| Brejeiro | IMSLP — `Brejeiro (Nazareth, Ernesto)`, scan da 1ª edição (Rio de Janeiro: Fontes & Cia., 1893), Lá maior, 2/4; conferência cruzada na edição Musica Brasilis | Nazareth †1934 → PD desde 2005; scan de 1893 é PD |
| Tico-Tico no Fubá | IMSLP — `Tico-Tico no fubá (Abreu, Zequinha)`, scan PD; conferência na edição Musica Brasilis | Zequinha †1935 → PD desde 2006. **Só a melodia**: a letra de Eurico Barreiros não entra |
| Jura | Musica Brasilis — `sinho-jura` (voz, Col. Tinhorão; edição CC BY-SA 4.0) | Sinhô †1930 → PD desde 2001. Transcrição própria da melodia; cifra própria; **letra não embutida** |
| Com que roupa? | IMSLP — `Com que roupa? (Rosa, Noel)`, edição em Fá maior, 2/4; conferência na página do Musica Brasilis (voz+piano) | Noel †1937 → PD desde 2008. Adotamos **Fá maior (IMSLP)**; as cifras populares em Sol maior são transposição, não a fonte |
| 10 cantigas | Tradição oral; páginas do Wikisource apenas como referência de letra (que não entra) | Sem autor conhecido → PD. Arranjo próprio, com variantes anotadas como no Módulo A |
| Odeon | IMSLP — `Odeon (Nazareth, Ernesto)`, scan PD (Ré maior, tango brasileiro, 1910) | Nazareth †1934 → PD |
| Corta-Jaca | IMSLP — scan PD (`Gaúcho`, 1896) + Acervo Digital Chiquinha Gonzaga | Gonzaga †1935 → PD |
| Fita amarela | Musica Brasilis — `noel-rosa-fita-amarela` (voz, Col. Tinhorão, CC BY-SA 4.0); IMSLP | Noel †1937, autor único → PD |
| Palpite infeliz | Musica Brasilis — `noel-rosa-palpite-infeliz` (voz, Col. Tinhorão, CC BY-SA 4.0); IMSLP | Noel †1937, autor único → PD |
| Último desejo | Musica Brasilis — `noel-rosa-ultimo-desejo` (voz, Col. Tinhorão, CC BY-SA 4.0) | Noel †1937, autor único → PD desde 2008; sem letra embutida |

Divergências registradas antes de embutir:

- **Com que roupa?** — ano 1929 (IMSLP) × 1930 (Musica Brasilis/gravação);
  tom Fá maior (IMSLP) × Sol maior (cifras populares). Adotamos **1930 na
  ficha, Fá maior na partitura**, e a descrição diz "c. 1930".
- **Corta-Jaca** — "Gaúcho" (tango/maxixe, 1895, publ. 1896) e "Corta-Jaca"
  são o mesmo número; a ficha usa o nome duplo para o aluno achar as duas
  grafias.
- **Tico-Tico** — a fonte mais comum é a edição para piano com variações;
  embutimos **só o tema** (A–B), não as variações virtuosísticas.

Cada linha nova entra em `docs/LICENCAS.md` com obra, o que foi embutido,
autoria/edição-fonte, licença e data de conferência. O documento
`docs/trilha-brasil-de-raiz-verificacao.md` ganha o bloco do Módulo B com
as mesmas evidências (URL, tom, compasso, ano).

## 6. Conferência nota a nota

Regra herdada da Fase 2 e obrigatória aqui:

1. Abrir a fonte PD e **medir** a melodia compasso a compasso (altura e
   duração), não transcrever de memória nem de cifra de ouvido.
2. Comparar com uma segunda fonte independente quando existir; divergência
   vai anotada no cabeçalho de `src/data/patterns/brasil.js`.
3. Escolher oitavas por suavização (menor salto a partir de Dó4), evitando
   saltos maiores que uma 8ª, como no Hino.
4. A grade tem que fechar: `step + dur` da última nota = `totalSteps`, e a
   grade inteira cabe em compassos (`totalSteps % stepsPerBar === 0`).
5. Nada de letra: `chords[].symbol` sem espaço, ≤ 8 caracteres (teste
   `brasilPatterns.test.js`), e nenhum texto de verso nos campos.
6. Formas com repetição/casas: entra **um passe único**, com a decisão
   declarada na descrição (padrão do Ó Abre Alas).

Nas cantigas, a semiografia é aproximada (tradição oral), como Ciranda e
Atirei: o cabeçalho do arquivo declara isso e a descrição avisa que o
ritmo é simplificado.

## 7. Patterns — o que entra em cada um

- `voices`: uma voz `right` com a melodia (lead sheet). Sem mão esquerda
  escrita: o acompanhamento é a `chords[]`, que o aluno lê na grade.
- `chords`: cifra própria, um acorde por compasso (ou dois quando a
  harmonia muda no meio), símbolos curtos.
- `tags`: `["brasil", "trilha-brasil-de-raiz", <subgênero>, <compositor>]`.
- `description`: 1–2 frases com ano, gênero e o que estudar; nunca letra.
- `bpm`: o valor da tabela; `swing: 0` (samba fica reto nesta rodada —
  balanço é assunto da levada, não da partitura).

Ids de pattern: `pat-brasil-<slug-da-peça>`, no mesmo esquema do Módulo A.

## 8. Vídeos

Regra do `AGENTS.md`, sem exceção nova:

1. **2 vídeos por entrada** quando existirem: uma performance primeiro
   (vira o player embutido) e um tutorial de estudo depois.
2. Mínimo de 1 quando não houver tutorial decente (provável nas cantigas
   menos gravadas).
3. Toda URL verificada no oEmbed oficial
   (`https://www.youtube.com/oembed?url=<url>&format=json`), copiando
   título e canal **exatamente** como devolvidos.
4. Entradas em `VIDEO_REFERENCES_BY_PIECE` (`src/data/videoRefs.js`),
   keyed por `id` da peça. Ids de vídeo únicos (`v-brejeiro1`, …).
5. `videoRefs.test.js` é a guarda: peça no catálogo sem ao menos um vídeo
   quebra o build de teste.

Preferência de curadoria: gravações históricas/pianísticas para as peças
de Nazareth, Gonzaga, Sinhô e Noel; tutoriais em português para as
cantigas e para Com que roupa?.

## 9. Mudanças de código necessárias

Nenhuma tela nova, nenhum estado novo. Só dados e os testes que fixam o
catálogo:

| Arquivo | Mudança |
|---|---|
| `src/data/patterns/brasil.js` | **Remove os 14 patterns do Módulo B** (melodias genéricas, não transcritas da fonte); mantém apenas os 5 do Módulo A; `BRASIL_PATTERNS` volta a 5 |
| `src/data/pdScores.js` | **Novo:** mapeamento `catalogId → {src, credit, license, ...}` para os 19 PDFs de domínio público; arquivos vão em `public/scores/<id>.pdf` |
| `src/data/pieceCatalog.js` | +19 entradas, `trailOrder` 6–19 e 81–85, todas **sem** `patternId` (fichas de escuta) |
| `src/data/videoRefs.js` | +19 blocos de vídeo |
| `src/lib/catalogPlayability.js` | adiciona retorno `{ kind: "pdf", ... }` quando `getPdPdf(id)` encontra um PDF |
| `src/screens/PieceDetailScreen.jsx` | exibe botão "Ver partitura (PDF)" e `ScoreViewer` com `pdfUrl` para peças com `kind: "pdf"` |
| `src/screens/PieceCatalogScreen.jsx` | badge mostra "Partitura (PDF)" para `kind: "pdf"`; `onOpenCatalogPiece` abre o detalhe onde o PDF está |
| `src/data/pieceCatalog.test.js` | contagens e ordem; 5 PD com `patternId` (Módulo A), 14 PD sem `patternId` (fichas de escuta) |
| `src/data/brasilPatterns.test.js` | remove aberturas esperadas do Módulo B; segue validando grade, vistas e cifras dos 5 do Módulo A |
| `docs/LICENCAS.md` | +19 linhas, todas como "ficha de escuta, PDF para leitura, sem partitura embutida" |
| `docs/trilha-brasil-de-raiz-verificacao.md` | bloco do Módulo B com notas de honestidade sobre o re-check falho |

### Ajuste do invariante de `patternId`

Hoje o teste exige `patternId` em **toda** peça `public-domain` da
coleção. Com as fichas PD isso deixa de ser verdade. A regra nova:

- toda peça `public-domain` **com** `patternId` → pattern existe (só as 5 do Módulo A);
- toda peça `public-domain` **sem** `patternId` → tem `externalUrl`, `license` e PDF (é ficha de escuta, não partitura tocável);
- todo `link` → sem `patternId`;
- `public-domain` nunca tem `source: "link"`.

`getCatalogPlayback` agora também retorna `{ kind: "pdf", ... }` para
peças com PDF de domínio público, além dos tipos `pattern` e `score`.

## 10. Testes

- `npm test` — incluindo:
  - 5 patterns válidos (só Módulo A), ids únicos, grade fechada, quatro
    vistas sem lançar, cifras curtas e sem letra;
  - catálogo com 28 peças em `brasil-de-raiz`, ordem
    `[1..5, 6..19, 81..85, 91..94]`;
  - contagem: 5 PD com `patternId` (Módulo A), 14 PD sem `patternId`
    (fichas de escuta com PDF), 4 links;
  - `getCatalogPlayback` retorna `{ kind: "pdf" }` para as 14 peças do
    Módulo B e `{ kind: "pattern" }` para as 5 do Módulo A;
  - 1+ vídeo por peça nova, ids únicos, campos completos.
- `npm run lint` (oxlint) sem erros.
- `npm run build` (vite) ok.
- Conferência manual: as 5 tocáveis do Módulo A abrem no motor;
  as 14 fichas do Módulo B exibem o botão "Ver partitura (PDF)" e o
  ScoreViewer renderiza o PDF quando o arquivo está em
  `public/scores/<id>.pdf`.

## 11. Critérios de aceite

1. As 5 tocáveis do Módulo A abrem no motor com melodia, cifra e notas
   caindo, sem letra em nenhum campo.
2. As 14 fichas do Módulo B aparecem como domínio público, com vídeos,
   link de fonte e botão "Ver partitura (PDF)", **sem** botão de
   partitura tocável do motor.
3. Odeon, Corta-Jaca, Fita amarela, Palpite infeliz e Último desejo
   aparecem como domínio público, com vídeos e link de fonte, **sem**
   botão de partitura tocável do motor.
4. A autoria de Último desejo está registrada como Noel Rosa (sem
   Vadico) na licença, com a investigação anotada em
   `docs/trilha-brasil-de-raiz-verificacao.md`.
5. A trilha continua ordenada: Módulo A → Módulo B (fichas de escuta) →
   protegidas.
6. Nenhuma peça nova entra sem vídeo.
7. `npm test`, `npm run lint` e `npm run build` passam.
8. O usuário coloca os 19 PDFs em `public/scores/<id>.pdf` antes de
   publicar; o app não quebra se algum PDF estiver faltando (o
   ScoreViewer mostra erro de "não consegui abrir").

## 12. Não-objetivos

- Arranjo a duas mãos / âncora via MusicXML (fica para outra fatia).
- Levadas de samba/choro por peça (Fase 3 da trilha).
- **Letras**: nenhuma, em nenhuma peça, nem como texto de apoio.
- Corrigir/renumerar o Módulo A.
- Tocar em `APP_VERSION`, backup, estado ou nuvem.
- Embutir gravações (fonograma tem direito próprio).

## 13. Decisões deixadas ao implementador

- Texto exato das descrições (1–2 frases, tom didático, sem letra).
- Cifra de cada compasso quando a fonte traz duas harmonias plausíveis —
  escolher a mais simples de ler e anotar a escolha.
- Se alguma cantiga não tiver tutorial no YouTube, aceitar 1 vídeo de
  performance e registrar no cabeçalho.
- Ordem fina das 10 cantigas dentro de 10–19 (a tabela é a sugestão;
  ritmo/progressão pode ser ajustado sem mudar o bloco).
