import React, { useState, useEffect, useRef } from "react";
import { 
  Play, Pause, RotateCcw, Volume2, Plus, Check, Trash2, Pin, 
  Calendar, Award, BookOpen, Music, Users, Video, LogOut, 
  Search, Shield, Clock, Flame, ChevronRight, User, Upload
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// Data structures and initial state
const INITIAL_ROUTINES = [
  {
    id: "r1",
    title: "Aquecimento & Técnica Diária",
    totalTime: 25,
    items: [
      { name: "Escala de Dó Maior e La Menor (2 oitavas)", duration: 5 },
      { name: "Hanon nº 1 e 2 (Metrônomo em 80bpm)", duration: 10 },
      { name: "Arpejos de I-IV-V-I em todas as teclas", duration: 10 }
    ]
  },
  {
    id: "r2",
    title: "Repertório Bossa Nova & MPB",
    totalTime: 40,
    items: [
      { name: "Chega de Saudade - Levada de mão esquerda", duration: 15 },
      { name: "Chega de Saudade - Melodia + Voicings", duration: 20 },
      { name: "Prática livre / Improviso sobre ii-V-I", duration: 5 }
    ]
  }
];

const INITIAL_LOGS = [
  { id: "l1", date: "2026-10-28", minutes: 30, routineName: "Aquecimento & Técnica" },
  { id: "l2", date: "2026-10-29", minutes: 45, routineName: "Repertório Bossa Nova" },
  { id: "l3", date: "2026-10-31", minutes: 40, routineName: "Repertório Bossa Nova" },
  { id: "l4", date: "2026-11-01", minutes: 25, routineName: "Aquecimento & Técnica" },
  { id: "l5", date: "2026-11-02", minutes: 50, routineName: "Foco em Improviso" }
];

const INITIAL_POSTS = [
  {
    id: "p1",
    author: "Prof. Wilson",
    role: "professor",
    time: "Há 2 horas",
    text: "Pessoal, gravei uma dica rápida sobre como alternar o baixo na mão esquerda no Samba de Uma Nota Só. Assistam antes do treino de hoje!",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    likes: 12,
    pinned: true
  },
  {
    id: "p2",
    author: "João Barison",
    role: "aluno",
    time: "Ontem",
    text: "Consegui passar o trecho difícil de Chega de Saudade em 90 BPM! Segue o registro da prática.",
    videoUrl: "",
    likes: 7,
    pinned: false
  }
];

export default function PianoStudioApp() {
  const [userRole, setUserRole] = useState(null); // 'aluno' | 'professor'
  const [activeTab, setActiveTab] = useState("dashboard");
  const [userCode, setUserCode] = useState("TURMA-12NOTAS");
  
  // States
  const [routines, setRoutines] = useState(INITIAL_ROUTINES);
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [posts, setPosts] = useState(INITIAL_POSTS);

  // Logout handler
  const handleLogout = () => {
    setUserRole(null);
    setActiveTab("dashboard");
  };

  if (!userRole) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-6">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-amber-500/10 text-amber-400 rounded-2xl flex items-center justify-center border border-amber-500/20">
              <Music className="w-8 h-8" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold">12 Notas - Piano Studio</h1>
            <p className="text-sm text-slate-400 mt-1">Plataforma de Estudo & Gestão Pedagógica</p>
          </div>

          <div className="space-y-3 pt-2">
            <button
              onClick={() => { setUserRole("aluno"); setActiveTab("dashboard"); }}
              className="w-full py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-xl transition flex items-center justify-center gap-2"
            >
              <User className="w-5 h-5" /> Entrar como Aluno
            </button>
            <button
              onClick={() => { setUserRole("professor"); setActiveTab("prof_dashboard"); }}
              className="w-full py-3.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold rounded-xl border border-slate-700 transition flex items-center justify-center gap-2"
            >
              <Shield className="w-5 h-5 text-amber-400" /> Entrar como Professor (Prof. Wilson)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28 md:pb-8">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm md:text-base leading-none">12 Notas</h1>
            <span className="text-xs text-slate-400">{userRole === 'professor' ? 'Painel do Professor' : 'Estúdio do Aluno'}</span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sair
        </button>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto p-4 md:p-6">
        {userRole === 'aluno' ? (
          <>
            {activeTab === 'dashboard' && <AlunoDashboard logs={logs} routines={routines} setActiveTab={setActiveTab} />}
            {activeTab === 'rotinas' && <RotinasTreino routines={routines} setRoutines={setRoutines} setLogs={setLogs} />}
            {activeTab === 'referencia' && <SalaReferencia />}
            {activeTab === 'comunidade' && <ComunidadeFeed posts={posts} setPosts={setPosts} isProf={false} />}
            {activeTab === 'aulas' && <AulasExplorar />}
          </>
        ) : (
          <>
            {activeTab === 'prof_dashboard' && <ProfDashboard routines={routines} setRoutines={setRoutines} logs={logs} />}
            {activeTab === 'comunidade' && <ComunidadeFeed posts={posts} setPosts={setPosts} isProf={true} />}
            {activeTab === 'aulas' && <AulasExplorar />}
          </>
        )}
      </main>

      {/* Floating Bottom Nav */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur border border-slate-800 p-1.5 rounded-2xl shadow-2xl flex items-center gap-1 max-w-[95vw] overflow-x-auto">
        {userRole === 'aluno' ? (
          <>
            <NavBtn label="Painel" icon={<Award />} active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
            <NavBtn label="Treinos" icon={<Clock />} active={activeTab === 'rotinas'} onClick={() => setActiveTab('rotinas')} />
            <NavBtn label="Teoria" icon={<BookOpen />} active={activeTab === 'referencia'} onClick={() => setActiveTab('referencia')} />
            <NavBtn label="Comunidade" icon={<Users />} active={activeTab === 'comunidade'} onClick={() => setActiveTab('comunidade')} />
            <NavBtn label="Aulas" icon={<Video />} active={activeTab === 'aulas'} onClick={() => setActiveTab('aulas')} />
          </>
        ) : (
          <>
            <NavBtn label="Gestão Alunos" icon={<Users />} active={activeTab === 'prof_dashboard'} onClick={() => setActiveTab('prof_dashboard')} />
            <NavBtn label="Comunidade" icon={<Users />} active={activeTab === 'comunidade'} onClick={() => setActiveTab('comunidade')} />
            <NavBtn label="Aulas & Mídia" icon={<Video />} active={activeTab === 'aulas'} onClick={() => setActiveTab('aulas')} />
          </>
        )}
      </nav>
    </div>
  );
}

function NavBtn({ label, icon, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 whitespace-nowrap transition ${
        active 
          ? "bg-amber-500 text-slate-950 shadow-md font-semibold" 
          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
      }`}
    >
      {React.cloneElement(icon, { className: "w-4 h-4" })}
      <span>{label}</span>
    </button>
  );
}

// Student Dashboard Component
function AlunoDashboard({ logs, routines, setActiveTab }) {
  const totalMinutes = logs.reduce((acc, curr) => acc + curr.minutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const streak = 4; // Simulated streak

  const chartData = [
    { day: "Seg", min: 30 },
    { day: "Ter", min: 45 },
    { day: "Qua", min: 0 },
    { day: "Qui", min: 40 },
    { day: "Sex", min: 25 },
    { day: "Sáb", min: 50 },
    { day: "Dom", min: 20 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{streak} Dias</div>
            <div className="text-xs text-slate-400">Ofensiva Atual</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{totalHours} hrs</div>
            <div className="text-xs text-slate-400">Tempo Praticado</div>
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{logs.length}</div>
            <div className="text-xs text-slate-400">Sessões Concluídas</div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
        <h3 className="font-semibold text-sm text-slate-300">Dedicação Semanal (Minutos)</h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px" }} />
              <Bar dataKey="min" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Start Routine */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
        <div>
          <h3 className="font-bold">Pronto para praticar hoje?</h3>
          <p className="text-xs text-slate-400 mt-0.5">Escolha uma rotina e inicie seu treino com cronômetro de foco.</p>
        </div>
        <button
          onClick={() => setActiveTab('rotinas')}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-xl text-xs flex items-center gap-2 transition"
        >
          Iniciar Treino <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// Routines Component
function RotinasTreino({ routines, setRoutines, setLogs }) {
  const [activeRoutine, setActiveRoutine] = useState(null);
  const [itemIndex, setItemIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isResting, setIsResting] = useState(false);

  useEffect(() => {
    let interval = null;
    if (isRunning) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const handleStartRoutine = (routine) => {
    setActiveRoutine(routine);
    setItemIndex(0);
    setSeconds(0);
    setIsRunning(true);
    setIsResting(false);
  };

  const handleFinishRoutine = () => {
    if (!activeRoutine) return;
    const minutesPracticed = Math.max(1, Math.round(seconds / 60));
    setLogs((prev) => [
      { id: Date.now().toString(), date: new Date().toISOString().split('T')[0], minutes: minutesPracticed, routineName: activeRoutine.title },
      ...prev
    ]);
    setActiveRoutine(null);
    setIsRunning(false);
    alert(`Treino finalizado! Você praticou por ${minutesPracticed} minuto(s).`);
  };

  if (activeRoutine) {
    const currentItem = activeRoutine.items[itemIndex];
    return (
      <div className="max-w-lg mx-auto bg-slate-900 border border-slate-800 p-6 rounded-2xl text-center space-y-6">
        <div className="space-y-1">
          <span className="text-xs text-amber-400 font-medium">Sessão em Andamento</span>
          <h2 className="text-xl font-bold">{activeRoutine.title}</h2>
        </div>

        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-2">
          <div className="text-xs text-slate-500 uppercase tracking-wider">Exercício {itemIndex + 1} de {activeRoutine.items.length}</div>
          <div className="text-lg font-semibold text-amber-300">{currentItem?.name || "Exercício Concluído"}</div>
          <div className="text-4xl font-mono font-bold text-slate-100 py-3">
            {Math.floor(seconds / 60).toString().padStart(2, '0')}:{(seconds % 60).toString().padStart(2, '0')}
          </div>
        </div>

        <div className="flex justify-center gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="py-3 px-6 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl flex items-center gap-2"
          >
            {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {isRunning ? "Pausar / Descanso" : "Retomar"}
          </button>
          
          {itemIndex < activeRoutine.items.length - 1 ? (
            <button
              onClick={() => { setItemIndex((prev) => prev + 1); }}
              className="py-3 px-6 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold rounded-xl"
            >
              Próximo
            </button>
          ) : (
            <button
              onClick={handleFinishRoutine}
              className="py-3 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl"
            >
              Concluir Sessão
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Rotinas de Treino</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {routines.map((r) => (
          <div key={r.id} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-bold text-base">{r.title}</h3>
              <p className="text-xs text-slate-400 mt-1">{r.items.length} exercícios · ~{r.totalTime} min estimados</p>
              
              <ul className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
                {r.items.map((it, idx) => (
                  <li key={idx} className="text-xs text-slate-300 flex items-center justify-between">
                    <span>• {it.name}</span>
                    <span className="text-slate-500">{it.duration}m</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => handleStartRoutine(r)}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" /> Iniciar Esta Rotina
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// Circle of Fifths & Reference Component
function SalaReferencia() {
  const NOTES = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
  const [selectedNote, setSelectedNote] = useState("C");

  // Simple Harmonic Field Info
  const harmonicFields = {
    "C": { mayor: "C", super: "Dm", med: "Em", sub: "F", dom: "G", rel: "Am", dim: "Bdim" },
    "G": { mayor: "G", super: "Am", med: "Bm", sub: "C", dom: "D", rel: "Em", dim: "F#dim" },
    "F": { mayor: "F", super: "Gm", med: "Am", sub: "Bb", dom: "C", rel: "Dm", dim: "Edim" },
  };

  const field = harmonicFields[selectedNote] || harmonicFields["C"];

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold">Sala de Referência & Teoria</h2>

      {/* Circle of Fifths */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col items-center">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Ciclo das Quintas Interativo</h3>
        
        <div className="relative w-64 h-64 border-4 border-slate-800 rounded-full flex items-center justify-center">
          {NOTES.map((note, idx) => {
            const angle = (idx * 30 - 90) * (Math.PI / 180);
            const radius = 100;
            const x = Math.round(radius * Math.cos(angle));
            const y = Math.round(radius * Math.sin(angle));
            const isSelected = note === selectedNote;

            return (
              <button
                key={note}
                onClick={() => setSelectedNote(note)}
                style={{ transform: `translate(${x}px, ${y}px)` }}
                className={`absolute w-10 h-10 rounded-full font-bold text-sm flex items-center justify-center border transition ${
                  isSelected 
                    ? "bg-amber-500 border-amber-400 text-slate-950 scale-110 shadow-lg" 
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {note}
              </button>
            );
          })}
        </div>

        {/* Harmonic Field Display */}
        <div className="w-full mt-6 bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="text-xs text-amber-400 font-semibold">Campo Harmônico Maior de {selectedNote}</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className="bg-slate-900 p-2 rounded border border-slate-800">I (Tônica): <strong>{field.mayor}</strong></div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800">ii (Super): <strong>{field.super}</strong></div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800">IV (Subdom): <strong>{field.sub}</strong></div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800">V (Dominante): <strong>{field.dom}</strong></div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800">vi (Relativa): <strong>{field.rel}</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Community Feed Component
function ComunidadeFeed({ posts, setPosts, isProf }) {
  const [newText, setNewText] = useState("");
  const [newUrl, setNewUrl] = useState("");

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;

    setPosts([
      {
        id: Date.now().toString(),
        author: isProf ? "Prof. Wilson" : "João Barison",
        role: isProf ? "professor" : "aluno",
        time: "Agora mesmo",
        text: newText,
        videoUrl: newUrl,
        likes: 0,
        pinned: false
      },
      ...posts
    ]);
    setNewText("");
    setNewUrl("");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-lg font-bold">Comunidade 12 Notas</h2>

      {/* New Post Form */}
      <form onSubmit={handleCreatePost} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
        <textarea
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Compartilhe um progresso, gravação ou dúvida com a turma..."
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm focus:outline-none focus:border-amber-500 text-slate-100 resize-none h-20"
        />
        <input
          type="text"
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          placeholder="Link do vídeo (YouTube ou Google Drive - opcional)"
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 text-slate-100"
        />
        <div className="flex justify-end">
          <button type="submit" className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs">
            Publicar
          </button>
        </div>
      </form>

      {/* Posts Feed */}
      <div className="space-y-4">
        {posts.map((p) => (
          <div key={p.id} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                  {p.author.charAt(0)}
                </div>
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    {p.author}
                    {p.role === 'professor' && <span className="bg-amber-500/10 text-amber-400 text-[10px] px-1.5 py-0.5 rounded border border-amber-500/20">Professor</span>}
                  </div>
                  <div className="text-[10px] text-slate-500">{p.time}</div>
                </div>
              </div>
              {p.pinned && <Pin className="w-4 h-4 text-amber-400" />}
            </div>

            <p className="text-xs text-slate-300">{p.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Lessons & YouTube Search Component
function AulasExplorar() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Aulas & Vídeos de Estudo</h2>
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-2">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Pesquisar aulas de piano, bossa nova, voicings..."
          className="bg-transparent border-none text-xs focus:outline-none w-full text-slate-100"
        />
      </div>
      <p className="text-xs text-slate-400">Integração pronta para carregar vídeos do YouTube diretamente no app.</p>
    </div>
  );
}

// Teacher Dashboard Component
function ProfDashboard({ routines, setRoutines, logs }) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold">Gestão da Turma (Prof. Wilson)</h2>
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
        <h3 className="font-semibold text-sm">Alunos Ativos</h3>
        <p className="text-xs text-slate-400">• João Barison (4 sessões esta semana)</p>
      </div>
    </div>
  );
}
