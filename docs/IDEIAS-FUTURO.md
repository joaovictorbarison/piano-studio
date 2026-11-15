# 12 Notas — Ideias de evolução: rotinas inteligentes

> **Documento vivo.** Registra ideias aprovadas para o futuro, mas **fora do escopo da Fase 1**.
> Serve para (a) não perder a ideia e (b) tomar decisões de projeto agora que não fechem a porta depois.
> Status: **registrada em 04/11/2026**. A Camada 1 (catálogo de exercícios) já foi implementada
> na F1-06; as demais seguem como planejamento, sem código.
>
> **Atualização de 06/11/2026:** estas ideias foram incorporadas ao
> `docs/PLANO-DESENVOLVIMENTO.md` como Fases 2, 3, 4 e 5. Este documento continua
> sendo o **banco de ideias** e a justificativa de cada uma; o plano é quem define
> ordem, dependências e critérios de aceite.
>
> **Atualização de 15/11/2026:** nova seção 15 — lembrete de repertório parado
> ("há X dias sem tocar") e lembretes de retomada.

---

## 1. A ideia em uma frase

Em vez de o aluno **digitar** cada exercício, ele **escolhe** de um catálogo; o app **monta** a rotina a partir do tempo disponível e do nível; e, quando houver partituras, o app **liga** cada bloco da rotina às músicas reais e **sugere exercícios auxiliares** com base na análise da música.

---

## 2. Por que isso importa

Hoje a criação de rotina é livre: título + exercícios digitados. Isso é rápido, mas tem três limites:

| Limite de hoje | Consequência |
|---|---|
| Cada exercício é texto solto | O app não sabe *o que* é aquilo (escala? arpejo? leitura?) |
| O aluno precisa saber montar a rotina | Iniciante não sabe distribuir 30 min |
| Nada conecta rotina ↔ música estudada | O tempo de "Repertório" não aponta para nenhuma partitura |

A ideia resolve os três: **estrutura** (tipo de exercício), **orientação** (sugestão automática) e **conexão** (música ↔ exercício ↔ teoria).

---

## 3. Camadas de evolução (da mais simples à mais ambiciosa)

Cada camada é útil sozinha. A ordem foi escolhida para que **cada uma entregue valor** sem depender da seguinte.

### Camada 1 — Catálogo de exercícios (perto, junto com F1-05/F1-06)

**Status:** implementada em 04/11/2026 (`src/data/exerciseCatalog.js`, 27 exercícios; seletor no
editor de rotina com busca e filtro por categoria).

**O que:** ao criar uma rotina, o aluno pode **selecionar** exercícios de uma lista pronta, além de ainda poder digitar um livre.

Lista inicial sugerida (curada, sem depender de música específica):

| Categoria | Exemplos |
|---|---|
| Aquecimento | alongamento das mãos, notas longas, independência de dedos |
| Técnica | escalas maiores/menores, arpejos, acordes quebrados, Hanon (domínio público) |
| Leitura | leitura à primeira vista, solfejo rítmico |
| Repertório | trecho da música, mãos separadas, trecho lento, polimento |
| Teoria | ciclo das quintas, campo harmônico, intervalos |
| Criatividade | improvisação sobre base, composição curta |

**Como funciona:** cada exercício do catálogo tem `nome`, `categoria`, `duração sugerida` e `orientação curta`. Ao selecionar, o aluno ajusta os minutos.

**O que já precisa existir:** o modelo de dados da rotina (F1-01) precisa aceitar um **tipo** e um **vínculo opcional** com o catálogo — mesmo que o catálogo ainda não exista.

**Decisão de projeto (importante):**
> Um item de rotina guarda **duas coisas**: o `exerciseId` (vínculo, opcional) **e** uma **cópia do nome**.
> Motivo: se o catálogo mudar ou o exercício for removido, a rotina e o histórico antigo continuam legíveis. Isso se chama **snapshot** (foto do dado no momento do uso).

**Risco:** catálogo vazio ou mal curado dá sensação de "app incompleto". Mitigação: começar com ~20 exercícios realmente úteis, revisados com o Prof. Wilson *quando ele entrar no projeto*.

**Tamanho:** P/M — depende só de dados + um seletor na tela.

---

### Camada 2 — Meus exercícios (reaproveitar o que o aluno já digitou)

**O que:** todo exercício digitado à mão entra automaticamente em "Meus exercícios", com contagem de uso. Da próxima vez, aparece para selecionar.

**Como funciona:** ao salvar uma rotina, os nomes novos viram registros do catálogo pessoal (`source: "user"`). Sugestões ordenadas por frequência e recência.

**Por que separar do catálogo oficial:** o catálogo curado é igual para todos (e o professor pode atribuir); "Meus exercícios" é pessoal e evolui sozinho.

**Conceito de aprendizagem:** deduplicação (evitar "Escala" e "escala" como coisas diferentes) e normalização de texto.

**Tamanho:** P.

---

### Camada 3 — Gerador de rotina por tempo e nível

**O que:** o aluno informa **quanto tempo tem** (ex.: 30 min) e **o nível** (iniciante, básico, intermediário, avançado — definido pelo aluno ou, no futuro, pelo professor). O app **monta uma rotina** distribuindo o tempo entre as categorias.

**Como funciona (regra, não "IA"):** uma tabela de proporções por nível.

| Nível | Aquecimento | Técnica | Leitura | Repertório | Teoria |
|---|---|---|---|---|---|
| Iniciante | 20% | 25% | 15% | 30% | 10% |
| Básico | 15% | 25% | 10% | 40% | 10% |
| Intermediário | 10% | 20% | 10% | 50% | 10% |
| Avançado | 10% | 15% | 5% | 60% | 10% |

O aluno **revisa e ajusta** antes de aceitar. A sugestão nunca salva sozinha.

**Por que regra e não IA:** é previsível, explicável ("por que 9 min de técnica?") e não inventa exercícios inexistentes. IA generativa pode entrar depois, para *escolher dentro* do catálogo, mas a distribuição de tempo deve continuar determinística.

**Pré-requisitos:** Camadas 1 e 2; campo `level` no perfil; campo `targetMinutes` na rotina.

**Tamanho:** M.

---

### Camada 4 — Bloco de repertório ligado às músicas

**O que:** quando o aluno adiciona um bloco "Repertório — 15 min", ele escolhe **quais músicas** vai tocar, a partir do repertório/partituras já cadastrados.

**Como funciona:** o item de rotina ganha uma lista de `pieceIds`. Na sessão, a tela mostra o nome da música e um atalho para abrir a partitura.

**Pré-requisitos:** Fase 2 (repertório e partituras) precisa existir primeiro. Este é o **primeiro ponto que depende de outra fase**, por isso não pode ser adiantado.

**Ganho colateral:** o histórico passa a responder "quanto tempo dediquei a esta música?", que é uma métrica muito mais útil que "minutos totais".

**Tamanho:** M (o vínculo é simples; o valor está na tela de repertório).

---

### Camada 5 — Análise da partitura e sugestão de exercícios auxiliares

**O que:** o app olha a música e sugere exercícios que **preparam** aquele trecho. Exemplo do João: música em **Mi menor** → sugere escala de Mi menor, arpejo de Mi menor, e um cartão de teoria sobre a tonalidade.

**Como funciona — em duas trilhas, com honestidade técnica:**

| Entrada | Viabilidade | O que dá para extrair |
|---|---|---|
| **MusicXML / MIDI** | Alta | tonalidade, compasso, andamento, notas, intervalos, dificuldade estimada |
| **PDF / imagem** | Baixa a média | exigiria **OMR** (reconhecimento óptico de partitura), que erra muito e é caro de manter |
| **Digitado pelo aluno** | Alta (mas manual) | o aluno informa tonalidade e nível ao cadastrar a música |

**Recomendação:** não prometer análise de PDF/imagem. Começar por **(a)** o aluno informa a tonalidade ao cadastrar e **(b)** MusicXML quando a Fase 8/P3 chegar. A "análise" da Camada 5, no início, é uma **regra musicológica**, não um modelo de IA:

```
tonalidade = Mi menor
  → escala de Mi menor (natural, harmônica)
  → arpejo de Mi menor
  → cadência i–iv–V–i
  → cartão de teoria: relativa maior (Sol maior), armadura (1 sustenido)
```

Isso é **determinístico e verificável** — e é justamente o tipo de coisa que um professor aprovaria.

**Riscos:**
- OMR é um projeto dentro do projeto. Se entrar, entra como experimento isolado, com aviso claro de limitações.
- Sugestão errada por tonalidade mal informada. Mitigação: mostrar sempre "com base na tonalidade informada" e permitir corrigir.
- Expectativa do aluno: a sugestão é **apoio**, não substitui o professor.

**Tamanho:** M (regras + teoria) e **Grande** se incluir OMR.

---

## 4. Efeito no que vamos construir agora (F1-05/F1-06)

Não vamos implementar o catálogo agora, mas a **estrutura** já nasce compatível. Ajustes pequenos e baratos:

| Item | Hoje | Passa a ter |
|---|---|---|
| `RoutineItem` | `name`, `minutes`, `notes` | + `exerciseId` (opcional), + `category` (opcional), + `pieceIds` (vazio por enquanto) |
| `Routine` | `title`, `description`, `items` | + `level` (opcional), + `targetMinutes` (opcional) |
| `Settings` | `userName`, `theme` | + `level` (opcional) |
| Catálogo | — | constante local `EXERCISE_CATALOG` (só leitura), já usada para autocompletar |

**Regra de ouro:** campo opcional não quebra dados antigos. O app continua lendo o que já está salvo.

---

## 5. Ordem sugerida no roadmap

| Camada | Fase sugerida | Depende de |
|---|---|---|
| 1. Catálogo | Fase 1 (Sprint 2, junto de F1-06) — ✅ feito | nada |
| 2. Meus exercícios | Fase 4 (rotinas inteligentes) | Camada 1 |
| 3. Gerador por tempo/nível | Fase 4 (rotinas inteligentes) | Camadas 1–2 |
| 4. Repertório ligado | Fase 2 (repertório e levadas) | Catálogo de peças |
| 5a. Sugestão por tonalidade informada | Fase 4 | Camada 4 |
| 5b. MusicXML / OMR | Fase 8 (futuro/P3) | 5a + MusicXML |

---

## 6. Perguntas em aberto (para decidir quando chegar a hora)

1. O catálogo inicial deve ser **curado por você** ou copiado de um método (Hanon, Beyer, Czerny — domínio público)?
2. Nível: **você escolhe** ou o app **infere** pela sua prática? (Inferir é frágil; escolher é honesto.)
3. O gerador deve **substituir** a rotina atual ou **criar uma nova** a partir dela?
4. Quando o professor entrar: ele atribui rotina **do catálogo dele** ou **do catálogo do aluno**?
5. Vale a pena OMR algum dia, ou MusicXML + digitação manual cobrem o caso?

---

## 7. O que NÃO prometer

- Que o app "ouve" a partitura em PDF e entende tudo.
- Que a sugestão substitui o professor.
- Prazo para OMR ou para análise de áudio.
- Que o gerador acerta o nível do aluno sem ele informar.

---

## 8. Ideias para o metrônomo (depois da F1-18)

O metrônomo da Fase 1 é intencionalmente simples: BPM, compasso, volume e
acento no primeiro tempo. Ideias para evoluir sem complicar o básico:

1. **Lembrar os ajustes** — ✅ implementado na F1-18: a sessão guarda
   BPM/compasso/volume e a próxima sessão da mesma rotina começa com eles.
   Evolução: lembrar por **exercício**, e não só por rotina.
2. **Tap tempo** — tocar algumas vezes no botão e o app calcula o BPM.
3. **Subdivisões** — colcheias e tercinas (um clique mais suave entre os tempos).
4. **Contagem de entrada** — um compasso de preparação antes de começar.
5. **Sons diferentes** — madeira, campainha, eletrônico; e modo silencioso com
   apenas o destaque visual.
6. **Vincular ao exercício** — o exercício pode sugerir um BPM inicial e o app
   registrar o BPM usado na sessão.
7. **Modo tela cheia** — números grandes para enxergar de longe, com o celular
   apoiado no piano.

Nada disso entra antes de F1-21 a F1-24. A regra continua: primeiro o app
confiável, depois os extras.

---

## 9. Visualização de exercícios (partitura + teclado tipo Synthesia)

### O que é

Ao sugerir um exercício auxiliar na rotina (ex.: "estude a escala de Sol maior"), o
app mostra **mais que texto**: exibe uma partitura daquela escala/arpejo/acorde e, opcionalmente, um teclado virtual com notas caindo (estilo Synthesia) para o aluno seguir visualmente.

### Objetivo

Transformar o exercício de "registro textual do que fazer" em algo que o aluno consegue **executar direto na tela**, sem precisar abrir outro app ou procurar no Google.

### Duas opções de visualização

| Opção | O que mostra | Para quem |
|---|---|---|
| **A. Partitura estática** | Pentagrama com as notas do exercício (escala, arpejo, acordes) | Alunos que já leem partitura ou estão aprendendo |
| **B. Teclado com notas caindo** | Notas descem sobre um teclado virtual na hora certa | Iniciantes que ainda não leem partitura fluentemente |

O aluno escolhe qual usar (ou ambas lado a lado).

### Tecnologia sugerida

- **Partitura:** `vexflow` ou `abcjs` (bibliotecas JS que rodam no navegador, sem backend)
- **Teclado virtual:** canvas/SVG com teclas do piano e animação CSS/JS das notas descendo
- **Sincronização:** aproveitar o **metrônomo já existente** (`src/lib/metronome.js`) para ditar o ritmo das notas caindo

### Integração com o domínio

No `domain.js`, um item de rotina/exercício ganharia um campo opcional de notação:

```js
{
  id: "escala-sol-maior",
  type: "scale",
  key: "G major",
  notation: "G A B C D E F# G", // ou MusicXML/ABC no futuro
  fingers: "1 2 3 1 2 3 4 5",   // dedilhado sugerido
  visualType: "sheet" | "falling-notes" | "both"
}
```

### Ordem de implementação sugerida

1. **Parte 1 (média):** partitura estática da escala sugerida (VexFlow/ABCjs). Baixa dependência, alto valor.
2. **Parte 2 (média-alta):** teclado virtual com notas caindo, sincronizado pelo metrônomo.
3. **Parte 3 (alta):** partitura "rolando" sincronizada com áudio/MIDI — deixar para depois, exige detecção de pitch ou Web MIDI.

### O que NÃO prometer

- Que o app "ouça" o piano do aluno pelo microfone e corrija notas em tempo real (muito sensível a ruído e latência).
- Que funcione em todos os navegadores (Web MIDI, por exemplo, não roda no Safari/iOS).

---

## 10. Repertório POP/Rock/Jazz/Blues/Bossa nova/MPB para piano solo

### O que é

Além dos exercícios técnicos clássicos (Hanon, Czerny, escalas), o app deve oferecer um **catálogo de peças populares** — MPB, Bossa nova, Pop, Rock, Jazz e Blues — adaptadas ou arranjadas para **piano solo**. O aluno escolhe uma música do repertório, o app vincula a uma rotina de prática e sugere exercícios auxiliares baseados naquela peça (tom, acordes, ritmo).

### Por que importa

Hoje o aluno de piano popular não tem um caminho estruturado: toca o que acha no YouTube, sem progressão de dificuldade. Um catálogo curado dá ao app um **repertório incremental**, do iniciante ao avançado, com músicas que o aluno realmente quer tocar.

### Sugestões de repertório (por gênero e nível)

#### 🇧🇷 MPB e Bossa nova (piano solo)

| Nível | Artista | Música | Tom sugerido | O que pratica |
|-------|---------|--------|--------------|---------------|
| Iniciante | João Gilberto | "Chega de Saudade" (simplificado) | F maior | Acordes de 7ª menor, bossa nova básica |
| Iniciante | Vinicius de Moraes / Tom Jobim | "Garota de Ipanema" (versão fácil) | F maior | II-V-I, ritmo bossa |
| Iniciante | Toquinho | "Tarde em Itapoã" (simplificado) | Dó maior | Acordes maiores e menores |
| Intermediário | Chico Buarque | "Construção" | Ré menor | Mudanças de compasso, harmonia densa |
| Intermediário | Gilberto Gil | "Expresso 2222" | Sol maior | Ritmos sincopados, região nordestina |
| Intermediário | Caetano Veloso | "Sampa" | Lá menor | Acordes de extensão, modulações |
| Avançado | Tom Jobim | "Wave" | Ré maior | Harmonia jazz, acordes de 9ª, 11ª, 13ª |
| Avançado | Chico Buarque | "Cálice" | Ré menor | Texturas, dinâmica, improvisação |

#### 🎵 Pop/Rock Internacional (piano solo)

| Nível | Artista | Música | Tom sugerido | O que pratica |
|-------|---------|--------|--------------|---------------|
| Iniciante | The Beatles | "Let It Be" | Dó maior | IV-V-I, acompanhamento simples |
| Iniciante | John Lennon | "Imagine" | Dó maior | Arpejos, pedal de sustentação |
| Iniciante | The Beatles | "Yesterday" (simplificado) | F maior | 7ª dominante, voz conduzida |
| Intermediário | The Beatles | "Hey Jude" | F maior | Blues progressivo, padrão I-IV-V |
| Intermediário | John Lennon | "Jealous Guy" | F maior | Balada, acordes de 7ª |
| Intermediário | Queen | "Someone to Love" (piano solo) | F maior | Arpejos quebrados, harmonia pop |
| Avançado | Elton John | "Your Song" | Mi bemol maior | Stride piano, baixo alternado |
| Avançado | Billy Joel | "Piano Man" (solo) | Dó maior | Waltz time, narrativa musical |

#### 🎷 Jazz e Blues (piano solo)

| Nível | Estilo | Exemplo / Música | Tom sugerido | O que pratica |
|-------|--------|------------------|--------------|---------------|
| Iniciante | Blues | Blues de 12 compassos em Dó | Dó maior | I-IV-V, escala blues |
| Iniciante | Jazz | "Autumn Leaves" (simplificado) | Sol menor | II-V-I, walking bass básico |
| Intermediário | Jazz | "Blue Bossa" | Dó menor | Bossa jazz, II-V-I em menor |
| Intermediário | Blues | "Stormy Monday" (T-Bone Walker) | Sol maior | 9ª dominante, turnaround |
| Avançado | Jazz | "Take the A Train" | Dó maior | Ritmo swing, acordes de extensão |
| Avançado | Jazz | "All the Things You Are" | Lá bemol maior | Modulações, círculos de quintas |

### Onde encontrar partituras

| Fonte | O que oferece | Licença / Custo | Observação |
|-------|---------------|-----------------|------------|
| **FUNARE (funarte.gov.br)** | Acervo de música brasileira, algumas partituras liberadas | Varia (algumas em domínio público) | Verificar cada obra; boa para MPB brasileira |
| **IMSLP (imslp.org)** | Partituras de domínio público | Grátis (domínio público) | Ótima para compositores antigos; pouco para MPB moderna |
| **MuseScore** | Partituras enviadas por usuários | Grátis / Pro | Verificar direitos de cada upload |
| **Sheet Music Direct / Musicnotes** | Partituras oficiais licenciadas | Pago | Mais seguro legalmente para músicas com direitos ativos |
| **Arranjo próprio** | Você cria a versão simplificada | Sua autoria | Caminho mais seguro: arranjar você mesmo as músicas |

### ⚠️ Considerações de direitos autorais (importante)

Muitas das músicas sugeridas (Gilberto Gil, Caetano Veloso, Chico Buarque, Beatles, etc.) **ainda estão protegidas por direitos autorais**. O app **não deve** distribuir partituras oficiais sem licença.

**Recomendações práticas:**

1. **Arranjos próprios:** Crie versões simplificadas suas das músicas (harmonia reduzida, tom mais fácil, estrutura curta). O arranjo é sua criação.
2. **Domínio público:** Foque primeiro em obras antigas ou liberadas (ex.: algumas músicas de Tom Jobim podem estar em domínio público dependendo da data e país — verificar).
3. **Link externo:** Em vez de embutir a partitura, o app pode oferecer um link para onde o aluno compra ou acessa legalmente.
4. **FUNARTE:** Verificar se há edital ou acervo com liberação para uso educacional.

### Como integrar ao `piano-studio`

No `domain.js`, um item de rotina de repertório pode vincular a uma peça:

```js
{
  id: "rotina-garota-ipanema",
  title: "Prática: Garota de Ipanema",
  items: [
    {
      exerciseId: "escala-f-maior",
      minutes: 5,
      category: "Técnica",
      pieceIds: ["garota-de-ipanema-easy"] // vínculo com a peça
    },
    {
      exerciseId: "acorde-ii-v-i-f-maior",
      minutes: 5,
      category: "Teoria",
      pieceIds: ["garota-de-ipanema-easy"]
    },
    {
      exerciseId: "trecho-musica",
      minutes: 10,
      category: "Repertório",
      pieceIds: ["garota-de-ipanema-easy"],
      notes: "Estudar compassos 1–8, mãos separadas"
    }
  ]
}
```

Na tela de prática, o app mostra:
- Nome da peça e artista
- Partitura (se disponível e licenciada) ou link para acessar
- Exercícios auxiliares vinculados (escala do tom, acordes da música)
- Metrônomo com BPM sugerido da peça

### Exercícios auxiliares derivados das músicas (exemplo: "Garota de Ipanema")

```
Música: Garota de Ipanema (Tom Jobim / Vinicius de Moraes)
Tom: F maior

📋 Plano de estudo vinculado à música:

1. 🎹 Escala de F maior, 1 oitava — 3 min
   Por quê: a música está em F maior (1 bemol: Si bemol).

2. 🎵 Acorde II–V–I em F maior (Sol menor7 → Dó7 → F maior7) — 4 min
   Por quê: é a progressão harmônica principal da bossa nova.

3. 🎼 Ritmo bossa nova (padrão de acompanhamento) — 5 min
   Por quê: define o gênero; praticar com metrônomo em 90 BPM.

4. 🚀 Primeira frase da melodia, mãos separadas — 5 min
   Por quê: começa na tônica (F) e sobe até a 6ª (Dó).
```

### Ordem de implementação sugerida

| Parte | O que | Complexidade | Depende de |
|-------|-------|--------------|------------|
| 1 | Catálogo de peças com metadados (artista, tom, nível, link) | Baixa | nada |
| 2 | Vincular item de rotina a `pieceIds` | Baixa | Camada 4 (repertório ligado) |
| 3 | Tela de prática mostrando partitura ou link externo | Média | Partitura disponível |
| 4 | Exercícios auxiliares gerados a partir do tom da peça | Média | Regras musicológicas (Camada 5) |
| 5 | Arranjos próprios simplificados para piano solo | Alta | Tempo para criar arranjos |

### O que NÃO prometer

- Partituras oficiais de músicas com direitos ativos (Beatles, Gil, Caetano, etc.) sem licença.
- Que o app toque a música original enquanto o aluno pratica (direitos de áudio).
- Sincronização de partitura com áudio da música original (licenciamento complexo).

---

## 11. Levadas / Padrões Rítmicos para Piano (Pop, Rock, Blues, Bossa, Jazz, Funk)

### O que é

"Levada" é o padrão rítmico que o piano/teclado toca para sustentar uma música — a combinação do baixo/mão esquerda com os acordes/mão direita. Diferente de um exercício de escala (que é técnica pura), a levada é **acompanhamento funcional**: é o que faz o aluno soar como um músico de verdade tocando uma música real.

A ideia é ter um **catálogo de levadas** no app, divididas por nível, com:
- O padrão rítmico exato (mão esquerda + mão direita)
- O estilo (pop, rock, blues, bossa, jazz, funk)
- O tom e a progressão de acordes sugerida
- BPM de prática com metrônomo
- Partitura ou notação simplificada (ABC/MusicXML ou texto rítmico)

---

### 🟢 Nível Iniciante — 10 Levadas

| # | Nome | Estilo | Mão Esquerda | Mão Direita | Tom | BPM | O que pratica |
|---|------|--------|--------------|-------------|-----|-----|---------------|
| 1 | **Pulsos de semínima** | Pop/Rock | Tônica em semínimas (1-2-3-4) | Acordes em semínimas no upbeat | C maior | 70–90 | Estabilidade rítmica, coordenação básica |
| 2 | **Baixo e acorde (oom-pah)** | Pop/Folk | Tônica na 1ª, quinta na 3ª | Acorde completo nos tempos 2 e 4 | G maior | 80–100 | Independência simples, marcação de tempo |
| 3 | **Levada de balada** | Balada Pop | Tônica em mínimas (1 e 3) | Acordes arpejados semínimas | C maior | 60–80 | Toque delicado, pedal de sustentação |
| 4 | **Blues básico 12 compassos** | Blues | Tônica–quarta–quinta em semínimas | Acordes de 7ª em semínimas | C maior | 70–100 | Forma do blues, I–IV–V |
| 5 | **Bossa nova simplificada** | Bossa Nova | Baixo em notas longas (tônica–quinta) | Acordes síncopes no offbeat | F maior | 80–110 | Ritmo brasileiro, sincope básica |
| 6 | **Rock direto (four on the floor)** | Rock | Tônica em semínimas (bateria imitada) | Acordes em semínimas no 2 e 4 | E maior | 100–120 | Energia rock, martelo rítmico |
| 7 | **Waltz (valsado)** | Valsa | Tônica na 1, acordes nos 2 e 3 | Acordes quebrados em tercinas | F maior | 70–100 | Compasso 3/4, sensação de vals |
| 8 | **Funk leve (16ª notas leves)** | Funk | Tônica abafada em 16ª notas | Acordes staccato nos 16ths offbeat | Dó menor | 90–110 | Sincope, groove, precisão |
| 9 | **Levada de marcha** | Pop/Marcha | Tônica e quinta alternadas em semínimas | Acordes block nos tempos fortes | G maior | 100–130 | Marca firme, estilo banda |
| 10 | **Levada de dois acordes** | Pop simples | Tônica do acorde I em mínimas | Acordes I e IV alternados | C maior | 70–90 | Leitura de cifras, troca de acorde |

---

### 🟡 Nível Intermediário — 10 Levadas

| # | Nome | Estilo | Mão Esquerda | Mão Direita | Tom | BPM | O que pratica |
|---|------|--------|--------------|-------------|-----|-----|---------------|
| 11 | **Walking bass básico** | Jazz/Blues | Baixo cromático/arpejado em semínimas | Comping em acordes de 3ª e 7ª | Sol menor | 100–140 | Linha de baixo contínua, harmonia jazz |
| 12 | **Boogie-woogie (8 compassos)** | Blues/Boogie | Baixo em oitavas repetidas com deslocamento | Acordes de 7ª no offbeat | C maior | 120–160 | Energia blues, independência das mãos |
| 13 | **Bossa nova completa** | Bossa Nova | Padrão baixo–acorde (tônica–acorde–quinta–acorde) | Comping síncopado com acordes de 9ª e 13ª | Dó maior | 90–120 | Autêntico ritmo brasileiro, harmonia estendida |
| 14 | **Rock shuffle** | Rock/Blues | Baixo com tercinas (swing feel) | Power chords ou acordes de 7ª | Lá menor | 100–140 | Feeling shuffle, tercinas, blues rock |
| 15 | **Funk 16ª notas (mão esquerda ativa)** | Funk | Baixo sincopado em 16ª notas | Acordes staccato rítmicos | Mi menor | 100–130 | Precisão rítmica, groove sincopado |
| 16 | **Stride piano (baixo alternado)** | Jazz/Stride | Baixo na 1 e 3, acorde na 2 e 4 (salto de oitava) | Melodia ou acordes acima | Si bemol maior | 120–180 | Salto de mão esquerda, estilo ragtime/stride |
| 17 | **Gospel/Contemporâneo** | Gospel/Pop | Baixo com inversões e passagens cromáticas | Acordes estendidos (9ª, 11ª, 13ª) | Fá maior | 70–100 | Harmonia rica, transposição de inversões |
| 18 | **Latin / Salsa montuno** | Latin | Tumbao ou baixo em oitavas com síncope | Acordes em oitavas com síncope (montuno) | Sol maior | 120–160 | Ritmo latino, mão direita percussiva |
| 19 | **Balada com arpejos quebrados** | Balada Pop | Baixo em notas fundamentais com inversões | Arpejos de acordes (1–5–3–5–1–5–3–5) | Ré maior | 60–90 | Arpejo fluido, emoção, pedal |
| 20 | **Levada de reggae** | Reggae | Baixo offbeat (acordes no "e" de cada tempo) | Akordes staccato no offbeat | Lá maior | 70–100 | Ritmo jamaicano, offbeat, espaço entre notas |

---

### 🔴 Nível Avançado — 10 Levadas

| # | Nome | Estilo | Mão Esquerda | Mão Direita | Tom | BPM | O que pratica |
|---|------|--------|--------------|-------------|-----|-----|---------------|
| 21 | **Walking bass + comping avançado** | Jazz | Walking bass com substituições de acorde (tritono) | Comping com voicings de 3 notas (guitarrist-style) | Si bemol maior | 180–240 | Improvisação rítmica, harmonia avançada |
| 22 | **Boogie-woogie virtuoso** | Blues/Boogie | Baixo rápido com saltos e cromatismo | Acordes de 9ª e 13ª, licks de mão direita | Ré maior | 160–220 | Velocidade, resistência, virtuosismo blues |
| 23 | **Bossa nova samba-jazz** | Bossa/Samba | Padrão baixo complexo com síncope e notas graves | Comping com acordes alterados (7♭9, 13♭9) | Ré menor | 110–150 | Fusão bossa+samba, harmonia sofisticada |
| 24 | **Fusion jazz-rock** | Jazz Fusion | Baixo elétrico imitado em 16ª notas | Acordes alterados, fraseados de fusão | Mi menor | 120–180 | Odd meters, harmonia moderna, precisão |
| 25 | **Stride avançado (Fats Waller style)** | Stride | Saltos de oitava rápidos com acordes no meio | Melodia sincopada e strides rápidos | Sol maior | 160–220 | Técnica de salto, ragtime, stride clássico |
| 26 | **Latin jazz montuno avançado** | Latin Jazz | Tumbao complexo com notas graves e slaps | Montuno com acordes de extensão e síncope | Dó menor | 140–200 | Ritmo afro-cubano, independência avançada |
| 27 | **Gospel contemporâneo avançado** | Gospel | Baixo com walkings e substituições tritônicas | Acordes estendidos, runs e fills rítmicos | Fá sustenido menor | 80–120 | Expressividade, harmonia gospel moderna |
| 28 | **Funk avançado (Herbie Hancock style)** | Funk-Jazz | Baixo sincopado com notas graves e slides | Acordes de 9ª, 11ª, 13ª com cluster rítmico | Mi bemol menor | 100–140 | Funk progressivo, harmonia de Hancock |
| 29 | **Samba-rock brasileiro** | Samba-Rock | Baixo com padrão samba (surdo imitado) | Acordes em offbeat com síncope rock | Lá maior | 110–140 | Fusão brasileira, samba + rock |
| 30 | **Levada de piano solo (estrato completo)** | Solo Piano | Baixo autonomo (baixo + acorde simultâneo) | Melodia + harmonia + contraponto | C maior | 70–110 | Piano solo completo, autonomia das mãos |

---

### Como cada levada funciona na prática (exemplo detalhado)

**Levada 1 — Pulsos de semínima (Iniciante, Pop/Rock)**

```
Tom: C maior | Compasso: 4/4 | BPM: 70–90

Mão Esquerda: C G C G (semínimas, baixo simples)
Mão Direita: C E G | C E G | C E G | C E G (semínimas, acordes no upbeat)

Notação rítmica simplificada:
ME: ↓   ↓   ↓   ↓   (baixo)
MD:     ♪   ♪   ♪   ♪   (acordes nos contratempos)

Prática com metrônomo:
- Comece em 60 BPM, apenas mão esquerda
- Adicione mão direita aos poucos
- Aumente 5 BPM a cada dia
- Meta: 90 BPM com ambas as mãos, 2 min seguidos sem parar
```

---

### Integração com o `piano-studio`

No `domain.js`, um exercício de levada pode ter esta estrutura:

```js
{
  id: "levada-pop-01",
  name: "Pulsos de semínima",
  source: "Pop/Rock padrão",
  level: "iniciante",
  category: "Levada",
  style: "pop-rock",
  key: "C major",
  timeSignature: "4/4",
  bpmMin: 70,
  bpmMax: 90,
  notationLeftHand: "C G C G",       // notas da mão esquerda
  notationRightHand: "CEG CEG CEG CEG", // acordes da mão direita
  rhythmPattern: "down-down-down-down / up-up-up-up",
  suggestedMinutes: 5,
  description: "Estabilidade rítmica e coordenação básica. Metrônomo obrigatório.",
  handsTogether: true,
}
```

Na tela de prática, o app poderia mostrar:
- A levada selecionada com notação visual (partitura ou teclado caindo)
- Botão "Ativar metrônomo" com BPM pré-configurado
- Contador de repetições (ex.: "toque 4x seguidas")
- Botão "Avançar para próxima levada" quando o aluno dominar

---

### Fontes consultadas (pesquisa web)

- **Piano With Jonny** — 15 Essential Blues Piano Left Hand Patterns, Boogie Woogie 5 Levels, 4 Piano Styles with 4 Chords
- **The Jazz Piano Site** — How to Play Bossa Nova (bass ostinato, chordal comping, melody)
- **Piano Groove** — Bossa Nova for Beginners (3 elements: bass, chords, melody)
- **Online Rock Lessons** — 3 Amazing Left Hand Grooves for Pianists
- **Musicarta** — Beat and Rhythm for Pop/Rock Keyboard (independent left hand)
- **Pianote** — Boogie Woogie 5 Levels (beginner to advanced)
- **YouTube** — Tutoriais de bossa nova, boogie-woogie, funk piano, walking bass
- **Scribd** — 10 Left Hand Patterns Pop (PDF com padrões rítmicos e arpejos)
- **Reddit r/piano** — Left hand patterns for lead sheets (discussão de músicos)

---

### O que NÃO prometer

- Que o app detecte se o aluno está tocando a levada corretamente (detecção de áudio/MIDI em tempo real é complexa e depende de hardware)
- Que todas as levadas funcionem em qualquer tom sem transposição manual (algumas dependem de dedilhado específico)
- Partituras oficiais de músicas com direitos ativos (use arranjos próprios ou domínio público)

---

## 12. Estrutura unificada para exercícios de levada (mesmo padrão dos exercícios de escala)

### O que é

Cada exercício de levada deve ter **a mesma estrutura completa** dos exercícios técnicos (escala, arpejo, etc.). Isso significa:

| Componente | Descrição |
|------------|-----------|
| **Partitura** | Notação visual da levada (mão esquerda + mão direita) |
| **Notas caindo (Synthesia)** | Animação de teclado virtual com notas descendo, sincronizada com o metrônomo |
| **Vídeo explicativo** | Vídeo curto (máximo 30 segundos) mostrando a execução da levada |
| **Metrônomo integrado** | BPM pré-configurado para a levada |
| **Notação textual** | Notas da mão esquerda e mão direita para renderização |

### Opções para o vídeo de cada levada (máx. 30 segundos)

| Opção | Fonte | Vantagem | Desvantagem |
|-------|-------|----------|-------------|
| **Buscar no YouTube/internet** | Vídeos existentes de professores | Rápido, já existe conteúdo | Direitos autorais, qualidade variável, dependência de link externo |
| **Professor cria** | Seu professor de piano grava | Qualidade controlada, alinhado com o método | Exige tempo do professor, produção manual |
| **Criar com IA** | Vídeo gerado por IA (avatar + teclado) | Escalável, sem direitos de terceiros | Qualidade ainda limitada, pode ficar artificial |

### Estrutura de dados sugerida (`domain.js`)

```js
{
  id: "levada-pop-01",
  name: "Pulsos de semínima",
  source: "Pop/Rock padrão",
  level: "iniciante",
  category: "Levada",
  style: "pop-rock",
  key: "C major",
  timeSignature: "4/4",
  bpmMin: 70,
  bpmMax: 90,
  notationLeftHand: "C G C G",
  notationRightHand: "CEG CEG CEG CEG",
  rhythmPattern: "down-down-down-down / up-up-up-up",
  suggestedMinutes: 5,
  description: "Estabilidade rítmica e coordenação básica.",
  handsTogether: true,
  // Novos campos para a estrutura unificada:
  sheetMusicUrl: null, // link para partitura (VexFlow/ABCjs ou arquivo local)
  synthesiaConfig: {
    handLeftNotes: ["C3", "G3", "C3", "G3"],
    handRightNotes: ["C4", "E4", "G4", "C4", "E4", "G4"],
    timingMs: [500, 1000, 1500, 2000], // sincronizado com o metrônomo
  },
  videoUrl: null, // YouTube, professor ou IA (máx. 30s)
  videoSource: "youtube" | "professor" | "ia" | null,
}
```

### Ordem de implementação sugerida

1. **Parte 1:** Partitura estática da levada (VexFlow/ABCjs) — mesma base dos exercícios de escala
2. **Parte 2:** Teclado com notas caindo (Synthesia style) — sincronizado com o metrônomo existente
3. **Parte 3:** Campo de vídeo (30s) com opção de escolher fonte (YouTube/professor/IA)
4. **Parte 4:** Tela unificada onde o aluno escolhe entre ver partitura, notas caindo ou assistir o vídeo

---

## 13. Quiz de Teoria Musical (jogo)

### O que é

Um **jogo dentro do app** para treinar teoria musical de forma leve e viciante. Perguntas curtas, múltipla escolha, com pontuação, níveis e modo "desafio diário".

### Banco de perguntas sugerido (por tema)

| Tema | Exemplos de perguntas |
|------|----------------------|
| **Campo harmônico** | "No campo harmônico de Dó maior, qual é o acorde sobre o 4º grau?" (Resposta: Fá maior) |
| **Quintas e quartas** | "Qual é a quinta justa de Sol?" (Resposta: Ré) / "Qual é a quarta justa de Lá?" (Resposta: Ré) |
| **Dominantes** | "Qual é o acorde dominante de Ré menor?" (Resposta: Lá maior ou Lá7) |
| **Formação de acordes** | "Quais notas formam um acorde de Dó menor7?" (Resposta: Dó - Mi bemol - Sol - Si bemol) |
| **Intervalos** | "Qual é a distância entre Dó e Sol?" (Resposta: Quinta justa) |
| **Tonalidades e armaduras** | "Quantos sustenidos tem a tonalidade de Ré maior?" (Resposta: 2: Fá# e Dó#) |
| **Modos gregos** | "Qual é o modo Dórico em Dó?" (Resposta: Dó, Ré, Mi bemol, Fá, Sol, Lá, Si bemol) |
| **Cifras** | "O que significa 'm7' em uma cifra?" (Resposta: Acorde de sétima menor) |

### Formato do jogo

- **Modo rápido:** 10 perguntas aleatórias, tempo limitado
- **Desafio diário:** 5 perguntas, acumula streak de dias
- **Por tema:** Escolher um tema específico (apenas campo harmônico, por exemplo)
- **Dificuldade:** Iniciante, intermediário, avançado
- **Pontuação:** Acertos somam pontos; erros mostram a explicação correta
- **Recompensas:** Badges por temas dominados, streak de 7 dias, etc.

### Integração com o app

O quiz fica em uma aba separada ("Teoria" ou "Jogo de Teoria") e pode estar vinculado aos exercícios de rotina — ao errar uma pergunta sobre campo harmônico, o app sugere estudar a escala daquela tonalidade.

---

## 14. Treino de Ouvido

### O que é

Uma seção dedicada ao **desenvolvimento auditivo**, imitando apps como Functional Ear Trainer, Perfect Ear e similares. O aluno ouve um som e precisa identificar o que é.

### Tipos de exercício sugeridos

| Exercício | O que o aluno ouve | O que deve responder |
|-----------|-------------------|----------------------|
| **Nota avulsa** | Uma nota tocada no piano | Qual nota é? (Dó, Ré, Mi, etc.) |
| **Acorde** | Um acorde tocado (maior, menor, 7ª, etc.) | Que tipo de acorde é? |
| **Distância entre notas (intervalo)** | Duas notas tocadas em sequência | Qual é o intervalo? (terça maior, quinta justa, oitava, etc.) |
| **Progressão harmônica** | Sequência de 2-3 acordes | Qual é a progressão? (I-IV-V, II-V-I, etc.) |
| **Melodia curta** | 4-8 notas tocadas | Qual é a primeira nota? Ou qual é a última? |
| **Ritmo** | Um padrão rítmico batido | Qual é o padrão? (semínima, colcheia, etc.) |

### Formato de prática

- **Modo treino:** O aluno escolhe o tipo, ouve quantas vezes quiser, responde e recebe feedback imediato
- **Modo teste:** Sequência de 10 perguntas, sem repetição, pontuação final
- **Níveis:** Começar com notas brancas (Dó, Ré, Mi...) e ir adicionando sustenidos/bemóis, depois acordes, depois intervalos maiores
- **Personalização:** Escolher o instrumento (piano, violão, etc.), o tom central, o range de notas

### Integração com o app

O treino de ouvido pode sugerir exercícios de rotina com base na dificuldade — se o aluno erra muito intervalos de terça, o app sugere praticar escalas que enfatizam terças.

---

## 15. Lembrete de repertório parado ("há X dias sem tocar")

### O que é

Um aviso, no card de cada partitura do repertório, de **quanto tempo aquela peça
está sem ser praticada** — por exemplo, "há 5 dias sem tocar". Junto, a
possibilidade de **criar lembretes/alertas** para retomar uma peça que está
parada há muito tempo.

### Por que importa

O repertório cresce: o aluno cadastra várias músicas e acaba tocando sempre as
mesmas. As outras ficam paradas e, quando ele abre o app, não percebe que há
semanas não toca "Garota de Ipanema". O aviso de idade torna o abandono visível
e o lembrete transforma isso em ação.

### Como funciona

**1. O aviso de idade no card da peça**

- No card da peça (tela "Meu repertório") e no detalhe da peça aparece uma
  linha com a idade:
  - **0–4 dias:** nada aparece (abaixo do limite, para não poluir).
  - **5 dias ou mais:** "há N dias sem tocar".
  - **Nunca praticada:** "nunca praticada" (ou "sem registro de prática").
- O limite é configurável em `Settings.repertoireReminderDays`, padrão **5**.
- O cálculo é **derivado**: a última prática vem das sessões
  (`PracticeSession.items[].pieceIds`). Não se guarda `lastPracticedAt` — se o
  histórico mudar, o cálculo acompanha.

**2. Lembretes/alertas**

- Na peça, um botão **"+ Lembrete"** abre um campo simples: texto + data
  (opcional).
- O lembrete aparece:
  - no detalhe da peça;
  - na tela "Hoje" (seção "Repertório parado" / "Lembretes"), quando pendente;
  - (futuro, com PWA) como notificação.
- O aluno marca o lembrete como **feito** após retomar a peça.

**Exemplo de tela (Hoje):**

```
Repertório parado
  🎵 Garota de Ipanema — há 9 dias sem tocar   [Retomar]
  🎵 Yesterday — há 6 dias sem tocar           [Retomar]

Lembretes
  ⏰ "Retomar a segunda parte da Garota" — hoje   [Feito]
```

### Estrutura de dados sugerida

```js
// Settings
{
  repertoireReminderDays: 5, // limite para o aviso aparecer
}

// AppState
reminders: [
  {
    id: "rem_...",
    pieceId: "pec_...",
    text: "Retomar a segunda parte",
    date: "2026-11-20",   // opcional
    doneAt: null,         // ISO quando concluído
    createdAt: "2026-11-15T...",
  },
]
```

- `diasSemPraticar(piece, sessions, hoje)` → `number | null`:
  - `null` se nunca houve sessão com a peça (mostra "nunca praticada");
  - senão, a diferença em dias entre `hoje` e a data da última sessão que
    contém a peça.
- Campos opcionais não quebram dados antigos (o app continua lendo o que já está
  salvo).

### Ordem de implementação sugerida

| Parte | O que | Complexidade | Depende de |
|---|---|---|---|
| 1 | Calcular os dias sem tocar (derivado das sessões) e mostrar no card | Baixa | Fase 2 (repertório) |
| 2 | `Settings.repertoireReminderDays` (padrão 5) e o limite do aviso | Baixa | Parte 1 |
| 3 | Lembretes: criar, listar, marcar como feito | Média | Parte 1 |
| 4 | Seção "Repertório parado" e lembretes na tela Hoje | Média | Partes 2–3 |
| 5 | Notificação (push) | Média/alta | PWA (Fase 8) |

### Perguntas em aberto

1. O limite de 5 dias é o ideal, ou o aluno prefere 7 / 10?
2. O aviso deve aparecer para peças "aprendendo" e "memorizada", ou só
   "aprendendo"?
3. O lembrete precisa de data ou basta o texto?
4. Um lembrete vencido deve aparecer em destaque na Hoje?

### O que NÃO prometer

- Notificação push antes da Fase 8 (PWA).
- Que o app exija configuração: o padrão de 5 dias já deve servir.
- Que o aviso corrija a prática: ele é um lembrete, não um tutor.
- Punição ou gamificação por peças paradas.

---



