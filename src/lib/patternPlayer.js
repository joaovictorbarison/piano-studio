/**
 * Transporte do padrão: o relógio que toca a partitura (motor de partitura — Lote 1).
 *
 * Por que um transporte só para o padrão?
 * Porque o **modo espera** precisa de um relógio que *para*: o
 * `MetronomeEngine` não tem pausa (o `stop()` dele zera o compasso), e o
 * aluno tem de poder levar o tempo para jogar junto. Aqui o relógio é do
 * padrão — ele sabe onde está cada checkpoint e só deixa o tempo andar
 * quando o aluno joga a nota certa.
 *
 * Duas metades, de propósito:
 * - a **pura** (`matchCheckpoint`, `advanceCheckpoint`) é a regra do modo
 *   espera: sem áudio, sem relógio, dá para testar sem Web Audio;
 * - a **impura** (`createPatternTransport`) é o agendamento: ela conversa
 *   com o `AudioContext` e com o som.
 *
 * O transporte **não cria relógio**: quem chama `tick()` é a tela, com
 * `setInterval(() => transporte.tick(), 25)`. É isso que torna o transporte
 * testável com um contexto falso — o relógio do teste é o `currentTime` do
 * contexto, não o relógio do sistema.
 *
 * A janela de antecedência é a mesma do metrônomo: 0,1 s à frente. O
 * `when` que vai para o som é sempre o atraso a partir de *agora* — um
 * evento que já passou toca na hora, sem acumular atraso.
 */

import { getAudioContext } from "./audioContext.js";
import { beatsPerBar, patternCheckpoints, stepsPerBar } from "./pattern.js";
import { patternToEvents, stepTimeSeconds } from "./patternViews.js";
import { playPianoNote } from "./pianoPlayer.js";

/** Quanto tempo à frente o transporte agenda (segundos). */
const LOOKAHEAD_SECONDS = 0.1;

/**
 * Velocidade do toque do aluno (o teclado virtual não tem dinamômetro).
 * Conservadora, para não estourar somando acordes/notas sobrepostas.
 */
const VELOCIDADE_ALUNO = 0.75;

/** Andamento usado quando ninguém informa um BPM válido. */
const DEFAULT_BPM = 80;

/**
 * Quanto tempo de silêncio inicial o padrão tem, em segundos.
 *
 * Um compasso: as primeiras notas precisam nascer fora da tela (acima da
 * janela de leitura) e cair até a linha de ataque — nunca coladas às
 * teclas quando o padrão começa.
 */
function leadInSegundos(pattern, bpm) {
  const passos = stepsPerBar(pattern);
  const total = Number(passos) || 4;

  return stepTimeSeconds(pattern, total, bpm);
}

/**
 * O andamento inicial do transporte.
 *
 * Vence o BPM que o chamador passou; na falta dele, vale o BPM do próprio
 * padrão.
 *
 * @param {object} pattern
 * @param {number|string} bpm
 * @returns {number}
 */
function resolverBpm(pattern, bpm) {
  for (const candidato of [bpm, pattern?.bpm]) {
    const valor = Number(candidato);

    if (Number.isFinite(valor) && valor > 0) return valor;
  }

  return DEFAULT_BPM;
}

/**
 * Confere quais alturas do checkpoint ainda faltam.
 *
 * Só as alturas **pedidas** contam: uma nota extra que o aluno tocou não
 * atrapalha (e não pune). Uma altura repetida no acorde (o mesmo `midi` duas
 * vezes) conta uma vez só.
 *
 * @param {{ step?: number, midis?: number[] }} checkpoint
 * @param {Set<number>|number[]} played Alturas tocadas desde o início do checkpoint.
 * @returns {{ complete: boolean, missing: number[] }} `complete` é `true`
 *   quando nenhuma altura falta.
 */
export function matchCheckpoint(checkpoint, played) {
  const pedidas = Array.isArray(checkpoint?.midis) ? checkpoint.midis : [];
  const tocadas = played instanceof Set ? played : new Set(played ?? []);
  const faltando = pedidas.filter((midi) => !tocadas.has(midi));

  return { complete: faltando.length === 0, missing: faltando };
}

/**
 * A máquina de estado do modo espera, **em forma pura**.
 *
 * Regras:
 * - o padrão acabou (`index` passou do último checkpoint): o estado volta
 *   como está, com `complete: true`;
 * - nota **errada** (não está entre as alturas pedidas): o estado volta como
 *   está — a nota não conta, não pune e não avança;
 * - nota **certa**: entra no conjunto de alturas tocadas (numa cópia: o
 *   estado anterior do chamador continua intacto). Quando o checkpoint
 *   fecha, o índice avança e as alturas tocadas são limpas para o próximo
 *   checkpoint.
 *
 * O estado devolvido é **completo**: ele traz os próprios checkpoints, de
 * modo que dá para passá-lo de volta na próxima nota e continuar a conta
 * sem carregar os checkpoints à mão.
 *
 * @param {{ checkpoints?: Array<{ step: number, midis: number[] }>, index?: number, played?: Set<number> }} estado
 * @param {number} midi A altura que o aluno acabou de tocar.
 * @returns {{ checkpoints: Array<{ step: number, midis: number[] }>, index: number, played: Set<number>, complete: boolean, missing: number[] }}
 */
export function advanceCheckpoint({ checkpoints, index, played }, midi) {
  const lista = Array.isArray(checkpoints) ? checkpoints : [];
  const indice = Number.isInteger(index) && index >= 0 ? index : 0;
  const tocadas = played instanceof Set ? played : new Set(played ?? []);

  // O padrão acabou: não há checkpoint esperando ninguém.
  if (indice >= lista.length) {
    return {
      checkpoints: lista,
      index: indice,
      played: tocadas,
      complete: true,
      missing: [],
    };
  }

  const atual = lista[indice];
  const pedidas = Array.isArray(atual?.midis) ? atual.midis : [];

  // Nota errada: não conta, não pune e não avança. O checkpoint continua
  // esperando as alturas que faltam.
  if (!pedidas.includes(midi)) {
    const { complete, missing } = matchCheckpoint(atual, tocadas);

    return {
      checkpoints: lista,
      index: indice,
      played: tocadas,
      complete,
      missing,
    };
  }

  // Nota certa: conta numa cópia — o conjunto que o chamador passou
  // continua intacto.
  const novas = new Set(tocadas);

  novas.add(midi);

  const { complete, missing } = matchCheckpoint(atual, novas);

  if (!complete) {
    return {
      checkpoints: lista,
      index: indice,
      played: novas,
      complete,
      missing,
    };
  }

  // O checkpoint fechou: o índice avança e as alturas tocadas são limpas
  // para o próximo checkpoint — que, por enquanto, está inteiro.
  const proximo = lista[indice + 1];
  const faltando = proximo ? matchCheckpoint(proximo, new Set()).missing : [];

  return {
    checkpoints: lista,
    index: indice + 1,
    played: new Set(),
    complete: true,
    missing: faltando,
  };
}

/**
 * Cria o transporte do padrão.
 *
 * O transporte é o relógio da tela de partitura: ele agenda as notas com
 * antecedência, avisa a tela do passo atual e — no modo espera — para em
 * cada checkpoint até o aluno jogar a nota certa.
 *
 * Quem chama `tick()` é a tela (`setInterval(..., 25)`), porque o transporte
 * não deve decidir o próprio relógio: assim ele dá para testar com um
 * contexto falso, onde o tempo é o `currentTime` do contexto.
 *
 * @param {{
 *   pattern: object,
 *   bpm?: number,
 *   mode?: "play"|"wait",
 *   onStep?: ((step: number) => void)|null,
 *   onCheckpoint?: ((checkpoint: { step: number, midis: number[] }) => void)|null,
 *   onState?: ((state: { status: string, step: number, bpm: number, checkpointIndex: number, pending: number[] }) => void)|null,
 *   context?: AudioContext|null,
 *   playNote?: (midi: number, options: { velocity: number, when: number }) => void,
 * }} opcoes
 * @returns {{
 *   start: () => void,
 *   stop: () => void,
 *   tick: () => void,
 *   pressMidi: (midi: number) => { complete: boolean, missing: number[] },
 *   getState: () => { status: string, step: number, bpm: number, checkpointIndex: number, pending: number[] },
 *   setBpm: (bpm: number) => void,
 *   dispose: () => void,
 * }}
 */
export function createPatternTransport({
  pattern,
  bpm,
  mode = "play",
  onStep = null,
  onCheckpoint = null,
  onState = null,
  context = null,
  playNote = playPianoNote,
} = {}) {
  const modo = mode === "wait" ? "wait" : "play";
  const checkpoints = patternCheckpoints(pattern);

  /** @type {AudioContext|null} */
  let ctx = context;
  /** @type {"idle"|"running"|"paused"|"finished"} */
  let status = "idle";
  let andamento = resolverBpm(pattern, bpm);
  /** O passo em que o transporte está (o da última nota que começou). */
  let passo = 0;
  /** O passo que a tela já foi avisada — evita chamar `onStep` à toa. */
  let passoAvisado = 0;
  let indiceCheckpoint = 0;
  /** @type {Set<number>} */
  let tocadas = new Set();
  /** @type {Array<{ timeSec: number, midi: number, durSec: number, vel: number, step: number }>} */
  let eventos = [];
  /** O próximo evento a agendar. */
  let ponteiro = 0;
  /** Os eventos já agendados, com o instante em que vão soar. */
  let agendados = [];
  /** O instante do áudio que corresponde ao passo 0 do padrão. */
  let origem = 0;
  /** O instante do áudio em que o transporte parou (null = rodando). */
  let pausaEm = null;
  /** Quanto tempo o padrão inteiro dura, no andamento atual. */
  let duracao = 0;
  /** Passo de início do trecho de loop de repetição (ou null para não ter loop). */
  let loopInicio = null;
  /** Passo de fim do trecho de loop de repetição (ou null para não ter loop). */
  let loopFim = null;
  let descartado = false;

  /**
   * O contexto de áudio: o injetado ou o compartilhado do app.
   *
   * @returns {AudioContext|null}
   */
  function contexto() {
    if (!ctx) ctx = getAudioContext();

    return ctx;
  }

  /**
   * O instante atual do relógio do áudio.
   *
   * @returns {number}
   */
  function agora() {
    const c = contexto();

    return c ? c.currentTime : 0;
  }

  /**
   * A referência do relógio do padrão.
   *
   * Parado, o relógio não anda: a referência é o instante da pausa.
   *
   * @returns {number}
   */
  function referencia() {
    if (status === "paused" && pausaEm !== null) return pausaEm;

    return agora();
  }

  /**
   * Quanto tempo de padrão já passou.
   *
   * @returns {number}
   */
  function decorrido() {
    return referencia() - origem;
  }

  /**
   * O checkpoint que o transporte está esperando (ou para onde vai).
   *
   * @returns {{ step: number, midis: number[] }|null}
   */
  function checkpointAtual() {
    return indiceCheckpoint < checkpoints.length
      ? checkpoints[indiceCheckpoint]
      : null;
  }

  /**
   * O instante do padrão em que um checkpoint acontece.
   *
   * @param {{ step: number }} checkpoint
   * @returns {number}
   */
  function tempoDoCheckpoint(checkpoint) {
    return stepTimeSeconds(pattern, checkpoint.step, andamento);
  }

  /**
   * As alturas que faltam no checkpoint atual.
   *
   * @returns {number[]}
   */
  function pendentes() {
    const checkpoint = checkpointAtual();

    if (!checkpoint) return [];

    return matchCheckpoint(checkpoint, tocadas).missing;
  }

  /**
   * O passo em que o transporte está.
   *
   * O passo é o da última nota que **começou a soar**: o transporte agenda
   * 0,1 s à frente, então o passo avança quando a nota começa — e o
   * `onStep` avisa a tela nesse instante. Parado no checkpoint (modo
   * espera), o passo é o do checkpoint: é lá que o aluno está.
   *
   * @returns {number}
   */
  function passoAtual() {
    if (status === "paused") {
      const checkpoint = checkpointAtual();

      if (checkpoint) return checkpoint.step;
    }

    return passo;
  }

  /**
   * Toca uma nota sem nunca derrubar o transporte.
   *
   * @param {number} midi
   * @param {number} velocity
   * @param {number} when Atraso, em segundos, a partir de agora.
   * @returns {void}
   */
  function tocar(midi, velocity, when) {
    try {
      playNote(midi, { velocity, when });
    } catch {
      // Sem som (ou com o som quebrado) o padrão continua rodando.
    }
  }

  /**
   * Agenda o clique do pré-roll (um compasso antes da primeira nota).
   *
   * O primeiro tempo do compasso é agudo (acento); os demais são mais
   * graves — o mesmo desenho do clique do metrônomo, em volume fixo.
   * Nenhum contexto sem oscilador (testes, contextos caídos) quebra nada:
   * o clique simplesmente não sai.
   *
   * @param {number} volume Pico do clique (0..1).
   */
  function agendarCliqueInicial(volume = 0.7) {
    const c = contexto();

    if (!c || typeof c.createOscillator !== "function") return;

    const beatSec = stepTimeSeconds(
      pattern,
      Number(pattern?.stepsPerBeat) || 4,
      andamento,
    );
    const compasso = beatsPerBar(pattern);
    const instante = agora();

    for (let i = 0; i < compasso; i += 1) {
      const tempo = instante + i * beatSec;
      const acento = i === 0;

      try {
        const oscillator = c.createOscillator();
        const ganho = c.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(acento ? 1320 : 880, tempo);

        // Nunca usamos volume 0 no exponentialRamp: ele não aceita zero.
        const pico = Math.max(0.0001, volume * (acento ? 0.9 : 0.55));

        ganho.gain.setValueAtTime(0.0001, tempo);
        ganho.gain.exponentialRampToValueAtTime(pico, tempo + 0.002);
        ganho.gain.exponentialRampToValueAtTime(0.0001, tempo + 0.06);

        oscillator.connect(ganho);
        ganho.connect(c.destination);

        oscillator.start(tempo);
        oscillator.stop(tempo + 0.08);
      } catch {
        // Sem clique, o padrão continua.
      }
    }
  }

  /**
   * Avisa a tela quando o passo muda.
   *
   * @returns {void}
   */
  function avisarPasso() {
    const atual = passoAtual();

    if (atual === passoAvisado) return;

    passoAvisado = atual;
    onStep?.(atual);
  }

  /**
   * Quanto tempo do padrão já passou, em segundos, medido pelo relógio de
   * áudio (`ctx.currentTime`).
   *
   * Durante o pré-roll de um compasso (o transporte corre em silêncio, as
   * primeiras notas nascem no topo da janela) o valor é **negativo** — é o
   * que a vista de notas caindo usa para descer tudo suavemente antes da
   * primeira nota soar. Zero enquanto parado (idle), zero enquanto
   * finalizado, congelado enquanto pausado (o modo espera para em cada
   * checkpoint).
   *
   * Usa o relógio de áudio, e não o relógio de parede (`Date.now()`), para
   * ficar sincronizado com o agendador de som e com a troca de BPM.
   *
   * @returns {number}
   */
  function tempoDecorridoSegundos() {
    if (status === "idle" || status === "finished") return 0;

    return referencia() - origem;
  }

  /**
   * Devolve o estado do transporte para a tela.
   *
   * @returns {{ status: string, step: number, bpm: number, checkpointIndex: number, pending: number[], elapsedMs: number }}
   */
  function getState() {
    return {
      status,
      step: passoAtual(),
      bpm: andamento,
      checkpointIndex: indiceCheckpoint,
      pending: pendentes(),
      elapsedMs: Math.round(tempoDecorridoSegundos() * 1000),
    };
  }

  /**
   * Avisa a tela de que o estado mudou.
   *
   * @returns {void}
   */
  function avisarEstado() {
    onState?.(getState());
  }

  /**
   * Recalcula os eventos do padrão e a duração total.
   *
   * @returns {void}
   */
  function recalcularEventos() {
    eventos = patternToEvents(pattern, andamento);
    duracao = eventos.reduce(
      (maior, evento) => Math.max(maior, evento.timeSec + evento.durSec),
      0,
    );
  }

  /**
   * Para o transporte no checkpoint pendente.
   *
   * @returns {void}
   */
  function pausar() {
    if (status !== "running") return;

    status = "paused";
    pausaEm = agora();

    const checkpoint = checkpointAtual();

    if (checkpoint) onCheckpoint?.(checkpoint);

    avisarPasso();
    avisarEstado();
  }

  /**
   * Deixa o relógio do padrão voltar a andar de onde parou.
   *
   * @returns {void}
   */
  function retomar() {
    if (status !== "paused") return;

    // O tempo parado não conta: o relógio recomeça no mesmo lugar.
    if (pausaEm !== null) origem += agora() - pausaEm;

    pausaEm = null;
    status = "running";

    avisarPasso();
    avisarEstado();
  }

  /**
   * O padrão acabou.
   *
   * @returns {void}
   */
  function terminar() {
    if (status === "finished") return;

    status = "finished";

    avisarPasso();
    avisarEstado();
  }

  /**
   * Define ou limpa o loop de trecho. Passos desordenados são normalizados
   * (troca ou cleared); passos iguais ficam inativos (`fim` não a frente).
   *
   * @param {number|null} inicio Passo onde o trecho começa.
   * @param {number|null} fim Passo onde o trecho termina.
   * @returns {void}
   */
  function setLoop(inicio, fim) {
    if (inicio === null || inicio === undefined ||
        fim === null || fim === undefined ||
        !Number.isFinite(inicio) || !Number.isFinite(fim)) {
      loopInicio = null;
      loopFim = null;
      return;
    }

    loopInicio = Math.min(inicio, fim);
    loopFim = Math.max(inicio, fim);
  }

  /**
   * O loop está ativo: em play, rodando e com o trecho definido e em ordem.
   *
   * @returns {boolean}
   */
  function loopAtivo() {
    return (
      modo === "play" &&
      status === "running" &&
      loopInicio !== null &&
      loopFim !== null &&
      loopFim > loopInicio
    );
  }

  /**
   * Segundo do primeiro evento do trecho — o instante que o trecho começa.
   *
   * @returns {number}
   */
  function loopInicioSec() {
    if (loopInicio == null) return 0;
    const evento = eventos.find((e) => e.step >= loopInicio);
    return evento ? evento.timeSec : 0;
  }

  /**
   * Segundo do primeiro evento após o fim do trecho — o instante de fim do trecho.
   *
   * @returns {number}
   */
  function loopFimSec() {
    if (loopFim == null) return duracao;
    const evento = eventos.find((e) => e.step >= loopFim);
    return evento ? evento.timeSec : duracao;
  }

  /**
   * Vira o transporte ao início do trecho: reâncora o relógio do padrão
   * no primeiro evento do trecho e recomeça os índices do caminho de notas.
   *
   * @returns {void}
   */
  function reancorarLoop() {
    const inicio = loopInicio;
    const fim = loopFim;
    const inicioSec = loopInicioSec();

    origem = agora() - inicioSec;
    const primeira = eventos.findIndex((e) => e.step >= inicio);
    ponteiro = primeira >= 0 ? primeira : 0;
    agendados = [];
    tocadas.clear();
    passo = primeira >= 0 ? eventos[primeira].step : (inicio ?? 0);
    passoAvisado = passo;

    // Checkpoints: os do trecho, ou o primeiro depois dele — para avisar
    // o trecho correto em vez de avisar checkpoints que já passaram.
    indiceCheckpoint = checkpoints.findIndex((c) => c.step >= inicio && c.step < fim);
    if (indiceCheckpoint < 0) {
      indiceCheckpoint = checkpoints.findIndex((c) => c.step >= fim);
    }
    if (indiceCheckpoint < 0) indiceCheckpoint = 0;
  }

  /**
   * Acorda o contexto de áudio (o navegador só libera o som depois de um
   * gesto do usuário).
   *
   * @returns {void}
   */
  function despertar() {
    const c = contexto();

    if (!c || typeof c.resume !== "function") return;

    try {
      const promessa = c.resume();

      if (promessa && typeof promessa.catch === "function") {
        promessa.catch(() => {});
      }
    } catch {
      // O contexto pode estar fechado: sem áudio, e tudo bem.
    }
  }

  /**
   * Começa (ou recomeça) o padrão do começo.
   *
   * @returns {void}
   */
  function start() {
    if (descartado) return;

    status = "running";
    passo = 0;
    passoAvisado = 0;
    indiceCheckpoint = 0;
    tocadas = new Set();
    ponteiro = 0;
    agendados = [];
    pausaEm = null;
    // Pré-roll de um compasso: o padrão começa em silêncio e a primeira
    // nota desce desde o topo da janela de leitura.
    origem = agora() + leadInSegundos(pattern, andamento);

    recalcularEventos();

    despertar();
    // Um compasso de cliques (acento no 1) antes de a primeira nota soar.
    agendarCliqueInicial();

    avisarPasso();
    avisarEstado();
  }

  /**
   * Para o transporte (o botão "Repetir" chama `start()` de novo).
   *
   * As notas já agendadas — no máximo 0,1 s à frente — ainda soam: o
   * `playNote` injetado não devolve um cancelador.
   *
   * @returns {void}
   */
  function stop() {
    status = "idle";
    pausaEm = null;

    avisarEstado();
  }

  /**
   * Descarta o transporte.
   *
   * O contexto de áudio é do app (ver `audioContext.js`): aqui só se larga
   * a referência — fechar o contexto mataria o som de outras telas.
   *
   * @returns {void}
   */
  function dispose() {
    status = "idle";
    pausaEm = null;
    descartado = true;
    ctx = null;
    eventos = [];
    agendados = [];
    ponteiro = 0;
  }

  /**
   * Agenda tudo o que cabe na janela de antecedência.
   *
   * @returns {void}
   */
  function tick() {
    if (status !== "running") return;

    const tempo = decorrido();

    // Loop de trecho: quando passou do fim do trecho, reâncora no início
    // do trecho — o padrão continua tocando sem terminar.
    if (loopAtivo() && tempo >= loopFimSec()) {
      reancorarLoop();
      avisarPasso();
      avisarEstado();
      return;
    }

    const limite = tempo + LOOKAHEAD_SECONDS;

    // No modo espera, o transporte não passa do checkpoint: o padrão
    // espera o aluno jogar a nota.
    const checkpoint = modo === "wait" ? checkpointAtual() : null;
    const parada = checkpoint ? tempoDoCheckpoint(checkpoint) : Infinity;

    while (ponteiro < eventos.length && eventos[ponteiro].timeSec <= limite) {
      const evento = eventos[ponteiro];

      if (modo === "wait" && evento.timeSec > parada) break;

      // No modo espera, a nota do checkpoint **não soa pelo app**: no
      // checkpoint só o aluno toca. O evento antes do checkpoint
      // (evento.timeSec < parada) continua tocando; o evento do checkpoint
      // (evento.timeSec === parada) só avança o ponteiro/agendado e entrega
      // a pausa — quem soa a altura é o `pressMidi` do aluno.
      if (!(modo === "wait" && evento.timeSec === parada)) {
        tocar(evento.midi, evento.vel, Math.max(0, evento.timeSec - tempo));
      }

      agendados.push({ step: evento.step, at: origem + evento.timeSec });
      ponteiro += 1;
    }

    // O passo avança quando a nota começa a soar.
    const instante = agora();

    while (agendados.length > 0 && agendados[0].at < instante) {
      passo = agendados.shift().step;
    }

    if (modo === "wait") {
      if (checkpoint && tempo >= parada) {
        pausar();

        return;
      }
    } else {
      // No modo livre, o transporte passa pelos checkpoints e avisa.
      while (
        indiceCheckpoint < checkpoints.length &&
        tempo >= tempoDoCheckpoint(checkpoints[indiceCheckpoint])
      ) {
        const passou = checkpoints[indiceCheckpoint];

        indiceCheckpoint += 1;
        onCheckpoint?.(passou);
      }

      avisarEstado();
    }

    if (
      tempo >= duracao &&
      (modo !== "wait" || indiceCheckpoint >= checkpoints.length)
    ) {
      if (loopAtivo()) {
        reancorarLoop();
      } else {
        terminar();
      }
    }

    avisarPasso();
  }

  /**
   * O aluno tocou uma nota.
   *
   * A nota **sempre soa** — mesmo errada, mesmo fora do checkpoint: o aluno
   * precisa ouvir o que tocou. Ela só **conta** quando o transporte está
   * parado esperando um checkpoint; fora dele (inclusive quando o aluno
   * toca adiantado), o contador ignora a nota.
   *
   * @param {number} midi
   * @param {{ silencioso?: boolean }} [opcoes] `silencioso` marca a nota sem
   *   tocar de volta pelo app — usado quando a nota vem do microfone (o
   *   piano real já soou; tocar de volta criaria um laço de feedback).
   * @returns {{ complete: boolean, missing: number[] }} `complete` é `true`
   *   quando o checkpoint fechou.
   */
  function pressMidi(midi, { silencioso = false } = {}) {
    const altura = Number(midi);

    if (!Number.isFinite(altura)) {
      return { complete: false, missing: pendentes() };
    }

    if (!silencioso) tocar(altura, VELOCIDADE_ALUNO, 0);

    if (modo !== "wait" || status !== "paused") {
      return { complete: false, missing: pendentes() };
    }

    const resultado = advanceCheckpoint(
      { checkpoints, index: indiceCheckpoint, played: tocadas },
      altura,
    );

    indiceCheckpoint = resultado.index;
    tocadas = resultado.played;

    if (resultado.complete) {
      // O checkpoint fechou: o padrão continua de onde parou.
      retomar();
    } else {
      avisarEstado();
    }

    return { complete: resultado.complete, missing: resultado.missing };
  }

  /**
   * Muda o andamento **sem** reiniciar o padrão e **sem** drift.
   *
   * O passo corrente vira a nova âncora: os eventos que ainda não tocaram
   * são recalculados no andamento novo e reancorados em `ctx.currentTime`.
   * Os que já tocaram não voltam — e o relógio do padrão não anda por causa
   * da troca.
   *
   * @param {number} bpm
   * @returns {void}
   */
  function setBpm(novo) {
    const valor = Number(novo);

    if (!Number.isFinite(valor) || valor <= 0) return;

    const ancora = passoAtual();
    const posicao = stepTimeSeconds(pattern, ancora, valor);

    andamento = valor;

    // A origem muda, então os eventos ainda não tocados passam a ser
    // contados a partir de agora. O pré-roll silencioso se esvai se o BPM
    // muda antes da primeira nota — o padrão simplesmente começa.
    origem = referencia() - posicao;

    recalcularEventos();

    avisarEstado();
  }

  return {
    start,
    stop,
    tick,
    pressMidi,
    getState,
    setBpm,
    setLoop,
    pausar,
    retomar,
    dispose,
  };
}
