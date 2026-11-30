import { randomUUID } from 'node:crypto'
import { v2 as cloudinary } from 'cloudinary'
import { AppError } from '../lib/errors.js'

// Checks the file's real content, not just its name.
export function imageType(buffer) {
  if (buffer.length < 12) return null
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg'
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'image/webp'
  return null
}

const FOLDER = 'sjnhs'

const unavailable = (cause) =>
  Object.assign(new AppError(502, 'PHOTO_SERVICE', 'The photo service is unavailable right now. Try again.'), { cause })

// Photos are private ("authenticated") in Cloudinary. The backend fetches them, so links never reach the browser.
export function createPhotoStore(settings) {
  cloudinary.config({ ...settings, secure: true })

  return {
    upload: (buffer) =>
      new Promise((resolve, reject) => {
        const options = {
          // Newer Cloudinary accounts use asset_folder. Older ones use the path in public_id.
          asset_folder: FOLDER,
          public_id: `${FOLDER}/${randomUUID()}`,
          type: 'authenticated',
          resource_type: 'image',
          transformation: [{ width: 800, height: 800, crop: 'limit' }],
        }
        cloudinary.uploader
          .upload_stream(options, (error, result) => (error ? reject(unavailable(error)) : resolve(result.public_id)))
          .end(buffer)
      }),
    remove: (publicId) => cloudinary.uploader.destroy(publicId, { type: 'authenticated', invalidate: true }),
    async read(publicId) {
      const url = cloudinary.url(publicId, {
        type: 'authenticated',
        sign_url: true,
        format: 'jpg',
        transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
      })
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) }).catch((error) => {
        throw unavailable(error)
      })
      if (!response.ok) throw unavailable(new Error(`Photo status ${response.status}`))
      return Buffer.from(await response.arrayBuffer())
    },
  }
}
