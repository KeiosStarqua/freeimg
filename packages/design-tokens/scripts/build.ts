import { readFile, readdir, writeFile } from 'node:fs/promises';
import { compileTokenFiles, type TokenFile } from '../src/dtcg.ts';
import { renderTokensCss } from '../src/css.ts';
import { designTokensFromCompiled, renderTokensTs } from '../src/ts.ts';

// DTCG JSON in `tokens/` is the single source of truth; outputs are generated from it.
const tokensDir = new URL('../tokens/', import.meta.url);
const files: TokenFile[] = [];

const readJson = async (target: URL): Promise<unknown> =>
  JSON.parse(await readFile(target, 'utf8')) as unknown;

for (const entry of (await readdir(tokensDir, { withFileTypes: true })).sort((a, b) =>
  a.name.localeCompare(b.name),
)) {
  if (!entry.isFile() || !entry.name.endsWith('.json') || entry.name === 'config.json') continue;
  files.push({ name: `tokens/${entry.name}`, data: await readJson(new URL(entry.name, tokensDir)) });
}

const themesDir = new URL('themes/', tokensDir);
for (const entry of (await readdir(themesDir, { withFileTypes: true })).sort((a, b) =>
  a.name.localeCompare(b.name),
)) {
  if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
  files.push({
    name: `tokens/themes/${entry.name}`,
    data: await readJson(new URL(entry.name, themesDir)),
  });
}

const compiled = compileTokenFiles(files, await readJson(new URL('config.json', tokensDir)));
const design = designTokensFromCompiled(compiled);
const outputs: { target: URL; content: string }[] = [
  { target: new URL('../src/tokens.ts', import.meta.url), content: renderTokensTs(compiled) },
  { target: new URL('../tokens.css', import.meta.url), content: renderTokensCss(design) },
];

const check = process.argv.includes('--check');
if (check) {
  let stale = false;
  for (const { target, content } of outputs) {
    if ((await readFile(target, 'utf8').catch(() => '')) !== content) {
      console.error(`Out of date: ${target.pathname}`);
      stale = true;
    }
  }
  if (stale) {
    console.error('Run `pnpm --filter @freeimg/design-tokens build` and commit the result.');
    process.exit(1);
  }
  console.log('design-tokens outputs are up to date');
} else {
  for (const { target, content } of outputs) await writeFile(target, content);
  console.log(`design-tokens outputs written (${outputs.map(o => o.target.pathname).join(', ')})`);
}
