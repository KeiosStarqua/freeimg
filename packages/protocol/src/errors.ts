export type ProtocolErrorCode =
  | 'INVALID'
  | 'UNSUPPORTED'
  | 'TOO_LARGE'
  | 'NOT_FOUND'
  | 'OFFLINE'
  | 'TIMEOUT'
  | 'CONFLICT'

export class ProtocolError extends Error {
  code: ProtocolErrorCode
  constructor(code: ProtocolErrorCode, message: string) {
    super(message)
    this.name = 'ProtocolError'
    this.code = code
  }
}

export function assertProtocol(condition: unknown, message: string, code: ProtocolErrorCode = 'INVALID') {
  if (!condition) throw new ProtocolError(code, message)
}
