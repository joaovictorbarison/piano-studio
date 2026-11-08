/**
 * Prepara as amostras de bateria CC0 usadas pelo app (F3).
 *
 * Este script roda **à mão**, nunca no build. Ele:
 * 1. baixa as amostras originais dos repositórios indicados no manifesto;
 * 2. converte cada uma para WAV mono 44,1 kHz com `afconvert` (macOS);
 * 3. corta silêncio, limita a duração, aplica fade e ganho;
 * 4. grava os arquivos finais em `public/audio/drums/<kit>/`.
 *
 * Uso:
 *   node scripts/prepare-drum-samples.mjs [--only brush|stick|shared] [--force]
 *
 * As licenças (CC0 1.0) estão registradas em `docs/LICENCAS.md`.
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  applyFadeOut,
  applyGain,
  decodeWav,
  encodeWav,
  limitDuration,
  trimLeadingSilence,
} from "./lib/wav.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "..");
const manifestPath = path.join(here, "drum-samples.manifest.json");
const outputRoot = path.join(projectRoot, "public", "audio", "drums");

/** Duração máxima, ganho e fade por instrumento. */
const INSTRUMENT_CONFIG = {
  kick: { maxSeconds: 0.35, gain: 0.9 },
  snare: { maxSeconds: 0.5, gain: 0.9 },
  crossstick: { maxSeconds: 0.3, gain: 0.9 },
  hatClosed: { maxSeconds: 0.25, gain: 0.7 },
  hatOpen: { maxSeconds: 0.6, gain: 0.7 },
  hatFoot: { maxSeconds: 0.25, gain: 0.7 },
  ride: { maxSeconds: 1.2, gain: 0.8 },
  crash: { maxSeconds: 2.0, gain: 0.8 },
};

function parseArgs(argv) {
  const options = { only: null, force: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--force") {
      options.force = true;
    } else if (arg === "--only") {
      options.only = argv[index + 1];
      index += 1;
    }
  }

  return options;
}

async function download(url, destination) {
  const response = await fetch(url, {
    headers: { "User-Agent": "12-notas-prepare-samples" },
  });

  if (!response.ok) {
    throw new Error(`Falha ao baixar ${url} (${response.status}).`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(destination, buffer);
}

function convertToMonoWav(inputPath, outputPath) {
  execFileSync("afconvert", [
    "-f",
    "WAVE",
    "-d",
    "LEI16@44100",
    "-c",
    "1",
    inputPath,
    outputPath,
  ]);
}

function fillPattern(pattern, layer, rr) {
  return pattern
    .replaceAll("{layer}", String(layer))
    .replaceAll("{rr}", String(rr));
}

async function findExistingBytes(directory) {
  if (!existsSync(directory)) return 0;

  const entries = await readdir(directory, { withFileTypes: true });
  let total = 0;

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      total += await findExistingBytes(fullPath);
    } else if (entry.isFile()) {
      total += (await stat(fullPath)).size;
    }
  }

  return total;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const kits = Object.entries(manifest).filter(
    ([key]) => key !== "maxTotalBytes" && (!options.only || key === options.only),
  );

  if (kits.length === 0) {
    throw new Error("Nenhum kit selecionado. Use --only brush, stick ou shared.");
  }

  const tempRoot = await mkdtemp(path.join(tmpdir(), "12notas-drums-"));
  let generated = 0;

  try {
    for (const [kitName, kit] of kits) {
      for (const [instrument, spec] of Object.entries(kit.instruments)) {
        const config = INSTRUMENT_CONFIG[instrument];

        if (!config) {
          throw new Error(`Instrumento sem configuração: ${instrument}`);
        }

        const outputDir = path.join(outputRoot, kitName);
        await mkdir(outputDir, { recursive: true });

        for (const [layerIndex, layer] of spec.layers.entries()) {
          for (const rr of spec.rrs) {
            const fileName = `${instrument}_v${layerIndex + 1}_rr${rr}.wav`;
            const outputPath = path.join(outputDir, fileName);

            if (existsSync(outputPath) && !options.force) {
              generated += 1;
              continue;
            }

            const remoteName = fillPattern(spec.pattern, layer, rr);
            const url = `${kit.baseUrl}/${spec.folder}/${remoteName}`;
            const downloaded = path.join(tempRoot, remoteName);
            const converted = path.join(tempRoot, `${remoteName}.wav`);

            await download(url, downloaded);
            convertToMonoWav(downloaded, converted);

            const { sampleRate, samples } = decodeWav(await readFile(converted));
            const processed = applyGain(
              applyFadeOut(
                limitDuration(
                  trimLeadingSilence(samples),
                  sampleRate,
                  config.maxSeconds,
                ),
                sampleRate,
                0.01,
              ),
              config.gain,
            );

            await writeFile(outputPath, encodeWav(processed, sampleRate));
            generated += 1;
          }
        }
      }
    }
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }

  const totalBytes = await findExistingBytes(outputRoot);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(2);

  console.log(`${generated} amostras · ${totalMb} MB`);

  if (totalBytes > manifest.maxTotalBytes) {
    console.error(
      `Total acima do limite de ${(manifest.maxTotalBytes / (1024 * 1024)).toFixed(0)} MB. Reduza os round-robins dos pratos.`,
    );
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
