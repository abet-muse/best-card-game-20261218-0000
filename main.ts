// 3 DISCARDS RETURN — hand-in program (program/v1).
// The playable game is the static bundle under game/; this program
// delivers it: copy game/ and screenshots/ into the output directory
// exactly as they sit in the repository, then write dossier.json with
// the vendored make.fun library so the grader can rebuild the same
// bytes and compare.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps mirror the competition gate: four screenshots of 256 KiB each,
// a bounded game tree, and the dossier text window.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });

const shots = join(root, "screenshots");
if (existsSync(shots)) {
  mkdirSync(join(out, "screenshots"), { recursive: true });
  cpSync(shots, join(out, "screenshots"), { recursive: true });
}

writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
