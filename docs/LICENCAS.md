# Licenças e conteúdo do piloto

Este documento registra de onde vem cada conteúdo do 12 Notas e sob qual
licença ele pode ser usado. A regra é simples: o app nunca guarda partitura ou
áudio de obra protegida. O aluno pode anexar o próprio arquivo, que fica
apenas no aparelho dele.

## Piloto da Fase 2

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Ode à Alegria | Melodia simplificada em texto | Beethoven (1824) | Domínio público | 06/11/2026 |
| Yesterday | Metadados + link | Site oficial dos Beatles | Uso pessoal (link) | 06/11/2026 |
| Imagine | Metadados + link | Site oficial de John Lennon | Uso pessoal (link) | 06/11/2026 |
| Garota de Ipanema | Metadados + link | Instituto Antônio Carlos Jobim | Uso pessoal (link) | 06/11/2026 |
| 30 levadas | Padrões rítmicos descritos | Descrição original do projeto | Autoral | 06/11/2026 |
| 5 exercícios do piloto | Catálogo interno | Catálogo do 12 Notas | Autoral | 06/11/2026 |

## Fase 6 — arquivos MIDI do dispositivo

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Arquivos `.mid`/`.midi` que o aluno abre no app | Arquivo pessoal anexado à peça do repertório | Aparelho do aluno | Arquivo pessoal (fica só no aparelho; não entra no backup JSON) | 16/11/2026 |
| PDFs/fotos de partituras que o aluno anexa às peças | Arquivo pessoal anexado à peça do repertório | Aparelho do aluno | Arquivo pessoal (fica só no aparelho; não entra no backup JSON) | 19/11/2026 |

O parser e o conversor de MIDI são próprios (`src/lib/midiFile.js`,
`src/lib/midiToPattern.js`); nenhuma biblioteca de MIDI é embutida.
Os PDFs anexados são exibidos no próprio aparelho com a biblioteca
pdf.js (licença Apache-2.0), junto com os módulos WebAssembly que o
pacote distribui (`public/pdfjs-wasm/` — jbig2, openjpeg, qcms, mesma
licença e copyright dos autores do pdf.js) para decodificar as imagens
dos PDFs-scan CCITT/JBig2/JPEG 2000. Nenhuma partitura é copiada ou
redistribuída pelo app; nenhuma letra ou arranjo de terceiros entra
na partitura embutida.

## Amostras de bateria da Fase 3

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Swirly Drums | Amostras de bateria (one-shots) | github.com/sfzinstruments/karoryfer.swirly-drums | CC0 1.0 | 08/11/2026 |
| Virtuosity Drums | Amostras de bateria (one-shots) | github.com/sfzinstruments/virtuosity_drums | CC0 1.0 | 08/11/2026 |

O crossstick da bossa vem do Virtuosity Drums e é compartilhado entre os dois
kits. Nenhum loop ou trecho musical é usado: o app sequencia amostras isoladas
ao vivo, no andamento do metrônomo.

### Itens do catálogo de peças

| Peça | Fonte | Licença |
|---|---|---|
| Ode à Alegria | Melodia em texto | Domínio público |
| Für Elise | Metadados | Domínio público |
| Greensleeves | Metadados | Domínio público |
| Minueto em Sol | Metadados | Domínio público |
| Clair de Lune | Metadados | Domínio público |
| The Entertainer | Metadados | Domínio público |
| Brilha, Brilha, Estrelinha | Melodia em texto | Domínio público |
| Yesterday | Link para fonte oficial | Uso pessoal (link) |
| Imagine | Link para fonte oficial | Uso pessoal (link) |
| Garota de Ipanema | Link para fonte oficial | Uso pessoal (link) |

## Levadas do piloto

As três levadas do piloto são descrições rítmicas originais, sem trecho de
música protegida:

| Id | Nome | Estilo | Duração sugerida |
|---|---|---|---|
| `levada-01` | Pulsos de semínima | Pop/Rock | 5 min |
| `levada-02` | Baixo e acorde (oom-pah) | Pop/Folk | 5 min |
| `levada-04` | Blues básico 12 compassos | Blues | 8 min |

## Exercícios do piloto

Todos são orientações originais do catálogo interno:

| Id | Nome |
|---|---|
| `aq-alongamento` | Alongamento e soltura das mãos |
| `tec-escala-maior` | Escala maior (2 oitavas) |
| `tec-arpejo` | Arpejo de tríade |
| `lei-primeira-vista` | Leitura à primeira vista |
| `rep-trecho` | Trecho da música em estudo |

## Conteúdo de referência

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Acordes, fórmulas, símbolos, progressões e técnicas | Referência para texto próprio | pianochord.org | Uso educacional não-comercial com atribuição | 10/11/2026 |

O conteúdo do pianochord.org foi usado **apenas como referência**: o texto foi
escrito do zero, em português, e nenhum diagrama, áudio ou trecho literal foi
copiado. Cada lição e cada dado de referência registra a fonte.

## Bibliotecas de terceiros

| Conteúdo | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| VexFlow + fonte Bravura | Biblioteca de notação musical (pentagrama) | vexflow.com | MIT | 14/11/2026 |

## Trilha Brasil de Raiz

Repertório da trilha brasileira de raiz. Regra: obra em domínio público
no Brasil — vida+70, contado de 1º de janeiro do ano seguinte ao
falecimento (Lei 9.610/98, art. 41). Embutidas entram só melodia + cifra;
letras nunca entram; harmonizações e edições modernas seguem a linha
vermelha do spec (edição Musica Brasilis = CC BY-SA 4.0 + atribuição;
preferir a edição original via IMSLP). Verificação completa em
`docs/trilha-brasil-de-raiz-verificacao.md` (acesso 15/11/2026).

O app embute só melodia + cifra própria. Ciranda e Atirei são arranjos
próprios de cantigas de roda tradicionais (PD). O Hino é melodia PD de
Silva (arranjo de Nepomuceno), transcrita a partir das fontes consultadas
na verificação (cifra melódica de Joanir confrontada com as correções de
Zero Hora e com o ENADE — ver `docs/trilha-brasil-de-raiz-verificacao.md`);
o link in-app aponta para a edição Musica Brasilis (CC BY-SA 4.0 +
atribuição ao Instituto Musica Brasilis), sem copiar nada dessa edição
para dentro do app. Nenhuma letra é embutida. A fonte definitiva das
cantigas é a tradição oral (sem autor) — o Wikisource citado abaixo só traz
a letra e serve de registro, não de partitura.

| Peça | Tipo | Fonte | Licença | Data |
|---|---|---|---|---|
| Ciranda Cirandinha | Melodia + cifra (arranjo próprio) | Cantiga de roda tradicional — pt.wikisource.org/wiki/Ciranda_cirandinha | Domínio público (tradicional) | 15/11/2026 |
| Atirei o pau no gato | Melodia + cifra (arranjo próprio) | Cantiga de roda tradicional — pt.wikisource.org/wiki/Atirei_o_pau_no_gato | Domínio público (tradicional) | 15/11/2026 |
| Lua Branca (modinha da *Forrobodó*) | Melodia + cifra (arranjo próprio, cifra própria) | Chiquinha Gonzaga (1847–1935) — composição 1911; libreto Peixoto/Bettencourt (†1973/1941) **não** embutido; harmonização J. Octaviano (†1962) **nunca**; referência: Acervo Digital Chiquinha Gonzaga — `lua-branca_piano.pdf` (Edição E. A. M. nº 497; ©2016 Acervo Digital) e `lua-branca_piano_cifra.pdf`, observados no arquivo pessoal em 18/11/2026 | Domínio público — Brasil (vida+70) — Gonzaga †1935 — melodia medida nota a nota; cifra própria; letra não embutida | 18/11/2026 |
| Ó Abre Alas (Marcha Carnavalesca) | Melodia + cifra (arranjo próprio, cifra própria) | Chiquinha Gonzaga (1847–1935) — gênero marcha carnavalesca, comp. 1899; referência: Acervo Digital Chiquinha Gonzaga — `o-abre-alas_canto-e-piano_cifra.pdf` (©2011 Acervo Digital), observado no arquivo pessoal em 18/11/2026 | Domínio público — Brasil (vida+70) — Gonzaga †1935 — melodia medida nota a nota; cifra própria; letra não embutida | 18/11/2026 |
| Hino Nacional Brasileiro | Melodia + cifra | F. M. da Silva (†1865); letra de Duque-Estrada (†1927) fora do app; arranjo vocal de Nepomuceno (†1920); verificação completa em `docs/trilha-brasil-de-raiz-verificacao.md`; link in-app: Musica Brasilis — edição CC BY-SA 4.0 (atribuição ao Instituto Musica Brasilis) — musicabrasilis.org.br/pt-br/partituras/francisco-manuel-da-silva-hino-nacional-0/ | Domínio público — Brasil (vida+70) — Silva †1865, Duque-Estrada †1927, arr. Nepomuceno †1920 — melodia embutida, letra não embutida | 15/11/2026 |
| Garota de Ipanema | Metadados + link | Instituto Antônio Carlos Jobim — jobim.org (catálogo do app; já registrado em 06/11/2026). (re-verificação de 15/11/2026; manter 1 registro só — esta é a entrada vigente para a trilha) | Uso pessoal (link); obra protegida (Jobim †1994; Vinicius †1980) | 15/11/2026 |
| Carinhoso | Metadados + link | Musica Brasilis — musicabrasilis.org.br/pt-br/partituras/pixinguinha-carinhoso/ | Uso pessoal (link); obra protegida no Brasil até 2037/2044 (João de Barro †1966; Pixinguinha †1973) | 15/11/2026 |
| Chôros nº 1 | Metadados + link | IMSLP — imslp.org/wiki/Chôros_No.1,_W161_(Villa-Lobos,_Heitor) | Uso pessoal (link); obra protegida no Brasil até 2030 (Villa-Lobos †1959) | 15/11/2026 |
| Marina | Metadados + link | Dorival Caymmi (1914–2008) — Musica Brasilis (hospedada com autorização do Instituto Antonio Carlos Jobim) — musicabrasilis.org.br/pt-br/partituras/dorival-caymmi-marina/ | Uso pessoal (link); obra protegida (Caymmi †2008); nunca notação embutida | 15/11/2026 |
| Brejeiro | PDF embutido (partitura) | Ernesto Nazareth (1863–1934) — tango brasileiro, 1893; 1ª ed. Fontes & Cia. (PD) — imslp.org/wiki/Brejeiro_(Nazareth,_Ernesto) ; `public/scores/brejeiro.pdf` | Domínio público — Brasil (vida+70) — Nazareth †1934 — PDF da edição de 1893 em PD; letra não embutida na ficha; melodia no motor não exigida | 10/12/2026 |
| Tico-Tico no Fubá | PDF embutido (partitura) | Zequinha de Abreu (1880–1935) — choro, 1917; IMSLP scan PD — imslp.org/wiki/Tico-Tico_no_fub%C3%A1_(Abreu,_Zequinha) ; `public/scores/tico-tico-no-fuba.pdf` | Domínio público — Brasil (vida+70) — Zequinha †1935 — PDF da edição PD; letra de Eurico Barreiros não embutida | 10/12/2026 |
| Jura | PDF embutido (partitura) | Sinhô (1888–1930) — samba primordial, 1928; edição PD — `public/scores/jura.pdf`; referência Musica Brasilis (voz+piano, Col. Tinhorão, CC BY-SA 4.0, **não** embutida) — musicabrasilis.org.br/pt-br/partituras/sinho-jura | Domínio público — Brasil (vida+70) — Sinhô †1930 — PDF da edição-fonte PD; letra não embutida; edição Musica Brasilis CC BY-SA não usada | 10/12/2026 |
| Com que roupa? | PDF embutido (partitura) | Noel Rosa (1910–1937) — samba, c. 1930; Musica Brasilis, editoração Marcílio Lopes (Instituto Moreira Salles) — musicabrasilis.org.br/pt-br/partituras/noel-rosa-com-que-roupa/ ; obra em domínio público (Noel Rosa †1937); `public/scores/com-que-roupa.pdf` | Obra PD + edição **CC BY-SA 4.0** (Instituto Musica Brasilis); atribuição: Noel Rosa + Marcílio Lopes + Instituto Moreira Salles + Musica Brasilis; licença creativecommons.org/licenses/by-sa/4.0/ ; mudanças na cópia embutida: nenhuma; obra musical permanece PD | 07/12/2026 |
| Peixe Vivo | PDF embutido (partitura) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/Peixe_vivo ; `public/scores/peixe-vivo.pdf` | Domínio público (tradicional) — PDF da edição-fonte PD; letra não embutida; melodia no motor não exigida | 10/12/2026 |
| O Cravo e a Rosa | PDF embutido (partitura) | Fac-símile de Alexina de Magalhães Pinto, *Cantigas das creanças e do povo e danças populares* (1911), p. 69/70 — BBM/USP digital.bbm.usp.br/handle/bbm/7999 ; letra referência pt.wikisource.org/wiki/O_cravo_e_a_rosa ; `public/scores/o-cravo-e-a-rosa.pdf` | Domínio público — cantiga tradicional + obra publicada em 1911; fac-símile BBM/USP; cópia de página integral extraída do fac-símile, sem retoque nem mudança; letra na partitura-fonte (não há cifra própria) | 07/12/2026 |
| Se Esta Rua Fosse Minha | Metadados + link (ficha de escuta) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/Se_esta_rua_fosse_minha | Domínio público (tradicional) — ficha de escuta, melodia NÃO transcrita nota a nota da tradição oral; letra não embutida; sem partitura embutida nesta rodada | 04/12/2026 |
| Terezinha de Jesus | PDF embutido (partitura) | Fac-símile de Alexina de Magalhães Pinto, *Cantigas das creanças e do povo e danças populares* (1911), p. 64 — BBM/USP digital.bbm.usp.br/handle/bbm/7999 ; letra referência pt.wikisource.org/wiki/Terezinha_de_jesus ; `public/scores/terezinha-de-jesus.pdf` | Domínio público — cantiga tradicional + obra publicada em 1911; fac-símile BBM/USP; cópia de página integral extraída do fac-símile, sem retoque nem mudança | 07/12/2026 |
| A Canoa Virou | Metadados + link (ficha de escuta) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/A_canoa_virou | Domínio público (tradicional) — ficha de escuta, melodia NÃO transcrita nota a nota da tradição oral; letra não embutida; sem partitura embutida nesta rodada | 04/12/2026 |
| Fui no Tororó | Metadados + link (ficha de escuta) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/Fui_no_tororo | Domínio público (tradicional) — ficha de escuta, melodia NÃO transcrita nota a nota da tradição oral; letra não embutida; sem partitura embutida nesta rodada | 04/12/2026 |
| Sapo Cururu | PDF embutido (partitura) | Fac-símile de Alexina de Magalhães Pinto, *Cantigas das creanças e do povo e danças populares* (1911), p. 41 — BBM/USP digital.bbm.usp.br/handle/bbm/7999 ; letra referência pt.wikisource.org/wiki/Sapo_cururu ; `public/scores/sapo-cururu.pdf` | Domínio público — cantiga tradicional + obra publicada em 1911; fac-símile BBM/USP; cópia de página integral extraída do fac-símile, sem retoque nem mudança | 07/12/2026 |
| Cai, Cai, Balão | Metadados + link (ficha de escuta) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/Cai_cai_balao | Domínio público (tradicional) — ficha de escuta, melodia NÃO transcrita nota a nota da tradição oral; letra não embutida; sem partitura embutida nesta rodada | 04/12/2026 |
| Marcha Soldado | Metadados + link (ficha de escuta) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/Marcha_soldado | Domínio público (tradicional) — ficha de escuta, melodia NÃO transcrita nota a nota da tradição oral; letra não embutida; sem partitura embutida nesta rodada | 04/12/2026 |
| A Barata Diz Que Tem | Metadados + link (ficha de escuta) | Cantiga de roda tradicional — PD; letra referência pt.wikisource.org/wiki/A_barata_diz_que_tem | Domínio público (tradicional) — ficha de escuta, melodia NÃO transcrita nota a nota da tradição oral; letra não embutida; sem partitura embutida nesta rodada | 04/12/2026 |
| Odeon | PDF embutido (partitura) | Ernesto Nazareth (1863–1934) — tango brasileiro, 1910; IMSLP PD — imslp.org/wiki/Odeon_(Nazareth,_Ernesto) ; `public/scores/odeon.pdf` | Domínio público — Brasil (vida+70) — Nazareth †1934 — PDF da edição PD; melodia no motor não transcrita | 10/12/2026 |
| Corta-Jaca (Gaúcho) | PDF embutido (partitura) | Chiquinha Gonzaga (1847–1935) — tango/maxixe, 1895 (publ. 1896); Musica Brasilis / Acervo Chiquinha Gonzaga — musicabrasilis.org.br/pt-br/partituras/chiquinha-gonzaga-corta-jaca ; `public/scores/corta-jaca.pdf` | Domínio público — Brasil (vida+70) — Gonzaga †1935 — PDF da edição PD; melodia no motor não transcrita | 10/12/2026 |
| Fita amarela | PDF embutido (partitura) | Noel Rosa (1910–1937) — samba, c. 1933; Musica Brasilis, editoração Thiago Rocha (Instituto Moreira Salles / Coleção José Ramos Tinhorão) — musicabrasilis.org.br/pt-br/partituras/noel-rosa-fita-amarela/ ; `public/scores/fita-amarela.pdf` | Obra PD + edição **CC BY-SA 4.0** (Instituto Musica Brasilis); atribuição: Noel Rosa + Thiago Rocha + Instituto Moreira Salles + Coleção José Ramos Tinhorão + Musica Brasilis; mudanças na cópia embutida: nenhuma; obra musical permanece PD | 07/12/2026 |
| Palpite infeliz | PDF embutido (partitura) | Noel Rosa (1910–1937) — samba, 1935; Musica Brasilis, editoração Thiago Rocha (Instituto Moreira Salles / Coleção José Ramos Tinhorão) — musicabrasilis.org.br/pt-br/partituras/noel-rosa-palpite-infeliz/ ; `public/scores/palpite-infeliz.pdf` | Obra PD + edição **CC BY-SA 4.0** (Instituto Musica Brasilis); atribuição: Noel Rosa + Thiago Rocha + Instituto Moreira Salles + Coleção José Ramos Tinhorão + Musica Brasilis; mudanças na cópia embutida: nenhuma; obra musical permanece PD | 07/12/2026 |
| Último desejo | PDF embutido (partitura) | Noel Rosa (1910–1937) — samba, 1937; Musica Brasilis, editoração Thiago Rocha (Instituto Moreira Salles / Coleção José Ramos Tinhorão) — musicabrasilis.org.br/pt-br/partituras/noel-rosa-ultimo-desejo/ ; `public/scores/ultimo-desejo.pdf` | Obra PD + edição **CC BY-SA 4.0** (Instituto Musica Brasilis); atribuição: Noel Rosa + Thiago Rocha + Instituto Moreira Salles + Coleção José Ramos Tinhorão + Musica Brasilis; mudanças na cópia embutida: nenhuma; obra musical permanece PD; autoria sem Vadico, verificada | 07/12/2026 |

Nenhuma das peças acima embute áudio; letra só pode entrar em domínio
público; nenhum arranjo moderno de autor vivo/protegido. As edições
**CC BY-SA 4.0** embutidas (Musica Brasilis) exigem atribuição e, em
redistribuição de derivados, mesma licença CC BY-SA; ver registro em
`src/data/pdScores.js`. As quatro de link permanecem sem notação no app até a
obra cair em DP (Carinhoso: 2044; Chôros nº 1: 2030; Marina: 2079;
Garota de Ipanema: 2065). O `trailOrder` 91 do Garota de
Ipanema e o `collection: "brasil-de-raiz"` entraram na Fase 1. Lua Branca e
Atraente (candidatas da Fase 0) **não** entraram na Fase 1 — ver
`docs/trilha-brasil-de-raiz-verificacao.md`, seção "Estado final da Fase 1".

**PDFs de partitura (Módulo B):** as peças registradas em
`src/data/pdScores.js` (`PD_PDFS`) têm um PDF para leitura no ScoreViewer.
Coloque os arquivos em `public/scores/<id>.pdf` (ex.: `public/scores/brejeiro.pdf`);
o teste `src/data/pdScores.test.js` falha se uma entrada registrada não
tiver arquivo em `public/scores` com assinatura `%PDF`.

Fonte preferida: scans de edições antigas em domínio público (IMSLP,
BBM/USP, BnF/Gallica). Quando a obra está em domínio público mas não há
edição antiga localizada, é permitido embutir a **edição publicada pelo
Instituto Musica Brasilis sob CC BY-SA 4.0**, com atribuição explícita
(obra + compositor + editor + instituição + licença + fonte + indicação
de que não houve mudanças), conforme autorização do dono em 07/12/2026.
Casos atuais em CC BY-SA 4.0 (obra PD + edição CC BY-SA; editoração sob
o Instituto Moreira Salles / Coleção José Ramos Tinhorão, publicada pela
Musica Brasilis; cópia verbatim, sem alterações):
- *Com que roupa?* — editoração Marcílio Lopes;
- *Fita amarela*, *Palpite infeliz*, *Último desejo* (Noel Rosa) —
  editoração Thiago Rocha.

Cantigas de roda em PDF: *O Cravo e a Rosa*, *Terezinha de Jesus*,
*Sapo Cururu* (fac-símiles de Alexina de Magalhães Pinto, *Cantigas das
creanças e do povo e danças populares*, 1911, pp. 69–70 / 64 / 41;
Biblioteca Brasiliana Guita e José Mindlin/USP; cópia de página integral,
sem retoque); *Peixe Vivo* (fac-símile PD); já em PDF em PD: *Brejeiro*,
*Tico-Tico no Fubá*, *Jura*, *Odeon*, *Corta-Jaca*.

Sem scan em domínio público localizado (ficha de escuta, sem PDF):
*Se Esta Rua Fosse Minha*, *A Canoa Virou*, *Fui no Tororó*,
*Cai, Cai, Balão*, *Marcha Soldado*, *A Barata Diz Que Tem*. Peças sem
PDF registrado não mostram o botão "Ver partitura (PDF)".
**Fase 2 (18/11/2026):** Lua Branca entra `trailOrder` 4 e Ó Abre Alas
(escolha do dono, substituindo a Atraente) entra em `trailOrder` 5 —
ver `docs/trilha-brasil-de-raiz-verificacao.md` (correção do compasso de
Lua Branca para 2/4 e registro da Ó Abre Alas).

## Regras

1. **Obra protegida não entra como partitura ou áudio.** Nada de melodia,
   cifra completa ou gravação de música com direitos autorais dentro do app.
2. **Obra protegida pode entrar como metadados + link.** Título, compositor,
   tom, BPM e um link para uma fonte legal são permitidos; o link precisa ser
   verificado antes de publicar.
3. **Arquivo pessoal fica no aparelho.** PDF ou imagem anexados pelo aluno vão
   para o IndexedDB local, com limite de 10 MB por arquivo, e não entram no
   backup JSON.
4. **Domínio público exige conferência.** A obra em si precisa estar em domínio
   público no país do aluno; gravações e edições modernas podem ter licença
   própria.
5. **Toda entrada nova atualiza esta tabela.** Ao adicionar peça, levada ou
   exercício, registre a fonte e a licença aqui antes do commit.
