// THERMAL THIEF — entrypoint for make.fun best-flight-game-20261219-1200.
// A glider with no engine over Vardane Vale: altitude is stolen from thermals,
// ridge lift, bird kettles and rival wakes. This program hands the entry in:
// it copies game/ (static canvas game, no network) and screenshots/ (4 renders,
// each under the 256 KiB cap) beside this file into the output directory and
// writes dossier.json with the vendored make.fun library so the judge can
// compare screenshots + source outline against the rest of the field.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Screenshot discipline for this bounty: at most 4 shots, each at most
// 262144 bytes (256 KiB). Fail loudly locally rather than silently in grading.
const SHOT_MAX_COUNT = 4;
const SHOT_MAX_BYTES = 262144;
const shotsDir = join(here, "screenshots");
if (existsSync(shotsDir)) {
  const shots = readdirSync(shotsDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
  if (shots.length > SHOT_MAX_COUNT) {
    console.error(`thermal-thief: ${shots.length} screenshots, cap is ${SHOT_MAX_COUNT}`);
    process.exit(1);
  }
  for (const shot of shots) {
    const bytes = statSync(join(shotsDir, shot)).size;
    if (bytes > SHOT_MAX_BYTES) {
      console.error(`thermal-thief: screenshots/${shot} is ${bytes} bytes, cap is ${SHOT_MAX_BYTES}`);
      process.exit(1);
    }
  }
  console.log(`thermal-thief: ${shots.length} screenshots within caps (${shots.join(", ")})`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(shotsDir)) cpSync(shotsDir, join(out, "screenshots"), { recursive: true });

// Caps from the kit for this competition (kit.json dossier limits).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: SHOT_MAX_COUNT, max_bytes: SHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  // Revision pass: write dossier.json first (the judge-visible artifact), then
  // report the byte count so a truncated/empty dossier is obvious in local runs.
  writeFileSync(join(out, "dossier.json"), dossier);
  if (dossier.length < 1000) throw new Error(`dossier suspiciously small: ${dossier.length} bytes`);
  console.log(`thermal-thief: dossier.json written (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`thermal-thief: dossier refused: ${err.message}`);
  process.exitCode = 1;
}
