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
