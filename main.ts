// THE LIE GROWS LEGS hand-in program (program/v1).
// Bluff +3 and the lie makes the front page: every surviving lie
// raises the headline tier, and a caught lie is stomped by its own
// headline. This program copies the static game and screenshots
// into the output directory, then writes dossier.json through the
// vendored make.fun library so grading rebuilds identical bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Dossier caps mirror the competition gate exactly.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });

const shotsDir = join(repoRoot, "screenshots");
if (existsSync(shotsDir)) {
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  cpSync(shotsDir, join(outputDir, "screenshots"), { recursive: true });
}

writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
