import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { cn } from '../src/lib/utils.ts'

const root = new URL('..', import.meta.url).pathname
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

const components = [
  'button', 'icon-button', 'input', 'label', 'field', 'card', 'progress',
  'badge', 'alert', 'skeleton', 'separator', 'dialog', 'tooltip', 'toast',
]
const patterns = [
  'empty-state', 'filter-chip', 'upload-dropzone', 'upload-queue-item',
  'media-card', 'media-viewer', 'share-dialog', 'network-status',
]

test('exports point to existing files', () => {
  assert.equal(existsSync(join(root, 'src/styles/theme.css')), true)
  assert.equal(existsSync(join(root, 'src/styles/globals.css')), true)
  assert.equal(pkg.exports['./components/*'], './src/components/*.tsx')
  assert.equal(pkg.exports['./components/*.tsx'], './src/components/*.tsx')
  assert.equal(pkg.exports['./patterns/*'], './src/patterns/*.tsx')
  assert.equal(pkg.exports['./patterns/*.tsx'], './src/patterns/*.tsx')
  for (const name of components) {
    assert.ok(existsSync(join(root, `src/components/${name}.tsx`)), `missing component ${name}`)
  }
  for (const name of patterns) {
    assert.ok(existsSync(join(root, `src/patterns/${name}.tsx`)), `missing pattern ${name}`)
  }
  assert.deepEqual(
    readdirSync(join(root, 'src/components')).filter((n) => n.endsWith('.tsx')).sort(),
    components.map((n) => `${n}.tsx`).sort(),
  )
  assert.deepEqual(
    readdirSync(join(root, 'src/patterns')).filter((n) => n.endsWith('.tsx')).sort(),
    patterns.map((n) => `${n}.tsx`).sort(),
  )
  assert.ok(pkg.exports['./theme.css'] && pkg.exports['./globals.css'] && pkg.exports['./lib/utils'])
  assert.ok(pkg.dependencies['@freeimg/design-tokens'], 'design-tokens dependency missing')
})

test('theme bridges shadcn and component tokens to @freeimg/design-tokens', () => {
  const theme = readFileSync(join(root, 'src/styles/theme.css'), 'utf8')
  const globals = readFileSync(join(root, 'src/styles/globals.css'), 'utf8')
  for (const mapping of [
    '--color-background: var(--f-bg-canvas)',
    '--color-foreground: var(--f-text)',
    '--color-card: var(--f-bg-surface)',
    '--color-primary: var(--f-brand)',
    '--color-primary-foreground: var(--f-on-brand)',
    '--color-muted-foreground: var(--f-text-secondary)',
    '--color-destructive: var(--f-error)',
    '--color-ring: var(--f-focus)',
  ]) {
    assert.ok(theme.includes(mapping), `missing mapping ${mapping}`)
  }
  assert.doesNotMatch(theme, /#[0-9a-fA-F]{3,8}\b/, 'theme.css must not hardcode colors')
  assert.ok(globals.includes('@import "@freeimg/design-tokens/css"'))
  assert.ok(globals.includes('@import "./theme.css"'))
  assert.ok(theme.includes('.fui-button') && theme.includes('.fui-dropzone') && theme.includes('.fui-network-status'))
})

test('theme and app CSS stay on design tokens', () => {
  const theme = readFileSync(join(root, 'src/styles/theme.css'), 'utf8')
  const app = readFileSync(join(root, '../../apps/web/src/styles/app.css'), 'utf8')
  const tokensCss = readFileSync(join(root, '../design-tokens/tokens.css'), 'utf8')
  const defined = new Set([...tokensCss.matchAll(/(--f-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))
  for (const [name, css] of [['theme.css', theme], ['app.css', app]] as const) {
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, `${name} must not hardcode hex colors`)
    assert.doesNotMatch(css, /\b(?:rgba?|hsla?|oklch)\(/, `${name} must not hardcode color functions`)
    assert.doesNotMatch(
      css,
      /^\s*(?:padding|margin|gap)[a-z-]*:[^;]*\b[1-9]\d*(?:\.\d+)?(?:px|rem|em)/m,
      `${name} must not hardcode spacing`,
    )
    assert.doesNotMatch(css, /line-height:[ \t]+(?!var\()/, `${name} must not hardcode line-height`)
    assert.doesNotMatch(
      css,
      /letter-spacing:[ \t]+(?!var\(|normal\b)/,
      `${name} must not hardcode letter-spacing`,
    )
    assert.doesNotMatch(
      css,
      /font-(?:size|weight|family):[ \t]+(?!var\(|inherit\b)/,
      `${name} must not hardcode typography`,
    )
    assert.doesNotMatch(
      css,
      /(?:animation|transition)[^;]*\d+(?:\.\d+)?(?:ms|s)\b/,
      `${name} must not hardcode motion durations`,
    )
    assert.doesNotMatch(css, /border-radius:\s*(?:calc\(|50%|[1-9])/, `${name} must not hardcode radii`)
    assert.doesNotMatch(css, /z-index:\s*[1-9]/, `${name} must not hardcode z-index`)
    for (const match of css.matchAll(/var\((--f-[a-z0-9-]+)/g)) {
      assert.ok(defined.has(match[1]!), `${name} references undefined token ${match[1]}`)
    }
  }
})

test('components.json stays on the Radix style with Phosphor icons', () => {
  const config = JSON.parse(readFileSync(join(root, 'components.json'), 'utf8'))
  assert.equal(config.style, 'radix-nova')
  assert.equal(config.iconLibrary, 'phosphor')
  assert.equal(config.aliases.components, '@freeimg/ui/components')
  assert.equal(config.aliases.patterns, '@freeimg/ui/patterns')
})

test('cn joins truthy class names', () => {
  assert.equal(cn('a', false, undefined, null, 'b'), 'a b')
  assert.equal(cn('fui-button', undefined), 'fui-button')
})
