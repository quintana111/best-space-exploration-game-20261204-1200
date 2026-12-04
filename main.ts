// main.ts — entrypoint for the best space exploration game entry.
//
// Copies game/ and screenshots/ from this repo into the output directory,
// then writes dossier.json there via the kit's buildDossier. Paths resolve
// from this script's own location, never from the working directory, so the
// grader may run it from any cwd. Standard library only; run with
// `node main.ts` (no flags, no build, no install).

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function outputDir(): string {
  const raw = process.env.MAKEFUN_OUTPUT_DIR;
  if (raw !== undefined && raw.trim() !== '') return raw.trim();
  return '/output';
}

function main(): void {
  const repoDir = dirname(fileURLToPath(import.meta.url));
  const outDir = outputDir();

  mkdirSync(outDir, { recursive: true });

  // Copy the whole entry into the output directory, byte for byte.
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), {
    recursive: true,
  });

  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

try {
  main();
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`main.ts: ${message}`);
  process.exit(1);
}
