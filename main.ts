// makefun anchor 2508298ef22ae6c1b3aa510bede866e593f51808 round 34453249
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

async function main(): Promise<void> {
  await mkdir(outDir, { recursive: true });
  await cp(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  await cp(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  await writeFile(join(outDir, 'dossier.json'), dossier);
}

main().catch((err: unknown) => {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exitCode = 1;
    return;
  }
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
