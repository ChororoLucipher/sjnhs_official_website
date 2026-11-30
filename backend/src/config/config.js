const REQUIRED = [
  'SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_SECRET_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'FRONTEND_ORIGIN',
  'JWT_SECRET',
]

// Reads settings from the running process. Reports missing names, never values.
export function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((name) => !env[name])
  if (missing.length) throw new Error(`Missing settings: ${missing.join(', ')}`)

  if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must have at least 32 characters.')

  return {
    port: Number(env.PORT) || 5000,
    frontendOrigin: env.FRONTEND_ORIGIN,
    behindProxy: Boolean(env.VERCEL), // Vercel sets this itself.
    jwtSecret: env.JWT_SECRET,
    secureCookies: env.FRONTEND_ORIGIN.startsWith('https://'),
    supabase: { url: env.SUPABASE_URL, publishableKey: env.SUPABASE_PUBLISHABLE_KEY, secretKey: env.SUPABASE_SECRET_KEY },
    cloudinary: {
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    },
  }
}
