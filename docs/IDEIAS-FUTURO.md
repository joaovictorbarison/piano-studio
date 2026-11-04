# 12 Notas — Ideias de evolução: rotinas inteligentes

> **Documento vivo.** Registra ideias aprovadas para o futuro, mas **fora do escopo da Fase 1**.
> Serve para (a) não perder a ideia e (b) tomar decisões de projeto agora que não fechem a porta depois.
> Status: **registrada em 04/11/2026**. A Camada 1 (catálogo de exercícios) já foi implementada
> na F1-06; as demais seguem como planejamento, sem código.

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

**Status:** implementada em 04/11/2026 (`src/data/exerciseCatalog.js`, 26 exercícios; seletor no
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

**Recomendação:** não prometer análise de PDF/imagem. Começar por **(a)** o aluno informa a tonalidade ao cadastrar e **(b)** MusicXML quando a Fase 2/P3 chegar. A "análise" da Camada 5, no início, é uma **regra musicológica**, não um modelo de IA:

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
| 1. Catálogo | Fase 1 (Sprint 2, junto de F1-06) | nada |
| 2. Meus exercícios | Fase 1 (Sprint 2, depois da 1) | Camada 1 |
| 3. Gerador por tempo/nível | Fase 3 (teoria e treino guiado) | Camadas 1–2 |
| 4. Repertório ligado | Fase 2 (biblioteca) + ajuste na Fase 3 | Partituras/repertório |
| 5a. Sugestão por tonalidade informada | Fase 3 | Camada 4 |
| 5b. MusicXML / OMR | Fase 9 (futuro/P3) | 5a + MusicXML |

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
