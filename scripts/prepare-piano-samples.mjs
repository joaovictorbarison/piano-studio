/**
 * Prepara as amostras de piano CC0 (Meta Piano) usadas pelo app.
 *
 * **Status: stub documentado (Lote 1).**
 *
 * O banco de samples de piano é do **Lote 2**. Este lote entrega o motor
 * (`src/lib/pianoPlayer.js`), que já sabe carregar e tocar as amostras e,
 * enquanto elas não existirem, cai no sintetizador de fallback
 * (`src/lib/pianoSynth.js`). Este arquivo existe agora para deixar a
 * assinatura, o manifesto e o passo a passo do preparo prontos — mas ele
 * **não baixa nada, não extrai nada e não roda `afconvert`**.
 *
 * A execução real (Lote 2) vai:
 * 1. baixar o ZIP da Release do Meta Piano
 *    (`facebookincubator/Meta-open-sound`, licença CC0);
 * 2. extrair o ZIP e localizar o arquivo de cada nota do manifesto;
 * 3. converter cada WAV para mono 44,1 kHz com `afconvert` (macOS);
 * 4. cortar o silêncio inicial, limitar a duração, aplicar fade e ganho
 *    com `scripts/lib/wav.mjs`;
 * 5. gravar os arquivos finais em `public/audio/piano/<nota>_v<camada>.wav`.
 *
 * O mesmo passo a passo de `scripts/lib/wav.mjs` é o do script de bateria
 * (`scripts/prepare-drum-samples.mjs`); o piano só troca as amostras one-shot
 * por notas com sustain.
 *
 * A licença (CC0 1.0) entra em `docs/LICENCAS.md` no Lote 2, junto com a
 * execução real.
 *
 * Uso (Lote 2):
 *   node scripts/prepare-piano-samples.mjs [--outDir public/audio/piano]
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "..");

/** Manifesto com as notas e a origem das amostras. */
export const PIANO_MANIFEST_PATH = path.join(
  here,
  "piano-samples.manifest.json",
);

/** Pasta de saída padrão: as amostras que o app carrega. */
export const DEFAULT_OUT_DIR = path.join(projectRoot, "public", "audio", "piano");

/** Camadas geradas por nota: 1 = suave, 2 = forte. */
export const DEFAULT_LAYERS = [1, 2];

/** Duração máxima de cada amostra, em segundos. */
export const DEFAULT_MAX_SECONDS = 4;

/** Taxa de amostragem das amostras convertidas. */
export const DEFAULT_SAMPLE_RATE = 44100;

/**
 * O passo a passo que a execução real vai seguir.
 *
 * Está escrito aqui, e não dentro de uma função, para que o contrato do
 * script já exista no Lote 1 — e para que ninguém confunda o stub com um
 * preparo que aconteceu.
 *
 * @type {string[]}
 */
export const PIANO_PIPELINE = [
  "baixar o ZIP da Release do Meta Piano (CC0)",
  "extrair o ZIP e achar o arquivo de cada nota do manifesto",
  "converter cada WAV para mono com afconvert (macOS)",
  "processar com scripts/lib/wav.mjs (trimLeadingSilence, limitDuration, applyFadeOut, applyGain)",
  "gravar <nota>_v<camada>.wav na pasta de saída",
];

/**
 * Prepara as amostras de piano.
 *
 * **Ainda não prepara nada.** A função valida os parâmetros e devolve um
 * erro explicando que a execução real vem no Lote 2; ela não toca na rede,
 * não extrai o ZIP e não chama o `afconvert`.
 *
 * @param {Object} [options]
 * @param {string} [options.outDir] Pasta de saída dos arquivos `.wav`.
 * @param {number[]} [options.layers] Camadas a gerar por nota.
 * @param {number} [options.maxSeconds] Duração máxima de cada amostra.
 * @param {number} [options.sampleRate] Taxa de amostragem da conversão.
 * @returns {Promise<void>} Sempre rejeita, no Lote 1.
 */
export async function preparePianoSamples({
  outDir = DEFAULT_OUT_DIR,
  layers = DEFAULT_LAYERS,
  maxSeconds = DEFAULT_MAX_SECONDS,
  sampleRate = DEFAULT_SAMPLE_RATE,
} = {}) {
  if (!outDir) {
    throw new Error("A pasta de saída das amostras é obrigatória.");
  }

  if (!Array.isArray(layers) || layers.length === 0) {
    throw new Error("É preciso pelo menos uma camada de intensidade.");
  }

  if (!(maxSeconds > 0) || !(sampleRate > 0)) {
    throw new Error("A duração máxima e a taxa de amostragem são positivas.");
  }

  throw new Error(
    [
      "A preparação real das amostras de piano chega no Lote 2.",
      `Ela vai baixar o ZIP do Meta Piano, converter com afconvert e gravar em ${outDir}.`,
      `Passos planejados: ${PIANO_PIPELINE.join("; ")}.`,
    ].join(" "),
  );
}

/**
 * Ponto de entrada da linha de comando.
 *
 * @param {string[]} [argv]
 * @returns {Promise<void>}
 */
export async function main(argv = process.argv.slice(2)) {
  const outDirIndex = argv.indexOf("--outDir");

  const outDir =
    outDirIndex >= 0 && argv[outDirIndex + 1]
      ? path.resolve(projectRoot, argv[outDirIndex + 1])
      : DEFAULT_OUT_DIR;

  await preparePianoSamples({ outDir });
}

const chamadoDireto =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (chamadoDireto) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
