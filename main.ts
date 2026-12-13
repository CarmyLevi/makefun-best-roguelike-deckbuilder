// GLOOMCARDS — The Sunken Crown: make.fun best-roguelike-deckbuilder-game
// entry hand-in (Node 22, standard library only). v4 push: 78 cards,
// 31 relics, 15 potions, 29 foes (5 elites, 2 act bosses, final boss),
// 3 acts + Endless, rotating Eclipse tides (Gloam/Umbra/Corona every
// 3 turns), a live per-enemy damage forecast, Burn/Shatter statuses,
// elite enrage, boss phases, combo meter, replay codes + run summary,
// onboarding and reduced-motion support. Staged screenshots show the
// Corona Eclipse-Warden cover fight with forecast chips and the Phase 3
// boss. The game is this
// directory's game/ folder: plain static files a desktop browser loads
// offline (game/index.html plus its ES modules, no library, no network).
// This program copies game/ and screenshots/ beside this file to /output
// and writes /output/dossier.json with the vendored make.fun library, the
// summary the judge reads. It runs twice in the grader and both runs write
// the same bytes: the copy is verbatim and buildDossier is deterministic.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// The four screenshots are deterministic ?shot= renders (Corona cover
// combat vs the Eclipse Warden with forecast panel + per-enemy forecast
// chips, Eclipse bar, combo, relic bar and potion belt; the 3-act map
// with boss gates; an act-boss Eclipse card draft; boss Phase 3 under
// Crownfall with its charge forecast).
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly and early when the entry is laid out wrong: the grader keeps
// this run's output from us, so a local run is where a missing page or
// screenshot folder should be obvious.
// Every module game/index.html reaches is named here, so a missing file
// fails this local run instead of shipping a page that breaks in Chrome.
for (const required of [
  'game/index.html',
  'game/styles.css',
  'game/src/main.js',
  'game/src/engine.js',
  'game/src/cards.js',
  'game/src/enemies.js',
  'game/src/mapgen.js',
  'game/src/render.js',
  'game/src/art.js',
  'game/src/audio.js',
  'game/src/rng.js',
  'vendor/makefun-game.ts',
]) {
  if (!existsSync(join(here, required))) {
    console.error(`main.ts: ${required} is missing beside main.ts; the entry cannot be handed in`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The kit's screenshot gate (RULES.txt): every screenshot's long side is at
// most 1280 px, its short side at least 480 px, and the file at most
// 262144 bytes (256 KiB). buildDossier checks only the byte cap, so check
// the pixel sides here too, from the image headers themselves (JPEG SOF /
// PNG IHDR), and fail this local run loudly instead of handing in a
// screenshot the gate would refuse (a 1600x1000 render slipped through
// exactly this way once).
const SHOT_LONG_MAX = 1280;
const SHOT_SHORT_MIN = 480;
const SHOT_MAX_BYTES = 262144;

/** Pixel size from a JPEG's first SOF segment or a PNG's IHDR, else null. */
function imageSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const marker = bytes[i + 1]!;
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) { i += 2; continue; }
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  return null;
}

{
  const problems: string[] = [];
  const shotsDir = join(here, 'screenshots');
  if (existsSync(shotsDir)) {
    for (const name of readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()) {
      const bytes = readFileSync(join(shotsDir, name));
      if (bytes.length > SHOT_MAX_BYTES) problems.push(`screenshots/${name} is ${bytes.length} bytes (max ${SHOT_MAX_BYTES})`);
      const size = imageSize(bytes);
      if (size === null) {
        problems.push(`screenshots/${name}: cannot read pixel size (not a JPEG/PNG header)`);
        continue;
      }
      const longSide = Math.max(size.width, size.height);
      const shortSide = Math.min(size.width, size.height);
      if (longSide > SHOT_LONG_MAX) problems.push(`screenshots/${name} is ${size.width}x${size.height}: long side ${longSide} exceeds ${SHOT_LONG_MAX}`);
      if (shortSide < SHOT_SHORT_MIN) problems.push(`screenshots/${name} is ${size.width}x${size.height}: short side ${shortSide} is under ${SHOT_SHORT_MIN}`);
    }
  }
  if (problems.length > 0) {
    console.error('main.ts: screenshot gate failed (long side <= 1280, short side >= 480, <= 262144 bytes):');
    for (const p of problems) console.error(`  ${p}`);
    console.error('Re-render the screenshots at 1280x800 (see shots.json) and run again.');
    process.exit(1);
  }
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // A deterministic one-line summary of what was handed in: the same entry
  // always prints the same counts, so a changed line means a changed entry.
  const countFiles = (dir: string): number =>
    readdirSync(dir, { withFileTypes: true }).reduce(
      (sum, e) => sum + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1),
      0,
    );
  console.log(
    `main.ts: dossier.json written (${Buffer.byteLength(dossier)} bytes, ` +
      `${countFiles(join(out, 'game'))} game files, ${countFiles(join(out, 'screenshots'))} screenshots)`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same block every make.fun game kit carries ----

/** Every refusal buildDossier would make of `dir` under `caps`, one line each. */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${n(count)})`);
      found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${n(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (directories.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses. */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
