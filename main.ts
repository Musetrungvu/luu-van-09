// LUU VAN 09: THE LAST SKYWAY - the hand-in program (Node 22, stdlib only).
// It copies this repository's game/ and screenshots/ into /output and
// writes /output/dossier.json with the kit's vendored library, so the
// scorer and the judge read exactly the game that was play-tested.
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Fail fast when the screenshots are missing or too big: a hand-in
// with no cover shot (or a shot over the 256 KiB cap) would be
// rejected at intake, so refuse to build the dossier instead.
const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => f.endsWith('.jpg')) : [];
if (shots.length === 0) throw new Error('no screenshots in screenshots/ - capture them first');
for (const f of shots) {
  const bytes = statSync(join(shotsDir, f)).size;
  if (bytes > 262144) throw new Error(`screenshot ${f} is ${bytes} bytes, over the 256 KiB cap`);
}
console.log(`dossier: ${shots.length} screenshots, all within the 256 KiB cap`);

// The scorer's caps, mirrored from the kit's gate: at most 4 screenshots
// and 256 KiB each, at most 993 files and 48 MiB under game/, and the
// dossier text capped at 160 KiB.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
