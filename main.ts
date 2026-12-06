// Starfall Survey — hand-in program for the make.fun space exploration
// game bounty.
//
// Copies the playable game and its screenshots into the output
// directory and writes the dossier the judges read, using the
// dossier library vendored under vendor/.
//
// Run it from the repository root:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// With MAKEFUN_OUTPUT_DIR unset it writes to ./out instead.
// It only uses the Node standard library, touches no network,
// and writes nothing that depends on the clock, so running it
// twice into two different output directories gives byte-identical
// dossier.json files.
//
// IMPORTANT: the output directory itself is never removed,
// renamed, recreated or chmodded. In the grader it is a mount
// point the program cannot remove (doing so fails with EACCES),
// so this program only clears the entries INSIDE it: it lists
// the directory's children and removes each child individually,
// leaving the directory itself in place. If the directory does
// not exist yet, it is created.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// The caps the bounty gate scores against: the dossier text is
// capped at 160 KiB, at most 4 screenshots of at most 256 KiB
// each, and game/ holds at most 993 files totalling 48 MiB,
// with no path longer than 1000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  // Remove every entry inside dir, one by one. The directory
  // itself is left untouched, so this works even when dir is a
  // mount point the program may not remove.
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  // The repository root is the directory holding this file.
  const root = dirname(fileURLToPath(import.meta.url));

  const requested = process.env.MAKEFUN_OUTPUT_DIR;
  const outDir =
    requested === undefined || requested === ''
      ? join(root, 'out')
      : resolve(requested);

  // Create the output directory if it is missing, then clear
  // only what is inside it — never the directory itself.
  mkdirSync(outDir, { recursive: true });
  clearContents(outDir);

  // Stage the two directories the dossier is built from.
  cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), {
    recursive: true,
  });

  // Build the dossier from the staged copy and write it out.
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  console.log(
    `wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`,
  );
}

main();
