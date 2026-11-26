# F7B fatia 2 — Atribuir rotinas, feedback e materiais

**Data:** 2026-11-24
**Status:** aprovado pelo João (Opção A para rotinas, sem prazo; escopo mínimo para feedback e materiais).

## Intent

Dar ao professor ferramentas para acompanhar e orientar seus alunos além da
visualização de progresso: enviar uma rotina para praticar, comentar uma
sessão de prática e compartilhar materiais de estudo. Tudo server-side
(Supabase), consistente com a fatia 1.

## Goals

- Professor atribui uma rotina (snapshot) a um aluno ou a toda a turma.
- Aluno vê as rotinas atribuídas e pode praticar a partir delas.
- Professor comenta uma sessão de prática do aluno; aluno vê os comentários.
- Professor compartilha materiais (texto, link, arquivo) com a turma; aluno acessa.
- Professor pode remover atribuição e material.

## Non-goals (fora desta fatia)

- Prazo/data de entrega (decisão do João: sem prazo).
- Resposta do aluno ao feedback (só ida, professor → aluno).
- Notificações push.
- Agendamento de aulas.
- Chat em tempo real.

## Constraints

- Dados de turma ficam no Supabase (não no `AppState`), como na fatia 1.
- RLS: professor só mexe na própria turma; aluno só lê o que é dele.
- Operações cruzadas (professor escreve para aluno) via SECURITY DEFINER RPCs.
- Anexos de materiais reutilizam o bucket `attachments` (upload no cliente, path `{userId}/{id}`) — professor faz upload e compartilha o id/path.

## Abordagem escolhida (Opção A)

Atribuição = snapshot da rotina no momento do envio, armazenado em
`assignments` com `routine_snapshot` (JSONB). Não é empurrado para as
rotinas pessoais do aluno. Aluno vê em "Tarefas" e pode praticar a partir
do snapshot (sem salvar). Status pendente/concluído é marcado manualmente
pelo aluno (não automático); o professor apenas visualiza.

Feedback = comentário de texto anexado a uma sessão do aluno (`session_feedback`).
Materiais = registros em `materials` (título, descrição, url ou storage path).

## Schema (novas tabelas)

```sql
CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  routine_snapshot JSONB NOT NULL,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE session_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

RLS:
- assignments: professor (dono da turma) lê/escreve das próprias turmas; aluno lê as próprias; aluno pode marcar completed_at.
- session_feedback: professor (dono da turma do aluno) lê/escreve; aluno lê as próprias.
- materials: professor (dono da turma) lê/escreve; aluno lê das turmas em que está.

Operações cruzadas via SECURITY DEFINER RPCs: `atribuir_rotina`, `marcar_atribuicao_concluida`, `enviar_feedback`, `criar_material`, `remover_material`, `remover_atribuicao`.

## cloudSync (novas funções)

- `atribuirRotina(classroomId, studentId, routine)` → RPC
- `listarAtribuicoesProfessor(classroomId)` → SELECT assignments
- `listarAtribuicoesAluno()` → SELECT assignments where student_id = auth.uid()
- `marcarAtribuicaoConcluida(assignmentId)` → RPC
- `removerAtribuicao(assignmentId)` → RPC
- `enviarFeedback(classroomId, studentId, sessionId, comment)` → RPC
- `listarFeedbacksAluno()` → SELECT session_feedback where student_id = auth.uid()
- `listarFeedbacksProfessor(classroomId)` → SELECT
- `criarMaterial(classroomId, title, description, url, storagePath)` → RPC
- `listarMateriais(classroomId)` → SELECT
- `removerMaterial(materialId)` → RPC

## UI

- **ProfessorScreen:** por turma, abas/seções: Alunos (atual), Atribuições (lista + botão "Atribuir rotina" → modal com seletor de rotina + seletor de aluno/turma), Feedback (lista de sessões recentes dos alunos + campo de comentário), Materiais (lista + botão "Adicionar material").
- **EntrarTurmaScreen / nova tela "Turma":** abas: Turmas (atual), Tarefas (atribuições com status), Feedback (comentários do professor), Materiais.

## Routing (App.jsx)

Novos casos: `professor` (já existe), `entrar-turma` (já existe). Adicionar sub-navegação interna nas telas (tabs) em vez de novas rotas top-level. `aulas` (SoonScreen) pode ser substituído por materiais dentro da turma.

## Tests

- Unit tests para merge (já existem).
- Adicionar testes de normalização se novos campos no domain (não há — server-side).
- Smoke: lint + build + 428+ tests.

## Approaches consideradas

1. **Snapshot em tabela (escolhida):** professor envia cópia da rotina; não afeta rotinas pessoais do aluno; professor rastreia status.
2. **Empurrar para rotinas do aluno:** mais simples de implementar (reusa UI de rotina), mas polui a lista do aluno e perde o vínculo com a turma/professor.
3. **Apenas lembrete (título+prazo):** menos trabalho, mas não entrega a rotina em si — o aluno teria que montar.

Escolhida (1) por preservar a separação entre rotinas pessoais e tarefas da turma.