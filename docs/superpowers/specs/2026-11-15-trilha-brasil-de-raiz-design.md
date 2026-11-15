# Trilha "Brasil de Raiz" — desenho

**Data:** 15/11/2026
**Status:** aguardando aprovação
**Escopo:** trilha de aprendizado dedicada à música brasileira de raiz —
a genealogia da MPB — para o 12 Notas, com conteúdo reescrito para o
formato do app e curadoria dentro do **Repertório**.
**Relação:** complementa `docs/superpowers/specs/2026-11-10-trilhas-aprendizagem-design.md`
(as 12 trilhas de Aulas, Lote 3) e o catálogo de peças (`src/data/pieceCatalog.js`).
**Não toca** em `APP_VERSION`, telas novas ou no modelo de estado.
**Usa** o motor de partitura existente (`ScoreView`/`FallingNotes`/
`patternPlayer`, no `main`) e exige dele apenas conteúdo — não mudança
de arquitetura.

---

## 1. Contexto e intenção

O app já tem um catálogo de peças com duas regras de direitos autorais
(`docs/LICENCAS.md`, regra 1 e 2): obra em **domínio público** pode ter
notação embutida; obra **protegida** entra como metadados + link.

O aluno pediu uma trilha de aprendizado que "se aproxime ao máximo de
MPB, Choro e músicas brasileiras", usando partituras brasileiras da
internet em domínio público.

**Pesquisa de fontes (feita em 15/11/2026):**

| Fonte | O que tem | Licença de uso |
|---|---|---|
| IMSLP | Edições originais digitalizadas; Nazareth (218 págs.), Gonzaga (68), Sinhô (38), Zequinha, Callado, Nepomuceno, Miguez, Carlos Gomes, Lorenzo Fernández, Noel Rosa, Catulo | PD por obra (conferir) |
| **Musica Brasilis** (musicabrasilis.org.br) | 6.924 partituras brasileiras gratuitas; declara que todas são autorizadas pelos detentores ou PD; os 211 títulos de piano de Nazareth, os de Chiquinha Gonzaga, o Tico-Tico e o Hino Nacional | Edições modernas: **CC BY-SA 4.0** (não PD, mas legais com atribuição + share-alike); obras PD podem ser regravadas |
| Instituto Piano Brasileiro | Catálogo com 10.155 partituras; 107 de Sinhô abertas (63 para piano solo, com MIDI/MP3); parte só para assinantes | Caso a caso; PD declarado nas coleções abertas |
| Wikimedia Commons — categoria *Musica Brasilis* | 5.365 imagens exportadas | CC BY-SA |

**Descoberta central da pesquisa:** MPB no sentido estrito **não está
em domínio público** — Pixinguinha (†1973), Jobim (†1994), Villa-Lobos
(†1959, PD no Brasil só em 2030), Caymmi, Cartola, Chico, Gil, Dorival.
O máximo de "MPB" lega­lmente embutível é a **genealogia da MPB**:
polca, maxixe, tango brasileiro, choro primordial, modinha, samba
primordial (Sinhô), folclore e hinos — tudo PD no Brasil pela regra
vida+70 (Lei 9.610/98), conferida obra a obra.

---

## 2. Objetivos

- Criar a trilha **Brasil de Raiz**: coleção ordenada de peças brasileiras
  em domínio público, do nível iniciante ao avançado, com contexto
  histórico curto por peça.
- Tudo que for embutido: **`Pattern`s do motor de partitura** (Decisão 7) —
  partitura exibida no app e **entendida** pelo app (notas caindo,
  modo espera).
- Obras protegidas que o aluno queira estudar: **metadados + link**
  para o Musica Brasilis/IMSLP (regra já existente no app).
- Registrar cada fonte e licença em `docs/LICENCAS.md` antes de qualquer commit.

### Não objetivos

- Implementar qualquer coisa agora (o aluno pediu só o plano/desenho).
- Tela nova: a trilha vive como curadoria ordenada dentro do Repertório.
- Modificar o motor de partitura em si (só criar conteúdo com ele).
- Tocar no currículo de Aulas (Lote 3) ou no modelo de estado.
- Embutir gravações (fonogramas têm direito próprio, 70 anos).
- Embutir arranjos modernos de obras protegidas.

### Anti-objetivos

- Transformar isso num curso de história da MPB: contexto em 1–2 frases por peça.
- Misturar obras PD com peças que exigem licença como se fossem iguais (a
  etiqueta de licença fica visível em cada peça).
- Transcrever de cabeça sem conferir contra a edição-fonte.

---

## 3. Decisões já tomadas com o aluno

1. **Limite legal:** o aluno optou por usar o Musica Brasilis **integralmente**
   como fonte do catálogo — mas com esta linha vermelha acordada:
   - **PD:** reescrito e embutido no app (Nazareth, Gonzaga, Zequinha, Sinhô,
     folclore, hinos, etc.).
   - **PD, mas edição moderna do Musica Brasilis (CC BY-SA):** podemos
     transcrever, mas a anotação derivada carrega `CC BY-SA 4.0 +
     atribuição ao Instituto Musica Brasilis` e share-alike, ou é regravada
     a partir da edição original (IMSLP) para ficar limpa de CC BY-SA.
   - **Protegidas (autorização do Instituto, não PD):** **só metadados + link**.
     Reescrever/embutir no app redistribuiria a obra e não está coberto por
     "download gratuito do site". Ex.: Jobim, Pixinguinha, Villa-Lobos, Caymmi.
2. **Formato:** `Pattern`s do motor de partitura (ver Decisão 7
   revisada) — lead sheet para todas; peça a duas mãos inteira via
   pipeline MusicXML→`Pattern` para as âncoras. Com link para a fonte
   como referência de estudo.
3. **Onde vive:** curadoria no **Repertório** (não nas Aulas).
4. **Escopo:** piano solo **e** voz+piano/cifra (ex.: Jura do Sinhô).
5. **Nada entra no aplicativo nesta fase.** Este documento é o 1º artefato;
   o código só entra após aprovação do desenho + plano de execução.
6. **Onde a trilha aparece (Fase 1):** como coleção **navegável no
   catálogo** — a trilha vira uma lista ordenada, navegável e filtrável
   de onde o aluno adiciona ao repertório. "Meu repertório" (`state.pieces`)
   não muda; cópias pessoais carregam a etiqueta de coleção como as demais
   peças de catálogo. Sem mudança em estado/domínio.
7. **Completude da notação (revisada em 15/11/2026):** as peças da
   trilha são **`Pattern`s do motor de partitura** — nunca a notação
   texto provisória do catálogo antigo. Antes era "peça inteira em
   texto"; o aluno esclareceu que quer exibir a partitura no app **e
   que o app entenda a partitura** para as notas caindo — ou seja, o
   modelo `Pattern` (passo + duração + MIDI), que já alimenta as quatro
   vistas (pentagrama VexFlow, notas caindo, grade, áudio com modo
   espera). Escopo **híbrido**, escolhido pelo aluno:
   - **Todas as ~18 peças:** lead sheet (melodia + cifra, usando
     `chords[]` do modelo), tocável e com notas caindo da melodia,
     acompanhada por levada de estilo.
   - **2–3 âncoras a duas mãos, inteiras** — Brejeiro ou Odeon primeiro,
     Tico-Tico por último — via **pipeline MusicXML→`Pattern`**
     (regravar a peça no MuseScore a partir da fonte PD → exportar
     MusicXML → conversor próprio, em Node).
   - **Consequência:** a Fase 2 (motor/VexFlow) deixa de ser "futuro" e
     vira **pré-requisito** da trilha; o texto provisório não existe
     neste conteúdo. Se uma âncora a duas mãos se mostrar inviável pelo
     pipeline, isso é reportado ao aluno — nunca rebaixada em silêncio.
   - Notação texto provisória (`notation` em string) continua existindo
     só para as peças legadas (Ode à Alegria etc.); a trilha não a usa.
8. **Falha na verificação (Fase 0):** cada peça que não confirmar PD
   (ou CC BY-SA, pela regra da Seção 3) é **substituída por candidata de
   reserva**: outras obras confirmadas de Nazareth/Gonzaga, ou eruditos PD
   (Miguez, Nepomuceno, Carlos Gomes, Lorenzo Fernández). Meta: fechar
   15–18 peças na Fase 0.

### Chamada do construtor (minha, marcada para conferência)

- **Letra das peças voz+piano (Hino, Lua Branca, Jura):** o app embute
  **melodia + cifra**, não a letra integral. Impacto: conteúdo menor e
  coerente com o escopo voz+cifra que o aluno escolheu; a letra PD
  completa fica disponível via link da fonte.

---

## 4. O que a trilha contém (proposta de repertório, 15/11/2026)

Status: **[MB]** = verificada no Musica Brasilis (15/11/2026); **[IMSLP]** =
edição original encontrada; **[a verificar]** = checar na Fase 0.

### Módulo A — Raízes (iniciante)

| # | Peça | Compositor | Gênero | Ano | Status |
|---|---|---|---|---|---|
| 1 | Ciranda Cirandinha | tradicional | folclore | — | arranjo próprio (PD) |
| 2 | Atirei o pau no gato | tradicional | folclore | — | arranjo próprio (PD) |
| 3 | Hino Nacional Brasileiro | F. M. da Silva (1795–1865), letra Duque-Estrada (1870–1927) | hino | 1831 | [MB] voz+piano, CC BY-SA; regravar da edição Vitale (PD) |
| 4 | Lua Branca (modinha do Forrobodó) | C. Gonzaga (1847–1935) | modinha | 1912 | [MB] voz+piano, CC BY-SA; IMSLP scan PD |
| 5 | Atraente (polca) | C. Gonzaga | polca | 1877 | [MB] piano, CC BY-SA; IMSLP PD |

### Módulo B — Maxixe e Tango Brasileiro (intermediário)

| # | Peça | Compositor | Gênero | Ano | Status |
|---|---|---|---|---|---|
| 6 | Brejeiro (tango) | E. Nazareth (1863–1934) | tango brasileiro | 1893 | [MB] piano, CC BY-SA; [IMSLP] Fontes & Cia. 1893 |
| 7 | Ó Abre Alas | C. Gonzaga | marcha | 1899 | [MB] piano, CC BY-SA; [IMSLP] PD |
| 8 | Corta-Jaca (habanera) | C. Gonzaga | choro/habanera | 1914 | [MB] verificar formação; [IMSLP] PD |
| 9 | Odeon (tango) | E. Nazareth | tango brasileiro | 1910 | [MB] piano, CC BY-SA; [IMSLP] PD |
| 10 | Batuque | E. Nazareth | maxixe | n/d | [a verificar] |
| 11 | Tico-Tico no Fubá | Zequinha de Abreu (1880–1935) | choro | 1917 | [MB] piano, CC BY-SA; [IMSLP] scan PD |

### Módulo C — Choro e samba primordial (avançado)

| # | Peça | Compositor | Gênero | Ano | Status |
|---|---|---|---|---|---|
| 12 | Escorregando | E. Nazareth | tango | 1910 | [a verificar] |
| 13 | Apanhei-te Cavaquinho | E. Nazareth | tango/maxixe | 1899 | [a verificar] |
| 14 | 1922 (tango/samba) | E. Nazareth | tango/samba | 1922 | [a verificar] |
| 15 | Jura (voz+piano/cifra) | Sinhô (1888–1930) | samba primordial | 1928 | [MB] voz+piano, CC BY-SA; IPB com MIDI/MP3 |
| 16 | Gosto que me enrosco | Sinhô | choro-canção | 1928/29 | [a verificar] formação |
| 17 | Pezinho | Catulo da Paixão Cearense (1866–1946) | modinha/canção | n/d | [a verificar] existência e autoria única |
| 18 | Noel Rosa (selecionar 1–2 obras) | Noel Rosa (1910–1937) | samba | 1928–37 | [a verificar] **só obras de autor único** — obras em parceria só entram se todos os coautores forem PD (ex.: Vadico †1962 impediu "Conversa de Botequim") |

### Módulo D — Reservas (backfill da verificação da Fase 0)

Entram se alguma peça de A–C não confirmar: outras obras confirmadas de
Nazareth e Gonzaga (o catálogo do Musica Brasilis tem 211 + 68
títulos, todos com página própria), ou eruditos PD: Leopoldo Miguez
(†1902), Alberto Nepomuceno (†1920), Carlos Gomes (†1896),
Lorenzo Fernández (†1948, PD no Brasil desde 2019).

### Somente metadados + link (MPB protegida)

Referências para estudo/audição, nunca notação embutida:
`Garota de Ipanema` (Jobim/Vinicius) — já existe; `Carinhoso` /
`Sofres Porque Queres` (Pixinguinha/João de Barro — João de Barro †1966,
não PD); `Chôros nº 1` (Villa-Lobos — PD no Brasil em 2030);
`Modinha para Gabriela` (Caymmi); 1–2 de Noel Rosa com coautor não PD.

### Música erudita nacional (opcional, decidir na Fase 0)

Leopoldo Miguez (†1902, PD), Alberto Nepomuceno (†1920, PD),
Lorenzo Fernández (†1948, PD 2019), Carlos Gomes (†1896, PD) —
observar se a edição existe no Musica Brasilis para piano solo ou redução.

---

## 5. Como entra no app (desenho de dados, sem implementar ainda)

- **Toda peça entra como `Pattern`** (nunca `notation` em texto).
  Exposta no catálogo como coleção **navegável e ordenada** — filtro por
  gênero/coleção no catálogo existente, sem tela nova e sem tocar
  `state.pieces`:
  `source: "public-domain"`, `externalUrl`/`externalLabel` apontando
  para a fonte como referência. Campos novos por entrada do catálogo:
  `collection: "brasil-de-raiz"` + `trailOrder: <n>` (ordem da trilha) e
  o `patternId` que amarra a peça ao `Pattern`. Gênero sugerido:
  `"Brasil"` (novo valor em `PIECE_GENRES`) — a definir no plano de
  execução; não é decisão de arquitetura.
- **Formato por peça (Decisão 7, híbrido):**
  - *Lead sheet* (todas as ~18): `Pattern` com a voz da melodia e
    `chords[]` com as cifras (o `ScoreView` já renderiza símbolo de
    acorde acima do pentagrama). As notas caindo mostram a melodia; uma
    levada de estilo acompanha via `grooveId`/padrão de acompanhamento.
  - *A duas mãos, inteira* (2–3 âncoras: Brejeiro ou Odeon primeiro,
    Tico-Tico por último): regravadas no **MuseScore** a partir da
    edição PD → exportação **MusicXML** → **conversor próprio em Node
    MusicXML→`Pattern`** (projeto à parte, com testes; não copia nada
    além das alturas/ritmos — a re-gravação é nossa).
- **Entregável por módulo** (A → B → C): cada módulo fecha só quando
  suas peças renderizam no `ScoreView`, tocam no modo espera e passam
  pelo conferimento nota a nota contra a edição-fonte.
- **Peças link:** `source: "link"`, `externalUrl` = página da partitura no
  Musica Brasilis (e/ou IMSLP), licença descrita em `license`.
- **Ordenação da trilha = `trailOrder`**: a tela do Repertório passa a
  poder filtrar/mostrar a coleção em ordem; nada de tela nova na Fase 1.
- **Áudio:** só a síntese do app (`pianoSynth`); links externos para
  áudios no Musica Brasilis/IPB são permitidos como `externalUrl`
  secundário quando a gravação for explicitamente liberada; caso
  contrário, não aparecem.
- **Levadas:** o estudo de uma peça pode apontar para a levada de
  estilo correspondente (samba/choro já existem em `grooveCatalog`/
  `levadaCatalog`) no plano de execução; não é requisito do desenho.

### Processo de licença (obrigatório, por peça, antes do commit)

1. Confirmar data de morte de **todos** os autores (vida+70 no Brasil, 2026).
2. Escolher a fonte: edição original (IMSLP/Biblioteca Nacional/Internet
   Archive) → regravar limpo; edição Musica Brasilis → conferir o campo
   "Direitos" (CC BY-SA) e atribuir, ou usar IMSLP.
3. Registrar em `docs/LICENCAS.md` (nova seção "Trilha Brasil de Raiz"):
   peça, fonte, URL, licença, data de acesso.
4. Cada peça embutida exibe no app: `license` + rótulo da fonte.
5. Nada de áudio ou PDF proibido entra no repositório.

---

## 6. Fases

- **Fase 0 — Curadoria e verificação (sem código):** fechar a lista de
  15–18 peças com status de licença confirmado (incluindo os itens
  "[a verificar]"); preencher a tabela-final; atualizar `docs/LICENCAS.md`.
- **Fase 1 — Módulo A + lead sheets (código, depende do motor no main):**
  coleção ordenada no catálogo (`collection` + `trailOrder` + filtro);
  Módulo A completo como `Pattern` (lead sheets); peças protegidas como
  link. Entrega o caminho inteiro (catálogo → peça → ScoreView → notas
  caindo → modo espera) com conteúdo pequeno antes de escalar.
- **Fase 2 — Módulos B e C:** idem para o intermediário/avançado;
  inclui o pipeline MusicXML→`Pattern` e a primeira âncora a duas mãos
  (Brejeiro ou Odeon). Tico-Tico fica para o fim desta fase.
- **Fase 3 — Integração (futuro):** vínculo peça ↔ levada de estilo no
  estudo; progresso de trilha reaproveitando o modelo do repertório.

---

## 7. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| PD inexistente para MPB clássica | Trilha se apoia na genealogia (folclore → choro → samba primordial) + hinos; MPB protegida nunca é notação |
| Obra com 2+ autores, um protegido | Regra: todos os autores PD; CC BY-SA só se a fonte for o Musica Brasilis e a atribuição for feita |
| Copiar edição CC BY-SA sem atribuir | Campo `license` obrigatório no catálogo + `docs/LICENCAS.md`; revisão antes do commit |
| Transcrição com erro (grafia antiga, B♯ etc.) | Conferir contra a edição-fonte; marcar `[verificada]` só após comparação |
| Regravar do Musica Brasilis CC BY-SA cria derivado compartilhado | Preferir IMSLP/edições originais (PD limpo); se derivar do MB, manter `CC BY-SA` + atribuição no app e no `docs/LICENCAS.md` |
| Conversor MusicXML→`Pattern` atrasa/quebra | Âncora a duas mãos é a última coisa da Fase 2; lead sheets não dependem do pipeline; falhando, a peça vai para a lista de links e o aluno decide reativar |
| Regravação no MuseScore custa muito por peça | Só as 2–3 âncoras; revisar contra a fonte; prazo próprio por âncora; nunca rebaixar em silêncio (Decisão 7) |
| Trabalho grande demais | Fases pequenas; Módulo A primeiro; Fases 2 e 3 dependem de aprovação separada |
| Usuário de fora do Brasil | Nota fixa: PD conforme a regra brasileira; fora daqui, verificar a lei local |

## 8. Critérios de aceite (quando for executado)

1. Lista fechada e verificada de peças (Fase 0), com fonte e licença de cada uma.
2. Nenhuma obra sem PD (ou CC BY-SA explicitado) entra como `Pattern`
   embutida; protegidas só como metadados + link.
3. `docs/LICENCAS.md` atualizado; cada commit de conteúdo traz a entrada.
4. Coleção ordenada, navegável no catálogo, sem tela nova;
   `state.pieces` (Meu repertório) inalterado.
5. Toda peça embutida abre no `ScoreView`, toca no modo espera e tem
   notas caindo funcionando — com conferência nota a nota contra a
   edição-fonte.
6. `npm test`, `npm run lint`, `npm run build` passam (fases com código).

## 9. Em aberto para o plano de execução

- Nome exibido da coleção ("Brasil de Raiz" proposto) e gênero
  (`"Brasil"` vs reuso de `"Folk"`).
- Se `trailOrder`/`collection` entram no catálogo existente ou em
  `src/data/brazilCatalog.js` novo que o catálogo mescla.
- Quais peças protegidas entram na lista de links (currículo de "ouvir").
- Sequenciamento fino da Fase 1 por módulo (A primeiro) e qual âncora
  entra primeiro na Fase 2.
- Formato do MusicXML→`Pattern` do pipeline (escopo e testes) — projeto
  próprio, com plano próprio.

### Decisões do aluno (15/11/2026)

- Coleção navegável no catálogo; Meu repertório inalterado (Decisão 6).
- Notação **`Pattern`**, nunca texto provisório; híbrido (lead sheet
  para todas + âncoras a duas mãos via pipeline; Tico-Tico por último)
  (Decisão 7 revisada).
- Substituição por lista-reserva (Decisão 8).
- Chamada minha confirmada: melodia + cifra, letra fica no link (acima).

## 10. Base e dependência

- Nenhuma dependência das Aulas/Lote 3;
- **Motor de partitura é pré-requisito** (`2026-11-10-motor-de-partitura-tocavel-design`):
  `ScoreView`, `FallingNotes`, `PatternGrid`, `patternPlayer` e a tela
  `partitura` já existem no `main` (piloto: 1 escala + 1 levada);
- **Pipeline MusicXML→`Pattern` é trabalho novo** da Fase 2 (projeto à
  parte, com plano próprio);
- Fase 3 depende das levadas e do modelo de repertório (já existem).
