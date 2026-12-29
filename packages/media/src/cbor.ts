// @ts-nocheck
// Minimal strict deterministic CBOR (RFC 8949 core deterministic profile).
// Supports only the subset FreeMedia v1 needs: unsigned ints, byte/text
// strings, arrays, maps with string keys, false/true/null. Definite lengths,
// canonical map key ordering, no floats/tags/indefinite items/duplicates/
// trailing bytes, bounded depth and item counts. Re-encoding a decoded value
// must reproduce the exact input bytes (checked by callers).
import { MediaError } from './errors.ts'

const MAX_DEPTH = 16
const MAX_ITEMS = 200000
const MAX_UINT = Number.MAX_SAFE_INTEGER
const textEnc = new TextEncoder()
const textDec = new TextDecoder('utf-8', { fatal: true })

const bad = (msg) => {
  throw new MediaError('INVALID', 'Invalid CBOR: ' + msg)
}

function encodeHead(major, value) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_UINT) bad('uint out of range')
  const m = major << 5
  if (value < 24) return Uint8Array.of(m | value)
  if (value <= 0xff) return Uint8Array.of(m | 24, value)
  if (value <= 0xffff) return Uint8Array.of(m | 25, value >>> 8, value & 0xff)
  if (value <= 0xffffffff)
    return Uint8Array.of(m | 26, (value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff)
  const hi = Math.floor(value / 0x100000000)
  const lo = value >>> 0
  return Uint8Array.of(
    m | 27,
    (hi >>> 24) & 0xff,
    (hi >>> 16) & 0xff,
    (hi >>> 8) & 0xff,
    hi & 0xff,
    (lo >>> 24) & 0xff,
    (lo >>> 16) & 0xff,
    (lo >>> 8) & 0xff,
    lo & 0xff,
  )
}
const concat = (parts) => {
  let total = 0
  for (const p of parts) total += p.length
  const out = new Uint8Array(total)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
const isBytes = (v) => v instanceof Uint8Array || ArrayBuffer.isView(v)

function encodeValue(v, depth, out) {
  if (depth > MAX_DEPTH) bad('too deep')
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v) || v < 0) bad('only unsigned safe integers are allowed')
    out.push(encodeHead(0, v))
    return
  }
  if (typeof v === 'boolean') {
    out.push(Uint8Array.of(v ? 0xf5 : 0xf4))
    return
  }
  if (v === null) {
    out.push(Uint8Array.of(0xf6))
    return
  }
  if (typeof v === 'string') {
    const bytes = textEnc.encode(v)
    out.push(encodeHead(3, bytes.length), bytes)
    return
  }
  if (isBytes(v)) {
    const bytes = v instanceof Uint8Array ? v : new Uint8Array(v.buffer, v.byteOffset, v.byteLength)
    out.push(encodeHead(2, bytes.length), bytes)
    return
  }
  if (Array.isArray(v)) {
    out.push(encodeHead(4, v.length))
    for (const item of v) encodeValue(item, depth + 1, out)
    return
  }
  if (v instanceof Map) {
    const entries = [...v.entries()]
    if (!entries.every(([k]) => typeof k === 'string')) bad('map keys must be text')
    encodeMap(entries, depth, out)
    return
  }
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    encodeMap(Object.entries(v), depth, out)
    return
  }
  bad('unsupported value type')
}

function encodeMap(entries, depth, out) {
  if (new Set(entries.map(([k]) => k)).size !== entries.length) bad('duplicate map key')
  const encoded = entries.map(([k, val]) => {
    const kb = encodeValueToBytes(k, depth + 1)
    const vb = encodeValueToBytes(val, depth + 1)
    return [kb, vb]
  })
  encoded.sort((a, b) => cmpBytes(a[0], b[0]))
  out.push(encodeHead(5, encoded.length))
  for (const [kb, vb] of encoded) out.push(kb, vb)
}
function cmpBytes(a, b) {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}
function encodeValueToBytes(v, depth) {
  const out = []
  encodeValue(v, depth, out)
  return concat(out)
}

export function encode(v) {
  const out = []
  encodeValue(v, 0, out)
  return concat(out)
}

class Reader {
  constructor(bytes) {
    this.b = bytes
    this.at = 0
    this.items = 0
  }
  byte() {
    if (this.at >= this.b.length) bad('truncated')
    return this.b[this.at++]
  }
  take(n) {
    if (!Number.isSafeInteger(n) || n < 0 || this.at + n > this.b.length) bad('truncated')
    const out = this.b.subarray(this.at, this.at + n)
    this.at += n
    return out
  }
  head() {
    const first = this.byte()
    const major = first >> 5
    const ai = first & 31
    let value
    if (ai < 24) value = ai
    else if (ai === 24) value = this.byte()
    else if (ai === 25) {
      const b = this.take(2)
      value = b[0] * 256 + b[1]
    } else if (ai === 26) {
      const b = this.take(4)
      value = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0
    } else if (ai === 27) {
      const b = this.take(8)
      const hi = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0
      const lo = ((b[4] << 24) | (b[5] << 16) | (b[6] << 8) | b[7]) >>> 0
      value = hi * 0x100000000 + lo
      if (!Number.isSafeInteger(value)) bad('integer exceeds safe range')
    } else bad('indefinite or reserved length')
    // Reject non-minimal integer encodings.
    if (ai === 24 && value < 24) bad('non-canonical length')
    if (ai === 25 && value <= 0xff) bad('non-canonical length')
    if (ai === 26 && value <= 0xffff) bad('non-canonical length')
    if (ai === 27 && value <= 0xffffffff) bad('non-canonical length')
    return { major, value }
  }
  value(depth) {
    if (depth > MAX_DEPTH) bad('too deep')
    if (++this.items > MAX_ITEMS) bad('too many items')
    const { major, value } = this.head()
    if (major === 0) return value
    if (major === 1) bad('negative integers are not allowed')
    if (major === 2) return Uint8Array.from(this.take(value))
    if (major === 3) {
      const bytes = this.take(value)
      try {
        return textDec.decode(bytes)
      } catch {
        return bad('invalid UTF-8')
      }
    }
    if (major === 4) {
      if (value > MAX_ITEMS - this.items) bad('too many items')
      const arr = []
      for (let i = 0; i < value; i++) arr.push(this.value(depth + 1))
      return arr
    }
    if (major === 5) {
      if (value > MAX_ITEMS - this.items) bad('too many items')
      const entries = []
      let prev = null
      for (let i = 0; i < value; i++) {
        this.items++
        const start = this.at
        const { major: km } = this.peekHead()
        if (km !== 3) bad('map keys must be text')
        const k = this.value(depth + 1)
        const keyBytes = this.b.subarray(start, this.at)
        if (prev && cmpBytes(prev, keyBytes) >= 0) bad('map keys not in canonical order')
        prev = Uint8Array.from(keyBytes)
        const v = this.value(depth + 1)
        entries.push([k, v])
      }
      const obj = {}
      for (const [k, v] of entries) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') bad('forbidden map key')
        Object.defineProperty(obj, k, { value: v, enumerable: true, writable: false, configurable: true })
      }
      return obj
    }
    if (major === 7) {
      if (value === 20) return false
      if (value === 21) return true
      if (value === 22) return null
      bad('unsupported simple value')
    }
    bad('unsupported major type ' + major)
  }
  peekHead() {
    const save = this.at
    const h = this.head()
    this.at = save
    return h
  }
}

export function decode(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  const r = new Reader(bytes)
  const value = r.value(0)
  if (r.at !== bytes.length) bad('trailing bytes')
  return value
}

/** Decode and require that re-encoding reproduces the exact bytes. */
export function decodeCanonical(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  const value = decode(bytes)
  const again = encode(value)
  if (again.length !== bytes.length || again.some((b, i) => b !== bytes[i])) bad('not canonical')
  return value
}
