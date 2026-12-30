import { readFile, stat } from 'node:fs/promises'
import { decodeShareToken, parseFreeimgRoute, parseShareInput } from '@freeimg/core'

export async function loadReferenceInput(input: string): Promise<Record<string, unknown>> {
  const text = String(input || '').trim()
  if (!text) throw new Error('Missing share link, token or reference')
  if (text.startsWith('{')) return JSON.parse(text)
  if (await stat(text).then((s) => s.isFile()).catch(() => false)) {
    return JSON.parse(await readFile(text, 'utf8'))
  }
  let route = null
  try {
    route = parseFreeimgRoute(text)
  } catch {}
  if (route?.name === 'media') return decodeShareToken(route.token)
  return parseShareInput(text)
}
