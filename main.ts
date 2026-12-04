// Wordchain Reactor: the hand-in program.
//
// Node 22, standard library only. It takes the static game in game/ and the
// screenshots in screenshots/ beside this file, copies both into the output
// directory the grader provides, and writes dossier.json there with the
// vendored make.fun dossier library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync as copyTree, existsSync as pathExists, mkdirSync as makeDir, writeFileSync as writeText } from 'node:fs';
import { join as joinPath } from 'node:path';
import { fileURLToPath as urlToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = urlToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

makeDir(outputDir, { recursive: true });
copyTree(joinPath(repoRoot, 'game'), joinPath(outputDir, 'game'), { recursive: true });
makeDir(joinPath(outputDir, 'screenshots'), { recursive: true });
if (pathExists(joinPath(repoRoot, 'screenshots'))) {
  copyTree(joinPath(repoRoot, 'screenshots'), joinPath(outputDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps for this bounty, as the dossier library enforces
// them: the dossier text is capped at 160 KiB, at most 4 screenshots of
// 256 KiB each, game/ at most 993 entries and 48 MiB in all, and no path
// under game/ longer than 1000 bytes.
const caps: DossierCaps = { // the scorer's caps, written out in full
  text_max_bytes: 160 * 1024, // 160 KiB of dossier text
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993, // files and directories under game/ together
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000, // UTF-8 bytes per path
};

try {
  writeText(joinPath(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`hand-in refused: ${error.message}`);
    process.exitCode = 1; // refuse the entry, keep the grader's output
  } else {
    throw error;
  }
}
