import jwt from 'jsonwebtoken'

const ALGORITHM = 'HS256'
const NAMES = { issuer: 'sjnhs-backend', audience: 'sjnhs-system' }

// `id` is a random value. The database keeps only its hash, so a JWT alone is never enough.
export const signToken = (secret, { userId, role, id, expiresAt }) =>
  jwt.sign({ role, exp: Math.floor(expiresAt.getTime() / 1000) }, secret, {
    ...NAMES,
    algorithm: ALGORITHM,
    subject: userId,
    jwtid: id,
  })

// Returns { claims } or { problem: 'expired' | 'invalid' }.
export function readToken(secret, token, { ignoreExpiration = false } = {}) {
  try {
    const claims = jwt.verify(token, secret, { ...NAMES, algorithms: [ALGORITHM], ignoreExpiration })
    const complete = [claims.sub, claims.jti, claims.role].every((v) => typeof v === 'string' && v) && Number.isInteger(claims.exp)
    return complete ? { claims } : { problem: 'invalid' }
  } catch (error) {
    return { problem: error instanceof jwt.TokenExpiredError ? 'expired' : 'invalid' }
  }
}
