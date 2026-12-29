// @ts-nocheck
// Minimal Freenet websocket connection helper for the media transport. One
// connection carries serialized requests; callers reconnect after timeouts.
const noop = () => {}

export async function openFreenetWs(url, { timeoutMs = 9000, onNotify = noop } = {}) {
  const F = await import('@freenetorg/freenet-stdlib')
  return new Promise((resolve, reject) => {
    let settled = false
    const client = new F.FreenetWsApi(
      new URL(url),
      {
        onContractPut: noop,
        onContractGet: noop,
        onContractUpdate: noop,
        onDelegateResponse: noop,
        onContractNotFound: noop,
        onContractUpdateNotification: (r) => {
          try {
            onNotify(r?.key?.encode?.() ?? null)
          } catch {}
        },
        onErr: () => {},
        onOpen: () => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(client)
        },
        onClose: () => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          reject(Error('Freenet disconnected'))
        },
      },
      '',
    )
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try {
        client.ws?.close()
      } catch {}
      reject(Error('Freenet connection timeout'))
    }, timeoutMs)
  })
}

export async function closeFreenetWs(client) {
  try {
    client?.ws?.close()
  } catch {}
}
