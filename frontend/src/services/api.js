export class ApiError extends Error {
  constructor(status, { code = 'ERROR', message, fields = {}, ...extra }) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
    this.extra = extra
  }
}

let onSessionEnd = () => {}
export const setSessionEndHandler = (handler) => {
  onSessionEnd = handler
}

async function request(method, path, body, signal) {
  const isForm = body instanceof FormData
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body && JSON.stringify(body),
      signal,
    })
  } catch {
    throw new ApiError(0, { message: 'Cannot reach the server. Check the connection and try again.' })
  }
  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await response.json() : null
  if (response.ok) return data
  const error = new ApiError(response.status, data?.error ?? { message: 'The server is unavailable. Please try again.' })
  // The login page and the session check handle their own 401 responses.
  if (response.status === 401 && !['/auth/login', '/auth/me'].includes(path)) onSessionEnd(error.message)
  throw error
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body, signal) => request('POST', path, body, signal),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  upload(path, field, file) {
    const form = new FormData()
    form.append(field, file)
    return request('POST', path, form)
  },
}
