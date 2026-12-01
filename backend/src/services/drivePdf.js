import { AppError } from '../lib/errors.js'

const FILE_LINK = /^https:\/\/drive\.google\.com\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,100})(?:[/?#]|$)/
const KEY = /^[A-Za-z0-9_-]{1,100}$/
const FIRST_BYTES = 1024
const WAIT_MS = 8000

// Returns { fileId, link } with a clean link, or null when it is not a Google Drive file link.
export function parseDriveLink(value) {
  const fileId = FILE_LINK.exec(value.trim())?.[1]
  if (!fileId) return null
  const key = new URL(value.trim()).searchParams.get('resourcekey')
  const resourceKey = key && KEY.test(key) ? key : null
  return { fileId, resourceKey, link: `https://drive.google.com/file/d/${fileId}/view${resourceKey ? `?resourcekey=${resourceKey}` : ''}` }
}

const unavailable = (cause) =>
  Object.assign(new AppError(502, 'DRIVE', 'Google Drive did not answer, so the file could not be checked. Try again.'), { cause })

async function readStart(response) {
  const reader = response.body.getReader()
  let bytes = Buffer.alloc(0)
  while (bytes.length < FIRST_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    bytes = Buffer.concat([bytes, value])
  }
  await reader.cancel().catch(() => {})
  return bytes.subarray(0, FIRST_BYTES)
}

// Reads only the start of the file, the way any visitor would, without logging in.
// Returns 'pdf', 'other', or 'private' when the public cannot open it.
export function createDriveChecker({ fetch: get = fetch } = {}) {
  return async function checkPdf({ fileId, resourceKey }) {
    // The address is fixed and only the checked file id is added, so this cannot reach another site.
    const url = new URL('https://drive.usercontent.google.com/download')
    url.search = new URLSearchParams({ export: 'download', confirm: 't', id: fileId, ...(resourceKey && { resourcekey: resourceKey }) })
    try {
      const response = await get(url, {
        headers: { Range: `bytes=0-${FIRST_BYTES - 1}` },
        redirect: 'manual',
        signal: AbortSignal.timeout(WAIT_MS),
      })
      if (response.status === 429 || response.status >= 500) throw new Error(`Drive status ${response.status}`)
      // A login page, or no such file.
      if (!response.ok || response.headers.get('content-type')?.startsWith('text/html')) {
        await response.body?.cancel().catch(() => {})
        return 'private'
      }
      return (await readStart(response)).includes('%PDF-') ? 'pdf' : 'other'
    } catch (error) {
      throw unavailable(error)
    }
  }
}
