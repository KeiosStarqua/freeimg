export interface ParsedArgs {
  _: string[]
  [k: string]: any
}

export function parseArgs(argv: string[]): ParsedArgs {
  const out: ParsedArgs = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') {
      out._.push(...argv.slice(i + 1))
      break
    }
    if (!a.startsWith('--')) {
      out._.push(a)
      continue
    }
    let key = a.slice(2)
    let value: any = true
    let hasValue = false
    const eq = key.indexOf('=')
    if (eq >= 0) {
      value = key.slice(eq + 1)
      key = key.slice(0, eq)
      hasValue = true
    }
    if (!hasValue) {
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('--')) {
        value = next
        i++
      }
    }
    if (key in out) out[key] = Array.isArray(out[key]) ? [...out[key], value] : [out[key], value]
    else out[key] = value
  }
  return out
}

export function stringArg(args: ParsedArgs, name: string): string | undefined {
  const v = args[name]
  if (typeof v === 'string') return v
  if (Array.isArray(v)) {
    const last = v[v.length - 1]
    return typeof last === 'string' ? last : undefined
  }
  return undefined
}

export function listArg(args: ParsedArgs, name: string): string[] {
  const v = args[name]
  if (v === undefined) return []
  return (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string')
}
