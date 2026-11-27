# Onboarding com nuvem e atalho no Hoje

**Data:** 2026-11-26
**Status:** aguardando aprovação do João.

## Intent

Hoje, digitar o nome numa máquina nova cria uma rotina local, mas não recupera
rotinas, sessões nem o vínculo com a escola da sessão anterior. Para isso, o
aluno precisa descobrir que deve ir a Configurações e entrar na nuvem. Queremos
oferecer essa escolha já na primeira tela e deixar um caminho visível depois,
para quem começou sem nuvem e mudou de ideia.

## Goals

- Onboarding com duas trilhas explícitas: **“Continuar sem nuvem”** e
  **“Entrar na nuvem”**.
- O caminho local continua funcionando offline, com nome local e rotina inicial.
- Quem começou sem nuvem vê, no Hoje, um atalho discreto para entrar depois e
  puxar dados + escola.
- Reaproveitar `nuvemEntrar` / `nuvemCriarConta`, o pull/merge existente e a
  hidratação de nome já aprovada no redesenho anterior.
- `npm test`, `npm run lint` (0 erros) e `npm run build` continuam passando.
- App continua servindo em `http://localhost:5173/` e
  `http://192.168.15.18:5173/`.

## Non-goals / anti-goals

- Não criar nova lógica de conta, novo login, novo merge ou nova RPC.
- Não extrair o formulário de Configurações para um componente compartilhado
  nesta fatia.
- Não mexer em RLS, F7D, MIDI, Comunidade, Professor, “Entrar em turma”, backup
  manual nem nas rotas do redesenho já concluído.
- Não usar o rótulo “Continuar neste aparelho”.
- Falha que tornaria a mudança um fracasso: a pessoa entra na nuvem, mas fica
  presa na tela de onboarding; ou o nome local apaga o nome do perfil.

## Constraints e estado atual

- `src/App.jsx` renderiza `OnboardingScreen` enquanto
  `state.settings.onboardingDone` é falso. `completeOnboarding(userName)`
  grava o nome, marca onboarding como feito, garante a rotina inicial e navega
  para `hoje`.
- `nuvemEntrar(email, senha)` e
  `nuvemCriarConta(email, senha, tipo)` já fazem login/cadastro, garantem o
  perfil, puxam e mesclam o backup e atualizam `cloud` com
  `status/emails/tipo/busy/error`.
- A hidratação de nome já existente busca `profiles.display_name`; com nome na
  nuvem ele prevalece, com perfil vazio ele é semeado com o nome local; erro de
  busca não altera o nome local.
- `SettingsScreen` já tem o formulário completo: e-mail, senha, tipo
  aluno/professor, “Entrar” e “Criar conta”.
- `HomeScreen` já desenha o card da Escola e a versão discreta para sem nuvem;
  ainda não recebe o estado de conexão.

## Approaches consideradas

1. **A — reaproveitar Configurações (escolhida).** Onboarding com as duas
   trilhas chamando os callbacks existentes; cartão no Hoje leva a
   Configurações. Mudança pequena, uma única implementação de login, risco
   baixo. Custo: um toque extra entre o cartão e o formulário.
2. **B — formulário de nuvem compartilhado.** Extrair a seção de nuvem para um
   componente comum, usado no onboarding, Configurações e no atalho do Hoje.
   Melhor UX, mas refactor maior na tela que já passou pela revisão.
3. **Só no onboarding.** Mudança menor, mas deixa quem já usa o app sem um
   atalho visível; descartado porque o João pediu o caminho também depois.
4. **Só no avatar.** Descartado: não é um atalho visível o bastante.

## Como vai ser (decisões tomadas)

### Onboarding

- O card inicial mantém o campo “Como você quer ser chamado?” e passa a ter o
  botão primário **“Continuar sem nuvem”**. O botão “Entrar na nuvem” fica logo
  abaixo, como ação secundária.
- Decisão minha: fundir “Começar” e “Pular por agora” em “Continuar sem nuvem”.
  Se o campo estiver vazio, seguimos com `completeOnboarding("")`, que já é o
  fallback atual com nome genérico. Nenhuma capacidade é removida e a tela
  ganha uma escolha só por trilha.
- Ao tocar em **“Entrar na nuvem”**, o card troca para o formulário de nuvem:
  e-mail, senha, tipo aluno/professor, **“Entrar”**, **“Criar conta”** e
  **“Voltar”**. O campo de nome local sai dessa etapa: com nuvem conectada, o
  nome do perfil é a fonte da verdade.

Esboço do texto:

```text
Seu estúdio de piano
Como você quer ser chamado?  [ João        ]
[ Continuar sem nuvem → ]
—— ou ——
[ ☁ Entrar na nuvem ]

Ao escolher nuvem:
E-mail [ seu@email.com ]   Senha [ ######## ]
Tipo: ( Aluno ) ( Professor )
[ Entrar ]  [ Criar conta ]
[ ← Voltar ]
```

- `OnboardingScreen` passa a receber `cloud` e dois callbacks de nuvem. Enquanto
  `cloud.busy` estiver ativo, os botões de nuvem ficam desabilitados; trocar de
  trilha limpa o erro exibido.
- `App.jsx` ganha wrappers finos para o onboarding: chamam
  `nuvemEntrar` / `nuvemCriarConta` e, **somente se `resultado.ok`**, marcam
  `onboardingDone: true` e navegam para `hoje`. O caminho de nuvem **não** cria
  rotina de exemplo: ele veio para recuperar dados.
- Se login ou merge falhar, o app permanece no onboarding e mostra o erro
  devolvido por `cloud`; “Voltar” leva de volta ao caminho local. Se o login
  falhar, o nome local digitado antes continua valendo como hoje.

### Cartão no Hoje

- `HomeScreen` recebe `cloudConectado` (derivado de
  `cloud.status === "conectado"`).
- Quando **não** houver nuvem conectada, aparece um card discreto logo abaixo
  do card da Escola: **“Recupere seus dados e sua escola na nuvem”**, com CTA
  **“Entrar na nuvem”** que chama `onNavigate("config")`.
- Com nuvem conectada, o card desaparece. Ele não muda o card da Escola, não
  cria badge novo e não abre um painel próprio.

### Nome e erros

- Caminho local: nome local continua sendo gravado primeiro e valendo offline.
- Caminho de nuvem: hidratação existente decide o nome — perfil com nome
  prevalece; perfil vazio é semeado com o nome local quando houver um; falha ao
  buscar não mexe no nome local.
- Erro de login, cadastro ou merge aparece no próprio onboarding e não faz o
  app entrar. Erro de nome na nuvem continua sendo tratado pelo toast existente,
  sem desfazer o nome local.

## O que fica para o builder

- Nomes dos wrappers, divisão de testes e detalhes visuais de espaçamento/ícone,
  desde que o tema `slate`/`amber` atual seja preservado.
- Atualizar `docs/TELAS.md` e `docs/ROTEIRO-TESTE.md` com os dois caminhos e o
  atalho do Hoje.
- Testes SSR dos dois estados do onboarding e do card do Hoje
  conectado/desconectado, seguindo o padrão dos testes existentes.
- Verificação obrigatória: `npm test`, `npm run lint` (0 erros),
  `npm run build` e checagem manual nas duas URLs do app.

## Fora do escopo

- Smoke ponta a ponta da F7D continua pendente e separado.
- Commit, push ou PR: nenhum sem consentimento explícito do João.
