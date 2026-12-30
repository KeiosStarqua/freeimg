import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { defaultTheme, designTokens, tokensCss, themeColors, themeNames } from '../src/index.ts';
import { compileTokenFiles, type TokenFile } from '../src/dtcg.ts';
import { designTokensFromCompiled, renderTokensTs } from '../src/ts.ts';

async function loadCompiled(): Promise<ReturnType<typeof compileTokenFiles>> {
  const tokensDir = new URL('../tokens/', import.meta.url);
  const files: TokenFile[] = [];
  for (const entry of await readdir(tokensDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json') || entry.name === 'config.json') continue;
    files.push({
      name: `tokens/${entry.name}`,
      data: JSON.parse(await readFile(new URL(entry.name, tokensDir), 'utf8')),
    });
  }
  const themesDir = new URL('themes/', tokensDir);
  for (const entry of await readdir(themesDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    files.push({
      name: `tokens/themes/${entry.name}`,
      data: JSON.parse(await readFile(new URL(entry.name, themesDir), 'utf8')),
    });
  }
  const config = JSON.parse(await readFile(new URL('config.json', tokensDir), 'utf8'));
  return compileTokenFiles(files, config);
}

test('dark default theme and complete semantic palettes', (): void => {
  assert.equal(defaultTheme, 'dark');
  assert.deepEqual([...themeNames], ['dark', 'light']);
  const keys = Object.keys(themeColors.dark);
  for (const name of themeNames) {
    assert.deepEqual(Object.keys(themeColors[name]), keys, name);
    for (const value of Object.values(themeColors[name])) {
      assert.match(value, /^#[0-9a-f]{6}$/i, `${name} color ${value}`);
    }
  }
});

test('generated outputs match committed files and DTCG sources', async (): Promise<void> => {
  const compiled = await loadCompiled();
  assert.deepEqual(designTokensFromCompiled(compiled), designTokens);
  const read = (name: string): Promise<string> =>
    readFile(new URL(`../${name}`, import.meta.url), 'utf8');
  assert.equal(await read('src/tokens.ts'), renderTokensTs(compiled));
  assert.equal(await read('tokens.css'), tokensCss);
});

test('generated CSS exposes semantic variables, theme media and reduced motion', (): void => {
  const css = tokensCss;
  for (const [name, value] of Object.entries(themeColors.dark)) {
    assert.ok(css.includes(`--f-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}: ${value};`));
  }
  assert.ok(css.includes('[data-theme="light"] {'));
  assert.ok(css.includes('@media (prefers-color-scheme: light) {'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce) {'));
  assert.ok(css.includes('--f-duration-fast: 120ms;'));
  assert.ok(css.includes('--f-duration-fast: 0ms;'));
  assert.ok(css.includes('--f-duration-pulse: 1400ms;'));
  assert.ok(css.includes('--f-duration-pulse: 0ms;'));
  assert.ok(css.includes('--f-target: 44px;'));
  for (const token of [
    '--f-hairline: 1px;',
    '--f-leading-none: 1;',
    '--f-leading-snug: 1.4;',
    '--f-tracking-tighter: -0.03em;',
    '--f-tracking-wider: 0.06em;',
    '--f-ease-in-out: cubic-bezier(.4,0,.6,1);',
    '--f-ease-linear: linear;',
    '--f-z-base: 1;',
  ]) {
    assert.ok(css.includes(token), `missing ${token}`);
  }
});

const config = {
  defaultTheme: 'dark',
  themeNames: ['dark'],
  themeColorSchemes: { dark: 'dark' },
};
const theme = { themes: { dark: { bg: { $type: 'color', $value: '#112233' } } } };

test('DTCG compiler resolves aliases and rejects invalid token graphs', (): void => {
  const compiled = compileTokenFiles(
    [
      {
        name: 'test.json',
        data: {
          spacing: {
            md: { $type: 'dimension', $value: { value: 16, unit: 'px' } },
            alias: { $type: 'dimension', $value: '{spacing.md}' },
          },
          ...theme,
        },
      },
    ],
    config,
  );
  const spacing = compiled.root.children.spacing as { children: Record<string, { value: unknown }> };
  assert.deepEqual(spacing.children.alias.value, { value: 16, unit: 'px' });

  assert.throws(
    () =>
      compileTokenFiles(
        [
          {
            name: 'cycle.json',
            data: { a: { $type: 'dimension', $value: '{b}' }, b: { $type: 'dimension', $value: '{a}' }, ...theme },
          },
        ],
        config,
      ),
    /circular alias/,
  );
  assert.throws(
    () =>
      compileTokenFiles(
        [{ name: 'bad.json', data: { a: { $type: 'color', $value: '#nope' }, ...theme } }],
        config,
      ),
    /invalid color/,
  );
  assert.throws(
    () =>
      compileTokenFiles(
        [
          { name: 'a.json', data: { a: { $type: 'number', $value: 1 }, ...theme } },
          { name: 'b.json', data: { a: { $type: 'number', $value: 2 } } },
        ],
        config,
      ),
    /duplicate token/,
  );
});
