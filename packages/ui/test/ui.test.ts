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
  assert.ok(pkg.dependencies['@fimgur/design-tokens'], 'design-tokens dependency missing')
})

test('theme bridges shadcn and component tokens to @fimgur/design-tokens', () => {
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
  assert.ok(globals.includes('@import "@fimgur/design-tokens/css"'))
  assert.ok(globals.includes('@import "./theme.css"'))
  assert.ok(theme.includes('.fui-button') && theme.includes('.fui-dropzone') && theme.includes('.fui-network-status'))
})

test('components.json stays on the Radix style with Phosphor icons', () => {
  const config = JSON.parse(readFileSync(join(root, 'components.json'), 'utf8'))
  assert.equal(config.style, 'radix-nova')
  assert.equal(config.iconLibrary, 'phosphor')
  assert.equal(config.aliases.components, '@fimgur/ui/components')
  assert.equal(config.aliases.patterns, '@fimgur/ui/patterns')
})

test('cn joins truthy class names', () => {
  assert.equal(cn('a', false, undefined, null, 'b'), 'a b')
  assert.equal(cn('fui-button', undefined), 'fui-button')
})
