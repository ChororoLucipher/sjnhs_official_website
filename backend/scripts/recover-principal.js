// For a principal who forgot their password. Run by the user on the server: npm run recover-principal
import { loadConfig } from '../src/config/config.js'
import * as schemas from '../src/lib/schemas.js'
import { createAuthProvider, createRepository } from '../src/services/repository.js'
import { createPrompt } from './prompt.js'

const config = loadConfig()
const repo = createRepository(config.supabase)
const auth = createAuthProvider(config.supabase)
const prompt = createPrompt()

try {
  const principal = (await repo.listProfiles()).find((profile) => profile.role === 'principal' && profile.is_active)
  if (!principal) throw new Error('There is no active principal account.')
  const answer = await prompt.ask(`Type ${principal.email} to reset that password`)
  if (answer.toLowerCase() !== principal.email) throw new Error('The email did not match. Nothing was changed.')
  const password = schemas.password.parse(await prompt.askHidden('Temporary password (at least 10 characters)'))
  await repo.updateProfile(principal.id, { must_change_password: true })
  await auth.setPassword(principal.id, password)
  await repo.deleteUserSessions(principal.id)
  await repo.audit({ action: 'recover_principal', entity: 'profile', entity_id: principal.id })
  console.log('Done. The principal must choose a new password at the next login.')
} catch (error) {
  console.error(error.issues ? error.issues.map((i) => i.message).join('\n') : error.message)
  process.exitCode = 1
} finally {
  prompt.close()
}
