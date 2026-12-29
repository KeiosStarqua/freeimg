import test from 'node:test'
import assert from 'node:assert/strict'
import {
  IDENTITY_REFERENCE_BUDGET,
  centeredCrop,
  fitDimensions,
  identityInitials,
  validateReferenceBudget,
} from '../apps/web/src/features/social/avatar.ts'

test('fitDimensions scales within max bounds and never upscales', () => {
  assert.deepEqual(fitDimensions(1000, 500, 256, 256), { width: 256, height: 128 })
  assert.deepEqual(fitDimensions(500, 1000, 256, 256), { width: 128, height: 256 })
  assert.deepEqual(fitDimensions(4000, 1000, 1200, 400), { width: 1200, height: 300 })
  assert.deepEqual(fitDimensions(100, 80, 256, 256), { width: 100, height: 80 })
  assert.deepEqual(fitDimensions(10000, 10, 256, 256), { width: 256, height: 1 })
  assert.throws(() => fitDimensions(0, 10, 100, 100), /positive/)
  assert.throws(() => fitDimensions(10, 10, 0, 100), /positive/)
})

test('centeredCrop picks the largest centered square', () => {
  assert.deepEqual(centeredCrop(800, 600), { x: 100, y: 0, width: 600, height: 600 })
  assert.deepEqual(centeredCrop(600, 800), { x: 0, y: 100, width: 600, height: 600 })
  assert.deepEqual(centeredCrop(1200, 400, 3), { x: 0, y: 0, width: 1200, height: 400 })
})

test('validateReferenceBudget accepts a normal reference and rejects oversized ones', () => {
  const reference = {
    v: 1,
    mode: 'public',
    binding: 'ab'.repeat(32),
    mediaId: 'cd'.repeat(32),
    manifest: { kind: 'manifest', key: 'ef'.repeat(32), len: 512 },
  }
  const bytes = validateReferenceBudget(reference)
  assert.equal(bytes, new TextEncoder().encode(JSON.stringify(reference)).length)
  assert.ok(bytes < IDENTITY_REFERENCE_BUDGET)

  assert.throws(() => validateReferenceBudget({ padding: 'x'.repeat(4096) }), /budget|4096/)
  assert.throws(() => validateReferenceBudget({ note: 'é'.repeat(2049) }), /budget|4096/)
  assert.throws(() => validateReferenceBudget(null), /object/)
  assert.throws(() => validateReferenceBudget([]), /object/)
  assert.ok(validateReferenceBudget({ note: 'é'.repeat(1000) }) > 2000)
})

test('identityInitials falls back cleanly', () => {
  assert.equal(identityInitials('Ada Lovelace'), 'AL')
  assert.equal(identityInitials('alice'), 'A')
  assert.equal(identityInitials('mary-jane watson'), 'MW')
  assert.equal(identityInitials(''), '?')
  assert.equal(identityInitials('   '), '?')
  assert.equal(identityInitials(null), '?')
  assert.equal(identityInitials(undefined), '?')
})
