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

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  GraduationCap,
  Home,
  Library,
  Music,
  Play,
  Settings as SettingsIcon,
} from "lucide-react";

import {
  ConfirmDialog,
  SaveErrorBanner,
  Toast,
} from "./components/ui.jsx";
import { UpdatePrompt } from "./components/UpdatePrompt.jsx";
import { mainClassName } from "./lib/appShell.js";
import { classNames } from "./lib/classNames.js";
import { registerPwaUpdates } from "./lib/pwaUpdate.js";
import {
  createAudioTrack,
  createEmptyState,
  createPiece,
  createPracticeSession,
  createRoutine,
  createRoutineItem,
  duplicateRoutine,
  getLastSessionMetronome,
  touchAudioTrack,
  updatePiece as updatePieceModel,
  pieceAttachments,
  updateRoutine,
  createId,
} from "./domain.js";
import {
  createPieceFromCatalog,
  getCatalogPiece,
  PIECE_CATALOG,
} from "./data/pieceCatalog.js";
import { LEVADA_CATALOG } from "./data/levadaCatalog.js";
import { PATTERN_CATALOG, getPattern } from "./data/patterns/index.js";
import {
  clearAttachments,
  deleteAttachment,
  saveAttachment,
} from "./lib/attachments.js";
import {
  cacheForStudent,
  clearCurationCache,
  listarCuradoriasDoAluno,
  readCurationCache,
  writeCurationCache,
} from "./lib/curation.js";
import {
  cacheForStudent as cacheFaixasForStudent,
  clearBackingTracksCache,
  enviarFaixaCompartilhada,
  listarFaixasDoProfessor,
  removerFaixaCompartilhada,
  readBackingTracksCache,
  writeBackingTracksCache,
} from "./lib/backingTracksCloud.js";
import { parseSmf } from "./lib/midiFile.js";
import { midiToPattern } from "./lib/midiToPattern.js";
import {
  clearAudioTracks,
  deleteAudioTrack,
  saveAudioTrack,
  validateAudioMetadata,
} from "./lib/audioTracks.js";
import { suggestGrooveForLevada } from "./lib/groove.js";
import { MAIN_NAV_IDS, ROTULOS_NAV, abaAtiva } from "./lib/navMap.js";
import {
  deveConcluirOnboardingNuvem,
  estadoPosOnboardingNuvem,
} from "./lib/onboardingNuvem.js";
import {
  deveGravarNuvem,
  deveSemearPerfil,
  nomeEfetivo,
} from "./lib/nomeIdentity.js";
import { montarResumoEscola } from "./lib/resumoEscola.js";
import { clearState, loadState, saveState } from "./lib/storage.js";
import { normalizeBpmMemory } from "./lib/exerciseBpm.js";
import { downloadBackup, parseBackupFile } from "./lib/backup.js";
import { hasSupabaseConfig, supabaseClient } from "./lib/supabase.js";
import {
  apagarMinhaConta,
  buscarNomePerfil,
  cloudLogin,
  cloudLogout,
  cloudPullAndMerge,
  cloudPush,
  cloudSignup,
  cloudUserEmail,
  cloudUserId,
  cloudUserType,
  contarNotificacoesNaoLidas,
  desvincularProfessor,
  definirNomeNuvem,
  ensureCloudProfile,
  listarAtribuicoesAluno,
  listarMateriaisAlunoDireto,
  listarPosts,
  listarTurmasDoAluno,
  listarTurmasDoProfessor,
  marcarAtribuicaoConcluida,
  atualizarNomeDaTurma,
  meuProfessorId,
} from "./lib/cloudSync.js";
import { AboutScreen } from "./screens/AboutScreen.jsx";
import { AulasScreen } from "./screens/AulasScreen.jsx";
import { CuradoriaEditorScreen } from "./screens/CuradoriaEditorScreen.jsx";
import { ComunidadeScreen } from "./screens/ComunidadeScreen.jsx";
import { BackingTracksScreen } from "./screens/BackingTracksScreen.jsx";
import { HomeScreen } from "./screens/HomeScreen.jsx";
import { LevadaPracticeScreen } from "./screens/LevadaPracticeScreen.jsx";
import { LibraryScreen } from "./screens/LibraryScreen.jsx";
import { EntrarTurmaScreen } from "./screens/EntrarTurmaScreen.jsx";
import { MoreScreen } from "./screens/MoreScreen.jsx";
import { ProfessorScreen } from "./screens/ProfessorScreen.jsx";
import { OnboardingScreen } from "./screens/OnboardingScreen.jsx";
import { PartituraScreen } from "./screens/PartituraScreen.jsx";
import { EscolaScreen } from "./screens/EscolaScreen.jsx";
import { ChatScreen } from "./screens/ChatScreen.jsx";
import { ExerciseScreen } from "./screens/ExerciseScreen.jsx";
import { PieceCatalogScreen } from "./screens/PieceCatalogScreen.jsx";
import { PieceDetailScreen } from "./screens/PieceDetailScreen.jsx";
import { PrivacidadeScreen } from "./screens/PrivacidadeScreen.jsx";
import { PracticeScreen } from "./screens/PracticeScreen.jsx";
import { ProgressScreen } from "./screens/ProgressScreen.jsx";
import { RoutineDetailScreen } from "./screens/RoutineDetailScreen.jsx";
import { RoutineEditorScreen } from "./screens/RoutineEditorScreen.jsx";
import { SessionDetailScreen } from "./screens/SessionDetailScreen.jsx";
import { SessionScreen } from "./screens/SessionScreen.jsx";
import { SettingsScreen } from "./screens/SettingsScreen.jsx";
import { SoonScreen } from "./screens/SoonScreen.jsx";
import { SOON_SCREENS } from "./screens/soonData.js";
import { TheoryScreen } from "./screens/TheoryScreen.jsx";

/**
 * Ícones das abas da navegação principal, na mesma ordem de `MAIN_NAV_IDS`.
 */
const ICONES_NAV = {
  hoje: Home,
  praticar: Play,
  progresso: BarChart3,
  biblioteca: Library,
  escola: GraduationCap,
};

const MAIN_NAV = MAIN_NAV_IDS.map((id) => ({
  id,
  label: ROTULOS_NAV[id],
  icon: ICONES_NAV[id],
}));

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

/**
 * Padrões que são peças do catálogo — a lista de exercícios tem que ser
 * só exercícios: musicais (Ciranga Cirandinha, Atirei o Pau No Gato, Hino
 * Nacional...) ficam no "Catálogo de peças".
 */
const CATALOG_PIECE_PATTERN_IDS = new Set(
  PIECE_CATALOG.map((piece) => piece.patternId).filter(Boolean),
);

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [curadorias, setCuradorias] = useState(null);
  const [professorAudioTracks, setProfessorAudioTracks] = useState([]);

  /**
   * Nome local mais recente, inclusive dentro de promessas iniciadas antes
   * de uma renomagem (hidratação do perfil em voo). Espelhado a cada render:
   * o efeito de hidratação lê o ref para não semear a nuvem com nome antigo.
   */
  const nomeLocalRef = useRef(state.settings.userName);
  nomeLocalRef.current = state.settings.userName;

  /**
   * Geração de renomagens: cada `saveName` a incrementa. A hidratação guarda
   * o valor ao começar e descarta o resultado da nuvem se o usuário renomeou
   * no meio do caminho — nem semeia, nem reaplica um nome mais antigo.
   */
  const nomeGenerationRef = useRef(0);

  const [screen, setScreen] = useState("hoje");
  const [notificationCount, setNotificationCount] = useState(0);
  const [theoryTab, setTheoryTab] = useState("ciclo");
  const [sessionRoutine, setSessionRoutine] = useState(null);
  const [sessionMetronome, setSessionMetronome] = useState(null);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [assignedRoutines, setAssignedRoutines] = useState([]);

  /** F7A — estado da nuvem na SettingsScreen: status/e-mail/busy/error. */
  const [cloud, setCloud] = useState(() => ({
    status: "sem_conta",
    email: "",
    type: null,
    busy: false,
    error: "",
  }));

  /** O aluno logado está vinculado a um professor? */
  const [alunoVinculado, setAlunoVinculado] = useState(false);

  /** No mount: ao abrir com sessão ativa, mostra "Conectado". */
  useEffect(() => {
    if (!hasSupabaseConfig()) return undefined;
    let ativo = true;
    cloudUserEmail().then((email) => {
      if (ativo && email) {
        cloudUserType().then((type) => {
          if (ativo) setCloud((prev) => ({ ...prev, status: "conectado", email, type }));
        });
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  /**
   * Carrega as curadorias do professor do aluno e guarda no cache local.
   *
   * Só vale para aluno conectado; professor e sem sessão limpam o cache.
   */
  const carregarCuradorias = useCallback(async () => {
    const userId = await cloudUserId();
    if (!userId) {
      clearCurationCache();
      setCuradorias(null);
      return;
    }
    const cached = cacheForStudent(readCurationCache(), userId);
    if (cached) setCuradorias(cached);
    if (cloud.status !== "conectado" || cloud.type === "professor") return;
    const result = await listarCuradoriasDoAluno();
    if (!result.ok) return;
    const entry = {
      studentId: userId,
      professorId: result.professorId,
      updatedAt: new Date().toISOString(),
      byCatalogId: result.byCatalogId,
    };
    writeCurationCache(entry);
    setCuradorias(entry);
  }, [cloud.status, cloud.type]);

  const carregarFaixasProfessor = useCallback(async () => {
    const userId = await cloudUserId();
    if (!userId) {
      clearBackingTracksCache();
      setProfessorAudioTracks([]);
      return;
    }
    const cached = cacheFaixasForStudent(readBackingTracksCache(), userId);
    if (cached) setProfessorAudioTracks(cached.tracks ?? []);
    if (cloud.status !== "conectado" || cloud.type === "professor") return;
    const result = await listarFaixasDoProfessor();
    if (!result.ok) return;
    const entry = {
      studentId: userId,
      professorId: result.professorId,
      updatedAt: new Date().toISOString(),
      tracks: result.tracks,
    };
    writeBackingTracksCache(entry);
    setProfessorAudioTracks(result.tracks);
  }, [cloud.status, cloud.type]);

  useEffect(() => {
    carregarCuradorias();
    carregarFaixasProfessor();
  }, [carregarCuradorias, carregarFaixasProfessor]);

  // Quando o app volta ao foco (ex.: aluno trocou de app ou o professor
  // acabou de reverter uma curadoria), re-puxa em segundo plano sem bloquear.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        carregarCuradorias();
        carregarFaixasProfessor();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [carregarCuradorias]);

  /**
   * Nome da turma exibido na aba Escola.
   *
   * Buscado da nuvem assim que a sessão conecta (aluno ou professor);
   * offline ou sem turma fica vazio.
   */
  const [turmaNome, setTurmaNome] = useState("");

  useEffect(() => {
    if (cloud.status !== "conectado") {
      setTurmaNome("");
      return undefined;
    }

    let ativo = true;
    const buscarTurmas =
      cloud.type === "professor" ? listarTurmasDoProfessor : listarTurmasDoAluno;

    buscarTurmas()
      .then((resultado) => {
        if (!ativo) return;
        setTurmaNome(
          resultado.ok ? (resultado.classrooms?.[0]?.name ?? "") : "",
        );
      })
      .catch(() => {
        if (ativo) setTurmaNome("");
      });

    return () => {
      ativo = false;
    };
  }, [cloud.status, cloud.type]);

  /**
   * T11 — Resumo da Escola no card do “Hoje”.
   *
   * `null` enquanto não há nada a mostrar (offline, desconectado ou antes da
   * primeira busca): nesse caso o HomeScreen desenha a versão discreta
   * “Escola disponível na nuvem”. Só busca com a nuvem conectada; falha em
   * uma parte vira `[]` apenas naquela parte, sem zerar as outras.
   */
  const [resumoEscola, setResumoEscola] = useState(null);

  useEffect(() => {
    if (cloud.status !== "conectado") {
      setResumoEscola(null);
      return undefined;
    }

    let ativo = true;

    const carregarResumo = async () => {
      let professorId = null;
      if (cloud.type === "professor") {
        professorId = await cloudUserId();
      } else {
        const meu = await meuProfessorId();
        professorId = meu.ok ? meu.professorId : null;
      }
      setAlunoVinculado(cloud.type === "aluno" && professorId !== null);

      const [rp, ra, rm] = await Promise.all([
        professorId ? listarPosts(professorId) : Promise.resolve({ ok: false }),
        listarAtribuicoesAluno(),
        listarMateriaisAlunoDireto(),
      ]);

      if (!ativo) return;

      setResumoEscola(
        montarResumoEscola({
          turmaNome,
          naoLidas: notificationCount,
          atribuicoes: ra.ok ? (ra.assignments ?? []) : [],
          posts: rp.ok ? (rp.posts ?? []) : [],
          materiais: rm.ok ? (rm.materials ?? []) : [],
        }),
      );
    };

    carregarResumo();

    return () => {
      ativo = false;
    };
  }, [cloud.status, cloud.type, turmaNome, notificationCount]);

  // Itens iniciais pré-preenchidos por sugestões vindas do quiz de teoria.
  const [editorInitialItems, setEditorInitialItems] = useState([]);
  const [viewingRoutine, setViewingRoutine] = useState(null);
  const [viewingSession, setViewingSession] = useState(null);
  const [viewingLevada, setViewingLevada] = useState(null);
  const [viewingPiece, setViewingPiece] = useState(null);
  const [viewingCurationId, setViewingCurationId] = useState(null);
  const [viewingPattern, setViewingPattern] = useState(null);
  const [toast, setToast] = useState(null);
  const [pwaUpdate, setPwaUpdate] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [confirmRequest, setConfirmRequest] = useState(null);
  /**
   * A pilha de telas visitadas — o "voltar" único do app.
   *
   * Cada `navigate` empilha a tela atual; `back` desempilha. Assim, onde
   * o aluno estiver, o botão de voltar o leva para a tela que ele estava
   * vendo (o catálogo da qual abriu a partitura, a peça de onde abriu
   * o padrão, a levada que tocou o botão, a rotina que abriu a sessão).
   */
  const [history, setHistory] = useState([]);

  /**
   * Abre uma confirmação e devolve uma promessa.
   *
   * Quem chamou usa `await requestConfirm({...})` e recebe `true` (confirmou)
   * ou `false` (cancelou). Assim o código que já existia continua legível.
   */
  const requestConfirm = (options) =>
    new Promise((resolve) => {
      setConfirmRequest({ ...options, resolve });
    });

  const resolveConfirm = (confirmed) => {
    confirmRequest?.resolve(confirmed);
    setConfirmRequest(null);
  };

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

  /**
   * O aviso desaparece sozinho.
   *
   * Erros ficam mais tempo na tela (8 s) porque exigem leitura e às vezes uma
   * ação; sucesso e informação saem em 4,2 s.
   */
  useEffect(() => {
    if (!toast) return undefined;
    const timeout = setTimeout(
      () => setToast(null),
      toast.type === "error" ? 8000 : 4200,
    );
    return () => clearTimeout(timeout);
  }, [toast]);

  /**
   * O service worker só roda no build de produção. Quando há versão nova,
   * guardamos a função que aplica a atualização e o aviso decide com o aluno.
   */
  useEffect(() => {
    registerPwaUpdates({
      onNeedRefresh: (updateSW) => setPwaUpdate(() => updateSW),
    });
  }, []);

  /**
   * Empilha a tela atual e vai para a próxima.
   *
   * É o caminho de qualquer salto que o fluxo do app faz por dentro
   * (abrir peça, levada, editor, sessão). Diferente de `navigate`, não
   * tem desvios: quem chama já sabe aonde vai.
   */
  const pushTo = (nextScreen) => {
    setHistory((current) => [...current.slice(-23), screen]);
    setScreen(nextScreen);
    window.scrollTo(0, 0);
  };

  const navigate = (nextScreen) => {
    if (nextScreen === "sessao") return;
    // A tela do professor só é acessível para quem está logado como professor.
    if (nextScreen === "professor" && cloud.type !== "professor") return;
    pushTo(nextScreen);
    if (nextScreen !== "editor") {
      setEditingRoutine(null);
      setEditorInitialItems([]);
    }
    if (nextScreen !== "rotina") setViewingRoutine(null);
    if (nextScreen !== "sessao-detalhe") setViewingSession(null);
    if (nextScreen !== "levada") setViewingLevada(null);
    if (nextScreen !== "peca") setViewingPiece(null);
    if (nextScreen !== "partitura") setViewingPattern(null);
    if (nextScreen === "teoria") setTheoryTab("ciclo");
  };

  /**
   * Volta para a tela anterior (ou para a Home, quando não há histórico).
   *
   * Mesmo recorte de estado de `navigate`, com a diferença de que a tela
   * de destino já existe na pilha — não empilha nada.
   */
  const back = () => {
    const previous = history[history.length - 1];
    if (!previous || previous === screen) {
      pushTo("hoje");
      return;
    }

    if (previous !== "editor") setEditingRoutine(null);
    if (previous !== "rotina") setViewingRoutine(null);
    if (previous !== "sessao-detalhe") setViewingSession(null);
    if (previous !== "levada") setViewingLevada(null);
    if (previous !== "peca") setViewingPiece(null);
    if (previous !== "partitura") setViewingPattern(null);
    if (previous === "teoria") setTheoryTab("ciclo");

    setHistory((current) => current.slice(0, -1));
    setScreen(previous);
    window.scrollTo(0, 0);
  };

  /**
   * Guarda o progresso do jogo de teoria.
   *
   * O quiz calcula o próximo estado puro e entrega aqui; o App só persiste.
   */
  const updateQuiz = (nextQuiz) =>
    setState((previous) => ({ ...previous, quiz: nextQuiz }));

  /**
   * Abre a Teoria direto no Quiz, sem passar pela aba Ciclo.
   *
   * Usado pelo cartão do Hoje: quem já está jogando quer continuar a trilha.
   */
  const openQuizGame = () => {
    setTheoryTab("quiz");
    pushTo("teoria");
  };

  const openRoutineDetail = (routine) => {
    setViewingRoutine(routine);
    pushTo("rotina");
  };

  const closeRoutineDetail = () => {
    setViewingRoutine(null);
    back();
  };

  const openSessionDetail = (session) => {
    setViewingSession(session);
    pushTo("sessao-detalhe");
  };

  const closeSessionDetail = () => {
    setViewingSession(null);
    back();
  };

  const openNewRoutine = () => {
    setEditingRoutine(null);
    setEditorInitialItems([]);
    pushTo("editor");
  };

  /**
   * O quiz aponta erros e sugere o que praticar. Montamos o rascunho da
   * rotina com esses itens — o aluno revisa e salva (nunca cria sozinha).
   */
  const handlePracticeSuggested = (suggestions) => {
    setEditorInitialItems(
      suggestions.map((suggestion) =>
        createRoutineItem({
          name: suggestion.name,
          minutes: suggestion.minutes,
          exerciseId: suggestion.exerciseId,
          patternId: suggestion.patternId,
        }),
      ),
    );
    setEditingRoutine(null);
    pushTo("editor");
  };

  const openEditRoutine = (routine) => {
    setEditingRoutine(routine);
    pushTo("editor");
  };

  const cancelEditor = () => {
    setEditingRoutine(null);
    setEditorInitialItems([]);
    back();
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
        pushTo("rotina");
      } else {
        pushTo("praticar");
      }

      setToast({
        type: "success",
        title: "Alterações salvas",
        message: "A rotina foi atualizada.",
      });
    } else {
      const routine = createRoutine(draft);

      setState((previous) => ({
        ...previous,
        routines: [...previous.routines, routine],
      }));
      setViewingRoutine(routine);
      pushTo("rotina");
      setToast({
        type: "success",
        title: "Rotina criada",
        message: `"${routine.title}" já está em Praticar.`,
      });
    }

    setEditingRoutine(null);
    setEditorInitialItems([]);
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
    pushTo("rotina");
    setToast({
      type: "success",
      title: "Rotina duplicada",
      message: `A cópia de "${routine.title}" está aberta para você conferir.`,
    });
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
      title: nextArchived ? "Rotina arquivada" : "Rotina restaurada",
      message: nextArchived
        ? `"${routine.title}" saiu da lista principal. Você pode recuperá-la na seção de arquivadas.`
        : `"${routine.title}" voltou para a lista principal.`,
    });
  };

  /**
   * Ingestor de partes da memória de BPM por exercício (F3-02).
   *
   * Faz merge das chaves recebidas em `settings.bpmByExercise`. Não cria
   * entradas para chaves vazias (a tela já filtra) — isto é só o
   * mesclador de estado com persistência automática pelo efeito de
   * `saveState`.
   */
  const recordExerciseBpms = (entries) => {
    if (!entries || typeof entries !== "object") return;

    setState((previous) => ({
      ...previous,
      settings: {
        ...previous.settings,
        bpmByExercise: normalizeBpmMemory({
          ...(previous.settings.bpmByExercise ?? {}),
          ...entries,
        }),
      },
    }));
  };

  const startRoutine = (routine) => {
    setSessionRoutine(routine);
    setSessionMetronome(getLastSessionMetronome(state.sessions, routine.id));
    setViewingRoutine(null);
    setViewingSession(null);
    pushTo("sessao");
  };

  /**
   * Prática livre: um cronômetro sem rotina. Se o aluno escolher uma peça
   * do repertório na tela, ela entra como item da sessão — a partitura
   * (e o PDF anexado) aparece direto na execução.
   */
  const startFreePractice = (piece = null) => {
    const items = piece
      ? [
          // O item carrega pieceIds para a sessão mostrar a partitura
          // (e a imagem do PDF, quando houver) sem nenhuma navegação.
          { id: createId("item"), name: piece.title, minutes: 5, pieceIds: [piece.id] },
        ]
      : [];

    setSessionRoutine({ id: null, title: "Prática livre", items });
    setSessionMetronome(getLastSessionMetronome(state.sessions, null));
    setViewingRoutine(null);
    setViewingSession(null);
    pushTo("sessao");
  };

  const openLevada = (levada) => {
    setViewingLevada(levada);
    pushTo("levada");
  };

  const closeLevada = () => {
    setViewingLevada(null);
    back();
  };

  /**
   * Abre a sessão de prática já com a levada como exercício.
   *
   * O BPM vem do metrônomo ajustado na tela de detalhe (ou do mínimo sugerido)
   * e fica salvo na sessão, para o histórico saber o andamento usado.
   */
  const startLevadaPractice = (levada, options = {}) => {
    const repetitions = Number(options.repetitions) || 4;
    const bpm = Number(options.bpm) || levada.bpmMin;
    const grooveId = options.grooveId ?? suggestGrooveForLevada(levada);
    const audioTrackId = options.audioTrackId ?? null;

    setSessionRoutine({
      id: null,
      title: `Levada · ${levada.name}`,
      items: [
        createRoutineItem({
          name: levada.name,
          minutes: levada.suggestedMinutes,
          notes: `${levada.description} Toque ${repetitions}x seguidas.`,
          category: "tecnica",
          levadaId: levada.id,
        }),
      ],
    });
    setSessionMetronome({
      bpm,
      signature: options.signature || levada.timeSignature,
      volume: Number(options.volume) || 0.6,
      grooveId: audioTrackId ? null : grooveId,
      drumVolume: Number(options.drumVolume) || 0.7,
      countInBars:
        options.countInBars ?? (audioTrackId ? 0 : grooveId ? 1 : 0),
      audioTrackId,
      audioTrackName: options.audioTrackName ?? "",
      audioTrackMode: options.audioTrackMode ?? "original",
    });
    setViewingLevada(null);
    setViewingRoutine(null);
    setViewingSession(null);
    pushTo("sessao");
  };

  const openPiece = (piece) => {
    setViewingPiece(piece);
    pushTo("peca");
    // Re-puxa as curadorias em segundo plano: o detalhe lê o cache de forma
    // síncrona e só re-renderiza quando a sincronização terminar. Assim o
    // aluno vê a curadoria (ou a sua remoção) sem bloquear a abertura.
    carregarCuradorias();
    carregarFaixasProfessor();
  };

  const closePiece = () => {
    setViewingPiece(null);
    back();
  };

  const openCuration = (piece) => {
    setViewingCurationId(piece.id);
    pushTo("curadoria-peca");
  };

  const closeCuration = () => {
    setViewingCurationId(null);
    back();
  };

  const closePattern = () => {
    setViewingPattern(null);
    back();
  };

  /**
   * Abre a tela de partitura de um padrão do catálogo.
   *
   * O `patternId` vem da lista de partituras, da levada ou do exercício. Se
   * o id não existir no catálogo, **nada abre**: é melhor o aluno ficar
   * onde está do que cair numa partitura quebrada.
   */
  const openPattern = (patternId) => {
    const pattern = getPattern(patternId);
    if (!pattern) return;

    setViewingPattern(pattern);
    pushTo("partitura");
  };

  /**
   * Registra o fim da prática de um padrão.
   *
   * Guarda o progresso do padrão no estado salvo (vezes tocado e quando foi
   * concluído). O tempo praticado (`seconds`) vem junto: quando a tela for
   * aberta a partir de uma sessão, este é o valor a somar ao tempo da
   * sessão — a integração com a sessão ativa fica para a próxima tarefa.
   */
  /**
   * Abre uma partitura a partir de um Pattern montado na hora.
   *
   * É o caminho do anexo .mid de uma peça (e do fluxo "Abrir MIDI"): o
   * arquivo é convertido em Pattern só no momento de tocar, então ao
   * abrir pela segunda vez ele volta novo (título, barras e notas
   * derivadas do arquivo, não de um id fixo).
   */
  const openPatternDraft = (pattern) => {
    setViewingPattern(pattern);
    pushTo("partitura");
  };

  const handlePatternFinish = ({ patternId, seconds }) => {
    if (!patternId) return;

    setState((previous) => {
      const atual = previous.patternProgress?.[patternId] ?? null;
      const proximo = {
        lastStep: atual?.lastStep ?? 0,
        timesPlayed: Number.isFinite(atual?.timesPlayed) ? atual.timesPlayed + 1 : 1,
        completedAt: atual?.completedAt ?? new Date().toISOString(),
      };

      return {
        ...previous,
        patternProgress: { ...previous.patternProgress, [patternId]: proximo },
      };
    });

    setToast({
      type: "success",
      title: "Prática registrada",
      message: `${Math.round(seconds)} s praticados no padrão.`,
    });
  };

  /**
   * Adiciona uma peça do catálogo ao repertório pessoal.
   *
   * Evita duplicata pelo `catalogId`: a mesma peça do catálogo só entra uma vez.
   */
  const addPiece = (catalogPiece) => {
    const alreadyAdded = state.pieces.some(
      (piece) => piece.catalogId === catalogPiece.id,
    );

    if (alreadyAdded) {
      setToast({
        type: "info",
        title: "Peça já adicionada",
        message: `"${catalogPiece.title}" já está no seu repertório.`,
      });
      return;
    }

    const piece = createPieceFromCatalog(catalogPiece);

    setState((previous) => ({
      ...previous,
      pieces: [...previous.pieces, piece],
    }));
    setToast({
      type: "success",
      title: "Peça adicionada",
      message: `"${piece.title}" entrou no seu repertório.`,
    });

    return piece;
  };

  /**
   * Abre a peça do catálogo na mesma tela de detalhe do repertório
   * (estágio, anotações, partitura, anexos). Abrir NÃO adiciona ao
   * repertório; o aluno decide com o botão "Adicionar ao meu repertório".
   * Se a peça já está no repertório, abre o objeto salvo.
   */
  const openCatalogPieceFromCatalog = (catalogPiece) => {
    const existing = state.pieces.find(
      (piece) => piece.catalogId === catalogPiece.id,
    );

    if (existing) {
      openPiece(existing);
      return;
    }

    // Abrir NÃO adiciona ao repertório. O aluno decide com o botão
    // "Adicionar ao meu repertório". Mostra os metadados numa peça temporária.
    const piece = createPieceFromCatalog(catalogPiece);
    setViewingPiece(piece);
    pushTo("peca");
  };

  // Adiciona ao "Meu repertório" (a partir do catálogo ou de uma peça aberta).
  const addCatalogPieceToRepertorio = (catalogId) => {
    const catalogPiece = getCatalogPiece(catalogId);
    if (!catalogPiece) return;
    const saved = addPiece(catalogPiece);
    // se estamos vendo a peça temporária (não salva), passa a usar a salva
    if (saved) {
      setViewingPiece((current) =>
        current && current.catalogId === catalogId && current.id !== saved.id
          ? saved
          : current,
      );
    }
  };

  // Remove do "Meu repertório" (sem sair da página; volta a ser peça só de catálogo).
  const removePieceFromRepertorio = (pieceIdOrCatalogId) => {
    setState((previous) => {
      const target = previous.pieces.find(
        (p) => p.id === pieceIdOrCatalogId || p.catalogId === pieceIdOrCatalogId,
      );
      if (!target) return previous;
      // apaga anexos do aparelho
      for (const attachment of pieceAttachments(target)) {
        deleteAttachment(attachment.id).catch(() => {});
      }
      return { ...previous, pieces: previous.pieces.filter((p) => p.id !== target.id) };
    });
  };

  /**
   * Cria uma peça própria (sem catálogo), para partituras do aluno.
   *
   * O `source` fica "user-file": a obra não é do catálogo nem tem link legal
   * embutido. O arquivo em si é anexado depois, no detalhe da peça.
   */
  const addMidiPiece = async (title, file) => {
    try {
      // Salva o arquivo no aparelho primeiro — a peça só nasce se o anexo existir.
      const salvo = await saveAttachment(file);

      if (!salvo.ok) return { ok: false, error: salvo.error };

      const parsed = parseSmf(new Uint8Array(await file.arrayBuffer()));
      const pattern = midiToPattern(parsed, { title });

      const piece = createPiece({
        title,
        composer: "Arquivo pessoal",
        catalogId: null,
        source: "user-file",
        license: "Arquivo pessoal",
        attachment: salvo.attachment,
      });

      setState((previous) => ({
        ...previous,
        pieces: [...previous.pieces, piece],
      }));

      openPatternDraft(pattern);

      setToast({
        type: "success",
        title: "Peça criada",
        message: `"${piece.title}" entrou no seu repertório.`,
      });

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error ? err.message : "Não consegui abrir o arquivo.",
      };
    }
  };

  /**
   * Anexa arquivos a uma peça do repertório (mesma regra do detalhe da
   * peça: PDF, foto ou MIDI; vários de uma vez; até 10 MB cada).
   * Falhas parciais são toleradas e viram aviso no toast.
   */
  const attachFilesToPiece = async (pieceId, files) => {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;

    const results = await Promise.all(
      list.map((file) => saveAttachment(file)),
    );
    const saved = results
      .filter((result) => result.ok)
      .map((result) => result.attachment);
    const failed = list.length - saved.length;

    if (saved.length === 0) {
      setToast({
        type: "error",
        title: "Não consegui guardar os arquivos",
        message: results[0]?.error ?? "Tente arquivos menores (até 10 MB).",
      });
      return;
    }

    setState((previous) => {
      const piece = previous.pieces.find((item) => item.id === pieceId);
      if (!piece) return previous;

      const attachments = [...pieceAttachments(piece), ...saved];
      const updated = updatePieceModel(piece, {
        attachments,
        attachment: attachments[attachments.length - 1] ?? null,
      });

      return {
        ...previous,
        pieces: previous.pieces.map((item) =>
          item.id === pieceId ? updated : item,
        ),
      };
    });
    setViewingPiece((previous) => {
      if (previous?.id !== pieceId) return previous;

      const attachments = [...pieceAttachments(previous), ...saved];
      return updatePieceModel(previous, {
        attachments,
        attachment: attachments[attachments.length - 1] ?? null,
      });
    });

    setToast({
      type: "success",
      title: "Partitura anexada",
      message:
        failed > 0
          ? `${saved.length} salvo(s); ${failed} não pôde(ceram) ser salvo(s).`
          : saved.length === 1
            ? "O arquivo ficou salvo neste aparelho."
            : `${saved.length} arquivos ficaram salvos neste aparelho.`,
    });
  };

  /**
   * Anexa arquivos direto pelo card do catálogo. Se a peça ainda não está
   * no repertório, ela é criada na hora a partir do catálogo e já nasce
   * com os anexos.
   */
  const attachToCatalogPiece = async (catalogPiece, files) => {
    const existing = state.pieces.find(
      (piece) => piece.catalogId === catalogPiece.id,
    );

    let targetId = existing?.id ?? null;
    if (!targetId) {
      const created = createPieceFromCatalog(catalogPiece);
      setState((previous) => ({
        ...previous,
        pieces: [...previous.pieces, created],
      }));
      targetId = created.id;
    }

    await attachFilesToPiece(targetId, files);
  };

  const updatePieceDetails = (id, changes) => {
    setState((previous) => {
      const current = previous.pieces.find((piece) => piece.id === id);
      if (!current) return previous;

      const updated = updatePieceModel(current, changes);

      return {
        ...previous,
        pieces: previous.pieces.map((piece) =>
          piece.id === id ? updated : piece,
        ),
      };
    });
    setViewingPiece((previous) =>
      previous?.id === id ? updatePieceModel(previous, changes) : previous,
    );

    const touchouAnexo = "attachment" in changes || "attachments" in changes;
    const anexosVazios =
      touchouAnexo &&
      !changes.attachment &&
      (!Array.isArray(changes.attachments) ||
        changes.attachments.length === 0);

    setToast({
      type: "success",
      title: touchouAnexo ? "Arquivo atualizado" : "Peça atualizada",
      message: touchouAnexo
        ? anexosVazios
          ? "O arquivo foi removido deste aparelho."
          : "O arquivo ficou salvo neste aparelho."
        : "O estágio e as anotações foram salvos.",
    });
  };

  const deletePiece = async (piece) => {
    // Os anexos vivem fora do estado principal (IndexedDB). Apagamos
    // junto para não deixar blobs órfãos ocupando espaço no aparelho.
    for (const attachment of pieceAttachments(piece)) {
      await deleteAttachment(attachment.id);
    }

    setState((previous) => ({
      ...previous,
      pieces: previous.pieces.filter((item) => item.id !== piece.id),
    }));
    setViewingPiece(null);
    pushTo("repertorio");
    setToast({
      type: "success",
      title: "Peça excluída",
      message: "As rotinas e sessões antigas continuam no histórico.",
    });
    window.scrollTo(0, 0);
  };

  /**
   * Envia uma faixa de áudio.
   *
   * O Blob vai para o IndexedDB e o estado guarda só os metadados. Se o estado
   * não conseguir ser salvo, o Blob é apagado para não deixar lixo no aparelho.
   */
  const addAudioTrack = async ({
    file,
    name,
    originalBpm,
    timeSignature,
    mode,
    durationSec,
    share = false,
  }) => {
    const metadata = validateAudioMetadata({ name, originalBpm });
    if (!metadata.ok) return metadata;

    const saved = await saveAudioTrack(file);
    if (!saved.ok) return saved;

    const track = createAudioTrack({
      id: saved.track.id,
      name,
      originalBpm,
      timeSignature,
      mode,
      durationSec,
      size: saved.track.size,
      type: saved.track.type,
    });

    const nextState = {
      ...state,
      audioTracks: [...state.audioTracks, track],
    };
    const persisted = saveState(nextState);

    if (!persisted.ok) {
      await deleteAudioTrack(track.id);
      return { ok: false, error: persisted.error };
    }

    setState(nextState);

    if (share) {
      const cloudResult = await enviarFaixaCompartilhada(file, {
        name,
        originalBpm,
        timeSignature,
        mode,
        durationSec,
      });
      if (!cloudResult.ok) {
        setToast({
          type: "error",
          title: "Faixa salva localmente",
          message: `Não foi possível compartilhar: ${cloudResult.error}`,
        });
        return { ok: true, track };
      }
      setState((previous) => ({
        ...previous,
        audioTracks: previous.audioTracks.map((item) =>
          item.id === track.id ? { ...item, shared: true } : item,
        ),
      }));
    }

    setToast({
      type: "success",
      title: "Faixa salva",
      message: `"${track.name}" já pode tocar com o metrônomo.`,
    });

    return { ok: true, track };
  };

  const addSharedAudioTrack = async (payload) => {
    return addAudioTrack({ ...payload, share: true });
  };

  const removeSharedAudioTrack = async (id) => {
    const result = await removerFaixaCompartilhada(id);
    if (!result.ok) {
      setToast({ type: "error", title: "Erro", message: result.error });
      return result;
    }
    // Remove localmente também (mesmo id).
    setState((previous) => ({
      ...previous,
      audioTracks: previous.audioTracks.filter((item) => item.id !== id),
    }));
    await deleteAudioTrack(id);
    setToast({ type: "success", title: "Faixa removida", message: "O compartilhamento foi desfeito." });
    return { ok: true };
  };

  const removeAudioTrack = async (track) => {
    const confirmed = await requestConfirm({
      title: `Remover a faixa "${track.name}"?`,
      description:
        "O áudio será apagado deste aparelho. As sessões antigas mantêm o nome da faixa no histórico.",
      confirmLabel: "Remover faixa",
      cancelLabel: "Cancelar",
      tone: "danger",
    });

    if (!confirmed) return { ok: false, cancelled: true };

    await deleteAudioTrack(track.id);

    setState((previous) => ({
      ...previous,
      audioTracks: previous.audioTracks.filter((item) => item.id !== track.id),
    }));
    setToast({
      type: "success",
      title: "Faixa removida",
      message: "O áudio foi apagado deste aparelho.",
    });

    return { ok: true };
  };

  const resendAudioTrack = async (id, file) => {
    const saved = await saveAudioTrack(file, { id });

    if (!saved.ok) {
      setToast({
        type: "error",
        title: "Não foi possível reenviar",
        message: saved.error,
      });
      return saved;
    }

    setState((previous) => ({
      ...previous,
      audioTracks: previous.audioTracks.map((item) =>
        item.id === id
          ? touchAudioTrack({ ...item, size: saved.track.size, type: saved.track.type })
          : item,
      ),
    }));
    setToast({
      type: "success",
      title: "Áudio reenviado",
      message: "A faixa voltou a ficar disponível neste aparelho.",
    });

    return { ok: true };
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
    pushTo("sessao-detalhe");
    setToast({
      type: "success",
      title: "Sessão salva",
      message: `${session.minutes} min registrados no histórico.`,
    });
    window.scrollTo(0, 0);
  };

  const cancelSession = () => {
    setSessionRoutine(null);
    setSessionMetronome(null);
    pushTo("praticar");
    setToast({
      type: "info",
      title: "Sessão descartada",
      message: "O tempo e a anotação não foram salvos.",
    });
    window.scrollTo(0, 0);
  };

  /**
   * T11 — Nome híbrido: local primeiro, nuvem quando conectada.
   *
   * `settings.userName` é gravado no estado (e no localStorage) antes de
   * qualquer chamada de rede. Com a nuvem conectada e `sincronizar` ligado
   * (o padrão), o nome também vai para o perfil — `deveGravarNuvem` decide.
   * Falha na nuvem não desfaz o nome local: só mostra um toast curto com o
   * erro. Uma chamada com um argumento só (Configurações) continua igual.
   */
  const saveName = (userName, { sincronizar = true } = {}) => {
    nomeGenerationRef.current += 1;
    setState((previous) => ({
      ...previous,
      settings: { ...previous.settings, userName },
    }));
    setToast({
      type: "success",
      title: "Nome atualizado",
      message: "A saudação da tela Hoje já usa o novo nome.",
    });

    if (deveGravarNuvem({ conectado: cloud.status === "conectado", sincronizar })) {
      definirNomeNuvem(userName).then((result) => {
        if (!result.ok) {
          setToast({
            type: "error",
            title: "Nome salvo só neste aparelho",
            message: result.error,
          });
        }
      });
    }
  };

  /**
   * T11 — Hidratação do nome quando a nuvem conecta.
   *
   * Uma vez por mudança de `cloud.status` (dependência fechada, sem loop):
   * - erro ao buscar o perfil → sai sem tocar no nome local;
   * - nuvem vazia → semeia o perfil com o nome local (primeira conexão);
   * - nome na nuvem → ele prevalece, aplicado via `saveName(...,
   *   { sincronizar: false })` para não regravar a nuvem em seguida;
   * - renomagem durante a busca → resultado descartado pela geração.
   */
  useEffect(() => {
    if (cloud.status !== "conectado") return undefined;
    let ativo = true;
    const geracao = nomeGenerationRef.current;

    buscarNomePerfil().then(async (resultado) => {
      if (!ativo || !resultado.ok || geracao !== nomeGenerationRef.current) return;

      const local = nomeLocalRef.current;
      const nuvem = resultado.nome;

      if (deveSemearPerfil({ local, nuvem, conectado: true })) {
        await definirNomeNuvem(local);
      }
      if (!ativo || geracao !== nomeGenerationRef.current) return;

      const nomeFinal = nomeEfetivo({ local, nuvem, conectado: true });
      if (nomeFinal !== local) {
        saveName(nomeFinal, { sincronizar: false });
      }
    });

    return () => {
      ativo = false;
    };
  }, [cloud.status]);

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
            title: "Backup exportado",
            message: `Arquivo salvo como ${result.fileName}.`,
          }
        : {
            type: "error",
            title: "Não foi possível exportar",
            message: `${result.error} Tente novamente ou verifique se o navegador permite downloads.`,
          },
    );
  };

  /**
   * Importa um backup depois de validar e pedir confirmação.
   *
   * A confirmação existe porque a importação substitui tudo. Devolvemos o
   * resultado para a tela mostrar o erro no lugar certo (dentro do cartão).
   */
  const importBackup = async (text) => {
    const result = parseBackupFile(text);
    if (!result.ok) return result;

    const routineLabel =
      result.routines === 1 ? "1 rotina" : `${result.routines} rotinas`;
    const sessionLabel =
      result.sessions === 1 ? "1 sessão" : `${result.sessions} sessões`;
    const pieceLabel =
      result.pieces === 1 ? "1 peça" : `${result.pieces} peças`;
    const audioLabel =
      result.audioTracks === 1
        ? "1 faixa de áudio"
        : `${result.audioTracks} faixas de áudio`;

    let exportedLabel = "";
    if (result.exportedAt) {
      const exportedDate = new Date(result.exportedAt);
      if (!Number.isNaN(exportedDate.getTime())) {
        exportedLabel = `Criado em ${new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(exportedDate)}.`;
      }
    }

    const confirmed = await requestConfirm({
      title: "Importar este backup?",
      description:
        "Os dados atuais deste aparelho serão substituídos. Essa ação não pode ser desfeita.",
      details: (
        <div className="space-y-1">
          {exportedLabel && <p>{exportedLabel}</p>}
          <p>
            O arquivo contém <strong className="text-slate-200">{routineLabel}</strong>,{" "}
            <strong className="text-slate-200">{sessionLabel}</strong>,{" "}
            <strong className="text-slate-200">{pieceLabel}</strong> e{" "}
            <strong className="text-slate-200">{audioLabel}</strong>.
          </p>
        </div>
      ),
      confirmLabel: "Importar e substituir",
      cancelLabel: "Cancelar",
      tone: "danger",
    });
    if (!confirmed) return { ok: true, cancelled: true };

    // Os anexos e as faixas antigas pertencem ao estado que vai ser
    // substituído. O backup não carrega os arquivos, então limpamos o cofre
    // local antes de trocar.
    await clearAttachments();
    clearCurationCache();
    setCuradorias(null);
    clearBackingTracksCache();
    setProfessorAudioTracks([]);
    await clearAudioTracks();

    setState(result.state);
    setSessionRoutine(null);
    setEditingRoutine(null);
    setViewingRoutine(null);
    setViewingSession(null);
    pushTo("hoje");
    setToast({
      type: "success",
      title: "Backup importado",
      message: `${routineLabel}, ${sessionLabel}, ${pieceLabel} e ${audioLabel} foram restauradas neste aparelho.`,
    });
    window.scrollTo(0, 0);

    await carregarCuradorias();
    await carregarFaixasProfessor();
    return result;
  };

  /**
   * F7A — Entra na nuvem: entra, puxa o backup remoto e mergea com o local
   * (mais novo ganha por entidade). O resultado mergeado se torna o estado.
   */
  const nuvemEntrar = useCallback(async (email, password) => {
    clearCurationCache();
    setCuradorias(null);
    clearBackingTracksCache();
    setProfessorAudioTracks([]);
    setCloud((prev) => ({ ...prev, busy: true, error: "" }));

    const login = await cloudLogin(email, password);
    if (!login.ok) {
      setCloud((prev) => ({ ...prev, busy: false, error: login.error }));
      return { ok: false, error: login.error };
    }

    const userId = login.userId ?? (await cloudUserId());
    const existingType = await cloudUserType();

    // Só cria o perfil se ele não existir — preserva o tipo (aluno/professor)
    // definido no cadastro. Quem criou a conta via dashboard do Supabase
    // precisa de um perfil; default "aluno".
    if (!existingType && userId) {
      await ensureCloudProfile(userId, "aluno", login.session);
    }

    const merge = await cloudPullAndMerge(state);
    if (merge.ok && merge.data && merge.data.updatedAt) {
      setState(merge.data);
      // Evita push automático imediato após o pull/merge.
      suppressAutoSyncUntilRef.current = Date.now() + 8000;
      lastPushedUpdatedAtRef.current = merge.data.updatedAt;
    }

    const type = existingType ?? "aluno";

    const ok = merge.ok;
    setCloud((prev) => ({
      ...prev,
      busy: false,
      status: "conectado",
      email: login.email,
      type,
      error: ok ? "" : merge.error,
    }));
    return { ok, error: ok ? "" : (merge.error ?? "") };
  }, [state]);

  /**
   * F7A — Cria a conta (aluno por padrão; professor via o tipo selecionado).
   */
  const nuvemCriarConta = useCallback(async (email, password, type = "aluno") => {
    setCloud((prev) => ({ ...prev, busy: true, error: "" }));

    const signup = await cloudSignup(email, password, type);
    if (!signup.ok) {
      // Sem sessão (e-mail ainda não confirmado), a conta existe na nuvem
      // mas não pode sincronizar nem ser apagada pelo app: não marcamos
      // "conectado" para não prometer uma sessão que não existe.
      setCloud((prev) => ({
        ...prev,
        busy: false,
        error: signup.error,
        ...(signup.needsConfirmation
          ? { status: "sem_conta", email: "", type: null }
          : {}),
      }));
      return {
        ok: false,
        needsConfirmation: Boolean(signup.needsConfirmation),
        error: signup.error,
      };
    }

    const userId = signup.userId ?? (await cloudUserId());
    const existingType = await cloudUserType();

    // Só cria o perfil se ele não existir — preserva o tipo (aluno/professor)
    // definido no cadastro. Quem criou a conta via dashboard do Supabase
    // precisa de um perfil; default "aluno".
    if (!existingType && userId) {
      await ensureCloudProfile(userId, type, signup.session);
    }

    const merge = await cloudPullAndMerge(state);
    if (merge.ok && merge.data && merge.data.updatedAt) {
      setState(merge.data);
      suppressAutoSyncUntilRef.current = Date.now() + 8000;
      lastPushedUpdatedAtRef.current = merge.data.updatedAt;
    }

    const ok = merge.ok;
    setCloud((prev) => ({
      ...prev,
      busy: false,
      status: "conectado",
      email: signup.email,
      type,
      error: ok ? "" : merge.error,
    }));
    return { ok, error: ok ? "" : (merge.error ?? "") };
  }, [state]);

  /**
   * Primeiro uso pela nuvem: só fecha o onboarding quando entrar/criar
   * terminou com sucesso. Não cria rotina de exemplo nem troca o nome —
   * o merge e a hidratação do perfil já existentes cuidam disso.
   */
  const finalizarOnboardingNuvem = () => {
    setState(estadoPosOnboardingNuvem);
    pushTo("hoje");
    setToast({
      type: "success",
      title: "Conectado",
      message: "Seus dados e sua escola estão disponíveis.",
    });
  };

  const entrarNuvemNoOnboarding = async (email, senha) => {
    const resultado = await nuvemEntrar(email, senha);
    if (deveConcluirOnboardingNuvem(resultado)) finalizarOnboardingNuvem();
    return resultado;
  };

  const criarContaNuvemNoOnboarding = async (email, senha, tipo = "aluno") => {
    const resultado = await nuvemCriarConta(email, senha, tipo);
    if (deveConcluirOnboardingNuvem(resultado)) finalizarOnboardingNuvem();
    return resultado;
  };

  /** F7A — Sair da nuvem: os dados locais continuam no aparelho. */
  const nuvemSair = useCallback(async () => {
    await cloudLogout();
    clearCurationCache();
    setCuradorias(null);
    clearBackingTracksCache();
    setProfessorAudioTracks([]);
    setCloud({ status: "sem_conta", email: "", type: null, busy: false, error: "" });
    return { ok: true };
  }, []);

  /**
   * Desvincula o aluno do professor (sair da turma). A confirmação é feita
   * através do diálogo global de confirmação do App.
   */
  const handleDesvincularTurma = useCallback(async () => {
    const confirmado = await requestConfirm({
      title: "Sair da turma?",
      description:
        "Você será desvinculado do seu professor e não verá mais os materiais, tarefas e avisos da turma. Essa ação não pode ser desfeita.",
      confirmLabel: "Sair da turma",
      cancelLabel: "Cancelar",
      tone: "danger",
    });
    if (!confirmado) return;
    const resultado = await desvincularProfessor();
    if (resultado.ok) {
      setAlunoVinculado(false);
      back();
    }
  }, [desvincularProfessor, back]);

  /**
   * Atualiza o nome da turma (escola) do professor e reflete imediatamente
   * no estado local para que a tela Escola mostre o novo nome sem recarregar.
   */
  const handleAtualizarNomeDaTurma = useCallback(async (nome) => {
    if (!nome?.trim()) return { ok: false, error: "Nome não informado." };
    const resultado = await atualizarNomeDaTurma(nome.trim());
    if (resultado.ok) {
      setTurmaNome(nome.trim());
      return { ok: true };
    }
    return { ok: false, error: resultado.error };
  }, [atualizarNomeDaTurma, setTurmaNome]);

  /**
   * F7C/LGPD — Apaga a conta na nuvem e os dados locais deste aparelho.
   * A confirmação acontece aqui para valer tanto em Configurações quanto em
   * Privacidade; a tela só recebe o resultado.
   */
  const nuvemApagarConta = useCallback(async () => {
    if (cloud.status !== "conectado") {
      return { ok: false, error: "Entre na nuvem para apagar a conta." };
    }
    const confirmado = await requestConfirm({
      title: "Apagar sua conta na nuvem?",
      description:
        "Perfil, backup, vínculos, publicações e notificações serão removidos. Os dados deste aparelho também serão apagados. Essa ação não pode ser desfeita.",
      confirmLabel: "Apagar minha conta",
      cancelLabel: "Cancelar",
      tone: "danger",
    });
    if (!confirmado) return { ok: false, cancelled: true };

    const resultado = await apagarMinhaConta();
    if (!resultado.ok) return resultado;

    await clearAttachments();
    clearCurationCache();
    setCuradorias(null);
    clearBackingTracksCache();
    setProfessorAudioTracks([]);
    await clearAudioTracks();
    clearState();
    setState(createEmptyState());
    setSessionRoutine(null);
    setSessionMetronome(null);
    setEditingRoutine(null);
    setViewingRoutine(null);
    setViewingSession(null);
    setViewingPiece(null);
    setAssignedRoutines([]);
    setNotificationCount(0);
    setCloud({ status: "sem_conta", email: "", type: null, busy: false, error: "" });
    pushTo("hoje");
    setToast({
      type: "info",
      title: "Conta apagada",
      message: "Seus dados na nuvem e neste aparelho foram removidos.",
    });
    return { ok: true };
  }, [cloud.status, pushTo]);

  /**
   * F7A — Sincronizar agora: envia o estado atual para a nuvem.
   */
  const nuvemSincronizar = useCallback(async () => {
    if (!cloud.email) {
      setCloud((prev) => ({ ...prev, error: "Entre na nuvem primeiro." }));
      return { ok: false, error: "Entre na nuvem primeiro." };
    }

    setCloud((prev) => ({ ...prev, busy: true, error: "" }));
    const result = await cloudPush(state);
    if (result.ok) {
      lastPushedUpdatedAtRef.current = state.updatedAt;
    }
    setCloud((prev) => ({ ...prev, busy: false }));

    setToast(
      result.ok
        ? {
            type: "success",
            title: "Sincronizado",
            message: "Dados enviados para a nuvem.",
          }
        : {
            type: "error",
            title: "Falha ao sincronizar",
            message: result.error,
          },
    );
    return result;
  }, [state, cloud.email]);

  // ── Auto-sync (F7A+): envia o estado para a nuvem automaticamente
  //    quando ele muda, com debounce de 5s, se estiver conectado.
  const autoSyncTimerRef = useRef(null);
  const lastPushedUpdatedAtRef = useRef(null);
  const suppressAutoSyncUntilRef = useRef(0);

  useEffect(() => {
    if (cloud.status !== "conectado" || !cloud.email) return;
    if (Date.now() < suppressAutoSyncUntilRef.current) return;
    if (!state?.updatedAt) return;
    if (state.updatedAt === lastPushedUpdatedAtRef.current) return;

    if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current);
    autoSyncTimerRef.current = setTimeout(async () => {
      const result = await cloudPush(state);
      if (result.ok) {
        lastPushedUpdatedAtRef.current = state.updatedAt;
      }
    }, 5000);

    return () => {
      if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current);
    };
  }, [state, cloud.status, cloud.email]);

  // ── F7C — contador de notificações não lidas (in-app).
  //    Consulta a nuvem ao entrar e a cada 30 s; falha silenciosa (offline).
  useEffect(() => {
    if (cloud.status !== "conectado") {
      setNotificationCount(0);
      return undefined;
    }
    const atualizar = async () => {
      const resultado = await contarNotificacoesNaoLidas();
      if (resultado.ok) setNotificationCount(resultado.count ?? 0);
    };
    atualizar();
    const timer = setInterval(atualizar, 30000);
    return () => clearInterval(timer);
  }, [cloud.status]);

  /** F7A — Altera o tipo de conta (aluno/professor) no Supabase. */
  const nuvemTipo = useCallback(async (type) => {
    const userId = await cloudUserId();
    if (!userId) {
      setCloud((prev) => ({ ...prev, error: "Sem sessão ativa." }));
      return { ok: false, error: "Sem sessão ativa." };
    }
    const { data: sessionData } = await supabaseClient().auth.getSession();
    const result = await ensureCloudProfile(userId, type, sessionData?.session);
    if (result.ok) {
      setCloud((prev) => ({ ...prev, type, error: "" }));
    } else {
      setCloud((prev) => ({ ...prev, error: result.error }));
    }
    return result;
  }, []);

  const carregarAtribuicoesAluno = useCallback(async () => {
    if (cloud.status !== "conectado") {
      setAssignedRoutines([]);
      return;
    }
    const result = await listarAtribuicoesAluno();
    if (result.ok) {
      setAssignedRoutines(
        (result.assignments ?? []).map((a) => ({
          id: a.id,
          title: a.title,
          items: a.routine_snapshot?.items ?? [],
          assigned: true,
          completed: !!a.completed_at,
          accepted: !!a.accepted_routine_id,
          acceptedRoutineId: a.accepted_routine_id ?? null,
          assignmentId: a.id,
          snapshot: a.routine_snapshot,
        })),
      );
    }
  }, [cloud.status]);

  useEffect(() => {
    carregarAtribuicoesAluno();
  }, [carregarAtribuicoesAluno]);

  const handleMarkAssignedComplete = useCallback(async (assignmentId) => {
    const result = await marcarAtribuicaoConcluida(assignmentId);
    if (result.ok) {
      setAssignedRoutines((prev) =>
        prev.map((r) => (r.assignmentId === assignmentId ? { ...r, completed: true } : r)),
      );
    }
  }, []);

  const handleAcceptAssignedRoutine = useCallback(async (assigned) => {
    // Cria uma cópia pessoal da rotina atribuída.
    const newRoutine = createRoutine({
      ...(assigned.snapshot ?? {}),
      id: undefined,
      title: assigned.title ?? assigned.snapshot?.title ?? "Rotina do professor",
    });
    // Persiste o id da cópia no assignment.
    try {
      const userId = await cloudUserId();
      await supabaseClient()
        .from("assignments")
        .update({ accepted_routine_id: newRoutine.id })
        .eq("id", assigned.assignmentId)
        .eq("student_id", userId);
    } catch {
      // segue
    }
    setState((previous) => ({
      ...previous,
      routines: [...previous.routines, newRoutine],
    }));
    setAssignedRoutines((prev) =>
      prev.map((r) =>
        r.assignmentId === assigned.assignmentId
          ? { ...r, accepted: true, acceptedRoutineId: newRoutine.id }
          : r,
      ),
    );
    setViewingRoutine(newRoutine);
    pushTo("rotina");
  }, []);

  const deleteRoutine = async (routine) => {
    const confirmed = await requestConfirm({
      title: `Excluir a rotina "${routine.title}"?`,
      description:
        "A rotina será removida deste aparelho. As sessões já salvas continuam no histórico.",
      confirmLabel: "Excluir rotina",
      cancelLabel: "Cancelar",
      tone: "danger",
    });
    if (!confirmed) return;

    setState((previous) => ({
      ...previous,
      routines: previous.routines.filter((item) => item.id !== routine.id),
    }));

    if (viewingRoutine?.id === routine.id) {
      setViewingRoutine(null);
      pushTo("praticar");
    }

    setToast({
      type: "success",
      title: "Rotina excluída",
      message: "As sessões dela continuam no histórico.",
    });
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
    setToast({
      type: "success",
      title: "Rotina de exemplo criada",
      message: "Ela já está em Praticar, pronta para o primeiro treino.",
    });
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

    pushTo("hoje");
    setToast({
      type: "success",
      title: "Tudo pronto",
      message: userName
        ? `Bem-vindo, ${userName}. Seu primeiro treino está aqui.`
        : "Seu primeiro treino está aqui.",
    });
  };

  const resetData = async () => {
    const confirmed = await requestConfirm({
      title: "Apagar todos os dados?",
      description:
        "Rotinas, sessões, repertório, arquivos anexados, faixas de áudio e seu nome serão removidos deste aparelho. Essa ação não pode ser desfeita.",
      confirmLabel: "Apagar tudo",
      cancelLabel: "Cancelar",
      tone: "danger",
    });
    if (!confirmed) return;

    // Os anexos vivem no IndexedDB, fora do estado principal. Limpamos o cofre
    // inteiro para que "Apagar tudo" não deixe arquivos do usuário no aparelho,
    // inclusive blobs órfãos de trocas ou importações anteriores.
    await clearAttachments();
    clearCurationCache();
    setCuradorias(null);
    clearBackingTracksCache();
    setProfessorAudioTracks([]);
    await clearAudioTracks();

    clearState();
    setState(createEmptyState());
    setSessionRoutine(null);
    setSessionMetronome(null);
    setEditingRoutine(null);
    setViewingRoutine(null);
    setViewingSession(null);
    setViewingPiece(null);
    pushTo("hoje");
    setToast({
      type: "info",
      title: "Dados apagados",
      message: "Rotinas, sessões, repertório, arquivos e faixas foram removidos deste aparelho.",
    });
  };

  const activeTab = abaAtiva(screen);

  if (!state.settings.onboardingDone) {
    return (
      <>
        <OnboardingScreen
          initialName={state.settings.userName}
          cloud={cloud}
          onStart={completeOnboarding}
          onNuvemEntrar={entrarNuvemNoOnboarding}
          onNuvemCriarConta={criarContaNuvemNoOnboarding}
          onLimparErroNuvem={() => setCloud((prev) => ({ ...prev, error: "" }))}
        />
        {/* Mantém o aviso visível depois de "Apagar tudo", que volta ao onboarding. */}
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        <UpdatePrompt
          open={Boolean(pwaUpdate)}
          onUpdate={() => pwaUpdate?.(true)}
          onLater={() => setPwaUpdate(null)}
        />
      </>
    );
  }

  if (screen === "sessao" && sessionRoutine) {
    return (
      <>
        <SessionScreen
          routine={sessionRoutine}
          pieces={state.pieces}
          initialMetronome={sessionMetronome}
          audioTracks={state.audioTracks}
          exerciseBpmMemory={state.settings.bpmByExercise ?? {}}
          onExerciseBpmRecord={recordExerciseBpms}
          requestConfirm={requestConfirm}
          onFinish={finishSession}
          onCancel={cancelSession}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        <UpdatePrompt
          open={Boolean(pwaUpdate)}
          onUpdate={() => pwaUpdate?.(true)}
          onLater={() => setPwaUpdate(null)}
        />
        <ConfirmDialog
          open={Boolean(confirmRequest)}
          title={confirmRequest?.title}
          description={confirmRequest?.description}
          details={confirmRequest?.details}
          confirmLabel={confirmRequest?.confirmLabel}
          cancelLabel={confirmRequest?.cancelLabel}
          tone={confirmRequest?.tone}
          onConfirm={() => resolveConfirm(true)}
          onCancel={() => resolveConfirm(false)}
        />
      </>
    );
  }

  const renderScreen = () => {
    switch (screen) {
      case "hoje":
        return (
          <HomeScreen
            state={state}
            resumoEscola={resumoEscola}
            cloudConectado={cloud.status === "conectado"}
            onStartRoutine={startRoutine}
            onNavigate={navigate}
            onOpenSession={openSessionDetail}
            onOpenQuiz={openQuizGame}
            onOpenPiece={openPiece}
          />
        );

      case "praticar":
        return (
          <PracticeScreen
            routines={state.routines}
            assignedRoutines={assignedRoutines}
            onMarkAssignedComplete={handleMarkAssignedComplete}
            onAcceptAssignedRoutine={handleAcceptAssignedRoutine}
            pieces={state.pieces}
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
            pieces={state.pieces}
            onOpenPiece={openPiece}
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
            initialItems={editorInitialItems}
            pieces={state.pieces}
            requestConfirm={requestConfirm}
            onSave={saveRoutine}
            onCancel={cancelEditor}
          />
        );

      case "progresso":
        return (
          <ProgressScreen
            sessions={state.sessions}
            pieces={state.pieces}
            onNavigate={navigate}
            onOpenSession={openSessionDetail}
          />
        );

      case "sessao-detalhe":
        return viewingSession ? (
          <SessionDetailScreen
            key={viewingSession.id}
            session={viewingSession}
            pieces={state.pieces}
            onBack={closeSessionDetail}
          />
        ) : null;

      case "biblioteca":
        return (
          <LibraryScreen onNavigate={navigate} onAddMidiPiece={addMidiPiece} />
        );

      case "teoria":
        return (
          <TheoryScreen
            quiz={state.quiz}
            onQuizChange={updateQuiz}
            onPracticeSuggested={handlePracticeSuggested}
            initialTab={theoryTab}
            onBack={back}
          />
        );

      case "backing":
        return (
          <BackingTracksScreen
            audioTracks={state.audioTracks}
            professorTracks={professorAudioTracks}
            isProfessor={cloud.type === "professor"}
            onAddTrack={addAudioTrack}
            onRemoveTrack={removeAudioTrack}
            onResendTrack={resendAudioTrack}
            onBack={back}
          />
        );

      case "catalogo":
        return (
          <PieceCatalogScreen
            pieces={state.pieces}
            onAddPiece={addPiece}
            onRemovePiece={(item) => removePieceFromRepertorio(item.id)}
            onAttachToPiece={attachFilesToPiece}
            onAttachToCatalogPiece={attachToCatalogPiece}
            onOpenPiece={openPiece}
            onOpenCatalogPiece={openCatalogPieceFromCatalog}
            onBack={back}
            onOpenPattern={openPattern}
            onOpenPatternDraft={openPatternDraft}
          />
        );

      case "exercicios":
        return (
          <ExerciseScreen
            levadas={LEVADA_CATALOG}
            patterns={PATTERN_CATALOG.filter(
              (pattern) =>
                !CATALOG_PIECE_PATTERN_IDS.has(pattern.id) &&
                !pattern.tags.includes("levadas"),
            )}
            onOpenLevada={openLevada}
            onOpenPattern={openPattern}
            onBack={back}
          />
        );

      case "peca":
        return viewingPiece ? (
          <PieceDetailScreen
            key={viewingPiece.id}
            piece={viewingPiece}
            sessions={state.sessions}
            requestConfirm={requestConfirm}
            onBack={closePiece}
            onUpdate={updatePieceDetails}
            onDelete={deletePiece}
            onOpenPattern={openPattern}
            onOpenPatternDraft={openPatternDraft}
            isInRepertorio={state.pieces.some(
              (p) =>
                p.id === viewingPiece.id ||
                (viewingPiece.catalogId != null && p.catalogId === viewingPiece.catalogId),
            )}
            onAddToRepertorio={() =>
              viewingPiece.catalogId != null
                ? addCatalogPieceToRepertorio(viewingPiece.catalogId)
                : null
            }
            onRemoveFromRepertorio={() => removePieceFromRepertorio(viewingPiece.id)}
            curation={
              viewingPiece?.catalogId
                ? curadorias?.byCatalogId?.[viewingPiece.catalogId] ?? null
                : null
            }
          />
        ) : null;

      case "curadoria-peca":
        return viewingCurationId ? (
          <CuradoriaEditorScreen
            catalogId={viewingCurationId}
            requestConfirm={requestConfirm}
            onBack={closeCuration}
          />
        ) : null;

      case "partitura":
        return viewingPattern ? (
          <PartituraScreen
            key={viewingPattern.id}
            pattern={viewingPattern}
            onBack={closePattern}
            onFinish={handlePatternFinish}
          />
        ) : null;

      case "levada":
        return viewingLevada ? (
          <LevadaPracticeScreen
            key={viewingLevada.id}
            levada={viewingLevada}
            audioTracks={state.audioTracks}
            onBack={closeLevada}
            onStartPractice={startLevadaPractice}
            onOpenPattern={openPattern}
            onOpenPatternDraft={openPatternDraft}
          />
        ) : null;

      case "mais":
        return (
          <MoreScreen onNavigate={navigate} userName={state.settings.userName} />
        );

      case "escola":
        return (
          <EscolaScreen
            onNavigate={navigate}
            notificationCount={notificationCount}
            turmaNome={turmaNome}
            conectado={cloud.status === "conectado"}
            tipo={cloud.type}
            alunoVinculado={alunoVinculado}
            onDesvincularTurma={handleDesvincularTurma}
          />
        );

      case "chat":
        return <ChatScreen cloud={cloud} onBack={back} />;

      case "aulas":
        return <AulasScreen cloud={cloud} onBack={back} />;

      case "comunidade":
        return (
          <ComunidadeScreen
            key={state.settings.userName}
            cloud={cloud}
            requestConfirm={requestConfirm}
            onBack={back}
          />
        );

      case "config":
        return (
          <SettingsScreen
            key={state.settings.userName}
            settings={state.settings}
            attachmentCount={
              state.pieces.filter((piece) => pieceAttachments(piece).length > 0).length
            }
            audioTrackCount={state.audioTracks.length}
            onSaveName={saveName}
            onResetData={resetData}
            onNavigate={navigate}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
            cloud={cloud}
            onNuvemEntrar={nuvemEntrar}
            onNuvemCriarConta={nuvemCriarConta}
            onNuvemSair={nuvemSair}
            onNuvemSincronizar={nuvemSincronizar}
            onNuvemTipo={nuvemTipo}
            onApagarConta={nuvemApagarConta}
          />
        );

      case "professor":
        return (
          <ProfessorScreen
            key={state.settings.userName}
            cloud={cloud}
            state={state}
            nomeEscola={turmaNome}
            setNomeEscola={handleAtualizarNomeDaTurma}
            onBack={back}
            onOpenCuration={openCuration}
            onAddSharedTrack={addSharedAudioTrack}
            onRemoveSharedTrack={removeSharedAudioTrack}
          />
        );

      case "entrar-turma":
        return (
          <EntrarTurmaScreen
            key={state.settings.userName}
            cloud={cloud}
            userName={state.settings.userName}
            onBack={back}
          />
        );

      case "sobre":
        return <AboutScreen onNavigate={navigate} />;

      case "privacidade":
        return (
          <PrivacidadeScreen
            onNavigate={navigate}
            onExcluirConta={nuvemApagarConta}
          />
        );

      default: {
        const soon = SOON_SCREENS[screen];
        if (soon) {
          return (
            <SoonScreen screen={screen} onBack={back} />
          );
        }

        return (
          <HomeScreen
            state={state}
            resumoEscola={resumoEscola}
            cloudConectado={cloud.status === "conectado"}
            onStartRoutine={startRoutine}
            onNavigate={navigate}
            onOpenSession={openSessionDetail}
            onOpenQuiz={openQuizGame}
            onOpenPiece={openPiece}
          />
        );
      }
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onNavigate={navigate}
        userName={state.settings.userName}
        notificationCount={notificationCount}
      />

      <div className="md:pl-64">
        <MobileHeader
          onSettings={() => navigate("config")}
          onNavigate={navigate}
          userName={state.settings.userName}
        />

        <main className={mainClassName(screen)}>
          {saveError && <SaveErrorBanner message={saveError} />}
          {renderScreen()}
        </main>
      </div>

      <MobileNav
        activeTab={activeTab}
        onNavigate={navigate}
        notificationCount={notificationCount}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <UpdatePrompt
        open={Boolean(pwaUpdate)}
        onUpdate={() => pwaUpdate?.(true)}
        onLater={() => setPwaUpdate(null)}
      />
      <ConfirmDialog
        open={Boolean(confirmRequest)}
        title={confirmRequest?.title}
        description={confirmRequest?.description}
        details={confirmRequest?.details}
        confirmLabel={confirmRequest?.confirmLabel}
        cancelLabel={confirmRequest?.cancelLabel}
        tone={confirmRequest?.tone}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />
    </div>
  );
}

/**
 * Barra lateral do desktop.
 * No celular ela fica escondida; a navegação vira a barra inferior.
 */
function Sidebar({ activeTab, onNavigate, userName, notificationCount = 0 }) {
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
            badge={item.id === "escola" ? notificationCount : 0}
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
          Backup manual e nuvem opcional em Configurações.
        </p>
      </div>
    </aside>
  );
}

function SidebarNavButton({ item, active, badge = 0, onClick }) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={badge > 0 ? `${item.label}, ${badge} notificações não lidas` : item.label}
      className={classNames(
        "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-sm font-medium transition",
        active
          ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
          : "border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200",
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="min-w-0 flex-1 text-left">{item.label}</span>
      {badge > 0 ? (
        <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

/**
 * Cabeçalho compacto do celular.
 *
 * O avatar à direita abre o menu do perfil ("mais"); a engrenagem segue
 * direto para Configurações.
 */
function MobileHeader({ onSettings, onNavigate, userName }) {
  const initial = (userName || "P").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 pb-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate("config")}
            aria-label="Abrir configurações do perfil"
            className="grid h-11 min-h-11 w-11 place-items-center rounded-xl border border-slate-800 bg-amber-500/15 text-sm font-bold text-amber-300 transition hover:bg-slate-900"
          >
            {initial}
          </button>

          <button
            type="button"
            onClick={onSettings}
            aria-label="Configurações"
            className="grid h-11 min-h-11 w-11 place-items-center rounded-xl border border-slate-800 text-slate-400 transition hover:bg-slate-900 hover:text-slate-200"
          >
            <SettingsIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * Barra de navegação inferior do celular.
 */
function MobileNav({ activeTab, onNavigate, notificationCount = 0 }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 backdrop-blur md:hidden"
      style={{
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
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
              aria-label={
                item.id === "escola" && notificationCount > 0
                  ? `Escola, ${notificationCount} notificações não lidas`
                  : item.label
              }
              className={classNames(
                "relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition",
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
              {item.id === "escola" && notificationCount > 0 ? (
                <span className="absolute right-2 top-0 rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white">
                  {notificationCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}


