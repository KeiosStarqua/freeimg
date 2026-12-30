import test from 'node:test'
import assert from 'node:assert/strict'
import { serve } from '../tools/dev-server/server.ts'

test('dev server enforces origin, token and forwards media requests', async () => {
  const calls: string[] = []
  const client = {
    async mediaPut(p: any) {
      calls.push('media.put')
      return { key: 'ok-key', idempotent: false, echo: p?.ref?.kind }
    },
    async mediaGet(p: any) {
      calls.push('media.get')
      return { state: p?.ref?.key || 'state', params: 'params' }
    },
    async socialPut(p: any) {
      calls.push('social.put:' + p?.params)
      return { key: 'social-key', idempotent: false }
    },
    async socialUpdate(p: any) {
      calls.push('social.update:' + p?.state)
      return { key: 'social-key' }
    },
    async socialGet(p: any) {
      calls.push('social.get:' + p?.params)
      return { state: null }
    },
  }
  const server = await serve({ port: 0, client, quiet: true })
  const base = 'http://127.0.0.1:' + server.address()!.port
  try {
    const page = await fetch(base + '/')
    assert.equal(page.status, 200)
    const csp = page.headers.get('content-security-policy') || ''
    assert.match(csp, /script-src 'self'/)
    assert.match(csp, /connect-src 'self' https:\/\/i\.imgur\.com/)
    const html = await page.text()
    const token = html.match(/<meta name="freeimg-token" content="([0-9a-f]{64})">/)?.[1]
    assert.ok(token, 'shell carries a session token')
    assert.match(html, /<script[^>]+src="\/assets\/[A-Za-z0-9_.-]+\.js"/, 'shell loads the local bundle')

    const body = JSON.stringify({ ref: { kind: 1 }, params: 'cA', state: 'cw' })
    const headers = { 'Content-Type': 'application/json', 'x-freeimg': token }

    const badToken = await fetch(base + '/media/put', {
      method: 'POST',
      headers: { ...headers, 'x-freeimg': '0'.repeat(64) },
      body,
    })
    assert.equal(badToken.status, 403)

    const badOrigin = await fetch(base + '/media/put', {
      method: 'POST',
      headers: { ...headers, origin: 'http://evil.example' },
      body,
    })
    assert.equal(badOrigin.status, 403)

    const wrongType = await fetch(base + '/media/put', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'text/plain' },
      body,
    })
    assert.equal(wrongType.status, 415)

    const put = await fetch(base + '/media/put', { method: 'POST', headers, body })
    assert.equal(put.status, 200)
    assert.deepEqual(await put.json(), { key: 'ok-key', idempotent: false, echo: 1 })

    const get = await fetch(base + '/media/get', { method: 'POST', headers, body })
    assert.equal(get.status, 200)
    assert.deepEqual(await get.json(), { state: 'state', params: 'params' })
    assert.deepEqual(calls, ['media.put', 'media.get'])

    const socialBody = JSON.stringify({ params: 'cA', state: 'cw' })
    const socialPut = await fetch(base + '/social/put', { method: 'POST', headers, body: socialBody })
    assert.equal(socialPut.status, 200)
    assert.deepEqual(await socialPut.json(), { key: 'social-key', idempotent: false })
    const socialUpdate = await fetch(base + '/social/update', { method: 'POST', headers, body: socialBody })
    assert.equal(socialUpdate.status, 200)
    assert.deepEqual(await socialUpdate.json(), { key: 'social-key' })
    const socialGet = await fetch(base + '/social/get', { method: 'POST', headers, body: socialBody })
    assert.equal(socialGet.status, 200)
    assert.deepEqual(await socialGet.json(), { state: null })
    const socialBadToken = await fetch(base + '/social/get', {
      method: 'POST',
      headers: { ...headers, 'x-freeimg': '0'.repeat(64) },
      body: socialBody,
    })
    assert.equal(socialBadToken.status, 403)
    assert.deepEqual(calls, [
      'media.put',
      'media.get',
      'social.put:cA',
      'social.update:cw',
      'social.get:cA',
    ])
  } finally {
    await new Promise((ok) => server.close(ok))
  }
})
