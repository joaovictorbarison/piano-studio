# Jogo de teoria — design

**Data:** 09/11/2026
**Fase:** 4 (evolução do quiz entregue na Fase 3)
**Status:** design para aprovação

## 1. Intenção e porquê

O quiz da Fase 3 mede o que o aluno já sabe: o nível vem das configurações,
os temas são fixos e nada do que ele acerta fica guardado. O aluno quer um
**jogo de perguntas e respostas que ensina**, diverte e mostra a evolução
acontecendo. Para isso, o progresso precisa ficar salvo e as perguntas precisam
acompanhar o domínio de cada assunto.

A metáfora do produto é uma **trilha de domínio**: o aluno joga, ganha
estrelas por assunto, sobe de nível e vê os temas difíceis abrindo. O que ele
erra volta numa fila de revisão. O XP e o nível são a camada de recompensa; o
domínio por assunto é o que muda o que ele aprende.

## 2. Objetivos

- Transformar a aba Quiz em um jogo com lobby, trilha, combos e resultado.
- Medir domínio por assunto (0 a 5 estrelas) pelos acertos recentes.
- Ajustar a dificuldade das perguntas ao domínio de cada assunto.
- Abrir Campos e Qualidades progressivamente, sem bloquear o aluno para sempre.
- Guardar XP, nível, sequência de dias, estrelas, fila de revisão e o desafio
  do dia no estado do app, incluído no backup JSON.
- Mostrar a evolução fora da tela de Teoria, com um cartão no Hoje.
- Manter tudo offline, sem dependência nova, mobile-first em 390 px.

## 3. Não-objetivos

- Ranking, comparação com outras pessoas, contas ou nuvem.
- Som no quiz, confete pesado ou animações que atrapalhem.
- Mudar a gamificação das sessões de prática ou do repertório.
- Ligar erro do quiz a exercício sugerido (F3-10 continua separado).
- Editar ou criar perguntas à mão pelo app.
- Sincronizar o jogo entre aparelhos.

## 4. Anti-objetivos

- Punir o aluno: não existe "game over", perda de nível ou aviso humilhante.
- Esconder como o progresso funciona: estrelas, XP e desbloqueio têm texto
  explicando a regra.
- Transformar o estudo em grind: XP não abre conteúdo nem vale vantagem.
- Depender de sorte: a mesma semente e o mesmo plano devolvem o mesmo quiz.

## 5. Restrições

- React 19 + Vite + Tailwind v4, offline, sem dependência nova.
- Estado local em `localStorage` (`12notas:state`), versão atual 3. Áudio no
  IndexedDB; o backup JSON guarda só metadados.
- Alvos ≥ 44 px, nenhuma rolagem horizontal em 390 px.
- Textos em português didático.
- `docs/IDEIAS-FUTURO.md` permanece fora dos commits.

## 6. O que existe hoje

- `src/lib/quiz.js`: gerador determinístico por nível e tema; níveis 1–3 já
  diferem (notas do acorde, vii°, enarmonia); mistura equilibrada de temas.
- `src/components/TheoryQuiz.jsx`: desafio do dia e quiz livre, feedback
  imediato, resultado com erradas, Refazer e Voltar.
- `src/screens/TheoryScreen.jsx`: abas Ciclo, Campos e Quiz; as três ficam
  montadas e escondidas com `hidden`.
- `src/domain.js`: `AppState` versionado (`APP_VERSION = 3`), `normalizeState`
  e `migrateState`.
- `src/lib/backup.js`: backup exporta o estado inteiro e valida a versão.
- `src/lib/stats.js`: já tem `calculateStreak` para sessões de prática.
- `src/screens/HomeScreen.jsx`: cartões de sequência, minutos e sessões.
- `src/components/ui.jsx`: `Card`, `Button`, `Badge`, `MetricCard`,
  `PageHeader`, `WeeklyChart`, `ProgressDots`.

## 7. Abordagens consideradas

| Abordagem | O que é | Trade-off | Decisão |
|---|---|---|---|
| **Trilha de fases** | Mapa de fases fixas com meta e estrelas | Sensação de jogo forte, mas conteúdo fixo e não reage aos erros | Descartada |
| **XP e níveis** | Pontos, barra e desbloqueio por XP | Loop simples, mas "aprender" vira consequência e dá para farmar | Descartada como base; vira camada |
| **Domínio por assunto** | Estrelas por tema, dificuldade adaptativa e revisão de erros | Mais estado e regras, mas é a única que faz sentir aprendizado real | **Escolhida** |

A camada de jogo (XP, nível, sequência, combos) fica por cima do domínio para
o loop ser divertido sem esconder o que está sendo aprendido.

## 8. Desenho

### 8.1 Domínio e estrelas

- Cada assunto guarda os **últimos 10 resultados** (acertou/errou):
  `topics[tema].results`.
- As estrelas saem da taxa de acerto desses 10 (ou de todos, se houver menos):

| Acerto | Estrelas |
|---|---|
| sem respostas | 0 |
| menos de 50% | 0 |
| 50% | 1 |
| 60% | 2 |
| 70% | 3 |
| 80% | 4 |
| 90% ou mais | 5 |

- Estrela é sempre **derivada** dos resultados; não é gravada à parte. Isso
  evita estado duplicado e permite testar a regra isolada.
- Dificuldade do assunto:

| Estrelas | Nível das perguntas |
|---|---|
| 0–1 | 1 (iniciante) |
| 2–3 | 2 (intermediário) |
| 4–5 | 3 (avançado) |

- O nível global das configurações deixa de definir a dificuldade do quiz.
  Ele só decide o ponto de partida do desbloqueio (ver 8.2).

### 8.2 Trilha e desbloqueio

Ordem da trilha: **Armações → Relativas → Quintas → Campos → Qualidades**.

- Armações, Relativas e Quintas começam abertas, como hoje no nível
  iniciante.
- **Campos** abre quando os três assuntos básicos tiverem pelo menos 10
  respostas cada e 2 estrelas cada.
- **Qualidades** abre quando Campos tiver pelo menos 10 respostas e 2 estrelas.
- Uma vez aberto, o assunto **não fecha** se as estrelas caírem; guardamos a
  lista `unlocked`.
- Quem já usa o app com nível básico, intermediário ou avançado começa com os
  cinco assuntos abertos, para não regredir. Quem está no iniciante ou sem
  nível começa com os três básicos.
- `settings.level` **não ganha controle editável nesta entrega**: hoje nenhuma
  tela o escreve, e o nível do quiz passa a ser o domínio. Ele só é lido na
  criação/migração do estado (inclusive backup importado). Se o aluno quiser
  mudar o ponto de partida depois, isso entra como pedido separado.

### 8.3 XP, nível e sequência

- **XP:** +10 por resposta certa, em qualquer modo.
- **Bônus do desafio do dia:** +50 se acertar 8 ou mais, **uma vez por dia**.
- **Nível:** `1 + floor(xp / 120)`. É cosmético; não abre conteúdo. A barra
  mostra o quanto falta para o próximo nível.
- **Sequência de quiz:** dias com pelo menos um quiz concluído. Guardamos
  `days` (lista de `AAAA-MM-DD`) e derivamos a sequência atual e a melhor com
  uma função pura. A sequência continua valendo se o último dia foi ontem;
  quebra depois de um dia sem jogar.
- A sequência de quiz é separada da sequência de prática. No Hoje, cada uma
  tem seu rótulo.

### 8.4 Modos de jogo

**Desafio do dia**

- 10 perguntas, misturando os assuntos abertos, 2 por assunto (com o resto
  distribuído no começo da trilha: 3 assuntos → 4/3/3).
- Cada assunto usa a dificuldade das estrelas dele.
- O plano do dia (assuntos, níveis e quantidades) é criado no clique em
  **Começar desafio do dia**, na primeira vez daquele dia, e fica guardado em
  `daily.plan`. Assim, refazer o desafio no mesmo dia devolve exatamente as
  mesmas perguntas, mesmo que as estrelas tenham mudado. Abrir o lobby não
  grava nada.
- A semente é a data (`toDateKey()`).
- O bônus de XP é pago só na primeira conclusão com 8+ acertos.

**Quiz livre**

- Aluno escolhe um assunto aberto; 10 perguntas na dificuldade atual dele.
- A semente é criada uma vez no clique e guardada para o "Refazer".

**Revisão de erros**

- Toda pergunta errada entra na fila `review` (máximo 30, sem repetir
  enunciado, descartando a mais antiga quando enche).
- "Revisar erros" joga até 10 perguntas da fila, com as opções e a explicação
  originais.
- Ao terminar, as que o aluno acertou saem da fila; as que errou continuam.
- Revisão também dá 10 XP por acerto e conta para a sequência.
- **Resposta de revisão conta como domínio:** entra em `topics[tema].results`
  como qualquer outra, podendo mudar estrelas, dificuldade e desbloqueio. É
  evidência real de aprendizado, então o resultado da revisão mostra as
  estrelas como o quiz normal.
- A revisão não cria novas entradas na fila (evita duplicar o mesmo erro).

### 8.5 Dados

Novo campo no estado:

```js
quiz: {
  xp: 0,
  days: [],                     // dias com quiz concluído
  topics: {
    armaduras: { results: [] }, // últimos 10 acertos/erros
    relativas: { results: [] },
    quintas: { results: [] },
    campos: { results: [] },
    qualidades: { results: [] },
  },
  unlocked: ["armaduras", "relativas", "quintas"],
  review: [],                   // perguntas erradas, máx. 30
  daily: {
    date: null,                 // "AAAA-MM-DD" do plano atual
    plan: [],                   // [{ theme, level, count }]
    score: null,                // acertos na última conclusão do dia
    bonusGiven: false,
  },
}
```

- `review` guarda a pergunta completa (`id`, `theme`, `level`, `keyId`,
  `prompt`, `options`, `answerIndex`, `explanation`, `addedAt`) para poder
  reapresentá-la sem gerar outra.
- `APP_VERSION` passa de 3 para 4.
- `createQuizProgress({ level })` cria o campo com o desbloqueio inicial
  conforme o nível; `normalizeState` sempre chama essa função quando `quiz`
  falta, e `migrateState` delega para `normalizeState`. Como a importação de
  backup também passa por `normalizeState`, o backup v3 de um aluno avançado
  já entra com os cinco assuntos abertos.
- `isValidState` aceita `quiz` opcional e valida a forma de leve; o resto é
  normalizado.
- O backup continua exportando o estado inteiro, então o jogo entra e sai do
  backup junto com o resto. Backup v4 em app v3 é recusado com a mensagem já
  existente de versão mais nova.
- "Apagar tudo" limpa o jogo também.

A lógica pura fica em `src/lib/quizProgress.js`:

- `starsForResults`, `difficultyForStars`, `levelForXp`, `xpIntoLevel`;
- `canUnlock`, `unlockedAfterResults`;
- `applyQuizResult`, `buildDailyPlan`, `ensureDailyPlan`;
- `addToReview`, `resolveReview`, `quizStreak`.

O componente só desenha e coleta respostas; o App grava uma vez por quiz
concluído. Respostas em andamento ficam no estado local do componente (e
sobrevivem à troca de abas, porque as três ficam montadas).

### 8.6 Telas

**Aba Quiz — lobby**

1. Cartão de identidade: nível, barra de XP, sequência de quiz e total de
   estrelas ("12 de 25").
2. Desafio do dia: estado (não jogado / jogado com X de 10) e botão.
3. Trilha: cinco cartões, um por assunto, com ícone, nome, 5 estrelas
   (preenchidas e vazias) + texto "3 de 5", rótulo de dificuldade
   (Iniciante/Intermediário/Avançado) e botão Jogar. Assunto fechado mostra
   cadeado e o requisito por extenso.
4. Revisão: quantidade de erros na fila e botão; sem erros, cartão discreto
   com "Nenhum erro na fila".
5. Rodapé curto: "As perguntas ficam mais difíceis conforme você acerta. O
   que você erra volta na revisão."

**Durante o quiz**

- Cabeçalho com assunto, nível e "Pergunta X de 10".
- Barra de progresso da rodada.
- Feedback imediato como hoje (ícone + texto + explicação), com a região viva
  sempre presente.
- Combo: a partir de 2 acertos seguidos, o feedback ganha "· 2 seguidas",
  "· 3 seguidas" etc. O combo zera no erro e não é salvo.
- Opções continuam sendo rádio nativo, sem `disabled` depois da resposta
  (para o foco não cair no body). O clique é ignorado depois da primeira
  escolha.

**Resultado**

- Placar, XP ganho (com bônus do dia quando houver), nível atual e barra.
- Aviso animado de "Subiu para o nível N" quando cruzar um nível.
- Estrelas por assunto que apareceu na rodada, com destaque quando mudou
  ("Campos: 2 → 3").
- Lista das erradas com a explicação (como hoje).
- Botões: **Jogar de novo**, **Revisar erros** (se a fila tiver algo) e
  **Voltar à trilha**.

**Hoje**

- Cartão compacto "Jogo de teoria" depois dos três números do topo:
  nível, barra de XP, estrelas totais, sequência de quiz e o estado do
  desafio do dia.
- Botão **Jogar** abre a Teoria já na aba Quiz.

### 8.7 Navegação

- `App` passa a guardar `quiz` e um `updateQuiz` que aplica a lógica pura.
- `HomeScreen` ganha `onOpenQuiz`, que abre `teoria` com `initialTab="quiz"`.
- `TheoryScreen` recebe `quiz` e `onQuizChange` e usa `initialTab` no estado
  da aba.
- A aba continua se chamando **Quiz**; o jogo é o conteúdo dela.

### 8.8 Clima de jogo

- Animações curtas em CSS no `index.css`: entrada do cartão de resultado,
  "pop" da estrela nova e preenchimento da barra de XP.
- Tudo com `motion-safe:`/`prefers-reduced-motion`; nada pisca.
- Sem som nesta versão. Sem confete. O clima vem de combo, estrelas, nível e
  texto de incentivo.

### 8.9 Acessibilidade

- Barra de XP com `role="progressbar"` e valores acessíveis.
- Estrelas com texto e `aria-label` ("3 de 5 estrelas"); nunca só cor/ícone.
- Cartões da trilha são botões com nome completo; fechado usa
  `aria-disabled` + motivo escrito.
- Ao avançar de pergunta, o foco vai para o enunciado novo (ou para o
  primeiro rádio), não para o body. No resultado, o foco vai para o título.
- Região viva do feedback existe desde a primeira pergunta.
- Alvos ≥ 44 px e contraste conferido.

## 9. Casos de borda

- **Sem respostas:** 0 estrelas, dificuldade 1, texto "sem dados".
- **Todas as estrelas:** dificuldade 3 e perguntas de enarmonia/notas.
- **Estrela cai:** o assunto não fecha; o texto mostra a queda.
- **Fila cheia:** descarta a mais antiga ao passar de 30.
- **Desafio refeito no mesmo dia:** mesmas perguntas, sem bônus de novo.
- **Desafio de ontem aberto:** ao abrir hoje, o plano é recriado.
- **Troca de nível por backup/importação:** não mexe no progresso já salvo;
  o nível só vale na criação do jogo.
- **Backup v3 importado:** cria o jogo conforme o nível das configurações.
- **Dados apagados:** jogo some junto.
- **Duas abas abertas:** vale a última gravação (comportamento atual).

## 10. Testes

- `quizProgress.test.js`: estrelas por faixa, dificuldade, desbloqueio,
  XP/nível, sequência com buracos, plano do dia determinístico e equilibrado,
  bônus uma vez por dia, fila de revisão (adicionar, deduplicar, limitar,
  resolver).
- `quiz.test.js`: tema explícito é respeitado em qualquer nível (Campos no
  nível 1), plano adaptativo determinístico, mesma semente → mesmo quiz.
- `domain`/`storage`/`backup`: estado antigo ganha `quiz`, backup v4 faz
  ida e volta, versão futura é recusada.
- Navegador em 386 px: lobby, cadeado, desafio do dia, quiz livre, revisão,
  resultado, subida de nível, cartão no Hoje, sem rolagem horizontal.
- Teclado: responder, avançar, voltar ao lobby e chegar ao resultado sem
  perder o foco.
- `npm test`, `npm run lint` e `npm run build`.

## 11. Critérios de aceite

- Concluir um quiz muda estrelas, XP e sequência, e isso sobrevive a recarregar
  e a exportar/importar backup.
- A dificuldade de cada assunto acompanha as estrelas dele.
- Campos e Qualidades abrem pelas regras da trilha e não fecham depois.
- O desafio do dia é estável dentro do mesmo dia e mistura os assuntos abertos.
- Errar coloca a pergunta na revisão; acertar na revisão tira.
- O Hoje mostra nível, XP, estrelas e sequência do quiz.
- Tudo funciona em 390 px, com alvos ≥ 44 px e leitura por teclado/leitor de
  tela.
- Nenhuma dependência nova; testes, lint e build seguem passando.

## 12. O que fica com quem constrói

- Textos exatos, ícones e ajustes visuais de cada cartão.
- Componentização interna (lobby, rodada, resultado) e nomes de arquivos.
- Fórmula visual da barra e da animação, desde que respeite movimento reduzido.
- Ordem de implementação dentro do plano.

## 13. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Estado do jogo crescer demais | Resultados limitados a 10 por assunto; revisão a 30 |
| Aluno farmar XP | XP é cosmético; bônus do dia é único |
| Estrela cair e desanimar | Texto de incentivo, sem "game over"; assunto não fecha |
| Desafio do dia mudar ao longo do dia | Plano salvo por data |
| Migração quebrar dados antigos | `normalizeState` preenche o campo; testes de migração |
| Excesso de animação | `motion-safe` e nenhum efeito piscante |
