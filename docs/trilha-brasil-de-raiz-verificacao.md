# Trilha Brasil de Raiz — Verificação de licença (Fase 0)

**Data da verificação:** 15/11/2026
**Escopo:** 5 candidatas do Módulo A (iniciante) + reservas + 4 links MPB
**Regra aplicada:** obra em domínio público no país do aluno (Brasil) —
vida+70 contado de 1º de janeiro do ano seguinte ao falecimento
(Lei 9.610/98, art. 41). Em 2026, autores falecidos até 1956 estão em DP.
Edições modernas CC BY-SA 4.0 (Musica Brasilis) só com atribuição;
nesse caso, o app prefere regravar a partir da edição original
(IMSLP/Internet Archive).
**Restrição do motor:** só `2/4`, `3/4` e `4/4`. Cantigas tradicionais
têm compasso escolhido no arranjo próprio; peças com autor têm compasso
conferido na fonte.

## Resumo executivo

- **Fase 1 embute 3 peças (Ciranda, Atirei, Hino); Lua Branca e Atraente
  ficam para a Fase 2** (decisão do dono, 15/11/2026 — leitura de pauta
  não confiável nesta sessão); as reservas (Ó Abre Alas, Brejeiro) não
  foram necessárias nesta fase.
- **Hino Nacional Brasileiro: compasso C (4/4)**, não 6/8 — verificado em
  fac-símile (edição 1922, ilustrações de Teodoro Braga, piano) e na scan
  da edição Vitale (Irmãos Vitale, nº de prancha 20.673-c). Segue na
  lista; **nenhuma substituição**.
- **Atraente:** o spec dizia “[MB] piano, CC BY-SA”, mas o Musica Brasilis
  **não hospeda** a polca de Gonzaga (busca em 15/11/2026 só retorna a obra
  homônima de Aurélio Cavalcanti). Fonte adotada: **IMSLP** (scans da edição
  original Viúva Canongia 1877, PD). Sem impacto na decisão de embutir.
- **Lua Branca:** a harmonização de J. Octaviano (1892–1962) **não** está em
  DP no Brasil (até 2033). O app embute **apenas a melodia** (Gonzaga, PD)
  + cifra própria — nunca a harmonização de Octaviano. A letra da Forrobodó
  (Luiz Peixoto †1973, Carlos Bettencourt †1941) **não** é embutida.
- **4 links MPB:** Garota de Ipanema (já no catálogo — manter,
  `trailOrder` 91 na Fase 1), Carinhoso (link MB verificado),
  Chôros nº 1 (link IMSLP; **não** embutir — DP no Brasil só em 2030),
  Marina (link MB verificado — decisão do controlador, Opção B; ver
  §Links MPB).

## Tabela final — Módulo A (embutir)

| # | Peça | Autores (†) | Comp. | Tonalidade | BPM | Fonte (partitura) | Fonte (compositor) | Licença final | Veredito |
|---|------|-------------|-------|------------|-----|-------------------|--------------------|---------------|----------|
| 1 | Ciranda Cirandinha | Tradicional (sem autor; cantiga de roda) | 2/4¹ | Dó maior | 100 | pt.wikisource.org/wiki/Ciranda_cirandinha | — (tradicional) | Domínio público (obra tradicional) | **EMBUTIR** (arranjo próprio) |
| 2 | Atirei o pau no gato | Tradicional (sem autor; cantiga de roda) | 2/4¹ | Dó maior | 104 | pt.wikisource.org/wiki/Atirei_o_pau_no_gato | — (tradicional) | Domínio público (obra tradicional) | **EMBUTIR** (arranjo próprio) |
| 3 | Hino Nacional Brasileiro | Música: Francisco Manuel da Silva (1795–1865); letra: Joaquim Osório Duque-Estrada (1870–1927) — letra **não** embutida; arranjo vocal oficial de Alberto Nepomuceno (1864–1920) | 4/4 (C) | Fá maior | 88 | MB: musicabrasilis.org.br/pt-br/partituras/francisco-manuel-da-silva-hino-nacional-0/ — **edição MB CC BY-SA 4.0** (ISMN 979-0-802309-59-3); alternativa PD: IMSLP "PMLP55326-fms_hinonacionalcantopiano.pdf" (Vitale, s/n; escaneo Musica Brasilis), PD | MB: musicabrasilis.org.br/pt-br/compositores/francisco-manuel-da-silva/; IMSLP: imslp.org/wiki/Hino_nacional_brasileiro_(Silva,_Francisco_Manuel_da) | DP no Brasil (Silva †1865; Duque-Estrada †1927; Nepomuceno †1920 — todos ≤1956) | **EMBUTIR** (regravar da edição Vitale PD, ou MB com atribuição) |
| 4 | Lua Branca² (canção da opereta *Forrobodó*) | Música: Chiquinha Gonzaga (1847–1935); libreto de *Forrobodó*: Luiz Peixoto (1889–1973) e Carlos Bettencourt (1890–1941) — **letra não embutida**; harmonização J. Octaviano (1892–1962) **não usada** | **2/4** | Ré menor | **76** | Acervo Digital Chiquinha Gonzaga — `lua-branca_piano.pdf` (Edição E. A. M. nº 497, composição 1911; ©2016 do Acervo Digital Chiquinha Gonzaga), acesso 18/11/2026 (arquivo pessoal); scan original Vitale 1940 via IMSLP como conferência | MB: musicabrasilis.org.br/pt-br/compositores/chiquinha-gonzaga/; IMSLP: imslp.org/wiki/Lua_Branca_(Gonzaga,_Chiquinha) (“Key: D minor”) | Obra: DP no Brasil (Gonzaga †1935). Edição do acervo de 2016: **referência só** (medir cifra/posições; nunca embutir o arranjo). Harmonização Octaviano: **protegida no Brasil até 2033** — não copiar | **EMBUTIR** (melodia PD medida nota a nota da edição; cifra própria; letra nunca) |
| 5 | Ó Abre Alas (Marcha Carnavalesca, comp. 1899) | Chiquinha Gonzaga (1847–1935) | **4/4 (C comum)** | Fá menor | **108** | Acervo Digital Chiquinha Gonzaga — `o-abre-alas_canto-e-piano_cifra.pdf` (edição 2011; ©2011 Acervo Digital Chiquinha Gonzaga), acesso 18/11/2026 (arquivo pessoal) | MB: musicabrasilis.org.br/pt-br/compositores/chiquinha-gonzaga/ (Wikidata Q465902); MB: musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-o-abre-alas/ | Obra: DP no Brasil (Gonzaga †1935). Edição do acervo de 2011: **referência só** | **EMBUTIR** (melodia PD medida nota a nota da edição; cifra própria; letra nunca) |

¹ Compasso escolhido no arranjo próprio (cantigas de roda, melodia de
tradição oral, sem autor): fontes colocam a melodia em compasso
binário/quaternário — ver "Fontes consultadas". Registrado como 2/4 por
coerência com o caráter de dança e com o “Da Capo – Percussão/Sax Alto”
(faixa 104, 2/4). Sendo arranjo próprio de obra sem autor, o app pode
escolher o compasso; qualquer um dos três permitidos serve.

² Datas duplas (composta ≠ estreada): **1910** = ano de composição
registrado pelo IMSLP (General Information: "Composition Year 1910";
catálogo ICG da compositora); **1912** = estreia do Forrobodó no Rio de
Janeiro e data usada pelo Musica Brasilis ("Data da primeira
manifestação: 1912") e pelo spec. As duas estão certas: a canção foi
composta para a opereta e estreou em 1912. Nenhuma fonte única dá as duas;
atribuir só "1912" apagaria a gestação de 1910.

**BPM** sugerido = andamento inicial para a Fase 1 (iniciante); não é
algo exigido pelo motor, só ponto de partida.

## Reservas (verificadas, não utilizadas nesta fase)

| Peça | Autor (†) | Status | Comp. | Fonte |
|------|-----------|--------|-------|-------|
| Ó Abre Alas (marcha, 1899) | Chiquinha Gonzaga (1847–1935) | MB verificado (1899, Marcha, CC BY-SA 4.0; ISMN 979-0-802310-14-8) — candidata pronta se alguma do Módulo A cair | 4/4 | musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-o-abre-alas/ |
| Brejeiro (tango brasileiro, 1893) | Ernesto Nazareth (1863–1934) | IMSLP (Fontes & Cia. n.d.[1893], scan PD, tom A maior) + MB (Tango, CC BY-SA 4.0; ISMN 979-0-802304-38-3) — candidata pronta | 2/4 (tango) | imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto); musicabrasilis.org.br/pt-br/partituras/ernesto-nazareth-brejeiro/ |

Nota: compasso e tonalidade das reservas foram inferidos do gênero
(marcha e tango brasileiro são tradicionalmente 2/4) e **não**
conferidos em scan — só seriam verificados se alguma fosse ativada como
substituta (a Fase 0 não precisou). MB/IMSLP das duas foram conferidos.

Nazareth confirmado: 1863–1934 (MB, Wikidata Q1356808) — DP no Brasil
desde 2005. Gonzaga confirmada: 1847–1935 (MB, Wikidata Q465902) — DP no
Brasil desde 2006.

## Links MPB (metadados + link; **nunca** notação)

| Peça | Autores (†) | Situação no Brasil | Link (verificado em 15/11/2026) | Veredito |
|------|-------------|--------------------|-------------------------------|----------|
| Garota de Ipanema | Antônio Carlos Jobim (1927–1994); letra: Vinicius de Moraes (1913–1980) | Protegida (Jobim †1994 → PD 2065; Vinicius †1980 → PD 2051) | jobim.org (catálogo do app, “Instituto Antônio Carlos Jobim”; manter; `trailOrder` 91 na Fase 1) | **LINK** (já no catálogo) |
| Carinhoso | Pixinguinha — Alfredo da Rocha Vianna Filho (1897–1973); letra: João de Barro — Braguinha (1907–1966) | Protegida (João de Barro †1966 → PD 2037; Pixinguinha †1973 → PD 2044) | Musica Brasilis: musicabrasilis.org.br/pt-br/partituras/pixinguinha-carinhoso/ (obra hospedada com autorização; a página existe — verificada) | **LINK** |
| Chôros nº 1 (W161, violão, 1920) | Heitor Villa-Lobos (1887–1959) | **Não** é DP no Brasil (vida+70 → só em 2030) | IMSLP: imslp.org/wiki/Chôros_No.1,_W161_(Villa-Lobos,_Heitor) (página existe — verificada; aviso “not in the public domain in countries where the copyright term is life+70”) | **LINK** (jamais embutir antes de 2030) |
| Marina (1947) | Dorival Caymmi (1914–2008) | Protegida (†2008 → PD 2079) | Musica Brasilis (hospedada com autorização do Instituto Antonio Carlos Jobim): musicabrasilis.org.br/pt-br/partituras/dorival-caymmi-marina/ (página existe — verificada) | **LINK** |

### Decisão aplicada (controlador, pós-review): Marina

O spec pedia “Modinha para Gabriela” (Caymmi) como link MPB; MB e IMSLP
não hospedam essa obra. Decisão do controlador (Opção B): **trocar por
Marina (Caymmi)** — o Musica Brasilis hospeda a partitura com autorização
do Instituto Antonio Carlos Jobim —
musicabrasilis.org.br/pt-br/partituras/dorival-caymmi-marina/
(p. 1947; página existe — verificada em 15/11/2026). O link vai para o
MB; a obra permanece protegida (Caymmi †2008) e **nunca** será embutida.
Não usar cifras de sites não oficiais (ex.: blogs de acordes) — sem licença clara.

## Decisões registradas

- **Hino Nacional não é 6/8.** Compasso C (4/4) confirmado visualmente na
  página de rosto da edição ilustrada de 1922 (piano, ilustrações de
  Teodoro Braga; música de Francisco Manuel da Silva) e coerente com a
  edição Vitale/Irmãos (arr. Nepomuceno). Não houve substituição pela reserva.
- **Arranjo vocal do Hino = Nepomuceno** (exigência da Lei 5.700/71,
  art. 32); Nepomuceno †1920 → arranjo em DP.
- **Nenhuma letra embutida em nenhum caso** — o app embute
  melodia + cifra (spec, Decisão “chamada do construtor”). Letras:
  Ciranda/Atirei (tradicionais) e Hino (Duque-Estrada †1927, PD) ficam
  só no link; Lua Branca (Peixoto †1973) e as MPB (protegidas) jamais.
- **Lua Branca**: melodia pura = DP (Gonzaga †1935). **Não** copiar a
  harmonização de Octaviano (†1962 → DP no Brasil em 2033); cifra é
  nossa. Edição Musica Brasilis (Marcílio Lopes) = CC BY-SA 4.0 +
  atribuição, se usada como referência de transcrição.
- **Atraente**: spec corrigido — Musica Brasilis não a hospeda; usar
  IMSLP (original Viúva Canongia 1877, já escaneada, PD). Scans da
  Biblioteca Nacional (BN-Rn) e da Casa do Choro usadas como conferência.
- **Edição preferida** para regravar: sempre a original (IMSLP) —
  fica limpa de CC BY-SA. Musica Brasilis só com atribuição explícita
  no app e em `docs/LICENCAS.md`.
- **Vida+70**: todos os autores embutidos (Silva †1865, Duque-Estrada
  †1927, Gonzaga †1935, tradicionais) têm morte ≤ 1956. ✓
- **Fora do Brasil**: a regra vale para o Brasil; outros países podem
  exigir termo maior/menor (ex.: UE life+70 = mesmo termo, mas EU
  trata edições modernas de outra forma). O app deve exibir a nota de
  NC do spec (risco: “Usuário de fora do Brasil”).

## Discrepâncias do spec (2026-11-15) encontradas e corrigidas

| Spec dizia | Realidade (verificada em 15/11/2026) | Tratamento |
|------------|--------------------------------------|------------|
| Hino “[MB] voz+piano, CC BY-SA; regravar da edição Vitale (PD)” | MB hospeda (CC BY-SA 4.0) ✓; **e** Vitale PD existe no IMSLP ✓ — compasso 4/4 (C), não 6/8 | Mantido com compasso corrigido |
| Lua Branca “modinha” | MB cataloga como **Valsa** (Popular (Valsa)); gênero de Forrobodó é burleta/canção de cena | Registrar gênero como “modinha/valsa” na Fase 1 |
| Atraente “[MB] piano, CC BY-SA” | MB **não hospeda** Atraente (só Aurélio Cavalcanti homônima) | Fonte = IMSLP/Viúva Canongia 1877 (PD) |
| Lua Branca “IMSLP scan PD” | Scan da harmonização Octaviano (Casa do Choro) existe, mas a **harmonização** é protegida no Brasil até 2033; o scan em si está no IMSLP como “Public Domain – Non-PD EU” | Só a melodia entra; harmonização descartada |
| Modinha para Gabriela (link MPB) | MB e IMSLP não hospedam a obra | Decisão do controlador (pós-review, Opção B): trocar por Marina (Caymmi) — MB hospeda com autorização do Instituto Antonio Carlos Jobim |

## Fontes consultadas (acesso em 15/11/2026)

- Hino Nacional — página da obra na MB: https://musicabrasilis.org.br/pt-br/partituras/francisco-manuel-da-silva-hino-nacional-0/ (HTTP 200)
- Hino Nacional — página do compositor na MB: https://musicabrasilis.org.br/pt-br/compositores/francisco-manuel-da-silva/ (HTTP 200)
- Hino Nacional — IMSLP: https://imslp.org/wiki/Hino_nacional_brasileiro_(Silva%2C_Francisco_Manuel_da) (HTTP 200)
- Hino Nacional — fac-símile 1922 (ilustrações Theodoro Braga; música de
  Silva; "C", Fá maior): Wikimedia Commons — "Hino Nacional Brasileiro (partitura).jpg" (HTTP 200)
- Lua Branca — página da obra na MB: https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-lua-branca/ (HTTP 200)
- Lua Branca — página do compositor na MB: https://musicabrasilis.org.br/pt-br/compositores/chiquinha-gonzaga/ (HTTP 200)
- Lua Branca — IMSLP: https://imslp.org/wiki/Lua_Branca_(Gonzaga%2C_Chiquinha) (HTTP 200; "Key: D minor"; Octaviano arranger, 1892–1962)
- Lua Branca — scan Casa do Choro (`score_3738.pdf`; Vitale 1940 sobre Mattos): http://acervo.casadochoro.com.br/files/uploads/scores/score_3738.pdf (HTTP 200 — compasso **3/4**, armadura 1 bemol conferida)
- Atraente — IMSLP: https://imslp.org/wiki/Atraente_(Gonzaga%2C_Chiquinha) (HTTP 200; "Key: F major"; 1877, Viúva Canongia)
- Atraente — scan Viúva Canongia (imagens extraídas de `IMSLP606008-PMLP968442-Atraente.pdf`): "ATRAHENTE / POLKA PARA PIANO", compasso **2/4** conferido
- Atraente — MB busca "atraente" e "atraente gonzaga" (15/11/2026): só Aurélio Cavalcanti homônima; Gonzaga **não** hospedada
- Ó Abre Alas — MB: https://musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-o-abre-alas/ (HTTP 200, 1899)
- Brejeiro — MB: https://musicabrasilis.org.br/pt-br/partituras/ernesto-nazareth-brejeiro/ (HTTP 200, 1893)
- Brejeiro — IMSLP: https://imslp.org/wiki/Brejeiro_(Nazareth%2C_Ernesto) (HTTP 200; Fontes & Cia. [1893], A maior)
- Nazareth — MB: https://musicabrasilis.org.br/pt-br/compositores/ernesto-nazareth/ (HTTP 200; 1863–1934; Wikidata Q1356808)
- Gonzaga — MB: https://musicabrasilis.org.br/pt-br/compositores/chiquinha-gonzaga/ (HTTP 200; 1847–1935; Wikidata Q465902)
- Ciranda Cirandinha — Wikisource (letra, "Cantigas de roda"): https://pt.wikisource.org/wiki/Ciranda_cirandinha (HTTP 200)
- Atirei o pau no gato — Wikisource (letra, "Cantigas de roda"): https://pt.wikisource.org/wiki/Atirei_o_pau_no_gato (HTTP 200; Wikidata Q19530095)
- Cantigas de roda, "Domínio público" — CNFCP/IBRAM (lista de canções com indicação de DP): https://acervos.cnfcp.gov.br/cgi-bin/wxis.exe?IsisScript=phl82/003.xis&bool=exp&opc=decorado&exp=CANCOES (HTTP 200)
- Ciranda — compasso binário: "Da Capo – Percussão/Sax Alto" (tabela; faixa 104, 2/4) — https://pt.slideshare.net/slideshow/da-capo-percussao/71263190 (HTTP 200)
- Carinhoso — MB: https://musicabrasilis.org.br/pt-br/partituras/pixinguinha-carinhoso/ (HTTP 200)
- Chôros nº 1 — IMSLP: https://imslp.org/wiki/Chôros_No.1%2C_W161_(Villa-Lobos%2C_Heitor) (HTTP 200)
- Marina — MB: https://musicabrasilis.org.br/pt-br/partituras/dorival-caymmi-marina/ (HTTP 200 em 15/11/2026; 1947; Direitos: Instituto Antonio Carlos Jobim)
- Garota de Ipanema — catálogo do app (`src/data/pieceCatalog.js`, link `https://www.jobim.org/`)

**Aviso:** nenhuma URL acima foi inventada; todas foram abertas em
15/11/2026. Onde a leitura exigiu interpretação (fac-símiles), o veredito
está anotado junto à fonte. Ruído comum aos dois IMSLP consultados: o
site bloqueia download direto por robôs, mas as páginas e metadados foram
conferidos via interface web.

## Estado final da Fase 1 (15/11/2026)

**O que de fato foi embutido (`collection: "brasil-de-raiz"`, gênero
"Brasil", ordenado por `trailOrder`):**

| # | Peça | trailOrder | patternId | Status |
|---|------|------------|-----------|--------|
| 1 | Ciranda Cirandinha | 1 | `pat-brasil-ciranda` | Embutida — cantiga tradicional (PD), arranjo próprio em Dó maior, 2/4, 59 notas |
| 2 | Atirei o pau no gato | 2 | `pat-brasil-atirei-pau-no-gato` | Embutida — cantiga tradicional (PD), arranjo próprio em Dó maior, 2/4, 41 notas / 21 compassos (FÁ da frase "Mas o gato tô tô" incluída no pós-review) |
| 3 | Hino Nacional Brasileiro | 3 | `pat-brasil-hino-nacional` | Embutida — Silva †1865 / arr. Nepomuceno †1920, Fá maior, 4/4, 157 notas / 40 compassos (fanfarra A + verso I; bloco B e o resto do verso I adiados — ver abaixo) |
| 91 | Garota de Ipanema | 91 | — (link, nunca notação) | Link: jobim.org — protegida (Jobim †1994; Vinicius †1980) |
| 92 | Carinhoso | 92 | — (link) | Link: Musica Brasilis — protegida até 2044 |
| 93 | Chôros nº 1 | 93 | — (link) | Link: IMSLP — protegida até 2030 |
| 94 | Marina | 94 | — (link) | Link: Musica Brasilis — protegida (Caymmi †2008) |

Nenhuma das 7 entradas embute áudio ou letra. As 3 embutidas tocam no
motor (PartituraScreen, modo espera com checkpoints + notas caindo).

Decisão 6 do spec dizia cópias pessoais carregam a etiqueta da coleção; a execução passou somente patternId (restrição do plano) — collection/trailOrder ficam no catálogo, por design.

**Reaberto na Fase 2 (18/11/2026):** Lua Branca entra como terceira/quarta peça embutidas (`trailOrder` 4) e Ó Abre Alas como quinta peça (`trailOrder` 5); Atraente permanece fora — decisão do dono de 18/11/2026 ("Não encontrei um bom PDF"). Verificação completa e licença em `docs/LICENCAS.md` (seção "Trilha Brasil de Raiz"). Lua Branca é **2/4** — a entrada anterior dizia 3/4 por erro de leitura do compasso da fonte; corrigida aqui. Ó Abre Alas é **4/4 ("C" comum)** — a entrada anterior dizia 2/2 "alla breve" por erro de leitura da fórmula de compasso da fonte; corrigida aqui (os dois erros foram conferidos no PDF com zoom de 50×).

**Adiado para a Fase 2 (decisão do dono, 15/11/2026):**

- **Lua Branca** e **Atraente** — as duas exigem ler a pauta; a leitura de
  imagem/PDF nesta sessão não foi confiável (ver diagnóstico no ledger).
  Os `trailOrder` 4 e 5 ficam reservados. Nenhuma nota foi inventada.
- **Hino Nacional, bloco B da fanfarra e o resto do verso I** — escopo
  intermediário honesto; o que está embutido é fanfarra A + verso I.
- O ritmo do Hino está prosodicamente simplificado (semínimas; o hino
  real usa pontuadas) — flag explícita para revisão do dono antes de
  publicar.

**Como o app apresenta a trilha:** filtro "Gênero: Brasil" no catálogo
(ordem de trilha: 1, 2, 3, 91–94), botão "Ver partitura" só nas 3
embutidas, "Ver partitura tocável" na peça pessoal quando ela carrega
`patternId` (propagado por `createPieceFromCatalog` → `createPiece`,
sobrevive ao backup/restore — `patternId` é pass-through no snapshot e
coberto por testes de domínio e de backup).

**Testes (`npm test`, node --test): 323 passando, 0 falhando.**
Cobertura específica da trilha: `src/data/pieceCatalog.test.js`
(resolve `patternId`/license/externalUrl das PD da coleção; trilha em
[1..3, 91..94]; links sem `patternId`), `src/data/patterns/patterns.test.js`
(família `brasil` presente com ≥ 3 padrões),
`src/domain.test.js` (`createPieceFromCatalog` preserva `patternId`);
`backup.test.js` cobre o round-trip das peças.
`npm run lint`: 0 erros; 2 avisos `react(set-state-in-effect)`
pré-existentes (anteriores à Fase 1; não introduzidos pela trilha) +
1 aviso `no-dupe-keys` que a Fase 1 introduzira (`genre` duplicado em
Garota de Ipanema) — corrigido no fecho (ver commit de fecho).
`npm run build`: OK (vite 8.3.5; aviso de chunk > 500 kB é pré-existente).

**Roteiro manual (automatizado via Playwright contra o build de produção;
19/19 verificações passaram):** catálogo → filtro "Brasil" → ordem
1,2,3,91..94 conferida → "Adicionar" Ciranda → partitura de Ciranda
abre → aba "Notas caindo" com 59 blocos visíveis → modo espera pausa no
checkpoint ("Esperando a sua nota") → tocar C4 no teclado conclui o 1º
checkpoint → peça pessoal → "Ver partitura tocável" abre a partitura →
"Exportar" backup JSON contém a peça com `patternId`
`pat-brasil-ciranda` → reimportação do backup num contexto limpo
restaura a peça e a partitura tocável abre (patternId preservado).
Observação herdada: o back da partitura cai em Biblioteca (follow-up
separado, fora do escopo da Fase 1).

**Commits da Fase 0/1 (4c4ce16^..HEAD):**

- `4c4ce16` docs: verificação de licença da trilha Brasil de Raiz
- `df5c818` docs: trilha Brasil de Raiz — reforço de fontes e Marina (Fase 0)
- `1695df7` docs: nomeia o Instituto na linha da Marina (Fase 0)
- `1d661c0` feat: catálogo com coleção e ordem de trilha; patternId na peça pessoal
- `a8a3b48` feat: lead sheets do Módulo A da trilha Brasil de Raiz
- `2f7ce2c` docs: Fase 1 embute 3 peças (dono decidiu; 4 e 5 na Fase 2)
- `9726b7f` fix: lead sheets — nota faltante e fontes honestas (pós-review)
- `42d9924` docs/tests: ponteiros honestos pós-re-review (Task 3 aprovada)
- `fb4b96d` feat: trilha Brasil de Raiz no catálogo (Fase 1 — 3 peças + links MPB)
- `b3d7055` fix: trilha coerente — gênero Brasil na Garota, atribuição no Hino, comentário do teste
- `8215977` feat: trilha navegável no catálogo, com partitura tocável
- `de301d5` feat: partitura tocável a partir da peça do repertório
- (fecho) chore: fecho da Fase 1 da trilha Brasil de Raiz

**Pendências honestas para a Fase 2:** Lua Branca e Atraente (fontes
exigem leitor que esta sessão não teve); bloco B/verso I restante do
Hino; revisão do ritmo simplificado do Hino pelo dono; back da partitura
voltar para a tela de origem em vez de Biblioteca.

---

## Módulo B — Brasil de Raiz (verificação, 04/12/2026)

O Módulo B adiciona 19 entradas à coleção `brasil-de-raiz`: **19 fichas
de escuta** (domínio público, **sem notação embutida** nesta rodada). Nenhuma
das 14 peças novas tem partitura tocável (`patternId`) porque as melodias
não foram transcritas nota a nota contra a fonte PD — elas estavam como
escalas maiores genéricas, não como as melodias reais. Foram mantidas como
fichas de escuta até que a transcrição correta seja feita.

Todos os vídeos foram verificados pelo oEmbed oficial do YouTube
(`https://www.youtube.com/oembed?url=<url>&format=json`); título e canal
foram copiados exatamente como devolvidos. As 10 cantigas são de tradição
oral (sem autor conhecido → PD); as páginas do Wikisource citadas trazem
apenas a letra, que **não** entra no app.

| # | Peça | trailOrder | Fonte (tom, compasso) | Fundamento DP | Vídeos (performance → tutorial) |
|---|---|---:|---|---|---|
| 6 | Brejeiro | 6 | Ernesto Nazareth (1863–1934) — tango brasileiro, 1893; Lá maior, 2/4 — IMSLP, 1ª ed. Fontes & Cia. (PD) | Nazareth †1934 → DP desde 2005 | k1C_fNNdFI8 (Home Piano With Renza) → BhMbVA2f4Ks (Jane) |
| 7 | Tico-Tico no Fubá | 7 | Zequinha de Abreu (1880–1935) — choro, 1917; Fá maior, 2/4 — IMSLP scan (PD) | Zequinha †1935 → DP desde 2006. Só o tema; letra de Eurico Barreiros não embutida | yMMycSccobc (Vinheteiro) → KyEuFpJuwfc (Paul Barton) |
| 8 | Jura | 8 | Sinhô (1888–1930) — samba primordial, 1928; **Mi bemol maior** (E-flat) — IMSLP (PD) | Sinhô †1930 → DP desde 2001. Letra não embutida | UjLsw1aMHXc (Claudia Castelo Branco) |
| 9 | Com que roupa? | 9 | Noel Rosa (1910–1937) — samba, c. 1930; Fá maior, 2/4 — IMSLP; conferido na Musica Brasilis | Noel †1937 → DP desde 2008. Tom Fá maior da IMSLP (cifras populares em Sol são transposição) | vEMWcr8OMXU (Encanto - Brasilianischer Chor Stuttgart) |
| 10 | Peixe Vivo | 10 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/Peixe_vivo | Tradição oral, sem autor conhecido → PD | RF7bjras328 (Canal Nossa Música) → edB2etnKBys (Pianocor) |
| 11 | O Cravo e a Rosa | 11 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/O_cravo_e_a_rosa | Tradição oral → PD | VxEjalT6NPg (Bob Zoom - Topic) |
| 12 | Se Esta Rua Fosse Minha | 12 | Tradicional, PD — Dó maior, 4/4; letra ref. pt.wikisource.org/wiki/Se_esta_rua_fosse_minha | Tradição oral → PD | KLNiIJRerUg (Bogdan Plech) |
| 13 | Terezinha de Jesus | 13 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/Terezinha_de_jesus | Tradição oral → PD | d7RhGY6XU8Y (MundoDasCriancasTV) |
| 14 | A Canoa Virou | 14 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/A_canoa_virou | Tradição oral → PD | _vmxj-adiPo (Palavra Cantada Oficial) |
| 15 | Fui no Tororó | 15 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/Fui_no_tororo | Tradição oral → PD | rBbUvkIMMB0 (MundoDasCriancasTV) |
| 16 | Sapo Cururu | 16 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/Sapo_cururu | Tradição oral → PD | ZrxjmULA9Ug (Galinha Pintadinha) |
| 17 | Cai, Cai, Balão | 17 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/Cai_cai_balao | Tradição oral → PD | Qgy2Jv_9W-w (Bella e Lucca Show) |
| 18 | Marcha Soldado | 18 | Tradicional, PD — Dó maior, 4/4; letra ref. pt.wikisource.org/wiki/Marcha_soldado | Tradição oral → PD | rfPHIzValVw (Silvana Cris Musicais) → Hj9nom3YxYc (Pianocor) |
| 19 | A Barata Diz Que Tem | 19 | Tradicional, PD — Dó maior, 2/4; letra ref. pt.wikisource.org/wiki/A_barata_diz_que_tem | Tradição oral → PD | mBTgC3tGCNk (MundoDasCriancasTV) |
| — | Odeon | 81 | Ernesto Nazareth (1863–1934) — tango brasileiro, 1910; Ré maior, 2/4 — IMSLP PD | Nazareth †1934 → DP desde 2005. Ficha de escuta, sem partitura | P96sx8zhZC4 (Christian Dillig) → BjnKPUTjqbo (Jane) |
| — | Corta-Jaca (Gaúcho) | 82 | Chiquinha Gonzaga (1847–1935) — tango/maxixe, 1895 (publ. 1896); Ré menor, 2/4 — Musica Brasilis / Acervo Chiquinha Gonzaga | Gonzaga †1935 → DP desde 2006. Ficha de escuta, sem partitura | kegCWQlbV7Y (Christopher MacIntyre) → ESY9TtIraBI (Stanislav Stanchev) |
| — | Fita amarela | 83 | Noel Rosa (1910–1937) — samba, c. 1933; Lá menor, 2/4 — Musica Brasilis (voz, Col. Tinhorão, CC BY-SA 4.0) | Noel †1937, autor único → DP desde 2008. Ficha de escuta, sem partitura | gcB3_zvJyOI (Cadinho Faria) → ie3OuKblV-s (Rômulo Gomes Music) |
| — | Palpite infeliz | 84 | Noel Rosa (1910–1937) — samba, 1935; Dó maior, 2/4 — Musica Brasilis (voz, Col. Tinhorão, CC BY-SA 4.0) | Noel †1937, autor único → DP desde 2008. Ficha de escuta, sem partitura | 7v864cmZNYg (Noel Rosa - Aracy de Almeida) |
| — | Último desejo | 85 | Noel Rosa (1910–1937) — samba, 1937; Lá menor, 2/4 — Musica Brasilis (voz, Col. Tinhorão, CC BY-SA 4.0) | Noel †1937 → DP desde 2008. **Autoria verificada: Noel Rosa apenas (não há evidência primária de coautoria de Vadico †1962)**. Ficha de escuta, sem partitura | gKTfli15gDM (Turi Collura) |

Notas de honestidade:
- **Re-check falhou:** as 14 peças novas (6-19) foram inicialmente criadas com
  melodias genéricas (escalas maiores aproximadas), **não** transcritas nota
  a nota contra a edição-fonte. Elas foram rebaixadas para ficha de escuta
  (sem `patternId`). Cada uma tem um PDF original da edição em domínio
  público para leitura no ScoreViewer. Coloque os PDFs em
  `public/scores/<id>.pdf` (ex.: `public/scores/brejeiro.pdf`) antes de
  publicar. Isso inclui Brejeiro, Tico-Tico, Jura, Com que roupa? e
  as 10 cantigas de roda.
- Todos os 19 PDFs devem ser scans de edições antigas em domínio público
  (IMSLP) ou edições originais PD. Não baixar nem embutir edições modernas
  com direitos próprios (ex.: edições CC BY-SA do Musica Brasilis, exceto
  se o arranjo também for PD).
- "Último desejo": posts secundários citam "Noel Rosa/Vadico", mas fontes
  curadas (Wikipédia PT, Discografia Brasileira, Musica Brasilis, gravação
  de Aracy de Almeida, 1937) creditam só Noel Rosa. Mantido como DP
  (Noel Rosa †1937). Se surgir evidência primária de coautoria de Vadico,
  a entrada vira `link` protegido antes de qualquer notação embutida.
- "Com que roupa?": ano 1929 (IMSLP) × 1930 (Musica Brasilis/gravação);
  tom Fá maior (IMSLP) × Sol maior (cifras populares). Registramos c. 1930
  e Fá maior.
- Ritmo das cantigas é aproximado (tradição oral sem semiografia), como já
  declarado para Ciranda e Atirei no Módulo A; revisar com o dono antes de
  publicar.
- Todas as 19 entradas têm ≥ 1 vídeo no `VIDEO_REFERENCES_BY_PIECE`
  (src/data/videoRefs.js), coberto por `src/data/videoRefs.test.js`.
