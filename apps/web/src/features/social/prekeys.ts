// Per-identity private prekey store for forward-secret inbox messages. Private
// prekeys stay in this browser and are deleted as one-time keys are consumed.
import { b64uDecode, b64uEncode, type PrekeyStore } from '@freeimg/protocol'

const PREFIX = 'freeimg.prekeys.v1:'
const memory = new Map<string, string>()

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) globalThis.localStorage?.removeItem(key)
    else globalThis.localStorage?.setItem(key, value)
  } catch {
    // Fall back to memory when storage is blocked (opaque sandbox, private mode).
  }
  if (value === null) memory.delete(key)
  else memory.set(key, value)
}

export function prekeyStoreFor(owner: string): PrekeyStore {
  return {
    get(key) {
      const encoded = read(PREFIX + owner + ':' + key)
      if (!encoded) return undefined
      try {
        return b64uDecode(encoded)
      } catch {
        return undefined
      }
    },
    set(key, bytes) {
      write(PREFIX + owner + ':' + key, b64uEncode(bytes))
    },
    delete(key) {
      write(PREFIX + owner + ':' + key, null)
    },
  }
}
