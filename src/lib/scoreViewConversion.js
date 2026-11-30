/**
 * Conversões puras de dados do padrão para a representação do VexFlow.
 *
 * Não importa nem React nem VexFlow: só transforma números em strings de
 * duração e nomes de tecla, para que possa ser testada isoladamente com
 * `node:test` (que não carrega arquivos `.jsx`). Todo o código de desenho do
 * VexFlow continua dentro de `src/components/ScoreView.jsx`.
 */

/** Ticks de uma nota inteira no VexFlow (RESOLUTION = 16384). */
export const TICKS_NOTA_INTEIRA = 16384;

/** Ticks de um tempo (nota de quarta = 16384 / 4). */
export const TICKS_POR_TEMPO = TICKS_NOTA_INTEIRA / 4;

/**
 * Meter da `Voice` do VexFlow para toda a peça, medido em oitavas.
 *
 * O construtor de `Voice` exige `numBeats` inteiro positivo; em compassos /8
 * a contagem em quartas fraciona (105 compassos de 3/8 dão 157,5 quartas).
 * Medindo em oitavas o total é sempre inteiro (3 por compasso de 3/8, 9 de
 * 9/8 e o dobro das quartas em /4), sem alterar os ticks: cada oitava vale
 * 16384/8 ticks, logo `numBeats * 16384/8` é igual a
 * `(compassos * beatsPorCompasso) * 16384/4`.
 *
 * @param {number} totalCompassos Quantidade de compassos da peça.
 * @param {number} beatsPorCompasso Batidas por compasso (ex.: 1,5 para 3/8).
 * @returns {{ numBeats: number, beatValue: 8 }}
 */
export function meterParaVoz(totalCompassos, beatsPorCompasso) {
  const compassos = Math.max(1, Math.floor(Number(totalCompassos)) || 1);
  const batidas = Number(beatsPorCompasso);
  const porCompasso = Number.isFinite(batidas) && batidas > 0 ? batidas : 4;

  return { numBeats: Math.round(compassos * porCompasso * 2), beatValue: 8 };
}

/**
 * Tabela de durações pontuáveis: ticks totais → { duration, dots }.
 *
 * A conversão é comprimento-preservadora: a duração escrita soma o mesmo
 * número de batidas que o `dur` em passos. O VexFlow 5 não aceita strings
 * como "qd" na duração, então o ponto vira um modificador `Dot` e os ticks
 * são corrigidos para que o `Formatter` posicione a nota com o comprimento
 * real (senão `absX` deixa de mapear linearmente para o passo).
 */
export const DURACOES_VEXFLOW = [
  { ticks: 4 * TICKS_POR_TEMPO, duration: "w", dots: 0 },   // 4 batidas
  { ticks: 3 * TICKS_POR_TEMPO, duration: "h", dots: 1 },   // 3 batidas (dóção pontuada)
  { ticks: 2 * TICKS_POR_TEMPO, duration: "h", dots: 0 },   // 2 batidas
  { ticks: Math.round(1.5 * TICKS_POR_TEMPO), duration: "q", dots: 1 }, // 1,5 batidas (íada pontuada)
  { ticks: 1 * TICKS_POR_TEMPO, duration: "q", dots: 0 },   // 1 batida
  { ticks: Math.round(0.75 * TICKS_POR_TEMPO), duration: "8", dots: 1 }, // 0,75 batidas (oitava pontuada)
  { ticks: Math.round(0.5 * TICKS_POR_TEMPO), duration: "8", dots: 0 }, // 0,5 batidas
  { ticks: Math.round(0.375 * TICKS_POR_TEMPO), duration: "16", dots: 1 }, // 0,375 batidas
  { ticks: Math.round(0.25 * TICKS_POR_TEMPO), duration: "16", dots: 0 }, // 0,25 batidas
];

/**
 * Converte `dur` (em passos) para `{ duration, ticks, dots }` do VexFlow.
 *
 * Um passo é 1/stepsPerBeat de um tempo (batida). Uma nota inteira são 4
 * tempos, ou seja, 4 × stepsPerBeat passos.
 *
 * @param {number} dur Duração em passos.
 * @param {number} stepsPerBeat Passos por tempo (batida).
 * @returns {{ duration: string, ticks: number, dots: number }}
 */
export function durParaVexflow(dur, stepsPerBeat) {
  const spb = Number(stepsPerBeat) || 4;
  const tempos = dur / spb; // quantos tempos (notas de quarta) duram
  const totalTicks = Math.round(tempos * TICKS_POR_TEMPO);

  const entrada =
    DURACOES_VEXFLOW.find((e) => e.ticks === totalTicks) ??
    // Duração exótica (não prevista na tabela): maior potência de dois que
    // não excede o alvo, sem pontos. Não ocorre nos padrões do Lote 1.
    DURACOES_VEXFLOW
      .filter((e) => e.ticks <= totalTicks)
      .sort((a, b) => b.ticks - a.ticks)[0] ??
    DURACOES_VEXFLOW[DURACOES_VEXFLOW.length - 1];

  return { duration: entrada.duration, ticks: totalTicks, dots: entrada.dots };
}

/**
 * Divide um intervalo de passos em pausas graváveis (durações do VexFlow).
 *
 * O lado vazio de uma voz precisa de pausas reais para que o pentagrama
 * respeite o `step` de cada nota: sem elas, as notas são enfileiradas na
 * ordem e o X deixa de mapear para o tempo. Constrói o maior bloco possível
 * primeiro (semibreve → semicolcheia), sempre somando exatamente
 * `passos × TICKS_POR_TEMPO / stepsPerBeat` ticks.
 *
 * @param {number} passos Quantos passos cobrir (>= 0).
 * @param {number} stepsPerBeat Subdivisão do tempo.
 * @returns {Array<{ duration: string, dots: number, ticks: number }>}
 */
export function decomporPassos(passos, stepsPerBeat) {
  const spb = Number(stepsPerBeat) || 4;
  const total = Math.trunc(Number(passos));

  if (!Number.isFinite(total) || total <= 0) return [];

  const alvoTicks = Math.round((total * TICKS_POR_TEMPO) / spb);
  const partes = [];
  let restante = alvoTicks;

  // Maior primeiro; a semicolcheia é a menor unidade e sempre aparece.
  const ordem = [...DURACOES_VEXFLOW].sort((a, b) => b.ticks - a.ticks);

  while (restante > 0) {
    const entrada = ordem.find((e) => e.ticks <= restante);

    if (!entrada) {
      // Grade exótica (spb ≠ 4, passos fracionados): emite o que restar
      // como uma semicolcheia curta — o `setStrict(false)` do Voice
      // tolera, e a soma continua exata.
      partes.push({ duration: "16", dots: 0, ticks: restante });
      break;
    }

    partes.push({
      duration: entrada.duration,
      dots: entrada.dots,
      ticks: entrada.ticks,
    });
    restante -= entrada.ticks;
  }

  return partes;
}

/** Grafia padrão (com sustenido) de cada classe de altura MIDI. */
const NOMES_COM_SUSTENIDO = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];

/** Grafia com bemol, usada apenas para letras alteradas pela armadura. */
const NOMES_COM_BEMOL = ["c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b"];

/** Quintas da armadura para as tonalidades maiores e menores comuns. */
const FIFTHS_POR_ARMADURA = {
  "C/major": 0,
  "G/major": 1,
  "D/major": 2,
  "A/major": 3,
  "E/major": 4,
  "B/major": 5,
  "F#/major": 6,
  "F/major": -1,
  "Bb/major": -2,
  "Eb/major": -3,
  "Ab/major": -4,
  "Db/major": -5,
  "Gb/major": -6,
  "A/minor": 0,
  "E/minor": 1,
  "B/minor": 2,
  "F#/minor": 3,
  "C#/minor": 4,
  "G#/minor": 5,
  "D/minor": -1,
  "G/minor": -2,
  "C/minor": -3,
  "F/minor": -4,
  "Bb/minor": -5,
  "Eb/minor": -6,
};

/** Ordem em que bemóis e sustenidos entram na armadura. */
const ORDEM_BEMOLS = ["b", "e", "a", "d", "g", "c", "f"];
const ORDEM_SUSTENIDOS = ["f", "c", "g", "d", "a", "e", "b"];

/**
 * Converte um número MIDI na clave do VexFlow ("c/4", "f#/2"…).
 *
 * Com `key` (`{ tonic, mode }`), as letras alteradas pela armadura são
 * grafadas com bemol; as demais mantêm a grafia com sustenido. Sem `key`,
 * o comportamento é o histórico (tudo com sustenido).
 */
export function midiParaChave(midi, key) {
  const m = Math.round(Number(midi));
  const oitava = Math.floor(m / 12) - 1; // VexFlow usa notação científica: C4 = MIDI 60 = "c/4"
  const classe = ((m % 12) + 12) % 12;
  const fifths = FIFTHS_POR_ARMADURA[`${key?.tonic}/${key?.mode}`] ?? 0;
  const letrasDaArmadura =
    fifths < 0
      ? ORDEM_BEMOLS.slice(0, -fifths)
      : fifths > 0
        ? ORDEM_SUSTENIDOS.slice(0, fifths)
        : [];

  // A letra do bemol vem da grafia com bemol (A♯ → B♭ tem letra "b"), não
  // da grafia com sustenido, senão o acidente da armadura não é reconhecido.
  const nomeComSustenido = NOMES_COM_SUSTENIDO[classe];
  const nomeComBemol = NOMES_COM_BEMOL[classe];
  const nome =
    fifths < 0 && letrasDaArmadura.includes(nomeComBemol[0])
      ? nomeComBemol
      : nomeComSustenido;

  return `${nome}/${oitava}`;
}

/**
 * Quebra uma duração de nota (em passos) em uma ou mais figuras ligadas
 * quando a duração não corresponde a uma figura simples (ex.: 5 passos =
 * semínima + semicolcheia). Mantém a soma exata dos ticks.
 *
 * @param {number} durPassos
 * @param {number} stepsPerBeat
 * @returns {Array<{ duration: string, dots: number, ticks: number, steps: number }>}
 */
export function decomporDuracaoNota(durPassos, stepsPerBeat) {
  const spb = Number(stepsPerBeat) || 4;
  const total = Math.max(1, Math.round(Number(durPassos) || 1));
  const alvoTicks = Math.round((total * TICKS_POR_TEMPO) / spb);

  const exata = DURACOES_VEXFLOW.find((e) => e.ticks === alvoTicks);
  if (exata) {
    return [{ ...exata, steps: total }];
  }

  return decomporPassos(total, spb).map((parte) => ({
    ...parte,
    steps: Math.max(1, Math.round((parte.ticks * spb) / TICKS_POR_TEMPO)),
  }));
}

/**
 * Segmenta as notas de uma mão por compasso e separa vozes sobrepostas em
 * trilhas não-sobrepostas (evita colisão horizontal e dessincronia no VexFlow).
 *
 * @param {Array<{ step: number, dur: number, midi: number|null, tie?: string|null }>} notes
 * @param {number} stepsPorCompasso
 * @param {number} totalCompassos
 * @returns {Array<{
 *   compasso: number,
 *   lanes: Array<Array<{
 *     step: number,
 *     globalStep: number,
 *     dur: number,
 *     midis: number[],
 *     ties: Array<string|null>,
 *   }>>
 * }>}
 */
export function segmentarNotasPorCompasso(notes, stepsPorCompasso, totalCompassos) {
  const spc = Math.max(1, Math.trunc(Number(stepsPorCompasso) || 16));
  const total = Math.max(1, Math.trunc(Number(totalCompassos) || 1));
  const maxStep = total * spc;

  // 1. Quebra notas que atravessam barras de compasso.
  const segmentosPorCompasso = Array.from({ length: total }, () => []);

  for (const nota of Array.isArray(notes) ? notes : []) {
    const inicio = Math.max(0, Math.round(Number(nota?.step) || 0));
    const durTotal = Math.max(1, Math.round(Number(nota?.dur) || 1));
    if (inicio >= maxStep) continue;

    let cursor = inicio;
    let restante = Math.min(durTotal, maxStep - inicio);
    let primeiro = true;

    while (restante > 0 && cursor < maxStep) {
      const compasso = Math.floor(cursor / spc);
      const localStep = cursor - compasso * spc;
      const espacoNoCompasso = spc - localStep;
      const fatia = Math.min(restante, espacoNoCompasso);
      const continuaDepois = restante > fatia;

      let tie = nota?.tie ?? null;
      if (continuaDepois && !tie) tie = "start";
      else if (!primeiro && !continuaDepois && !tie) tie = "stop";

      segmentosPorCompasso[compasso].push({
        step: localStep,
        globalStep: cursor,
        dur: fatia,
        midi: nota?.midi ?? null,
        tie,
      });

      cursor += fatia;
      restante -= fatia;
      primeiro = false;
    }
  }

  // 2. Dentro de cada compasso, agrupa acordes (mesmo step+dur) e particiona
  //    em até 2 trilhas (vozes) sem sobreposição temporal.
  return segmentosPorCompasso.map((segmentos, compasso) => {
    const ordenados = [...segmentos].sort(
      (a, b) => a.step - b.step || b.dur - a.dur || (a.midi ?? 0) - (b.midi ?? 0),
    );

    const grupos = [];
    for (const seg of ordenados) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.step === seg.step && ultimo.dur === seg.dur) {
        if (seg.midi !== null && !ultimo.midis.includes(seg.midi)) {
          ultimo.midis.push(seg.midi);
        }
        ultimo.ties.push(seg.tie);
        continue;
      }
      grupos.push({
        step: seg.step,
        globalStep: seg.globalStep,
        dur: seg.dur,
        midis: seg.midi === null ? [] : [seg.midi],
        ties: [seg.tie],
      });
    }

    const lanes = [];
    const laneEnds = [];

    for (const grupo of grupos) {
      let alvo = laneEnds.findIndex((fim) => fim <= grupo.step);

      if (alvo === -1) {
        if (lanes.length < 2) {
          alvo = lanes.length;
          lanes.push([]);
          laneEnds.push(0);
        } else {
          // Já há 2 vozes ativas: encurta a nota anterior da trilha 2 para não
          // sobrepor no tempo nem estourar os ticks do compasso.
          alvo = 1;
          const trilha = lanes[1];
          const anterior = trilha[trilha.length - 1];
          if (anterior) {
            const novaDur = grupo.step - anterior.step;
            if (novaDur >= 1) {
              anterior.dur = novaDur;
              laneEnds[1] = grupo.step;
            } else {
              // Mesmo step com duração diferente: mescla no acorde anterior.
              for (const m of grupo.midis) {
                if (!anterior.midis.includes(m)) anterior.midis.push(m);
              }
              continue;
            }
          }
        }
      }

      lanes[alvo].push(grupo);
      laneEnds[alvo] = grupo.step + grupo.dur;
    }

    return { compasso, lanes };
  });
}
