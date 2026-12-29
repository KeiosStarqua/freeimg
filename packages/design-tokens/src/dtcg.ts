// DTCG token compiler: loads `tokens/*.json`, validates the token graph, resolves aliases and
// exposes the compiled tree to the TypeScript and CSS generators. Adapted from Freecord.

export const STANDARD_TYPES = [
  'color',
  'dimension',
  'duration',
  'fontFamily',
  'fontWeight',
  'number',
] as const;

// DTCG has no raw CSS expression or array types; custom types keep overlay/shadow values exact.
export const CUSTOM_TYPES = ['css', 'colorList', 'numberList', 'stringList'] as const;

export type TokenType = (typeof STANDARD_TYPES)[number] | (typeof CUSTOM_TYPES)[number];
export const TOKEN_TYPES: readonly TokenType[] = [...STANDARD_TYPES, ...CUSTOM_TYPES];

export interface TokenFile {
  name: string;
  data: unknown;
}

export interface TokenConfig {
  defaultTheme: string;
  themeNames: string[];
  themeColorSchemes: Record<string, 'dark' | 'light'>;
}

export interface CompiledToken {
  kind: 'token';
  type: TokenType;
  value: unknown;
  path: string[];
}

export interface CompiledGroup {
  kind: 'group';
  children: Record<string, CompiledNode>;
  path: string[];
}

export type CompiledNode = CompiledToken | CompiledGroup;

export interface CompiledTokens {
  root: CompiledGroup;
  config: TokenConfig;
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const ALIAS_RE = /^\{([^{}]+)\}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isTokenNode(value: unknown): value is Record<string, unknown> & { $value: unknown } {
  return isPlainObject(value) && '$value' in value;
}

function fail(context: string, message: string): never {
  throw new Error(`${context}: ${message}`);
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function mergeRaw(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
  trail: string,
  origin: string,
): void {
  for (const [key, value] of Object.entries(source)) {
    const here = `${origin}: ${trail ? `${trail}.` : ''}${key}`;
    if (key.startsWith('$')) {
      if (!['$description', '$type', '$extensions'].includes(key)) {
        fail(here, `unsupported DTCG property ${key}`);
      }
      if (key in target && !deepEqual(target[key], value)) {
        fail(here, `conflicting ${key}`);
      }
      target[key] = value;
      continue;
    }
    if (!isPlainObject(value)) fail(here, 'token or group must be a JSON object');
    const existing = target[key];
    if (existing === undefined) {
      target[key] = value;
      continue;
    }
    if (!isPlainObject(existing)) fail(here, 'conflicts with a non-group value');
    if (isTokenNode(existing) || isTokenNode(value)) fail(here, 'duplicate token definition');
    mergeRaw(existing, value, trail ? `${trail}.${key}` : key, origin);
  }
}

function parseConfig(data: unknown): TokenConfig {
  if (!isPlainObject(data)) fail('config.json', 'must be a JSON object');
  const allowed = ['defaultTheme', 'themeNames', 'themeColorSchemes'];
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) fail('config.json', `unknown key ${key}`);
  }
  const { defaultTheme, themeNames, themeColorSchemes } = data;
  if (typeof defaultTheme !== 'string' || defaultTheme.length === 0) {
    fail('config.json', 'defaultTheme must be a non-empty string');
  }
  if (
    !Array.isArray(themeNames) ||
    themeNames.length === 0 ||
    !themeNames.every(name => typeof name === 'string' && name.length > 0)
  ) {
    fail('config.json', 'themeNames must be a non-empty string array');
  }
  if (new Set(themeNames).size !== themeNames.length) {
    fail('config.json', 'themeNames must be unique');
  }
  if (!themeNames.includes(defaultTheme)) {
    fail('config.json', `defaultTheme ${defaultTheme} is not in themeNames`);
  }
  if (!isPlainObject(themeColorSchemes)) {
    fail('config.json', 'themeColorSchemes must be an object');
  }
  const colorSchemeKeys = Object.keys(themeColorSchemes);
  if (colorSchemeKeys.length !== themeNames.length || !themeNames.every(n => colorSchemeKeys.includes(n))) {
    fail('config.json', 'themeColorSchemes must contain exactly the themeNames');
  }
  for (const name of themeNames) {
    const scheme = themeColorSchemes[name];
    if (scheme !== 'dark' && scheme !== 'light') {
      fail('config.json', `themeColorSchemes.${name} must be "dark" or "light"`);
    }
  }
  return {
    defaultTheme,
    themeNames: [...(themeNames as string[])],
    themeColorSchemes: { ...(themeColorSchemes as Record<string, 'dark' | 'light'>) },
  };
}

function parsePath(alias: string, context: string): string[] {
  const segments = alias.split('.');
  if (segments.some(segment => segment.length === 0)) {
    fail(context, `invalid alias ${alias}`);
  }
  return segments;
}

function lookupRaw(root: Record<string, unknown>, path: string[], context: string): unknown {
  let current: unknown = root;
  for (let index = 0; index < path.length; index++) {
    const segment = path[index]!;
    if (!isPlainObject(current) || segment.startsWith('$') || !(segment in current)) {
      fail(context, `alias target {${path.join('.')}} does not exist`);
    }
    current = current[segment];
    if (isTokenNode(current) && index < path.length - 1) {
      fail(context, `alias target {${path.join('.')}} traverses a token`);
    }
  }
  return current;
}

function resolveValue(value: unknown, stack: string[], root: Record<string, unknown>, context: string): unknown {
  if (typeof value === 'string') {
    const match = ALIAS_RE.exec(value);
    if (!match) return value;
    const targetPath = match[1]!;
    const segments = parsePath(targetPath, context);
    const node = lookupRaw(root, segments, context);
    if (!isTokenNode(node)) fail(context, `alias target {${targetPath}} is not a token`);
    if (stack.includes(targetPath)) {
      fail(context, `circular alias ${[...stack, targetPath].join(' -> ')}`);
    }
    return resolveValue(node.$value, [...stack, targetPath], root, context);
  }
  if (Array.isArray(value)) {
    return value.map(item => resolveValue(item, stack, root, context));
  }
  if (isPlainObject(value)) {
    const resolved: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      resolved[key] = resolveValue(item, stack, root, context);
    }
    return resolved;
  }
  return value;
}

function validateColor(value: unknown, context: string): void {
  if (typeof value === 'string') {
    if (!HEX_RE.test(value)) fail(context, `invalid color ${JSON.stringify(value)}`);
    return;
  }
  if (!isPlainObject(value)) fail(context, 'color must be a hex string or DTCG color object');
  if (value.colorSpace !== 'srgb') fail(context, 'color.colorSpace must be "srgb"');
  const components = value.components;
  if (
    !Array.isArray(components) ||
    components.length !== 3 ||
    !components.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1)
  ) {
    fail(context, 'color.components must be three numbers between 0 and 1');
  }
  if (typeof value.alpha !== 'number' || !Number.isFinite(value.alpha) || value.alpha < 0 || value.alpha > 1) {
    fail(context, 'color.alpha must be a number between 0 and 1');
  }
  if (value.hex !== undefined && (typeof value.hex !== 'string' || !HEX_RE.test(value.hex))) {
    fail(context, 'color.hex must be a hex string');
  }
  for (const key of Object.keys(value)) {
    if (!['colorSpace', 'components', 'alpha', 'hex'].includes(key)) {
      fail(context, `unknown color property ${key}`);
    }
  }
}

function validateUnitObject(value: unknown, units: readonly string[], context: string, kind: string): void {
  if (!isPlainObject(value)) fail(context, `${kind} must be an object with value and unit`);
  for (const key of Object.keys(value)) {
    if (key !== 'value' && key !== 'unit') fail(context, `unknown ${kind} property ${key}`);
  }
  if (typeof value.value !== 'number' || !Number.isFinite(value.value)) {
    fail(context, `${kind}.value must be a finite number`);
  }
  if (typeof value.unit !== 'string' || !units.includes(value.unit)) {
    fail(context, `${kind}.unit must be one of ${units.join(', ')}`);
  }
}

function validateValue(type: TokenType, value: unknown, context: string): void {
  switch (type) {
    case 'color':
      validateColor(value, context);
      return;
    case 'dimension':
      validateUnitObject(value, ['px', '%', 'rem', 'em', 'dvh', 'vw', 'vh'], context, 'dimension');
      return;
    case 'duration':
      validateUnitObject(value, ['ms', 's'], context, 'duration');
      return;
    case 'fontWeight':
      if (
        (typeof value !== 'number' || !Number.isFinite(value)) &&
        !(typeof value === 'string' && value.length > 0)
      ) {
        fail(context, 'fontWeight must be a number or a non-empty keyword');
      }
      return;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        fail(context, 'number token must be a finite number');
      }
      return;
    case 'fontFamily':
      if (
        typeof value !== 'string' &&
        !(Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string'))
      ) {
        fail(context, 'fontFamily must be a string or string array');
      }
      return;
    case 'css':
      if (typeof value !== 'string') fail(context, 'css token must be a string');
      return;
    case 'colorList':
      if (!Array.isArray(value) || value.length === 0) fail(context, 'colorList must be a non-empty array');
      value.forEach((item, index) => validateColor(item, `${context}[${index}]`));
      return;
    case 'numberList':
      if (
        !Array.isArray(value) ||
        !value.every(item => typeof item === 'number' && Number.isFinite(item))
      ) {
        fail(context, 'numberList must be an array of finite numbers');
      }
      return;
    case 'stringList':
      if (!Array.isArray(value) || !value.every(item => typeof item === 'string')) {
        fail(context, 'stringList must be an array of strings');
      }
      return;
  }
}

function compileNode(
  raw: Record<string, unknown>,
  path: string[],
  inheritedType: string | undefined,
  root: Record<string, unknown>,
  origin: string,
): CompiledNode {
  const context = `${origin}: ${path.join('.')}`;
  const ownType = raw.$type;
  if (ownType !== undefined && typeof ownType !== 'string') fail(context, '$type must be a string');
  const type = ownType ?? inheritedType;
  if (isTokenNode(raw)) {
    if (type === undefined) fail(context, 'token is missing $type');
    if (!TOKEN_TYPES.includes(type as TokenType)) fail(context, `unsupported $type ${type}`);
    for (const key of Object.keys(raw)) {
      if (!key.startsWith('$')) fail(context, `token has child ${key}; tokens cannot contain groups`);
    }
    const rawValue = raw.$value;
    const resolved = resolveValue(rawValue, [path.join('.')], root, context);
    validateValue(type as TokenType, resolved, context);
    return { kind: 'token', type: type as TokenType, value: resolved, path };
  }
  const children: Record<string, CompiledNode> = {};
  for (const [key, child] of Object.entries(raw)) {
    if (key.startsWith('$')) continue;
    if (!isPlainObject(child)) fail(context, `${key} must be an object`);
    children[key] = compileNode(child, [...path, key], type, root, origin);
  }
  return { kind: 'group', children, path };
}

function assertSameThemeShape(root: CompiledGroup, config: TokenConfig): void {
  const themesNode = root.children.themes;
  if (!themesNode || themesNode.kind !== 'group') fail('tokens', 'missing themes group');
  for (const key of Object.keys(themesNode.children)) {
    if (!config.themeNames.includes(key)) fail('tokens', `theme ${key} is not in config.json themeNames`);
  }
  let reference: { keys: string[]; types: string[] } | undefined;
  for (const name of config.themeNames) {
    const theme = themesNode.children[name];
    if (!theme || theme.kind !== 'group') fail('tokens', `missing theme ${name}`);
    const tokens = Object.values(theme.children);
    if (tokens.some(token => token.kind !== 'token' || token.type !== 'color')) {
      fail(`tokens: themes.${name}`, 'themes may only contain color tokens');
    }
    const keys = Object.keys(theme.children);
    const types = tokens.map(token => (token as CompiledToken).type);
    const expected = reference;
    if (expected) {
      if (
        keys.length !== expected.keys.length ||
        keys.some((key, index) => key !== expected.keys[index]) ||
        types.some((type, index) => type !== expected.types[index])
      ) {
        fail(`tokens: themes.${name}`, `shape does not match themes.${config.themeNames[0]}`);
      }
    } else {
      reference = { keys, types };
    }
  }
}

export function compileTokenFiles(files: TokenFile[], configData: unknown): CompiledTokens {
  const config = parseConfig(configData);
  const rawRoot: Record<string, unknown> = {};
  for (const file of files) {
    if (!isPlainObject(file.data)) fail(file.name, 'token file must be a JSON object');
    mergeRaw(rawRoot, file.data, '', file.name);
  }
  const root = compileNode(rawRoot, [], undefined, rawRoot, 'tokens') as CompiledGroup;
  if (root.kind !== 'group') fail('tokens', 'root must be a group');
  assertSameThemeShape(root, config);
  return { root, config };
}

export function groupToJs(node: CompiledNode): unknown {
  if (node.kind === 'token') return tokenToJs(node);
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(node.children)) {
    result[key] = groupToJs(child);
  }
  return result;
}

export function colorToHex(value: unknown): string {
  if (typeof value === 'string') return value;
  const color = value as { colorSpace: string; components: number[]; alpha: number; hex?: string };
  if (color.hex) return color.hex;
  const toByte = (component: number): string =>
    Math.round(component * 255)
      .toString(16)
      .padStart(2, '0');
  const hex = `#${toByte(color.components[0]!)}${toByte(color.components[1]!)}${toByte(color.components[2]!)}`;
  const alpha = Math.round((color.alpha ?? 1) * 255);
  return alpha === 255 ? hex : `${hex}${alpha.toString(16).padStart(2, '0')}`;
}

export function tokenToJs(token: CompiledToken): unknown {
  const value = token.value;
  switch (token.type) {
    case 'color':
      return colorToHex(value);
    case 'dimension':
    case 'duration': {
      const unit = value as { value: number; unit: string };
      return `${unit.value}${unit.unit}`;
    }
    case 'fontWeight':
    case 'number':
      return value as number;
    case 'fontFamily':
      return Array.isArray(value) ? value.join(', ') : (value as string);
    case 'css':
      return value as string;
    case 'colorList':
      return (value as unknown[]).map(colorToHex);
    case 'numberList':
      return [...(value as number[])];
    case 'stringList':
      return [...(value as string[])];
  }
}

export function getChildGroup(group: CompiledGroup, key: string, source: string): CompiledGroup {
  const child = group.children[key];
  if (!child || child.kind !== 'group') fail(source, `missing group ${key}`);
  return child;
}

export function getChild(group: CompiledGroup, key: string, source: string): CompiledNode {
  const child = group.children[key];
  if (!child) fail(source, `missing token ${key}`);
  return child;
}
