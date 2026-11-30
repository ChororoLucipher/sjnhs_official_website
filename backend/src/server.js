// Vercel looks for a file named server.js that imports Express and exports the app.
import express from 'express'
import { loadConfig } from './config/config.js'
import { createApp } from './createApp.js'
import { createPhotoStore } from './services/photos.js'
import { createAuthProvider, createRepository } from './services/repository.js'

const config = loadConfig()
const app = express()
createApp(
  {
    config,
    repo: createRepository(config.supabase),
    auth: createAuthProvider(config.supabase),
    photos: createPhotoStore(config.cloudinary),
  },
  app,
)

// Vercel uses the exported app. Everywhere else, listen on a port.
if (!config.behindProxy) app.listen(config.port, () => console.log(`Backend running on port ${config.port}`))

export default app
