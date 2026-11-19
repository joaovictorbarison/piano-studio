import test from "node:test";
import assert from "node:assert/strict";

import {
  createPieceFromCatalog,
  getCatalogPiece,
} from "./data/pieceCatalog.js";

import {
  APP_VERSION,
  calculateRoutineMinutes,
  pieceAttachments,
  createAudioTrack,
  createEmptyState,
  createPiece,
  createPracticeSession,
  createRoutine,
  createRoutineItem,
  createSettings,
  duplicateRoutine,
  getLastSessionMetronome,
  getSessionItems,
  isValidState,
  normalizeAudioTrack,
  normalizeState,
  toDateKey,
  touchAudioTrack,
  updatePiece,
  updateRoutine,
  validateRoutineDraft,
} from "./domain.js";

test("createEmptyState começa na versão atual e sem dados", () => {
  const state = createEmptyState();

  assert.equal(state.version, APP_VERSION);
  assert.deepEqual(state.routines, []);
  assert.deepEqual(state.sessions, []);
  assert.equal(state.settings.theme, "dark");
});

test("createRoutineItem completa valores e garante duração mínima", () => {
  const item = createRoutineItem({ name: "  Escala  ", minutes: 0 });

  assert.equal(item.name, "Escala");
  assert.equal(item.minutes, 5);
  assert.ok(item.id.startsWith("item_"));
});

test("createRoutine preserva itens e calcula o total", () => {
  const routine = createRoutine({
    title: "Aquecimento",
    items: [
      { name: "Escala", minutes: 5 },
      { name: "Hanon", minutes: 10 },
    ],
  });

  assert.equal(routine.title, "Aquecimento");
  assert.equal(routine.items.length, 2);
  assert.equal(calculateRoutineMinutes(routine), 15);
});

test("createPracticeSession garante pelo menos 1 minuto", () => {
  const session = createPracticeSession({
    routineTitle: "Rotina teste",
    minutes: 0,
  });

  assert.equal(session.minutes, 1);
  assert.equal(session.routineTitle, "Rotina teste");
  assert.equal(session.routineId, null);
});

test("createPracticeSession guarda o tempo por exercício", () => {
  const session = createPracticeSession({
    routineTitle: "Rotina detalhada",
    minutes: 12,
    items: [
      { name: "Escala", seconds: 240, completed: true },
      { name: "Arpejo", seconds: 180, completed: false },
      { name: "  ", seconds: 30 },
      { name: "Sem tempo" },
    ],
  });

  assert.equal(session.items.length, 3);
  assert.deepEqual(session.items[0], {
    name: "Escala",
    seconds: 240,
    completed: true,
    pieceIds: [],
    patternId: null,
  });
  assert.equal(session.items[1].completed, false);
  // Item sem nome é descartado; item sem tempo vira 0, nunca negativo.
  assert.equal(session.items[2].seconds, 0);
  // `completedItems` continua preenchido com os itens concluídos.
  assert.deepEqual(session.completedItems, ["Escala", "Sem tempo"]);
});

test("createPracticeSession guarda e normaliza os ajustes do metrônomo", () => {
  const session = createPracticeSession({
    minutes: 5,
    metronome: { bpm: 300, signature: "6/8", volume: 2 },
  });

  assert.deepEqual(session.metronome, {
    bpm: 220,
    signature: "4/4",
    volume: 1,
    grooveId: null,
    audioTrackId: null,
    audioTrackName: "",
    audioTrackMode: "original",
    drumVolume: 0.7,
    countInBars: 0,
    subdivision: "none",
    sound: "woodblock",
  });
});

test("createPracticeSession deixa o metrônomo nulo quando não foi usado", () => {
  const withoutField = createPracticeSession({ minutes: 5 });
  const emptyField = createPracticeSession({ minutes: 5, metronome: {} });

  assert.equal(withoutField.metronome, null);
  assert.equal(emptyField.metronome, null);
});

test("getLastSessionMetronome usa a sessão mais recente da rotina", () => {
  const sessions = [
    createPracticeSession({
      routineId: "rot_a",
      minutes: 5,
      createdAt: "2026-11-04T10:00:00.000Z",
      metronome: { bpm: 60, signature: "4/4", volume: 0.8 },
    }),
    createPracticeSession({
      routineId: "rot_a",
      minutes: 5,
      createdAt: "2026-11-03T10:00:00.000Z",
      metronome: { bpm: 50, signature: "3/4", volume: 0.5 },
    }),
    createPracticeSession({
      routineId: "rot_b",
      minutes: 5,
      createdAt: "2026-11-04T11:00:00.000Z",
      metronome: { bpm: 100, signature: "2/4", volume: 1 },
    }),
  ];

  assert.deepEqual(getLastSessionMetronome(sessions, "rot_a"), {
    bpm: 60,
    signature: "4/4",
    volume: 0.8,
    grooveId: null,
    audioTrackId: null,
    audioTrackName: "",
    audioTrackMode: "original",
    drumVolume: 0.7,
    countInBars: 0,
    subdivision: "none",
    sound: "woodblock",
  });
  assert.equal(getLastSessionMetronome(sessions, "rot_b").bpm, 100);
  assert.equal(getLastSessionMetronome(sessions, "rot_c"), null);
});

test("getLastSessionMetronome separa prática livre das rotinas", () => {
  const sessions = [
    createPracticeSession({
      routineId: null,
      minutes: 5,
      createdAt: "2026-11-04T10:00:00.000Z",
      metronome: { bpm: 72, signature: "3/4", volume: 0.6 },
    }),
    createPracticeSession({
      routineId: "rot_a",
      minutes: 5,
      createdAt: "2026-11-04T11:00:00.000Z",
      metronome: { bpm: 90, signature: "4/4", volume: 0.9 },
    }),
  ];

  assert.deepEqual(getLastSessionMetronome(sessions, null), {
    bpm: 72,
    signature: "3/4",
    volume: 0.6,
    grooveId: null,
    audioTrackId: null,
    audioTrackName: "",
    audioTrackMode: "original",
    drumVolume: 0.7,
    countInBars: 0,
    subdivision: "none",
    sound: "woodblock",
  });
  assert.equal(getLastSessionMetronome(sessions, "rot_a").bpm, 90);
});

test("getSessionItems lê o formato novo", () => {
  const session = createPracticeSession({
    minutes: 5,
    items: [{ name: "Escala", seconds: 120, completed: true }],
  });

  assert.deepEqual(getSessionItems(session), [
    { name: "Escala", seconds: 120, completed: true, pieceIds: [], patternId: null },
  ]);
});

test("getSessionItems usa completedItems quando a sessão é antiga", () => {
  // Sessão salva antes de o app registrar tempo por exercício.
  const session = {
    completedItems: ["Improviso", "Intervalos"],
    minutes: 20,
  };

  assert.deepEqual(getSessionItems(session), [
    { name: "Improviso", seconds: null, completed: true, pieceIds: [], patternId: null },
    { name: "Intervalos", seconds: null, completed: true, pieceIds: [], patternId: null },
  ]);
});

test("toDateKey usa o dia local, não o UTC", () => {
  const date = new Date(2026, 10, 3, 23, 30);

  assert.equal(toDateKey(date), "2026-11-03");
});

test("isValidState aceita estado criado pelo próprio app", () => {
  const state = createEmptyState();
  state.routines.push(
    createRoutine({
      title: "Rotina",
      items: [{ name: "Exercício", minutes: 5 }],
    }),
  );

  assert.equal(isValidState(state), true);
});

test("isValidState recusa objetos incompletos ou inválidos", () => {
  assert.equal(isValidState(null), false);
  assert.equal(isValidState({}), false);
  assert.equal(isValidState([]), false);
  assert.equal(
    isValidState({ version: 1, settings: {}, routines: [], sessions: [] }),
    true,
  );
  assert.equal(
    isValidState({
      version: 1,
      settings: {},
      routines: [{ id: "r1", title: "Sem itens" }],
      sessions: [],
    }),
    false,
  );
});

test("createRoutineItem mantém vínculo com o catálogo quando informado", () => {
  const linked = createRoutineItem({
    name: "Escala maior",
    minutes: 8,
    exerciseId: "tec-escala-maior",
    category: "tecnica",
  });

  assert.equal(linked.exerciseId, "tec-escala-maior");
  assert.equal(linked.category, "tecnica");
});

test("createRoutineItem aceita exercício digitado, sem vínculo", () => {
  const free = createRoutineItem({ name: "Escala de Mi menor", minutes: 6 });

  assert.equal(free.exerciseId, null);
  assert.equal(free.category, null);
});

test("createRoutine preserva exercícios antigos sem os campos novos", () => {
  const routine = createRoutine({
    title: "Rotina antiga",
    items: [{ name: "Exercício", minutes: 5 }],
  });

  assert.equal(routine.items[0].exerciseId, null);
  assert.equal(routine.items[0].category, null);
});

test("updateRoutine mantém id e data de criação", () => {
  const routine = createRoutine({
    title: "Original",
    createdAt: "2026-01-01T10:00:00.000Z",
    items: [{ name: "Escala", minutes: 5 }],
  });

  const updated = updateRoutine(routine, {
    title: "Editada",
    items: [{ name: "Escala", minutes: 10 }],
  });

  assert.equal(updated.id, routine.id);
  assert.equal(updated.createdAt, routine.createdAt);
  assert.equal(updated.title, "Editada");
  assert.equal(calculateRoutineMinutes(updated), 10);
  assert.ok(updated.updatedAt >= routine.updatedAt);
});

test("duplicateRoutine cria uma cópia independente", () => {
  const original = createRoutine({
    title: "Técnica",
    description: "Escalas e arpejos",
    archived: true,
    items: [
      { name: "Escala", minutes: 10, exerciseId: "tec-escala-maior", category: "tecnica" },
      { name: "Arpejo", minutes: 5 },
    ],
  });

  const copy = duplicateRoutine(original);

  assert.notEqual(copy.id, original.id);
  assert.equal(copy.title, "Técnica (cópia)");
  assert.equal(copy.description, original.description);
  assert.equal(copy.archived, false);
  assert.equal(copy.items.length, 2);
  assert.equal(calculateRoutineMinutes(copy), 15);

  // Os itens precisam de ids novos: compartilhar id confundiria edição e histórico.
  assert.notEqual(copy.items[0].id, original.items[0].id);
  assert.notEqual(copy.items[1].id, original.items[1].id);
  assert.equal(copy.items[0].exerciseId, "tec-escala-maior");
  assert.equal(copy.items[0].category, "tecnica");
});

test("validateRoutineDraft exige título e pelo menos um exercício", () => {
  const empty = validateRoutineDraft({ title: "  ", items: [] });

  assert.equal(empty.length, 2);
  assert.ok(empty.some((message) => message.includes("título")));
  assert.ok(empty.some((message) => message.includes("exercício")));
});

test("validateRoutineDraft aceita rotina completa", () => {
  const problems = validateRoutineDraft({
    title: "Técnica 30 min",
    items: [{ name: "Escala", minutes: 10 }],
  });

  assert.deepEqual(problems, []);
});

test("validateRoutineDraft recusa exercício sem nome e total zero", () => {
  const noName = validateRoutineDraft({
    title: "Rotina",
    items: [{ name: "   ", minutes: 5 }],
  });
  const zeroTotal = validateRoutineDraft({
    title: "Rotina",
    items: [{ name: "Escala", minutes: 0 }],
  });

  assert.ok(noName.some((message) => message.includes("nome")));
  assert.ok(zeroTotal.some((message) => message.includes("duração")));
});

test("createPiece normaliza campos e usa padrões seguros", () => {
  const piece = createPiece({
    title: "  Ode à Alegria ",
    composer: "Beethoven",
    source: "public-domain",
    level: "iniciante",
    stage: "polindo",
    bpm: "100",
    timeSignature: "4/4",
  });

  assert.equal(piece.title, "Ode à Alegria");
  assert.equal(piece.level, "iniciante");
  assert.equal(piece.stage, "polindo");
  assert.equal(piece.bpm, 100);
  assert.equal(piece.source, "public-domain");
  assert.equal(piece.attachment, null);
  assert.ok(piece.id.startsWith("pec_"));
});

test("createPiece recusa fonte, nível e estágio desconhecidos", () => {
  const piece = createPiece({
    title: "Peça",
    source: "internet",
    level: "expert",
    stage: "terminada",
    bpm: -10,
  });

  assert.equal(piece.source, "user-file");
  assert.equal(piece.level, null);
  assert.equal(piece.stage, "aprendendo");
  assert.equal(piece.bpm, null);
});

test("createPieceFromCatalog preserva patternId na peça pessoal", () => {
  const comPattern = createPieceFromCatalog({
    ...getCatalogPiece("ode-a-alegria"),
    patternId: "pat-x",
  });

  assert.equal(comPattern.patternId, "pat-x");

  const semPattern = createPieceFromCatalog(getCatalogPiece("ode-a-alegria"));

  assert.equal(semPattern.patternId, null);
});

test("updatePiece mantém id e data de criação", () => {
  const piece = createPiece({
    title: "Peça",
    createdAt: "2026-01-01T00:00:00.000Z",
  });
  const updated = updatePiece(piece, { stage: "memorizada", notes: "ok" });

  assert.equal(updated.id, piece.id);
  assert.equal(updated.createdAt, piece.createdAt);
  assert.equal(updated.stage, "memorizada");
  assert.equal(updated.notes, "ok");
});

test("rotina guarda nível, meta, peça e levada", () => {
  const item = createRoutineItem({
    name: "Ode à Alegria",
    pieceIds: ["pec_1"],
    levadaId: "levada-01",
  });
  const routine = createRoutine({
    title: "Repertório",
    level: "basico",
    targetMinutes: 30,
    items: [item],
  });

  assert.deepEqual(item.pieceIds, ["pec_1"]);
  assert.equal(item.levadaId, "levada-01");
  assert.equal(routine.level, "basico");
  assert.equal(routine.targetMinutes, 30);
});

test("duplicateRoutine copia vínculos e configuração", () => {
  const original = createRoutine({
    title: "Original",
    level: "iniciante",
    targetMinutes: 20,
    items: [{ name: "Peça", pieceIds: ["pec_1"], levadaId: "levada-02" }],
  });
  const copy = duplicateRoutine(original);

  assert.deepEqual(copy.items[0].pieceIds, ["pec_1"]);
  assert.equal(copy.items[0].levadaId, "levada-02");
  assert.equal(copy.level, "iniciante");
  assert.equal(copy.targetMinutes, 20);
});

test("vínculos com peças ignoram ids nulos ou vazios", () => {
  const item = createRoutineItem({
    name: "Peça",
    pieceIds: ["pec_1", null, undefined, "  ", "pec_2"],
  });
  const session = createPracticeSession({
    minutes: 5,
    items: [{ name: "Peça", pieceIds: ["pec_1", null, "  "] }],
  });
  const legacySession = getSessionItems({
    items: [{ name: "Peça", pieceIds: [null, "pec_2"] }],
  });

  assert.deepEqual(item.pieceIds, ["pec_1", "pec_2"]);
  assert.deepEqual(session.items[0].pieceIds, ["pec_1"]);
  assert.deepEqual(legacySession[0].pieceIds, ["pec_2"]);
});

test("pieceIds que não é lista vira lista vazia", () => {
  const item = createRoutineItem({ name: "Peça", pieceIds: "pec_1" });

  assert.deepEqual(item.pieceIds, []);
});

test("sessão guarda pieceIds por exercício", () => {
  const session = createPracticeSession({
    minutes: 5,
    items: [
      {
        name: "Ode à Alegria",
        seconds: 120,
        completed: true,
        pieceIds: ["pec_1"],
      },
    ],
  });

  assert.deepEqual(session.items[0].pieceIds, ["pec_1"]);
  assert.deepEqual(getSessionItems(session)[0].pieceIds, ["pec_1"]);
});

test("estado vazio começa com pieces e nível nulo", () => {
  const state = createEmptyState();

  assert.deepEqual(state.pieces, []);
  assert.equal(state.settings.level, null);
});

test("estado antigo sem pieces continua válido e normaliza para a versão atual", () => {
  const old = {
    version: 1,
    settings: { userName: "João" },
    routines: [],
    sessions: [],
  };

  assert.equal(isValidState(old), true);
  const normalized = normalizeState(old);
  assert.equal(normalized.version, APP_VERSION);
  assert.deepEqual(normalized.pieces, []);
});

test("isValidState recusa peças malformadas", () => {
  const state = {
    version: 2,
    settings: {},
    routines: [],
    sessions: [],
    pieces: [{ title: "Sem id" }],
  };

  assert.equal(isValidState(state), false);
});

test("estado v3 cria e normaliza metadados de faixa de áudio", () => {
  assert.equal(APP_VERSION, 5);

  const track = createAudioTrack({
    name: "  Playback do ensaio  ",
    originalBpm: 96,
    durationSec: 214,
    size: 4821000,
    type: "audio/mpeg",
  });

  assert.match(track.id, /^aud_/);
  assert.equal(track.name, "Playback do ensaio");
  assert.equal(track.originalBpm, 96);
  assert.equal(track.timeSignature, "4/4");
  assert.equal(track.mode, "original");

  const state = createEmptyState();
  assert.deepEqual(state.audioTracks, []);
  assert.equal(state.version, APP_VERSION);

  // Nome vazio não pode fazer a criação devolver `null`.
  assert.equal(
    createAudioTrack({ name: "   ", originalBpm: 90 }).name,
    "Faixa sem nome",
  );
});

test("normalizeState migra v2 sem audioTracks e preserva a faixa", () => {
  const migrated = normalizeState({
    version: 2,
    settings: {},
    routines: [],
    sessions: [],
    pieces: [],
  });
  assert.deepEqual(migrated.audioTracks, []);
  assert.equal(migrated.version, APP_VERSION);

  const withTrack = normalizeState({
    version: 2,
    settings: {},
    routines: [],
    sessions: [],
    audioTracks: [
      { id: "aud_1", name: "Base", originalBpm: 100, size: 10 },
      { id: "", name: "inválida", originalBpm: 100 },
    ],
  });
  assert.equal(withTrack.audioTracks.length, 1);
  assert.equal(withTrack.audioTracks[0].name, "Base");
});

test("importar um estado v2 preserva rotinas, sessões, peças e configurações", () => {
  const routine = createRoutine({ title: "Rotina antiga" });
  const piece = createPiece({ title: "Peça antiga" });
  const session = createPracticeSession({ minutes: 12 });

  const migrated = normalizeState({
    version: 2,
    settings: { userName: "Ana", theme: "light" },
    routines: [routine],
    sessions: [session],
    pieces: [piece],
  });

  assert.equal(migrated.settings.userName, "Ana");
  assert.equal(migrated.settings.theme, "light");
  assert.equal(migrated.routines.length, 1);
  assert.equal(migrated.routines[0].title, "Rotina antiga");
  assert.equal(migrated.sessions.length, 1);
  assert.equal(migrated.sessions[0].minutes, 12);
  assert.equal(migrated.pieces.length, 1);
  assert.equal(migrated.pieces[0].title, "Peça antiga");
});

test("touchAudioTrack marca a faixa para o player recarregar o áudio", () => {
  const track = createAudioTrack({
    id: "aud_1",
    name: "Base",
    originalBpm: 100,
  });

  const touched = touchAudioTrack(track);

  assert.equal(touched.id, track.id);
  assert.equal(touched.revision, 1);
  assert.equal(normalizeAudioTrack(touched).revision, 1);

  const again = touchAudioTrack(touched);
  assert.equal(again.revision, 2);
});

test("normalizeMetronome guarda o acompanhamento e a contagem", () => {
  const session = createPracticeSession({
    minutes: 5,
    metronome: {
      bpm: 92,
      signature: "4/4",
      volume: 0.6,
      grooveId: "jazz-swing",
      drumVolume: 0.7,
      countInBars: 1,
    },
  });

  assert.equal(session.metronome.grooveId, "jazz-swing");
  assert.equal(session.metronome.drumVolume, 0.7);
  assert.equal(session.metronome.countInBars, 1);
  assert.equal(session.metronome.audioTrackMode, "original");

  const legacy = createPracticeSession({
    minutes: 5,
    metronome: { bpm: 80, signature: "4/4", volume: 0.8 },
  });
  assert.equal(legacy.metronome.grooveId, null);
  assert.equal(legacy.metronome.countInBars, 0);
});

test("createRoutineItem guarda o patternId quando informado", () => {
  const item = createRoutineItem({ name: "Escala", patternId: "esc-c-maior" });
  assert.equal(item.patternId, "esc-c-maior");
  assert.equal(createRoutineItem({ name: "Escala" }).patternId, null);
});

test("duplicateRoutine preserva o patternId do item", () => {
  const rotina = createRoutine({
    title: "Teste",
    items: [{ name: "Escala", minutes: 5, patternId: "esc-c-maior" }],
  });
  const copia = duplicateRoutine(rotina);
  assert.equal(copia.items[0].patternId, "esc-c-maior");
});

test("getSessionItems devolve o patternId do item", () => {
  const sessao = createPracticeSession({
    items: [{ name: "Escala", seconds: 120, patternId: "esc-c-maior" }],
  });
  assert.equal(getSessionItems(sessao)[0].patternId, "esc-c-maior");
  assert.equal(getSessionItems(createPracticeSession({ items: [{ name: "X", seconds: 5 }] }))[0].patternId, null);
});

test("createEmptyState começa na versão 5, sem progresso de padrão e com o jogo zerado", () => {
  const state = createEmptyState();
  assert.equal(state.version, 5);
  assert.deepEqual(state.patternProgress, {});
  assert.equal(state.quiz.xp, 0);
  assert.deepEqual(state.quiz.unlocked, ["armaduras", "relativas", "quintas"]);
  assert.equal(Object.keys(state.quiz.topics).length, 5);
  assert.deepEqual(state.quiz.daily, {
    date: null,
    plan: [],
    score: null,
    bonusGiven: false,
  });
});

test("normalizeState cria o jogo conforme o nível do estado antigo", () => {
  const advanced = normalizeState({
    version: 3,
    settings: { level: "avancado" },
    routines: [],
    sessions: [],
  });
  assert.equal(advanced.version, 5);
  assert.equal(advanced.quiz.unlocked.length, 5);
  assert.deepEqual(advanced.patternProgress, {});

  const starter = normalizeState({
    version: 3,
    settings: { level: "iniciante" },
    routines: [],
    sessions: [],
  });
  assert.deepEqual(starter.quiz.unlocked, [
    "armaduras",
    "relativas",
    "quintas",
  ]);
  assert.deepEqual(starter.patternProgress, {});
});

test("normalizeState preserva o progresso do jogo existente", () => {
  const state = createEmptyState();
  state.quiz.xp = 150;
  state.quiz.topics.armaduras.results = [true, true, false];
  state.quiz.unlocked = ["armaduras", "relativas", "quintas", "campos"];

  const normalized = normalizeState({ ...state, version: 3 });
  assert.equal(normalized.version, 5);
  assert.equal(normalized.quiz.xp, 150);
  assert.deepEqual(normalized.quiz.topics.armaduras.results, [
    true,
    true,
    false,
  ]);
  assert.deepEqual(normalized.quiz.unlocked, state.quiz.unlocked);
  assert.deepEqual(normalized.patternProgress, {});
});

test("normalizeState preserva o progresso de padrão existente e cria o jogo vazio", () => {
  const estado = {
    ...createEmptyState(),
    version: 4,
  };
  delete estado.quiz;
  estado.patternProgress = {
    "esc-c-maior": { lastStep: 7, timesPlayed: 2, completedAt: null },
  };

  const normalized = normalizeState(estado);
  assert.equal(normalized.version, 5);
  assert.deepEqual(normalized.patternProgress, {
    "esc-c-maior": { lastStep: 7, timesPlayed: 2, completedAt: null },
  });
  assert.equal(normalized.quiz.xp, 0);
  assert.deepEqual(normalized.quiz.unlocked, ["armaduras", "relativas", "quintas"]);
});

test("normalizeState traz um estado v4 do jogo para a 5 e cria progresso de padrão vazio", () => {
  const estado = {
    ...createEmptyState(),
    version: 4,
  };
  delete estado.patternProgress;

  const normalized = normalizeState(estado);
  assert.equal(normalized.version, 5);
  assert.deepEqual(normalized.patternProgress, {});
  assert.equal(normalized.quiz.xp, 0);
});

test("isValidState aceita quiz opcional e recusa quiz malformado", () => {
  const state = createEmptyState();
  assert.equal(isValidState({ ...state, quiz: undefined }), true);
  assert.equal(isValidState({ ...state, quiz: { xp: "muitos" } }), false);
  assert.equal(
    isValidState({ ...state, quiz: { ...state.quiz, days: "hoje" } }),
    false,
  );
});

test("normalizeMetronome persiste subdivisão e timbre sonoro (round-trip)", () => {
  const session = createPracticeSession({
    minutes: 5,
    metronome: {
      bpm: 80,
      signature: "4/4",
      volume: 0.8,
      subdivision: "eighth",
      sound: "bell",
    },
  });

  assert.deepEqual(session.metronome, {
    bpm: 80,
    signature: "4/4",
    volume: 0.8,
    grooveId: null,
    audioTrackId: null,
    audioTrackName: "",
    audioTrackMode: "original",
    drumVolume: 0.7,
    countInBars: 0,
    subdivision: "eighth",
    sound: "bell",
  });

  // Valor inválido cai no default, não quebra.
  const sessionBad = createPracticeSession({
    minutes: 5,
    metronome: { bpm: 80, subdivision: "olha_o_disco", sound: "oscilator" },
  });

  assert.equal(sessionBad.metronome.subdivision, "none");
  assert.equal(sessionBad.metronome.sound, "woodblock");

  // Sessão sem os campos é idêntica a antes: defaults.
  const sessionPlain = createPracticeSession({
    minutes: 5,
    metronome: { bpm: 60, volume: 0.5 },
  });

  assert.equal(sessionPlain.metronome.subdivision, "none");
  assert.equal(sessionPlain.metronome.sound, "woodblock");
});

test("createSettings devolve bpmByExercise vazio por padrão e normaliza o que vem", () => {
  assert.deepEqual(createSettings().bpmByExercise, {});
  assert.deepEqual(
    createSettings({ bpmByExercise: { a: 90, b: "abc", c: 300 } }).bpmByExercise,
    { a: 90, c: 220 },
  );
});

test("isValidState aceita settings sem bpmByExercise (dados antigos)", () => {
  const state = createEmptyState();
  delete state.settings.bpmByExercise;
  assert.equal(isValidState(state), true);
});

test("createPiece normaliza a lista de anexos e mantém o legado em sincronia", () => {
  const piece = createPiece({
    title: "Multi",
    attachments: [
      { id: "att_1", name: "a.pdf", type: "application/pdf", size: 100 },
      { id: "att_2", name: "b.jpg", type: "image/jpeg", size: 200 },
    ],
  });

  assert.deepEqual(piece.attachments.map((a) => a.id), ["att_1", "att_2"]);
  assert.equal(piece.attachment?.id, "att_2");
});

test("createPiece aceita anexo solto (legado) e converte para lista", () => {
  const piece = createPiece({
    title: "Legado",
    attachment: { id: "att_9", name: "velho.pdf", type: "application/pdf", size: 10 },
  });

  assert.deepEqual(piece.attachments.map((a) => a.id), ["att_9"]);
  assert.equal(piece.attachment?.id, "att_9");
});

test("pieceAttachments prefere a lista; cai no legado quando a lista está vazia", () => {
  const piece = createPiece({
    title: "Combina",
    attachment: { id: "att_old", name: "velho.pdf", type: "application/pdf", size: 10 },
  });
  assert.deepEqual(pieceAttachments(piece).map((a) => a.id), ["att_old"]);

  const comLista = { ...piece, attachments: [{ id: "att_new", name: "n.pdf", type: "application/pdf", size: 1 }] };
  assert.deepEqual(pieceAttachments(comLista).map((a) => a.id), ["att_new"]);

  // Lista vazia explícita: o legado é descartado junto (caso de remover tudo)
  const vazia = { ...piece, attachments: [], attachment: null };
  assert.deepEqual(pieceAttachments(vazia), []);
});

test("pieceAttachments com dados inválidos devolve lista vazia", () => {
  assert.deepEqual(pieceAttachments(null), []);
  assert.deepEqual(pieceAttachments(undefined), []);
  assert.deepEqual(pieceAttachments({}), []);
});
