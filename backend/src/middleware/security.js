import { createHash, randomBytes } from 'node:crypto'
import { AppError, badRequest, forbidden, unauthorized } from '../lib/errors.js'
import { readToken, signToken } from '../lib/jwt.js'

export const SESSION_COOKIE = 'sjnhs_session'
const SESSION_HOURS = 10
const GUARD_SESSION_HOURS = 14 // Covers the whole school day at the gate.
const IDLE_MINUTES = 30 // Guards are never logged out for being idle.
const RENEW_AFTER_SECONDS = 60
export const hashToken = (token) => createHash('sha256').update(token).digest('hex')

// The JWT in the cookie is short, and is renewed while the user is active, up to the end of the session.
function sendToken(res, config, user, id, sessionEnds) {
  const idleEnds = new Date(Date.now() + IDLE_MINUTES * 60 * 1000)
  const expires = user.role === 'guard' || idleEnds > sessionEnds ? sessionEnds : idleEnds
  const token = signToken(config.jwtSecret, { userId: user.id, role: user.role, id, expiresAt: expires })
  res.cookie(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: config.secureCookies, path: '/', expires })
}

export async function startSession(res, repo, user, config) {
  const id = randomBytes(32).toString('base64url')
  const hours = user.role === 'guard' ? GUARD_SESSION_HOURS : SESSION_HOURS
  const expires = new Date(Date.now() + hours * 3600 * 1000)
  await repo.createSession({ token_hash: hashToken(id), user_id: user.id, expires_at: expires.toISOString() })
  sendToken(res, config, user, id, expires)
}

// Ends the session even when its JWT has just expired.
export async function endSession(req, res, repo, config) {
  const { claims } = readToken(config.jwtSecret, req.cookies[SESSION_COOKIE], { ignoreExpiration: true })
  if (claims) await repo.deleteSession(hashToken(claims.jti))
  res.clearCookie(SESSION_COOKIE, { path: '/' })
}

// Blocks changes sent from other websites.
export const sameOrigin = (allowedOrigin) => (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (req.get('origin') !== allowedOrigin) return next(forbidden('This request came from an unknown website.'))
  return next()
}

// Two checks: the JWT must be signed by this backend and unexpired, and its session must still exist in the database.
export const requireUser = (repo, config, { allowPasswordChange = false } = {}) => async (req, res, next) => {
  const token = req.cookies[SESSION_COOKIE]
  if (!token) throw unauthorized()
  const { claims, problem } = readToken(config.jwtSecret, token)
  if (problem === 'expired') throw unauthorized('You were logged out because the system was not used for a while. Please log in again.')
  if (problem) throw unauthorized('Please log in again.')
  const session = await repo.getSession(hashToken(claims.jti))
  if (!session || new Date(session.expires_at) <= new Date()) throw unauthorized('Your session ended. Please log in again.')
  if (session.user_id !== claims.sub) throw unauthorized('Please log in again.')
  const user = await repo.getProfile(session.user_id)
  if (!user?.is_active) throw unauthorized('This account is inactive.')
  if (user.role !== claims.role) throw unauthorized('Please log in again.')
  if (user.must_change_password && !allowPasswordChange) {
    throw new AppError(403, 'PASSWORD_CHANGE_REQUIRED', 'Choose a new password first.')
  }
  req.user = user
  if (user.role !== 'guard' && Date.now() / 1000 - claims.iat >= RENEW_AFTER_SECONDS) {
    sendToken(res, config, user, claims.jti, new Date(session.expires_at))
  }
  next()
}

export const requireRole = (...roles) => (req, res, next) =>
  next(roles.includes(req.user.role) ? undefined : forbidden())

export function parse(schema, value) {
  const result = schema.safeParse(value ?? {})
  if (result.success) return result.data
  const fields = {}
  for (const issue of result.error.issues) fields[issue.path.join('.')] ??= issue.message
  throw badRequest('Please check the highlighted fields.', { fields })
}

// Express finds error handlers by their four arguments.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.code === 'LIMIT_FILE_SIZE') error = badRequest('The file is larger than 5 MB.')
  if (error.type === 'entity.parse.failed') error = badRequest('The request could not be read.')
  if (error.type === 'entity.too.large') error = badRequest('The request is too large.')
  const known = error instanceof AppError
  if (!known || error.status >= 500) console.error('Request failed:', req.method, req.path, error.cause?.message ?? error.message)
  const status = known ? error.status : 500
  const hidden = !known || status === 500
  return res.status(status).json({
    error: {
      code: hidden ? 'SERVER_ERROR' : error.code,
      message: hidden ? 'Something went wrong. Please try again.' : error.message,
      ...(hidden ? {} : error.extra),
    },
  })
}
