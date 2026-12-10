-- 12 Notas — schema da F7A (Nuvem e contas)
--
-- Para aplicar:
--   1. Crie um projeto no Supabase (https://supabase.com/dashboard/projects/new).
--   2. Na aba "SQL Editor", cole e rode este script.
--   3. Depois, preencha `.env.local`:
--        VITE_SUPABASE_URL=<URL do projeto>
--        VITE_SUPABASE_PUBLISHABLE_KEY=<a chave de publicação do projeto>
--      (a "anon"/public — é a que o cliente sem credencial usa; o app só
--       precisa da chave de publicação para login/registro e backup próprio).
--
-- Estrutura:
--   profiles — um por usuário autenticado (aluno/professor). Nome privado
--              (só o dono lê o próprio; professor vê perfil dos alunos),
--              edição e inserção restritas ao dono. Tipo via RPC.
--   backup   — o estado completo do app (BackupData) por usuário. Somente o
--              dono pode ler e escrever.
--
-- Grants: além do RLS, o PostgREST do Supabase exige que as funções que
-- chamam (`anon` aqui, quando não há JWT) tenham privilégio na tabela —
-- por padrão novas tabelas só para o dono. Os GRANTs ficam no fim do script,
-- quando as tabelas já existem.
--
-- F7B (Turma por convite, feedback por sessão) e F7C (feed fechado, notificações,
-- LGPD) entram depois, com mais tabelas:
--   teacher_invites, teacher_classrooms, teacher_ratings, posts, likes,
--   notifications, consents, data_requests.

-- ── Perfis de aluno e professor ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('aluno', 'professor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name TEXT;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- O nome do perfil não é público (privacidade: decisão do João). Só o dono
-- lê o próprio perfil; o professor lê os perfis dos próprios alunos (via
-- vínculo professor↔aluno). O tipo continua disponível pela navegação via RPC
-- `tipo_da_conta`, sem expor o nome.
DROP POLICY IF EXISTS "tipo visível para qualquer pessoa" ON profiles;
DROP POLICY IF EXISTS "perfil próprio visível" ON profiles;
CREATE POLICY "perfil próprio visível" ON profiles FOR SELECT USING (auth.uid() = user_id);

-- Perfil editável pelo dono (F7B).
DROP POLICY IF EXISTS "perfil editável pelo dono" ON profiles;
CREATE POLICY "perfil editável pelo dono"
  ON profiles FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Insiro o próprio perfil (o app tenta ao entrar com sessão ativa).
DROP POLICY IF EXISTS "inserir o perfil próprio" ON profiles;
CREATE POLICY "inserir o perfil próprio"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ── Backup da nuvem do app (F7A: backup na nuvem) ───────────────────────────

CREATE TABLE IF NOT EXISTS backup (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE backup ENABLE ROW LEVEL SECURITY;

-- O backup é só do dono — todo app roda com RLS: um usuário só vê o seu.
DROP POLICY IF EXISTS "backup só do dono" ON backup;
CREATE POLICY "backup só do dono"
  ON backup FOR ALL USING (auth.uid() = user_id);

-- Ações do app (função `anon`, chave pública) nas tabelas.
-- Aplicável também quando "Grant API access to new tables automatically"
-- vem ligado — mantemos aqui para quando rodar esse script no dashboard.
-- Os GRANTs ficam no fim do script, quando as tabelas já existem.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE backup TO anon;

-- ── F7B fatia 1 — Turma por convite (professor + alunos) ─────────────────────

-- Turmas: um professor pode ter várias.
CREATE TABLE IF NOT EXISTS classrooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE classrooms ENABLE ROW LEVEL SECURITY;

-- Professor vê turmas próprias.
DROP POLICY IF EXISTS "professor vê turmas próprias" ON classrooms;
CREATE POLICY "professor vê turmas próprias"
  ON classrooms FOR SELECT
  USING (auth.uid() = owner_id);

-- Professor cria turma.
DROP POLICY IF EXISTS "professor cria turma" ON classrooms;
CREATE POLICY "professor cria turma"
  ON classrooms FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

-- Professor edita/apaga turma própria.
DROP POLICY IF EXISTS "professor edita turma própria" ON classrooms;
CREATE POLICY "professor edita turma própria"
  ON classrooms FOR UPDATE
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "professor apaga turma própria" ON classrooms;
CREATE POLICY "professor apaga turma própria"
  ON classrooms FOR DELETE
  USING (auth.uid() = owner_id);

-- Membros da turma (aluno ↔ turma).
CREATE TABLE IF NOT EXISTS classroom_members (
  classroom_id UUID NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (classroom_id, user_id)
);

ALTER TABLE classroom_members ENABLE ROW LEVEL SECURITY;

-- Funções SECURITY DEFINER que quebram a recursão entre as políticas de
-- `classrooms` e `classroom_members`: sem elas, a política de uma tabela
-- consulta a outra, que consulta a primeira, e o Postgres acusa
-- "infinite recursion detected in policy for relation classroom_members".
CREATE OR REPLACE FUNCTION public.classrooms_owned_by_user(p_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM classrooms WHERE owner_id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION public.classrooms_of_member(p_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT classroom_id FROM classroom_members WHERE user_id = p_user_id;
$$;

GRANT EXECUTE ON FUNCTION public.classrooms_owned_by_user(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.classrooms_of_member(uuid) TO anon, authenticated;

-- Professor vê membros da própria turma.
DROP POLICY IF EXISTS "professor vê membros da turma" ON classroom_members;
CREATE POLICY "professor vê membros da turma"
  ON classroom_members FOR SELECT
  USING (classroom_id IN (SELECT public.classrooms_owned_by_user(auth.uid())));

-- Aluno vê própria membresia.
DROP POLICY IF EXISTS "aluno vê própria membresia" ON classroom_members;
CREATE POLICY "aluno vê própria membresia"
  ON classroom_members FOR SELECT
  USING (user_id = auth.uid());

-- Aluno entra na turma (insere própria membresia).
DROP POLICY IF EXISTS "aluno entra na turma" ON classroom_members;
CREATE POLICY "aluno entra na turma"
  ON classroom_members FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Aluno sai da turma; professor pode remover aluno.
DROP POLICY IF EXISTS "remover membro da turma" ON classroom_members;
CREATE POLICY "remover membro da turma"
  ON classroom_members FOR DELETE
  USING (user_id = auth.uid() OR classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

-- Aluno vê turmas em que está (referencia classroom_members — criada acima).
DROP POLICY IF EXISTS "aluno vê turmas em que está" ON classrooms;
CREATE POLICY "aluno vê turmas em que está"
  ON classrooms FOR SELECT
  USING (id IN (SELECT public.classrooms_of_member(auth.uid())));

-- Convites (código de entrada na turma).
CREATE TABLE IF NOT EXISTS invites (
  code TEXT PRIMARY KEY,
  classroom_id UUID NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  max_uses INTEGER,
  uses INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

-- Somente o dono da turma lê os convites dela (o código é o segredo da turma).
DROP POLICY IF EXISTS "ler convite por código" ON invites;
DROP POLICY IF EXISTS "dono lê convites da própria turma" ON invites;
CREATE POLICY "dono lê convites da própria turma" ON invites FOR SELECT
USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

-- Professor cria convite para turma própria.
DROP POLICY IF EXISTS "professor cria convite" ON invites;
CREATE POLICY "professor cria convite"
  ON invites FOR INSERT
  WITH CHECK (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

-- Professor edita/apaga convite próprio.
DROP POLICY IF EXISTS "professor edita convite" ON invites;
CREATE POLICY "professor edita convite"
  ON invites FOR UPDATE
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "professor apaga convite" ON invites;
CREATE POLICY "professor apaga convite"
  ON invites FOR DELETE
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

-- ── Professor lê progresso dos alunos da turma (F7B fatia 1) ─────────────────
-- Extende a política do backup para permitir que o professor leia o backup
-- (routines, sessions, pieces, quiz) dos membros da própria turma.
DROP POLICY IF EXISTS "professor lê backup dos alunos da turma" ON backup;
CREATE POLICY "professor lê backup dos alunos da turma"
  ON backup FOR SELECT
  USING (
    user_id IN (
      SELECT user_id FROM classroom_members
      WHERE classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid())
    )
  );

-- ── GRANTs (no fim, quando as tabelas já existem) ───────────────────────────
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE classrooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE classroom_members TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE invites TO anon;

-- ── F7B fatia 2 — Atribuições, feedback e materiais ─────────────────────

CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  routine_snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS session_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  classroom_id UUID NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES classrooms (id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "professor lê atribuições da turma" ON assignments;
CREATE POLICY "professor lê atribuições da turma"
  ON assignments FOR SELECT
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));
DROP POLICY IF EXISTS "aluno lê próprias atribuições" ON assignments;
CREATE POLICY "aluno lê próprias atribuições"
  ON assignments FOR SELECT
  USING (student_id = auth.uid());
DROP POLICY IF EXISTS "professor cria atribuição" ON assignments;
CREATE POLICY "professor cria atribuição"
  ON assignments FOR INSERT
  WITH CHECK (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));
DROP POLICY IF EXISTS "professor remove atribuição" ON assignments;
CREATE POLICY "professor remove atribuição"
  ON assignments FOR DELETE
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));
DROP POLICY IF EXISTS "aluno marca concluída" ON assignments;
CREATE POLICY "aluno marca concluída"
  ON assignments FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "professor lê feedback da turma" ON session_feedback;
CREATE POLICY "professor lê feedback da turma"
  ON session_feedback FOR SELECT
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));
DROP POLICY IF EXISTS "aluno lê próprio feedback" ON session_feedback;
CREATE POLICY "aluno lê próprio feedback"
  ON session_feedback FOR SELECT
  USING (student_id = auth.uid());
DROP POLICY IF EXISTS "professor cria feedback" ON session_feedback;
CREATE POLICY "professor cria feedback"
  ON session_feedback FOR INSERT
  WITH CHECK (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "professor lê materiais da turma" ON materials;
CREATE POLICY "professor lê materiais da turma"
  ON materials FOR SELECT
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));
DROP POLICY IF EXISTS "aluno lê materiais da turma" ON materials;
CREATE POLICY "aluno lê materiais da turma"
  ON materials FOR SELECT
  USING (classroom_id IN (SELECT classroom_id FROM classroom_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "professor cria material" ON materials;
CREATE POLICY "professor cria material"
  ON materials FOR INSERT
  WITH CHECK (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));
DROP POLICY IF EXISTS "professor remove material" ON materials;
CREATE POLICY "professor remove material"
  ON materials FOR DELETE
  USING (classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE assignments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE session_feedback TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE materials TO anon;

-- RPCs F7B fatia 2

CREATE OR REPLACE FUNCTION public.atribuir_rotina(
  p_classroom_id UUID, p_student_id UUID, p_title TEXT, p_routine_snapshot JSONB
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classrooms WHERE id = p_classroom_id AND owner_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Você não é o dono dessa turma.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classroom_members WHERE classroom_id = p_classroom_id AND user_id = p_student_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aluno não está na turma.');
  END IF;
  INSERT INTO assignments (classroom_id, student_id, professor_id, title, routine_snapshot)
  VALUES (p_classroom_id, p_student_id, auth.uid(), p_title, p_routine_snapshot);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.marcar_atribuicao_concluida(p_assignment_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  UPDATE assignments SET completed_at = now()
  WHERE id = p_assignment_id AND student_id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Atribuição não encontrada.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_atribuicao(p_assignment_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM assignments
  WHERE id = p_assignment_id
    AND classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid());
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Atribuição não encontrada.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.enviar_feedback(
  p_classroom_id UUID, p_student_id UUID, p_session_id TEXT, p_comment TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classrooms WHERE id = p_classroom_id AND owner_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Você não é o dono dessa turma.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classroom_members WHERE classroom_id = p_classroom_id AND user_id = p_student_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aluno não está na turma.');
  END IF;
  INSERT INTO session_feedback (session_id, student_id, professor_id, classroom_id, comment)
  VALUES (p_session_id, p_student_id, auth.uid(), p_classroom_id, p_comment);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.criar_material(
  p_classroom_id UUID, p_title TEXT, p_description TEXT, p_url TEXT, p_storage_path TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classrooms WHERE id = p_classroom_id AND owner_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Você não é o dono dessa turma.');
  END IF;
  INSERT INTO materials (classroom_id, professor_id, title, description, url, storage_path)
  VALUES (p_classroom_id, auth.uid(), p_title, p_description, p_url, p_storage_path);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_material(p_material_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM materials
  WHERE id = p_material_id
    AND classroom_id IN (SELECT id FROM classrooms WHERE owner_id = auth.uid());
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Material não encontrado.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.atribuir_rotina(UUID, UUID, TEXT, JSONB) TO anon;
GRANT EXECUTE ON FUNCTION public.marcar_atribuicao_concluida(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.remover_atribuicao(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.enviar_feedback(UUID, UUID, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.criar_material(UUID, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.remover_material(UUID) TO anon;

-- ── F7B redesign — Professor direto (sem turma) ──────────────────────────
-- Aluno liga-se diretamente ao professor (1 professor por aluno). Turmas
-- (classrooms) permanecem no schema mas não são mais usadas pelo app.

-- Vínculo professor ↔ aluno (1 professor por aluno: PK em student_id).
CREATE TABLE IF NOT EXISTS professor_students (
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id)
);

-- Convites do professor (código → vínculo direto).
CREATE TABLE IF NOT EXISTS professor_invites (
  code TEXT PRIMARY KEY,
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPICTZ,
  max_uses INTEGER,
  uses INTEGER NOT NULL DEFAULT 0
);

-- Chat privado entre professor e aluno vinculado.
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Somente professor e aluno da conversa veem as mensagens.
DROP POLICY IF EXISTS "participantes veem mensagens do chat" ON chat_messages;
CREATE POLICY "participantes veem mensagens do chat" ON chat_messages FOR SELECT
USING (professor_id = auth.uid() OR student_id = auth.uid());

-- Somente o remetente envia mensagens na conversa em que participa.
DROP POLICY IF EXISTS "remetente envia mensagem de chat" ON chat_messages;
CREATE POLICY "remetente envia mensagem de chat" ON chat_messages FOR INSERT
WITH CHECK (
  sender_id = auth.uid()
  AND (
    professor_id = auth.uid()
    OR student_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1 FROM professor_students
    WHERE professor_id = chat_messages.professor_id
      AND student_id = chat_messages.student_id
  )
);

-- Necessário para o Supabase Realtime (postgres_changes) capturar INSERTs.
ALTER TABLE chat_messages REPLICA IDENTITY FULL;

-- Somente o remetente edita/apaga sua própria mensagem.
DROP POLICY IF EXISTS "remetente edita própria mensagem de chat" ON chat_messages;
CREATE POLICY "remetente edita própria mensagem de chat" ON chat_messages FOR UPDATE
USING (sender_id = auth.uid());

DROP POLICY IF EXISTS "remetente apaga própria mensagem de chat" ON chat_messages;
CREATE POLICY "remetente apaga própria mensagem de chat" ON chat_messages FOR DELETE
USING (sender_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE chat_messages TO anon;

ALTER TABLE professor_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE professor_invites ENABLE ROW LEVEL SECURITY;

-- professor_students: professor vê seus alunos; aluno vê o próprio vínculo.
DROP POLICY IF EXISTS "professor vê seus alunos" ON professor_students;
CREATE POLICY "professor vê seus alunos"
  ON professor_students FOR SELECT
  USING (professor_id = auth.uid());
DROP POLICY IF EXISTS "aluno vê próprio vínculo" ON professor_students;
CREATE POLICY "aluno vê próprio vínculo"
  ON professor_students FOR SELECT
  USING (student_id = auth.uid());

-- Professor vê o perfil (nome + tipo) dos próprios alunos. A política fica
-- depois das tabelas professor_students/classrooms porque o USING referencia
-- essas tabelas.
DROP POLICY IF EXISTS "professor vê perfil dos próprios alunos" ON profiles;
CREATE POLICY "professor vê perfil dos próprios alunos" ON profiles FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM professor_students ps
            WHERE ps.professor_id = auth.uid() AND ps.student_id = profiles.user_id)
    OR EXISTS (SELECT 1 FROM classroom_members cm
               JOIN classrooms c ON c.id = cm.classroom_id
               WHERE c.owner_id = auth.uid() AND cm.user_id = profiles.user_id)
  );

-- professor_invites: professor gerencia os próprios; todos podem ler por código.
-- Somente o próprio professor lê seus convites.
DROP POLICY IF EXISTS "ler convite professor por código" ON professor_invites;
DROP POLICY IF EXISTS "professor lê próprios convites" ON professor_invites;
CREATE POLICY "professor lê próprios convites" ON professor_invites FOR SELECT
USING (professor_id = auth.uid());
DROP POLICY IF EXISTS "professor cria convite" ON professor_invites;
CREATE POLICY "professor cria convite"
  ON professor_invites FOR INSERT
  WITH CHECK (professor_id = auth.uid());
DROP POLICY IF EXISTS "professor remove convite" ON professor_invites;
CREATE POLICY "professor remove convite"
  ON professor_invites FOR DELETE
  USING (professor_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE professor_students TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE professor_invites TO anon;

-- Torna classroom_id opcional nas tabelas da fatia 2 (compatibilidade).
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS accepted_routine_id TEXT;
ALTER TABLE assignments ALTER COLUMN classroom_id DROP NOT NULL;
ALTER TABLE session_feedback ALTER COLUMN classroom_id DROP NOT NULL;
ALTER TABLE materials ALTER COLUMN classroom_id DROP NOT NULL;

-- Adiciona colunas professor/student diretas (se não existirem).
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS professor_id UUID REFERENCES auth.users (id) ON DELETE CASCADE;
ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS professor_id UUID REFERENCES auth.users (id) ON DELETE CASCADE;
ALTER TABLE materials ADD COLUMN IF NOT EXISTS professor_id UUID REFERENCES auth.users (id) ON DELETE CASCADE;
ALTER TABLE materials ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES auth.users (id) ON DELETE CASCADE;

-- RLS atualizada: professor lê/escreve os próprios; aluno lê os seus.
-- assignments
DROP POLICY IF EXISTS "professor lê atribuições da turma" ON assignments;
DROP POLICY IF EXISTS "aluno lê próprias atribuições" ON assignments;
DROP POLICY IF EXISTS "professor cria atribuição" ON assignments;
DROP POLICY IF EXISTS "professor remove atribuição" ON assignments;
DROP POLICY IF EXISTS "professor lê próprias atribuições" ON assignments;
CREATE POLICY "professor lê próprias atribuições"
  ON assignments FOR SELECT USING (professor_id = auth.uid());
CREATE POLICY "aluno lê próprias atribuições"
  ON assignments FOR SELECT USING (student_id = auth.uid());
CREATE POLICY "professor cria atribuição"
  ON assignments FOR INSERT WITH CHECK (professor_id = auth.uid());
CREATE POLICY "professor remove atribuição"
  ON assignments FOR DELETE USING (professor_id = auth.uid());

-- session_feedback
DROP POLICY IF EXISTS "professor lê feedback da turma" ON session_feedback;
DROP POLICY IF EXISTS "aluno lê próprio feedback" ON session_feedback;
DROP POLICY IF EXISTS "professor cria feedback" ON session_feedback;
DROP POLICY IF EXISTS "professor lê próprio feedback" ON session_feedback;
CREATE POLICY "professor lê próprio feedback"
  ON session_feedback FOR SELECT USING (professor_id = auth.uid());
CREATE POLICY "aluno lê próprio feedback"
  ON session_feedback FOR SELECT USING (student_id = auth.uid());
CREATE POLICY "professor cria feedback"
  ON session_feedback FOR INSERT WITH CHECK (professor_id = auth.uid());

-- materials: student_id NULL = para todos os alunos do professor.
DROP POLICY IF EXISTS "professor lê materiais da turma" ON materials;
DROP POLICY IF EXISTS "aluno lê materiais da turma" ON materials;
DROP POLICY IF EXISTS "professor cria material" ON materials;
DROP POLICY IF EXISTS "professor remove material" ON materials;
DROP POLICY IF EXISTS "professor lê próprios materiais" ON materials;
CREATE POLICY "professor lê próprios materiais"
  ON materials FOR SELECT USING (professor_id = auth.uid());
DROP POLICY IF EXISTS "aluno lê materiais do professor" ON materials;
CREATE POLICY "aluno lê materiais do professor"
  ON materials FOR SELECT USING (
    professor_id IN (SELECT professor_id FROM professor_students WHERE student_id = auth.uid())
    AND (student_id IS NULL OR student_id = auth.uid())
  );
CREATE POLICY "professor cria material"
  ON materials FOR INSERT WITH CHECK (professor_id = auth.uid());
CREATE POLICY "professor remove material"
  ON materials FOR DELETE USING (professor_id = auth.uid());

-- backup: professor lê backup dos alunos vinculados.
DROP POLICY IF EXISTS "professor lê backup dos alunos da turma" ON backup;
DROP POLICY IF EXISTS "professor lê backup dos alunos vinculados" ON backup;
CREATE POLICY "professor lê backup dos alunos vinculados"
  ON backup FOR SELECT
  USING (
    user_id IN (SELECT student_id FROM professor_students WHERE professor_id = auth.uid())
  );

-- RPCs redesign

CREATE OR REPLACE FUNCTION public.gerar_convite_professor() RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code TEXT; v_chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i INT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  v_code := '';
  FOR i IN 1..6 LOOP
    v_code := v_code || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
  END LOOP;
  INSERT INTO professor_invites (code, professor_id) VALUES (v_code, auth.uid());
  RETURN jsonb_build_object('ok', true, 'code', v_code);
END;
$$;

CREATE OR REPLACE FUNCTION public.vincular_ao_professor(p_code TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_invite RECORD; v_professor UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  SELECT code, professor_id, expires_at, max_uses, uses
  INTO v_invite FROM professor_invites WHERE code = upper(trim(p_code)) LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Código inválido.');
  END IF;
  IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < now() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Convite expirado.');
  END IF;
  IF v_invite.max_uses IS NOT NULL AND v_invite.uses >= v_invite.max_uses THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Convite esgotado.');
  END IF;
  -- Remove vínculo anterior (1 professor por aluno).
  DELETE FROM professor_students WHERE student_id = auth.uid();
  INSERT INTO professor_students (professor_id, student_id)
  VALUES (v_invite.professor_id, auth.uid());
  UPDATE professor_invites SET uses = uses + 1 WHERE code = v_invite.code;
  RETURN jsonb_build_object('ok', true, 'professor_id', v_invite.professor_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.desvincular_professor() RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM professor_students WHERE student_id = auth.uid();
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_aluno_professor(p_student_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM professor_students WHERE professor_id = auth.uid() AND student_id = p_student_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aluno não encontrado.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.atribuir_rotina_direto(
  p_student_id UUID, p_title TEXT, p_routine_snapshot JSONB
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM professor_students WHERE professor_id = auth.uid() AND student_id = p_student_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aluno não vinculado.');
  END IF;
  INSERT INTO assignments (professor_id, student_id, title, routine_snapshot)
  VALUES (auth.uid(), p_student_id, p_title, p_routine_snapshot);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.enviar_feedback_direto(
  p_student_id UUID, p_session_id TEXT, p_comment TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM professor_students WHERE professor_id = auth.uid() AND student_id = p_student_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aluno não vinculado.');
  END IF;
  INSERT INTO session_feedback (session_id, student_id, professor_id, comment)
  VALUES (p_session_id, p_student_id, auth.uid(), p_comment);
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.criar_material_direto(
  p_student_id UUID, p_title TEXT, p_description TEXT, p_url TEXT, p_storage_path TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF p_student_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM professor_students WHERE professor_id = auth.uid() AND student_id = p_student_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aluno não vinculado.');
  END IF;
  INSERT INTO materials (professor_id, student_id, title, description, url, storage_path)
  VALUES (auth.uid(), p_student_id, p_title, p_description, p_url, p_storage_path);
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE professor_students TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE professor_invites TO anon;
GRANT EXECUTE ON FUNCTION public.gerar_convite_professor() TO anon;
GRANT EXECUTE ON FUNCTION public.vincular_ao_professor(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.desvincular_professor() TO anon;
GRANT EXECUTE ON FUNCTION public.remover_aluno_professor(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.atribuir_rotina_direto(UUID, TEXT, JSONB) TO anon;
GRANT EXECUTE ON FUNCTION public.enviar_feedback_direto(UUID, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.criar_material_direto(UUID, TEXT, TEXT, TEXT, TEXT) TO anon;

-- Envia mensagem no chat privado professor–aluno.
-- SECURITY DEFINER porque valida o vínculo professor_students antes de inserir.
CREATE OR REPLACE FUNCTION public.enviar_chat_message(
  p_professor_id UUID, p_student_id UUID, p_content TEXT
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;

  -- Somente o professor ou o aluno vinculado podem enviar.
  IF NOT EXISTS (
    SELECT 1 FROM professor_students
    WHERE professor_id = p_professor_id AND student_id = p_student_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Vínculo professor–aluno não existe.');
  END IF;

  IF auth.uid() <> p_professor_id AND auth.uid() <> p_student_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Você não participa dessa conversa.');
  END IF;

  INSERT INTO chat_messages (professor_id, student_id, sender_id, content)
  VALUES (p_professor_id, p_student_id, auth.uid(), p_content);

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.enviar_chat_message(UUID, UUID, TEXT) TO anon, authenticated;

-- Aluno entra numa turma por código de convite.
-- SECURITY DEFINER porque o aluno não tem SELECT livre em invites/classrooms;
-- a função valida o código, insere a membresia e incrementa o uso do convite.
CREATE OR REPLACE FUNCTION public.entrar_na_turma(
  p_code TEXT, p_user_id UUID, p_display_name TEXT
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_classroom_id UUID; v_classroom_name TEXT;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() <> p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sessão inválida.');
  END IF;

  SELECT id, name INTO v_classroom_id, v_classroom_name
  FROM invites
  WHERE code = upper(trim(p_code))
    AND (expires_at IS NULL OR expires_at >= now())
    AND (max_uses IS NULL OR uses < max_uses)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Código inválido ou expirado.');
  END IF;

  INSERT INTO classroom_members (classroom_id, user_id, display_name)
  VALUES (v_classroom_id, p_user_id, p_display_name);

  UPDATE invites SET uses = uses + 1 WHERE code = upper(trim(p_code));

  RETURN jsonb_build_object(
    'ok', true, 'classroom_id', v_classroom_id, 'classroom_name', v_classroom_name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.entrar_na_turma(TEXT, UUID, TEXT) TO anon, authenticated;

-- Atualiza RPCs antigas para usar professor_id (compatibilidade com redesign).
CREATE OR REPLACE FUNCTION public.remover_atribuicao(p_assignment_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM assignments
  WHERE id = p_assignment_id AND professor_id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Atribuição não encontrada.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_material(p_material_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM materials WHERE id = p_material_id AND professor_id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Material não encontrado.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ── F7C — Comunidade fechada ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Vídeos da comunidade: guardamos só a URL canônica (sem upload de arquivo).
-- O CHECK rejeita qualquer coisa que não seja YouTube ou Instagram canônicos.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_video_url_formato;
ALTER TABLE posts ADD CONSTRAINT posts_video_url_formato CHECK (
  video_url IS NULL
  OR video_url ~ '^https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}$'
  OR video_url ~ '^https://www\.instagram\.com/(p|reel)/[A-Za-z0-9_-]{11,30}/$'
);

CREATE TABLE IF NOT EXISTS post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS post_likes (
  post_id UUID NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- DROP precede cada política para que este arquivo possa ser reaplicado no
-- Supabase sem erro de "policy already exists" (o usuário já rodou a F7B).
DROP POLICY IF EXISTS "comunidade lê posts" ON posts;
CREATE POLICY "comunidade lê posts" ON posts FOR SELECT
  USING (professor_id = auth.uid() OR professor_id IN (SELECT professor_id FROM professor_students WHERE student_id = auth.uid()));
DROP POLICY IF EXISTS "autor cria post" ON posts;
CREATE POLICY "autor cria post" ON posts FOR INSERT
WITH CHECK (
  author_id = auth.uid()
  AND (
    professor_id = auth.uid()
    OR professor_id IN (
      SELECT professor_id FROM professor_students WHERE student_id = auth.uid()
    )
  )
);
DROP POLICY IF EXISTS "autor ou professor remove post" ON posts;
CREATE POLICY "autor ou professor remove post" ON posts FOR DELETE
  USING (author_id = auth.uid() OR professor_id = auth.uid());

DROP POLICY IF EXISTS "comunidade lê comentários" ON post_comments;
CREATE POLICY "comunidade lê comentários" ON post_comments FOR SELECT
  USING (post_id IN (SELECT id FROM posts WHERE professor_id = auth.uid() OR professor_id IN (SELECT professor_id FROM professor_students WHERE student_id = auth.uid())));
DROP POLICY IF EXISTS "autor cria comentário" ON post_comments;
CREATE POLICY "autor cria comentário" ON post_comments FOR INSERT
WITH CHECK (
  author_id = auth.uid()
  AND post_id IN (
    SELECT id FROM posts
    WHERE professor_id = auth.uid()
       OR professor_id IN (
         SELECT professor_id FROM professor_students WHERE student_id = auth.uid()
       )
  )
);
DROP POLICY IF EXISTS "autor ou professor remove comentário" ON post_comments;
CREATE POLICY "autor ou professor remove comentário" ON post_comments FOR DELETE
  USING (author_id = auth.uid() OR post_id IN (SELECT id FROM posts WHERE professor_id = auth.uid()));

DROP POLICY IF EXISTS "comunidade lê curtidas" ON post_likes;
CREATE POLICY "comunidade lê curtidas" ON post_likes FOR SELECT
  USING (post_id IN (SELECT id FROM posts WHERE professor_id = auth.uid() OR professor_id IN (SELECT professor_id FROM professor_students WHERE student_id = auth.uid())));
DROP POLICY IF EXISTS "usuário curte" ON post_likes;
CREATE POLICY "usuário curte" ON post_likes FOR INSERT WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "usuário descurte" ON post_likes;
CREATE POLICY "usuário descurte" ON post_likes FOR DELETE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "dono lê notificações" ON notifications;
CREATE POLICY "dono lê notificações" ON notifications FOR SELECT USING (user_id = auth.uid());
DROP POLICY IF EXISTS "dono atualiza notificações" ON notifications;
CREATE POLICY "dono atualiza notificações" ON notifications FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "dono gerencia push" ON push_subscriptions;
CREATE POLICY "dono gerencia push" ON push_subscriptions FOR ALL USING (user_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE post_comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE post_likes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notifications TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE push_subscriptions TO anon;

-- RPCs F7C
-- A assinatura antiga de 3 argumentos ainda existe no banco do usuário:
-- removê-la evita ambiguidade ao chamar a RPC com o 4º argumento (vídeo).
DROP FUNCTION IF EXISTS public.criar_post(UUID, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.criar_post(p_professor_id UUID, p_content TEXT, p_image_url TEXT, p_video_url TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_post_id UUID; v_recipient UUID;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.'); END IF;
  IF p_professor_id <> auth.uid() AND NOT EXISTS (SELECT 1 FROM professor_students WHERE professor_id = p_professor_id AND student_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem acesso à comunidade.');
  END IF;
  INSERT INTO posts (professor_id, author_id, content, image_url, video_url) VALUES (p_professor_id, auth.uid(), p_content, p_image_url, p_video_url) RETURNING id INTO v_post_id;
  FOR v_recipient IN
    SELECT student_id FROM professor_students WHERE professor_id = p_professor_id AND student_id <> auth.uid()
    UNION
    SELECT p_professor_id WHERE p_professor_id <> auth.uid()
  LOOP
    INSERT INTO notifications (user_id, type, title, body) VALUES (v_recipient, 'post', 'Novo post na comunidade', CASE WHEN btrim(p_content) = '' AND p_video_url IS NOT NULL THEN 'Compartilhou um vídeo' ELSE left(p_content, 80) END);
  END LOOP;
  RETURN jsonb_build_object('ok', true, 'post_id', v_post_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.criar_comentario(p_post_id UUID, p_content TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_post RECORD;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.'); END IF;
  SELECT professor_id, author_id INTO v_post FROM posts WHERE id = p_post_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Post não encontrado.'); END IF;
  IF v_post.professor_id <> auth.uid() AND NOT EXISTS (SELECT 1 FROM professor_students WHERE professor_id = v_post.professor_id AND student_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem acesso.');
  END IF;
  INSERT INTO post_comments (post_id, author_id, content) VALUES (p_post_id, auth.uid(), p_content);
  IF v_post.author_id <> auth.uid() THEN
    INSERT INTO notifications (user_id, type, title, body) VALUES (v_post.author_id, 'comment', 'Novo comentário no seu post', left(p_content, 80));
  END IF;
  IF v_post.professor_id <> auth.uid() AND v_post.professor_id <> v_post.author_id THEN
    INSERT INTO notifications (user_id, type, title, body) VALUES (v_post.professor_id, 'comment', 'Novo comentário na comunidade', left(p_content, 80));
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.curtir_post(p_post_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_post RECORD;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.'); END IF;
  SELECT professor_id, author_id INTO v_post FROM posts WHERE id = p_post_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Post não encontrado.'); END IF;
  IF v_post.professor_id <> auth.uid() AND NOT EXISTS (SELECT 1 FROM professor_students WHERE professor_id = v_post.professor_id AND student_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem acesso.');
  END IF;
  INSERT INTO post_likes (post_id, user_id) VALUES (p_post_id, auth.uid()) ON CONFLICT DO NOTHING;
  IF v_post.author_id <> auth.uid() THEN
    INSERT INTO notifications (user_id, type, title, body) VALUES (v_post.author_id, 'like', 'Curtiram seu post', '');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.descurtir_post(p_post_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.'); END IF;
  DELETE FROM post_likes WHERE post_id = p_post_id AND user_id = auth.uid();
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_post(p_post_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_post RECORD;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.'); END IF;
  SELECT professor_id, author_id INTO v_post FROM posts WHERE id = p_post_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Post não encontrado.'); END IF;
  IF v_post.author_id <> auth.uid() AND v_post.professor_id <> auth.uid() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem permissão.');
  END IF;
  DELETE FROM posts WHERE id = p_post_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_comentario(p_comment_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_comment RECORD; v_professor UUID;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.'); END IF;
  SELECT author_id, post_id INTO v_comment FROM post_comments WHERE id = p_comment_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Comentário não encontrado.'); END IF;
  SELECT professor_id INTO v_professor FROM posts WHERE id = v_comment.post_id;
  IF v_comment.author_id <> auth.uid() AND v_professor <> auth.uid() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem permissão.');
  END IF;
  DELETE FROM post_comments WHERE id = p_comment_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.criar_post(UUID, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.criar_comentario(UUID, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.curtir_post(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.descurtir_post(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.remover_post(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.remover_comentario(UUID) TO anon;

-- LGPD: exclusão da própria conta. Apaga a linha de auth.users; as FKs com
-- ON DELETE CASCADE removem perfil, backup, vínculos, posts e notificações.
-- Só a própria conta pode ser apagada — nunca um outro usuário.
CREATE OR REPLACE FUNCTION public.apagar_minha_conta() RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Conta não encontrada.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.apagar_minha_conta() TO anon;

-- ── F7A redesign — Nome no perfil com leitura privada ──────────────────────

-- O aluno define o próprio nome (fonte da verdade no perfil e nas listas de
-- turma). SECURITY DEFINER: o nome nunca é escrito por outra pessoa.
DROP FUNCTION IF EXISTS public.definir_meu_nome(TEXT);
CREATE OR REPLACE FUNCTION public.definir_meu_nome(p_nome TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_nome TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  v_nome := btrim(p_nome);
  IF v_nome IS NULL OR char_length(v_nome) < 1 OR char_length(v_nome) > 60 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Nome deve ter entre 1 e 60 caracteres.');
  END IF;
  UPDATE profiles SET display_name = v_nome WHERE user_id = auth.uid();
  UPDATE classroom_members SET display_name = v_nome WHERE user_id = auth.uid();
  RETURN jsonb_build_object('ok', true, 'display_name', v_nome);
END;
$$;

-- Mantém o tipo consultável (RPC pública, sem expor o nome do perfil).
DROP FUNCTION IF EXISTS public.tipo_da_conta(UUID);
CREATE OR REPLACE FUNCTION public.tipo_da_conta(p_user_id UUID) RETURNS TEXT
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT type FROM profiles WHERE user_id = p_user_id LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.definir_meu_nome(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.tipo_da_conta(UUID) TO anon;

-- ── Curadoria de peças pelo professor ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS piece_curations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  catalog_id TEXT NOT NULL,
  description TEXT,
  videos JSONB,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professor_id, catalog_id)
);

ALTER TABLE piece_curations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "professor lê próprias curadorias" ON piece_curations;
CREATE POLICY "professor lê próprias curadorias"
  ON piece_curations FOR SELECT USING (professor_id = auth.uid());

DROP POLICY IF EXISTS "aluno lê curadorias do professor" ON piece_curations;
CREATE POLICY "aluno lê curadorias do professor"
  ON piece_curations FOR SELECT USING (
    professor_id IN (
      SELECT professor_id FROM professor_students WHERE student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "professor cria curadoria" ON piece_curations;
CREATE POLICY "professor cria curadoria"
  ON piece_curations FOR INSERT WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "professor atualiza curadoria" ON piece_curations;
CREATE POLICY "professor atualiza curadoria"
  ON piece_curations FOR UPDATE
  USING (professor_id = auth.uid())
  WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "professor remove curadoria" ON piece_curations;
CREATE POLICY "professor remove curadoria"
  ON piece_curations FOR DELETE USING (professor_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE piece_curations TO anon;

-- Bucket privado dos arquivos da curadoria.
INSERT INTO storage.buckets (id, name, public)
VALUES ('curadoria', 'curadoria', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "professor lê arquivos da curadoria" ON storage.objects;
CREATE POLICY "professor lê arquivos da curadoria"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "aluno lê arquivos da curadoria" ON storage.objects;
CREATE POLICY "aluno lê arquivos da curadoria"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] IN (
      SELECT professor_id::text FROM professor_students WHERE student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "professor envia arquivo da curadoria" ON storage.objects;
CREATE POLICY "professor envia arquivo da curadoria"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "professor remove arquivo da curadoria" ON storage.objects;
CREATE POLICY "professor remove arquivo da curadoria"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'curadoria'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── Faixas de backing track compartilhadas pelo professor ─────────────────
CREATE TABLE IF NOT EXISTS backing_tracks (
  id TEXT PRIMARY KEY,
  professor_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  original_bpm INTEGER NOT NULL,
  time_signature TEXT NOT NULL DEFAULT '4/4',
  mode TEXT NOT NULL DEFAULT 'original',
  duration_sec INTEGER NOT NULL DEFAULT 0,
  size BIGINT NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professor_id, id)
);

ALTER TABLE backing_tracks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "professor lê próprias faixas" ON backing_tracks;
CREATE POLICY "professor lê próprias faixas"
  ON backing_tracks FOR SELECT USING (professor_id = auth.uid());

DROP POLICY IF EXISTS "aluno lê faixas do professor" ON backing_tracks;
CREATE POLICY "aluno lê faixas do professor"
  ON backing_tracks FOR SELECT USING (
    professor_id IN (
      SELECT professor_id FROM professor_students WHERE student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "professor cria faixa" ON backing_tracks;
CREATE POLICY "professor cria faixa"
  ON backing_tracks FOR INSERT WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "professor atualiza faixa" ON backing_tracks;
CREATE POLICY "professor atualiza faixa"
  ON backing_tracks FOR UPDATE
  USING (professor_id = auth.uid())
  WITH CHECK (professor_id = auth.uid());

DROP POLICY IF EXISTS "professor remove faixa" ON backing_tracks;
CREATE POLICY "professor remove faixa"
  ON backing_tracks FOR DELETE USING (professor_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE backing_tracks TO anon;

INSERT INTO storage.buckets (id, name, public)
VALUES ('faixas', 'faixas', false)
ON CONFLICT (id) DO NOTHING;

-- Limite de 25 MB e apenas arquivos de áudio no bucket de faixas.
UPDATE storage.buckets
SET file_size_limit = 26214400,
    allowed_mime_types = ARRAY[
      'audio/mpeg', 'audio/mp4', 'audio/wav',
      'audio/ogg', 'audio/aac', 'audio/flac', 'audio/x-m4a'
    ]
WHERE id = 'faixas';

DROP POLICY IF EXISTS "professor lê arquivos de faixas" ON storage.objects;
CREATE POLICY "professor lê arquivos de faixas"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'faixas'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "aluno lê arquivos de faixas" ON storage.objects;
CREATE POLICY "aluno lê arquivos de faixas"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'faixas'
    AND (storage.foldername(name))[1] IN (
      SELECT professor_id::text FROM professor_students WHERE student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "professor envia arquivo de faixa" ON storage.objects;
CREATE POLICY "professor envia arquivo de faixa"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'faixas'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "professor remove arquivo de faixa" ON storage.objects;
CREATE POLICY "professor remove arquivo de faixa"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'faixas'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Atualiza o nome da turma (escola) do professor.
-- SECURITY DEFINER porque valida que o dono da turma é quem está atualizando.
CREATE OR REPLACE FUNCTION public.atualizar_nome_da_turma(p_nome TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;

  UPDATE classrooms
  SET name = p_nome
  WHERE owner_id = auth.uid()
    AND id = (SELECT id FROM classrooms WHERE owner_id = auth.uid() ORDER BY created_at DESC LIMIT 1);

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Turma não encontrada.');
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.atualizar_nome_da_turma(TEXT) TO anon;

-- ── Anexos pessoais em cloud ───────────────────────────────────────────────
-- Arquivos vivem no bucket privado `attachments`, em pastas `<auth.uid()>/`.
-- Bucket `attachments` no app: até 10 MB; PDF, imagem (JPG/PNG/GIF/WebP) ou MIDI.
INSERT INTO storage.buckets (id, name, public)
VALUES ('attachments', 'attachments', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "ler próprio" ON storage.objects;
CREATE POLICY "ler próprio"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "upload próprio" ON storage.objects;
CREATE POLICY "upload próprio"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "atualizar próprio" ON storage.objects;
CREATE POLICY "atualizar próprio"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "apagar próprio" ON storage.objects;
CREATE POLICY "apagar próprio"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── RPCs de turma usadas pelo app (também existem em instâncias já provisionadas) ─
CREATE OR REPLACE FUNCTION public.remover_aluno_da_turma(p_classroom_id UUID, p_user_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classrooms WHERE id = p_classroom_id AND owner_id = auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Você não é o dono dessa turma.');
  END IF;
  DELETE FROM classroom_members WHERE classroom_id = p_classroom_id AND user_id = p_user_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.remover_aluno_da_turma(UUID, UUID) TO anon;

CREATE OR REPLACE FUNCTION public.sair_da_turma(p_classroom_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sem sessão ativa.');
  END IF;
  DELETE FROM classroom_members WHERE classroom_id = p_classroom_id AND user_id = auth.uid();
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.sair_da_turma(UUID) TO anon;
