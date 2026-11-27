# Roteiro de teste manual — 12 Notas

> Registro do checklist executado na **F1-23**, em 05/11/2026, com o roteiro
> da Fase 3 acrescentado em 08/11/2026.
> Serve para repetir a conferência antes de demonstrar o app ou depois de uma
> mudança grande. Não precisa decorar: siga na ordem e marque cada item.

## Smoke pendente — F7D (vídeos na comunidade)

> Lembrado pelo João em 25/11/2026, depois de reaplicar o `schema.sql` no
> Supabase. Executar antes de considerar a F7D fechada:

- [ ] Entrar como professor e como aluno vinculado pelo código.
- [ ] Publicar post só com link do YouTube (`youtu.be` serve): conferir embed,
      link “Abrir no YouTube” e notificação “Compartilhou um vídeo”.
- [ ] Publicar post só com link de post/reel público do Instagram: conferir
      embed via oEmbed.
- [ ] Colar link de conta privada/Story do Instagram: deve cair no link
      externo, sem card vazio.
- [ ] Colar link inválido (Facebook, perfil do Instagram): erro inline e
      nenhuma publicação.

## Smoke pendente — Redesenho da identidade e da Escola

> Acrescentado em 25/11/2026 junto com a aba “Escola”, o card do Hoje e o
> nome híbrido (local + nuvem). Executar com a nuvem configurada:

- [ ] Conectado com vínculo de professor, abrir o Hoje e conferir o card da
      Escola: nome da turma, badge de novidades, última publicação/material e
      “N entregas pendentes”; tocar no card abre a aba Escola.
- [ ] Offline ou sem vínculo, o mesmo card aparece discreto — “Escola
      disponível na nuvem” — sem número 0 inventado.
- [ ] Em Configurações, mudar o nome com a nuvem conectada: a saudação do Hoje
      muda e o nome do aluno aparece na lista de alunos do painel do
      professor.
- [ ] Com a nuvem desconectada, mudar o nome vale só para este aparelho, sem
      erro e sem apagar o nome salvo na nuvem.
- [ ] Primeira conexão com o perfil sem nome: o nome local é enviado ao
      perfil — a nuvem não apaga o nome que o aluno já escolheu.

## Smoke pendente — Onboarding com nuvem

> Acrescentado em 26/11/2026 com as duas trilhas do primeiro uso e o atalho
> do Hoje. Executar nas duas URLs (`http://localhost:5173/` e
> `http://192.168.15.18:5173/`); a antiga validação obrigatória do nome
> (“Digite seu nome...”) não existe mais — “Continuar sem nuvem” aceita nome
> vazio e usa o nome genérico.

- [ ] “Continuar sem nuvem” com nome vazio entra em Hoje com o nome genérico,
      sem erro, e cria a rotina de exemplo.
- [ ] “Entrar na nuvem” mostra e-mail, senha, tipo e os botões Entrar, Criar
      conta e Voltar; “Voltar” retorna ao campo de nome sem erro pendente.
- [ ] Login ou cadastro com senha errada mantém o onboarding, mostra o erro no
      formulário e não cria rotina de exemplo.
- [ ] Login com merge bem-sucedido vai ao Hoje sem duplicar rotinas e com o
      nome do perfil na saudação.
- [ ] Sem nuvem, o card “Recupere seus dados e sua escola na nuvem” abre
      Configurações; depois que a conta conecta, o card desaparece.

## 1. Como abrir o app

No terminal, dentro da pasta `piano-studio`:

```bash
npm install   # só na primeira vez
npm run dev
```

Abra o endereço mostrado (normalmente `http://127.0.0.1:5173/`).

Para testar no celular, use o modo de tela do navegador (390 × 844) ou abra o
endereço na rede local, se o Vite indicar um endereço `Network`.

## 2. Checklist executado

### Primeiro uso

- [x] A tela de boas-vindas aparece quando não há dados.
- [x] Com o nome preenchido, o app entra em Hoje com a saudação correta.
- [x] A rotina de exemplo é criada e aparece em Praticar.

### Rotinas

- [x] Criar rotina com título, descrição, exercícios do catálogo e exercício livre.
- [x] Alterar minutos, mover e remover exercício antes de salvar.
- [x] Salvar mostra o detalhe e o aviso “Rotina criada”.
- [x] Recarregar a página mantém a rotina.
- [x] Editar o título atualiza o detalhe.
- [x] Duplicar cria uma cópia com “(cópia)” no nome.
- [x] Arquivar tira da lista principal e mostra em “Rotinas arquivadas”.
- [x] Desarquivar devolve para a lista principal.
- [x] Excluir pede confirmação; cancelar mantém e confirmar remove.
- [x] As sessões antigas continuam no histórico depois de excluir a rotina.

### Sessão de prática

- [x] “Iniciar treino” abre a sessão no exercício 1.
- [x] O cronômetro conta, pausa e retoma sem “pular” tempo.
- [x] “Próximo” registra o tempo do exercício atual.
- [x] A anotação digitada aparece no detalhe da sessão.
- [x] O metrônomo abre, muda BPM e compasso e guarda os ajustes na sessão.
- [x] “Concluir” com menos de 1 minuto pergunta se quer salvar assim.
- [x] “Continuar praticando” retoma; “Salvar assim” grava a sessão.
- [x] O detalhe mostra total arredondado, exercícios, tempos, BPM e anotação.
- [x] Concluir, continuar e concluir de novo **não duplica** o último exercício.
- [x] “Sair sem salvar” pede confirmação e não cria sessão.

### Prática livre

- [x] “Abrir cronômetro” entra em modo de prática livre, sem lista de exercícios.
- [x] A sessão salva aparece no histórico como “Prática livre”.
- [x] O detalhe explica que não havia exercícios para detalhar.
- [x] O metrônomo lembra o último BPM usado na prática livre.

### Progresso e histórico

- [x] Os filtros “7 dias”, “30 dias” e “Tudo” mudam a lista.
- [x] Uma sessão fora do período some do filtro e volta em “Tudo”.
- [x] Sessão antiga mostra os nomes e “Tempo não registrado”.

### Backup, importação e reset

- [x] “Exportar” baixa um `.json` com nome datado.
- [x] O arquivo contém rotinas, sessões e configurações.
- [x] “Importar” mostra data e quantidade de rotinas/sessões antes de substituir.
- [x] Cancelar a importação não altera nada.
- [x] Confirmar a importação restaura os dados do arquivo.
- [x] “Apagar tudo” pede confirmação com foco em Cancelar.
- [x] Confirmar apaga rotinas, sessões e nome e volta ao onboarding.
- [x] O aviso “Dados apagados” continua visível na tela de onboarding.
- [x] Recarregar depois de cada ação mantém o resultado.

### Fase 3 — prática e teoria

- [ ] Escolher Jazz, Blues, Bossa, Rock, Pop e Balada; ouvir a bateria.
- [ ] Mudar de 60 para 160 BPM e confirmar que o tom não muda.
- [ ] Ver a contagem de 1 compasso antes da bateria.
- [ ] Usar bateria na sessão e na prática de levada.
- [ ] Abrir a levada de jazz e ver o groove sugerido.
- [ ] Enviar áudio com nome, BPM e modo; ouvir em loop.
- [ ] Trocar para “seguir” e conferir que o tom se mantém.
- [ ] Recarregar a página e confirmar que a faixa continua no aparelho.
- [ ] Exportar backup, importar e ver “Arquivo não está neste aparelho”.
- [ ] Reenviar o arquivo e ouvir de novo.
- [ ] Percorrer as 12 tonalidades no ciclo.
- [ ] Conferir F#/Gb e o sétimo grau (`E#°` / `F°`).
- [ ] Ver o campo maior e o menor natural de cada tonalidade.
- [ ] Responder o desafio do dia e conferir explicações.
- [ ] Testar em 390 px sem rolagem horizontal.

### Fase 4 — jogo de teoria

- [ ] Abrir o cartão “Jogo de teoria” no Hoje e tocar em **Jogar**.
- [ ] Conferir que a Teoria abre já na aba **Quiz**.
- [ ] Abrir também por Biblioteca → Teoria → Quiz.
- [ ] Conferir os cadeados de Campos e Qualidades e o requisito por extenso.
- [ ] Jogar um assunto básico e conferir combo, feedback e foco no enunciado.
- [ ] Conferir estrelas, XP e sequência no lobby.
- [ ] Refazer o desafio do dia e confirmar as mesmas 10 perguntas e o bônus
  único.
- [ ] Errar uma rodada, revisar acertando uma e errando outra, e conferir a
  fila (acertar remove, errar mantém).
- [ ] Recarregar e conferir XP, estrelas, sequência e revisão.
- [ ] Navegar por teclado e conferir 390 px sem rolagem horizontal.

### Responsividade, console e build

- [x] Sem rolagem horizontal em 390, 768 e 844×390.
- [x] Botões, filtros, chips e campos com pelo menos 44 px de toque.
- [x] Nenhum erro no console do navegador.
- [x] `npm test` — 59 testes passando.
- [x] `npm run lint` — só o aviso técnico conhecido em `src/App.jsx`.
- [x] `npm run build` — build concluído.

## 3. Correções feitas durante este roteiro

1. **Exercício duplicado:** ao concluir, escolher “Continuar praticando” e
   concluir de novo, o último exercício era gravado duas vezes. Agora o
   resultado só entra no estado quando a sessão realmente avança ou é salva.
2. **Aviso invisível após “Apagar tudo”:** o app voltava ao onboarding e o toast
   “Dados apagados” não era renderizado. Agora o toast aparece também nessa tela.

## 4. Observação sobre o metrônomo

O som depende da Web Audio API e de um gesto real da pessoa (toque/clique). Em
testes automatizados, o navegador pode bloquear o áudio; por isso o roteiro
confere BPM, compasso, volume, destaque visual e memória, e o som foi validado
manualmente na F1-18.

## 5. Como repetir depois de uma mudança

1. Rode `npm test`, `npm run lint` e `npm run build`.
2. Abra o app e siga o checklist da Fase 1 e, quando mexer em áudio ou teoria,
   o da Fase 3, em uma janela de 390 px.
3. Repita a navegação principal em 768 px e em 844×390.
4. Confira o console do navegador (F12 → Console) e a ausência de rolagem
   horizontal.
5. Se algo falhar, anote a tela, o que esperava e o que aconteceu antes de
   corrigir.
