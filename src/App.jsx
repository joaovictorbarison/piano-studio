/**
 * 12 Notas — Piano Studio
 *
 * Este arquivo coordena o app: guarda o estado, decide qual tela mostrar e
 * liga as ações (iniciar treino, salvar sessão etc.) ao armazenamento.
 *
 * Por que não há login?
 * Nesta fase o app é pessoal e funciona no próprio aparelho. Login e nuvem
 * entram só na Fase 5, quando houver uma razão real para eles.
 */

import { useEffect, useState } from "react";
import {
  BarChart3,
  Home,
  Library,
  MoreHorizontal,
  Music,
  Play,
  Settings as SettingsIcon,
} from "lucide-react";

import { SaveErrorBanner, Toast } from "./components/ui.jsx";
import { classNames } from "./lib/classNames.js";
import {
  createEmptyState,
  createPracticeSession,
  createRoutine,
  duplicateRoutine,
  getLastSessionMetronome,
  updateRoutine,
} from "./domain.js";
import { clearState, loadState, saveState } from "./lib/storage.js";
import { downloadBackup, parseBackupFile } from "./lib/backup.js";
import { AboutScreen } from "./screens/AboutScreen.jsx";
import { HomeScreen } from "./screens/HomeScreen.jsx";
import { LibraryScreen } from "./screens/LibraryScreen.jsx";
import { MoreScreen } from "./screens/MoreScreen.jsx";
import { OnboardingScreen } from "./screens/OnboardingScreen.jsx";
import { PracticeScreen } from "./screens/PracticeScreen.jsx";
import { ProgressScreen } from "./screens/ProgressScreen.jsx";
import { RoutineDetailScreen } from "./screens/RoutineDetailScreen.jsx";
import { RoutineEditorScreen } from "./screens/RoutineEditorScreen.jsx";
import { SessionDetailScreen } from "./screens/SessionDetailScreen.jsx";
import { SessionScreen } from "./screens/SessionScreen.jsx";
import { SettingsScreen } from "./screens/SettingsScreen.jsx";
import { SoonScreen } from "./screens/SoonScreen.jsx";
import { SOON_SCREENS } from "./screens/soonData.js";

const MAIN_NAV = [
  { id: "hoje", label: "Hoje", icon: Home },
  { id: "praticar", label: "Praticar", icon: Play },
  { id: "progresso", label: "Progresso", icon: BarChart3 },
  { id: "biblioteca", label: "Biblioteca", icon: Library },
  { id: "mais", label: "Mais", icon: MoreHorizontal },
];

/** Diz qual item da barra principal deve ficar aceso em cada sub-tela. */
const SCREEN_TO_TAB = {
  hoje: "hoje",
  praticar: "praticar",
  rotina: "praticar",
  editor: "praticar",
  sessao: "praticar",
  progresso: "progresso",
  "sessao-detalhe": "progresso",
  biblioteca: "biblioteca",
  repertorio: "biblioteca",
  backing: "biblioteca",
  teoria: "biblioteca",
  aulas: "biblioteca",
  mais: "mais",
  midi: "mais",
  comunidade: "mais",
  professor: "mais",
  config: "mais",
  sobre: "mais",
};

/**
 * Rotina criada no primeiro uso.
 *
 * É curta de propósito: o objetivo é o aluno abrir o app, apertar "iniciar"
 * e sentir que o treino começou — sem precisar montar uma rotina antes.
 */
function createStarterRoutine() {
  return createRoutine({
    title: "Meu primeiro treino",
    description:
      "Uma rotina curta para começar. Toque em editar para ajustar os exercícios e os minutos.",
    items: [
      {
        name: "Alongamento e soltura das mãos",
        minutes: 3,
        notes: "Sem pressa e sem força; solte punhos e dedos.",
        exerciseId: "aq-alongamento",
        category: "aquecimento",
      },
      {
        name: "Escala maior (2 oitavas)",
        minutes: 10,
        notes: "Escolha a tonalidade do dia e mantenha o tempo estável.",
        exerciseId: "tec-escala-maior",
        category: "tecnica",
      },
      {
        name: "Trecho da música em estudo",
        minutes: 10,
        notes: "Pegue o trecho mais difícil e reduza a velocidade.",
        exerciseId: "rep-trecho",
        category: "repertorio",
      },
    ],
  });
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [screen, setScreen] = useState("hoje");
  const [sessionRoutine, setSessionRoutine] = useState(null);
  const [sessionMetronome, setSessionMetronome] = useState(null);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [viewingRoutine, setViewingRoutine] = useState(null);
  const [viewingSession, setViewingSession] = useState(null);
  const [toast, setToast] = useState(null);
  const [saveError, setSaveError] = useState("");

  /**
   * Sempre que o estado muda, salvamos no navegador.
   *
   * Isso é chamado de "persistência automática": o usuário não precisa
   * apertar "salvar" a cada alteração.
   */
  useEffect(() => {
    const result = saveState(state);
    setSaveError(result.ok ? "" : result.error);
  }, [state]);

  /** O aviso desaparece sozinho depois de alguns segundos. */
  useEffect(() => {
    if (!toast) return undefined;
    const timeout = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timeout);
  }, [toast]);

  const navigate = (nextScreen) => {
    if (nextScreen === "sessao") return;
    if (nextScreen !== "editor") setEditingRoutine(null);
    if (nextScreen !== "rotina") setViewingRoutine(null);
    if (nextScreen !== "sessao-detalhe") setViewingSession(null);
    setScreen(nextScreen);
    window.scrollTo(0, 0);
  };

  const openRoutineDetail = (routine) => {
    setViewingRoutine(routine);
    setScreen("rotina");
    window.scrollTo(0, 0);
  };

  const closeRoutineDetail = () => {
    setViewingRoutine(null);
    setScreen("praticar");
    window.scrollTo(0, 0);
  };

  const openSessionDetail = (session) => {
    setViewingSession(session);
    setScreen("sessao-detalhe");
    window.scrollTo(0, 0);
  };

  const closeSessionDetail = () => {
    setViewingSession(null);
    setScreen("progresso");
    window.scrollTo(0, 0);
  };

  const openNewRoutine = () => {
    setEditingRoutine(null);
    setScreen("editor");
    window.scrollTo(0, 0);
  };

  const openEditRoutine = (routine) => {
    setEditingRoutine(routine);
    setScreen("editor");
    window.scrollTo(0, 0);
  };

  const cancelEditor = () => {
    setEditingRoutine(null);
    setScreen(viewingRoutine ? "rotina" : "praticar");
    window.scrollTo(0, 0);
  };

  /**
   * Salva o rascunho vindo do editor.
   *
   * Duas situações: rotina nova (cria) e rotina existente (atualiza mantendo
   * id e data de criação). O editor já validou os campos antes de chamar.
   */
  const saveRoutine = (draft) => {
    if (editingRoutine) {
      const updated = updateRoutine(editingRoutine, draft);

      setState((previous) => ({
        ...previous,
        routines: previous.routines.map((routine) =>
          routine.id === updated.id ? updated : routine,
        ),
      }));

      const cameFromDetail = viewingRoutine?.id === updated.id;
      if (cameFromDetail) {
        setViewingRoutine(updated);
        setScreen("rotina");
      } else {
        setScreen("praticar");
      }

      setToast({ type: "success", message: "Rotina atualizada." });
    } else {
      const routine = createRoutine(draft);

      setState((previous) => ({
        ...previous,
        routines: [...previous.routines, routine],
      }));
      setViewingRoutine(routine);
      setScreen("rotina");
      setToast({ type: "success", message: "Rotina criada." });
    }

    setEditingRoutine(null);
    window.scrollTo(0, 0);
  };

  /**
   * Duplica uma rotina e abre a cópia, para o usuário conferir na hora.
   */
  const handleDuplicateRoutine = (routine) => {
    const copy = duplicateRoutine(routine);

    setState((previous) => ({
      ...previous,
      routines: [...previous.routines, copy],
    }));
    setViewingRoutine(copy);
    setScreen("rotina");
    setToast({ type: "success", message: `Cópia de "${routine.title}" criada.` });
    window.scrollTo(0, 0);
  };

  /**
   * Arquiva ou desarquiva. A rotina continua guardada — só sai da lista
   * principal, para não poluir a tela.
   */
  const handleToggleArchive = (routine) => {
    const nextArchived = !routine.archived;
    const updated = updateRoutine(routine, { archived: nextArchived });

    setState((previous) => ({
      ...previous,
      routines: previous.routines.map((item) =>
        item.id === updated.id ? updated : item,
      ),
    }));
    setViewingRoutine((previous) =>
      previous?.id === updated.id ? updated : previous,
    );
    setToast({
      type: "success",
      message: nextArchived
        ? `"${routine.title}" foi arquivada.`
        : `"${routine.title}" voltou para a lista.`,
    });
  };

  const startRoutine = (routine) => {
    setSessionRoutine(routine);
    setSessionMetronome(getLastSessionMetronome(state.sessions, routine.id));
    setViewingRoutine(null);
    setViewingSession(null);
    setScreen("sessao");
    window.scrollTo(0, 0);
  };

  const startFreePractice = () => {
    setSessionRoutine({ id: null, title: "Prática livre", items: [] });
    setSessionMetronome(getLastSessionMetronome(state.sessions, null));
    setViewingRoutine(null);
    setViewingSession(null);
    setScreen("sessao");
    window.scrollTo(0, 0);
  };

  const finishSession = (payload) => {
    const session = createPracticeSession(payload);

    setState((previous) => ({
      ...previous,
      sessions: [session, ...previous.sessions],
    }));
    setSessionRoutine(null);
    setSessionMetronome(null);
    setViewingSession(session);
    setScreen("sessao-detalhe");
    setToast({
      type: "success",
      message: `Sessão de ${session.minutes} min salva no histórico.`,
    });
    window.scrollTo(0, 0);
  };

  const cancelSession = () => {
    setSessionRoutine(null);
    setSessionMetronome(null);
    setScreen("praticar");
    setToast({ type: "info", message: "Sessão descartada. Nada foi salvo." });
    window.scrollTo(0, 0);
  };

  const saveName = (userName) => {
    setState((previous) => ({
      ...previous,
      settings: { ...previous.settings, userName },
    }));
    setToast({ type: "success", message: "Nome atualizado." });
  };

  /**
   * Exporta o estado atual como arquivo `.json`.
   *
   * O download é feito por um link temporário criado no próprio navegador
   * (ver `downloadBackup`). Nada é enviado para a internet.
   */
  const exportBackup = () => {
    const result = downloadBackup(state);

    setToast(
      result.ok
        ? {
            type: "success",
            message: `Backup salvo como ${result.fileName}.`,
          }
        : { type: "error", message: result.error },
    );
  };

  /**
   * Importa um backup depois de validar e pedir confirmação.
   *
   * A confirmação existe porque a importação substitui tudo. Devolvemos o
   * resultado para a tela mostrar o erro no lugar certo (dentro do cartão).
   */
  const importBackup = (text) => {
    const result = parseBackupFile(text);
    if (!result.ok) return result;

    const routineLabel =
      result.routines === 1 ? "1 rotina" : `${result.routines} rotinas`;
    const sessionLabel =
      result.sessions === 1 ? "1 sessão" : `${result.sessions} sessões`;

    let exportedLabel = "";
    if (result.exportedAt) {
      const exportedDate = new Date(result.exportedAt);
      if (!Number.isNaN(exportedDate.getTime())) {
        exportedLabel = `Criado em ${new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(exportedDate)}.\n\n`;
      }
    }

    const confirmed = window.confirm(
      `Importar este backup?\n\n${exportedLabel}Ele contém ${routineLabel} e ${sessionLabel}.\n\nOs dados atuais deste aparelho serão substituídos. Essa ação não pode ser desfeita.`,
    );
    if (!confirmed) return { ok: true, cancelled: true };

    setState(result.state);
    setSessionRoutine(null);
    setEditingRoutine(null);
    setViewingRoutine(null);
    setViewingSession(null);
    setScreen("hoje");
    setToast({
      type: "success",
      message: `Backup importado: ${routineLabel} e ${sessionLabel}.`,
    });
    window.scrollTo(0, 0);

    return result;
  };

  const deleteRoutine = (routine) => {
    const confirmed = window.confirm(
      `Excluir a rotina "${routine.title}"?\n\nAs sessões já salvas continuam no histórico.`,
    );
    if (!confirmed) return;

    setState((previous) => ({
      ...previous,
      routines: previous.routines.filter((item) => item.id !== routine.id),
    }));

    if (viewingRoutine?.id === routine.id) {
      setViewingRoutine(null);
      setScreen("praticar");
    }

    setToast({ type: "success", message: "Rotina excluída." });
  };

  /**
   * Recria a rotina de exemplo.
   *
   * Enquanto o editor de rotinas não existe (Sprint 2), isso evita que o
   * usuário fique sem nenhum treino depois de excluir o único que tinha.
   */
  const addStarterRoutine = () => {
    const routine = createStarterRoutine();

    setState((previous) => ({
      ...previous,
      routines: [...previous.routines, routine],
    }));
    setToast({ type: "success", message: "Rotina de exemplo criada." });
  };

  const completeOnboarding = (userName) => {
    setState((previous) => {
      const routines =
        previous.routines.length > 0
          ? previous.routines
          : [createStarterRoutine()];

      return {
        ...previous,
        settings: {
          ...previous.settings,
          userName,
          onboardingDone: true,
        },
        routines,
      };
    });

    setScreen("hoje");
    setToast({
      type: "success",
      message: userName
        ? `Tudo pronto, ${userName}. Seu primeiro treino está aqui.`
        : "Tudo pronto. Seu primeiro treino está aqui.",
    });
  };

  const resetData = () => {
    const confirmed = window.confirm(
      "Apagar todos os dados deste aparelho?\n\nRotinas, sessões e seu nome serão removidos. Essa ação não pode ser desfeita.",
    );
    if (!confirmed) return;

    clearState();
    setState(createEmptyState());
    setSessionRoutine(null);
    setSessionMetronome(null);
    setEditingRoutine(null);
    setViewingRoutine(null);
    setViewingSession(null);
    setScreen("hoje");
  };

  const activeTab = SCREEN_TO_TAB[screen] ?? "hoje";

  if (!state.settings.onboardingDone) {
    return (
      <OnboardingScreen
        initialName={state.settings.userName}
        onStart={completeOnboarding}
        onSkip={() => completeOnboarding("")}
      />
    );
  }

  if (screen === "sessao" && sessionRoutine) {
    return (
      <SessionScreen
        routine={sessionRoutine}
        initialMetronome={sessionMetronome}
        onFinish={finishSession}
        onCancel={cancelSession}
      />
    );
  }

  const renderScreen = () => {
    switch (screen) {
      case "hoje":
        return (
          <HomeScreen
            state={state}
            onStartRoutine={startRoutine}
            onNavigate={navigate}
            onOpenSession={openSessionDetail}
          />
        );

      case "praticar":
        return (
          <PracticeScreen
            routines={state.routines}
            onOpenRoutine={openRoutineDetail}
            onStartRoutine={startRoutine}
            onCreateRoutine={openNewRoutine}
            onEditRoutine={openEditRoutine}
            onDuplicateRoutine={handleDuplicateRoutine}
            onToggleArchive={handleToggleArchive}
            onDeleteRoutine={deleteRoutine}
            onStartFreePractice={startFreePractice}
            onCreateStarterRoutine={addStarterRoutine}
          />
        );

      case "rotina":
        return viewingRoutine ? (
          <RoutineDetailScreen
            key={viewingRoutine.id}
            routine={viewingRoutine}
            onStart={startRoutine}
            onEdit={openEditRoutine}
            onDuplicate={handleDuplicateRoutine}
            onToggleArchive={handleToggleArchive}
            onBack={closeRoutineDetail}
          />
        ) : null;

      case "editor":
        return (
          <RoutineEditorScreen
            key={editingRoutine?.id ?? "nova"}
            routine={editingRoutine}
            onSave={saveRoutine}
            onCancel={cancelEditor}
          />
        );

      case "progresso":
        return (
          <ProgressScreen
            sessions={state.sessions}
            onNavigate={navigate}
            onOpenSession={openSessionDetail}
          />
        );

      case "sessao-detalhe":
        return viewingSession ? (
          <SessionDetailScreen
            key={viewingSession.id}
            session={viewingSession}
            onBack={closeSessionDetail}
          />
        ) : null;

      case "biblioteca":
        return <LibraryScreen onNavigate={navigate} />;

      case "mais":
        return (
          <MoreScreen
            onNavigate={navigate}
            userName={state.settings.userName}
          />
        );

      case "config":
        return (
          <SettingsScreen
            key={state.settings.userName}
            settings={state.settings}
            onSaveName={saveName}
            onResetData={resetData}
            onNavigate={navigate}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
          />
        );

      case "sobre":
        return <AboutScreen onNavigate={navigate} />;

      default: {
        const soon = SOON_SCREENS[screen];
        if (soon) {
          return (
            <SoonScreen screen={screen} onBack={() => navigate(soon.parent)} />
          );
        }

        return (
          <HomeScreen
            state={state}
            onStartRoutine={startRoutine}
            onNavigate={navigate}
            onOpenSession={openSessionDetail}
          />
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onNavigate={navigate}
        userName={state.settings.userName}
      />

      <div className="md:pl-64">
        <MobileHeader onSettings={() => navigate("config")} />

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
          {saveError && <SaveErrorBanner message={saveError} />}
          {renderScreen()}
        </main>
      </div>

      <MobileNav activeTab={activeTab} onNavigate={navigate} />
      <Toast toast={toast} />
    </div>
  );
}

/**
 * Barra lateral do desktop.
 * No celular ela fica escondida; a navegação vira a barra inferior.
 */
function Sidebar({ activeTab, onNavigate, userName }) {
  const initial = (userName || "P").trim().charAt(0).toUpperCase();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-800 bg-slate-950/95 px-4 py-5 md:flex">
      <div className="flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
          <Music className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold leading-none">12 Notas</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Piano Studio
          </p>
        </div>
      </div>

      <nav className="mt-8 space-y-1" aria-label="Navegação principal">
        {MAIN_NAV.map((item) => (
          <SidebarNavButton
            key={item.id}
            item={item}
            active={activeTab === item.id}
            onClick={() => onNavigate(item.id)}
          />
        ))}
      </nav>

      <div className="mt-auto">
        <button
          type="button"
          onClick={() => onNavigate("config")}
          className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-left transition hover:bg-slate-900"
        >
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500/15 text-sm font-bold text-amber-300">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-200">
              {userName || "Pianista"}
            </p>
            <p className="text-[10px] text-slate-500">Dados locais</p>
          </div>
        </button>
        <p className="mt-3 px-1 text-[10px] leading-relaxed text-slate-600">
          Sem conta e sem nuvem. Backup manual em Configurações.
        </p>
      </div>
    </aside>
  );
}

function SidebarNavButton({ item, active, onClick }) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={classNames(
        "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-sm font-medium transition",
        active
          ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
          : "border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200",
      )}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </button>
  );
}

/**
 * Cabeçalho compacto do celular.
 */
function MobileHeader({ onSettings }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur md:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-300">
            <Music className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none">12 Notas</p>
            <p className="mt-1 text-[10px] text-slate-500">Piano Studio</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSettings}
          aria-label="Configurações"
          className="grid h-11 w-11 place-items-center rounded-xl border border-slate-800 text-slate-400 transition hover:bg-slate-900 hover:text-slate-200"
        >
          <SettingsIcon className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

/**
 * Barra de navegação inferior do celular.
 */
function MobileNav({ activeTab, onNavigate }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navegação principal"
    >
      <div className="grid grid-cols-5">
        {MAIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? "page" : undefined}
              className={classNames(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition",
                active
                  ? "text-amber-300"
                  : "text-slate-500 hover:text-slate-300",
              )}
            >
              <span
                className={classNames(
                  "grid h-7 w-10 place-items-center rounded-lg",
                  active && "bg-amber-500/10",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
