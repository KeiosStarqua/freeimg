// Canonical JSON shared with contracts/social-object/src/canonical.rs.
import { ProtocolError } from './errors.ts'

export const MAX_SAFE_INT = Number.MAX_SAFE_INTEGER

const textEnc = new TextEncoder()
const textDec = new TextDecoder('utf-8', { fatal: true })

export function cmpBytes(a: Uint8Array, b: Uint8Array): number {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}

function wellFormed(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = s.charCodeAt(i + 1)
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false
      i++
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      return false
    }
  }
  return true
}

function writeString(s: string, out: string[]) {
  if (!wellFormed(s)) throw new ProtocolError('INVALID', 'Unpaired surrogate in JSON string')
  let chunk = '"'
  for (const ch of s) {
    const code = ch.codePointAt(0)!
    if (ch === '"') chunk += '\\"'
    else if (ch === '\\') chunk += '\\\\'
    else if (code === 8) chunk += '\\b'
    else if (code === 12) chunk += '\\f'
    else if (code === 10) chunk += '\\n'
    else if (code === 13) chunk += '\\r'
    else if (code === 9) chunk += '\\t'
    else if (code < 0x20) chunk += '\\u' + code.toString(16).padStart(4, '0')
    else chunk += ch
  }
  out.push(chunk + '"')
}

function writeValue(value: unknown, out: string[], depth: number) {
  if (depth > 32) throw new ProtocolError('INVALID', 'JSON nesting too deep')
  if (value === null) {
    out.push('null')
    return
  }
  if (typeof value === 'boolean') {
    out.push(value ? 'true' : 'false')
    return
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new ProtocolError('INVALID', 'Only safe integers are allowed')
    out.push(String(value))
    return
  }
  if (typeof value === 'string') {
    writeString(value, out)
    return
  }
  if (Array.isArray(value)) {
    out.push('[')
    for (let i = 0; i < value.length; i++) {
      if (i) out.push(',')
      writeValue(value[i], out, depth + 1)
    }
    out.push(']')
    return
  }
  if (typeof value === 'object') {
    const proto = Object.getPrototypeOf(value)
    if (proto !== Object.prototype && proto !== null) throw new ProtocolError('INVALID', 'Unsupported JSON value')
    const obj = value as Record<string, unknown>
    const keys = Object.keys(obj).sort((a, b) => cmpBytes(textEnc.encode(a), textEnc.encode(b)))
    out.push('{')
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i]
      const v = obj[key]
      if (v === undefined) throw new ProtocolError('INVALID', 'Undefined JSON value')
      if (i) out.push(',')
      writeString(key, out)
      out.push(':')
      writeValue(v, out, depth + 1)
    }
    out.push('}')
    return
  }
  throw new ProtocolError('INVALID', 'Unsupported JSON value')
}

export function canonicalJson(value: unknown): string {
  const out: string[] = []
  writeValue(value, out, 0)
  return out.join('')
}

export function canonicalBytes(value: unknown): Uint8Array {
  return textEnc.encode(canonicalJson(value))
}

export function parseCanonicalJson(bytes: Uint8Array): unknown {
  let text: string
  try {
    text = textDec.decode(bytes)
  } catch {
    throw new ProtocolError('INVALID', 'State is not valid UTF-8')
  }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new ProtocolError('INVALID', 'State is not valid JSON')
  }
  if (canonicalJson(value) !== text) throw new ProtocolError('INVALID', 'State is not canonical JSON')
  return value
}

export function withoutSignature(value: unknown): Record<string, unknown> {
  if (!isPlainObject(value)) throw new ProtocolError('INVALID', 'Expected object')
  if (!hasOwn(value, 'signature')) throw new ProtocolError('INVALID', 'Missing signature')
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(value)) {
    if (key !== 'signature') out[key] = value[key]
  }
  return out
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key)
}
