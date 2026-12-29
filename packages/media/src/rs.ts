// @ts-nocheck
// Systematic Reed-Solomon over GF(2^8), primitive polynomial 0x11d
// (interoperability profile fm-rs-gf256-v1). Generator matrix is derived from
// a Vandermonde matrix evaluated at 0..k+m-1, normalized so the first k rows
// are the identity. Any k distinct valid shard indexes reconstruct all n.
import { MediaError } from './errors.ts'

const PRIMITIVE = 0x11d
const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= PRIMITIVE
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]
}
export const gfAdd = (a, b) => a ^ b
export function gfMul(a, b) {
  if (!a || !b) return 0
  return EXP[LOG[a] + LOG[b]]
}
export function gfInv(a) {
  if (!a) throw new MediaError('INVALID', 'GF inverse of zero')
  return EXP[255 - LOG[a]]
}
export const gfDiv = (a, b) => (a ? gfMul(a, gfInv(b)) : 0)

export function gfMatrixInvert(rows) {
  const k = rows.length
  const a = rows.map((r, i) => [...r, ...Array.from({ length: k }, (_, j) => (i === j ? 1 : 0))])
  for (let col = 0; col < k; col++) {
    let pivot = col
    while (pivot < k && !a[pivot][col]) pivot++
    if (pivot === k) throw new MediaError('INVALID', 'Singular matrix')
    if (pivot !== col) [a[pivot], a[col]] = [a[col], a[pivot]]
    const inv = gfInv(a[col][col])
    for (let j = 0; j < 2 * k; j++) a[col][j] = gfMul(a[col][j], inv)
    for (let r = 0; r < k; r++) {
      if (r === col || !a[r][col]) continue
      const f = a[r][col]
      for (let j = 0; j < 2 * k; j++) a[r][j] ^= gfMul(f, a[col][j])
    }
  }
  return a.map((r) => r.slice(k))
}

/** V×V^-1 normalized generator matrix (k+m rows, k cols). */
export function generatorMatrix(k, m) {
  if (!Number.isInteger(k) || k < 1 || k > 255 || !Number.isInteger(m) || m < 0 || k + m > 255)
    throw new MediaError('INVALID', 'Invalid RS stripe shape')
  const n = k + m
  const v = []
  for (let i = 0; i < n; i++) {
    const row = []
    for (let j = 0; j < k; j++) row.push(j === 0 ? 1 : gfPow(i, j))
    v.push(row)
  }
  const inv = gfMatrixInvert(v.slice(0, k))
  const g = []
  for (let i = 0; i < n; i++) {
    const row = []
    for (let c = 0; c < k; c++) {
      let acc = 0
      for (let j = 0; j < k; j++) acc ^= gfMul(v[i][j], inv[j][c])
      row.push(acc)
    }
    g.push(row)
  }
  return g
}
function gfPow(base, exp) {
  let r = 1
  let b = base
  let e = exp
  while (e > 0) {
    if (e & 1) r = gfMul(r, b)
    b = gfMul(b, b)
    e >>= 1
  }
  return r
}

/** Encode k data shards into m parity shards (systematic). */
export function encodeParity(data, m) {
  const k = data.length
  if (!Number.isInteger(k) || k < 1 || !Number.isInteger(m) || m < 0 || m > 2 || m > k)
    throw new MediaError('INVALID', 'Invalid RS stripe shape')
  if (!data.length) throw new MediaError('INVALID', 'No data shards')
  const len = data[0].length
  if (!len || !data.every((d) => d.length === len)) throw new MediaError('INVALID', 'Shard length mismatch')
  const g = generatorMatrix(k, m)
  const parity = []
  for (let r = 0; r < m; r++) {
    const row = g[k + r]
    const out = new Uint8Array(len)
    for (let i = 0; i < k; i++) {
      const coeff = row[i]
      if (!coeff) continue
      const src = data[i]
      for (let j = 0; j < len; j++) out[j] ^= gfMul(coeff, src[j])
    }
    parity.push(out)
  }
  return parity
}

/**
 * Reconstruct missing shards from any k distinct valid shards.
 * present: Map<index, Uint8Array> with 0..k-1 data indexes and k..k+m-1 parity indexes.
 * Returns Map with all n shards (original present entries reused).
 */
export function reconstruct(k, m, present) {
  const n = k + m
  if (!Number.isInteger(k) || k < 1 || k > 8 || !Number.isInteger(m) || m < 0 || m > 2 || m > k)
    throw new MediaError('INVALID', 'Invalid RS stripe shape')
  const sorted = [...present.keys()].filter((i) => Number.isInteger(i) && i >= 0 && i < n).sort((a, b) => a - b)
  if (sorted.length < k) throw new MediaError('INSUFFICIENT_SHARDS', 'Not enough valid shards to reconstruct stripe')
  if (new Set(sorted).size !== sorted.length || present.size !== sorted.length)
    throw new MediaError('INVALID', 'Duplicate or invalid shard index')
  const len = present.get(sorted[0]).length
  for (const i of sorted) if (present.get(i).length !== len) throw new MediaError('INVALID', 'Shard length mismatch')
  const g = generatorMatrix(k, m)
  const sub = sorted.slice(0, k).map((i) => g[i])
  const inv = gfMatrixInvert(sub)
  const out = new Map()
  for (const i of sorted.slice(0, k)) out.set(i, present.get(i))
  for (let target = 0; target < n; target++) {
    if (out.has(target)) continue
    // coefficients = g[target] * inv; value = sum_s coeff[s] * present[sorted[s]]
    const row = []
    for (let s = 0; s < k; s++) {
      let acc = 0
      for (let c = 0; c < k; c++) acc ^= gfMul(g[target][c], inv[c][s])
      row.push(acc)
    }
    const shard = new Uint8Array(len)
    for (let s = 0; s < k; s++) {
      const coeff = row[s]
      if (!coeff) continue
      const src = present.get(sorted[s])
      for (let j = 0; j < len; j++) shard[j] ^= gfMul(coeff, src[j])
    }
    out.set(target, shard)
  }
  return out
}

/** Convenience: encode data shards + parity as one ordered array. */
export function erasureEncode(data, m) {
  if (data.length !== 1 && m > 2) throw new MediaError('INVALID', 'Too many parity shards')
  return [...data, ...encodeParity(data, m)]
}
