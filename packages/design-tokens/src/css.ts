import type { DesignTokens, ThemeName } from './tokens.ts';

// Renders the framework-free semantic CSS consumed by Freeimg from the compiled DTCG tokens.
const PREFIX = '--f-';

const PRIMITIVE_GROUPS: readonly [string, string][] = [
  ['typography.fontFamily', 'font'],
  ['typography.fontSizes', 'text'],
  ['typography.lineHeights', 'leading'],
  ['typography.letterSpacing', 'tracking'],
  ['typography.fontWeights', 'weight'],
  ['spacing', 'space'],
  ['radii', 'radius'],
  ['layout', ''],
  ['motion.duration', 'duration'],
  ['motion.easing', 'ease'],
  ['zIndex', 'z'],
];

const kebab = (value: string): string =>
  value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const declaration = (name: string, value: string | number, indent = '  '): string =>
  `${indent}${PREFIX}${name}: ${value};`;

const group = (root: unknown, path: string): Record<string, string | number> => {
  let node: unknown = root;
  for (const segment of path.split('.')) {
    if (!node || typeof node !== 'object' || !(segment in node)) {
      throw new Error(`missing token group ${path}`);
    }
    node = (node as Record<string, unknown>)[segment];
  }
  return node as Record<string, string | number>;
};

const themeDeclarations = (
  name: ThemeName,
  tokens: DesignTokens,
  includeOverlay: boolean,
  indent = '  ',
): string[] => [
  `${indent}color-scheme: ${tokens.themeColorSchemes[name]};`,
  ...Object.entries(tokens.themeColors[name]).map(([key, value]) =>
    declaration(kebab(key), value, indent),
  ),
  ...(includeOverlay ? [declaration('overlay', tokens.effects.overlay, indent)] : []),
  declaration(
    'shadow',
    name === 'light' ? tokens.effects.shadowLight : tokens.effects.shadowDark,
    indent,
  ),
];

export function renderTokensCss(tokens: DesignTokens): string {
  const lines: string[] = [
    '/* Freeimg Design System v1.0 — semantic tokens; no framework required. */',
    ':root, [data-theme="dark"] {',
    ...themeDeclarations('dark', tokens, true),
    '}',
    '[data-theme="light"] {',
    ...themeDeclarations('light', tokens, true),
    '}',
    ':root {',
    ...PRIMITIVE_GROUPS.flatMap(([path, prefix]) =>
      Object.entries(group(tokens, path)).map(([key, value]) =>
        declaration(prefix ? `${prefix}-${kebab(key)}` : kebab(key), value),
      ),
    ),
    '}',
    '@media (prefers-color-scheme: light) {',
    '  :root:not([data-theme]) {',
    ...themeDeclarations('light', tokens, false, '    '),
    '  }',
    '}',
    '@media (prefers-reduced-motion: reduce) {',
    '  :root {',
    ...Object.keys(tokens.motion.duration).map(key =>
      declaration(`duration-${kebab(key)}`, '0ms', '    '),
    ),
    '  }',
    '}',
    `.freeimg :focus-visible { outline: 2px solid var(${PREFIX}focus); outline-offset: 3px; }`,
    `.freeimg { color: var(${PREFIX}text); background: var(${PREFIX}bg-canvas); font-family: var(${PREFIX}font-sans); }`,
    '',
  ];
  return lines.join('\n');
}
