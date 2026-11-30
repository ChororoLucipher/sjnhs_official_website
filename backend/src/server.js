import { createApp } from './app.js'
import { loadConfig } from './config/config.js'
import { createPhotoStore } from './services/photos.js'
import { createAuthProvider, createRepository } from './services/repository.js'

const config = loadConfig()
const app = createApp({
  config,
  repo: createRepository(config.supabase),
  auth: createAuthProvider(config.supabase),
  photos: createPhotoStore(config.cloudinary),
})

app.listen(config.port, () => console.log(`Backend running on port ${config.port}`))
