// Creates the principal or a registrar. Run by the user: npm run create-user
import { loadConfig } from '../src/config/config.js'
import * as schemas from '../src/lib/schemas.js'
import { createAccountService } from '../src/services/accountService.js'
import { createAuthProvider, createRepository } from '../src/services/repository.js'
import { createPrompt } from './prompt.js'

const config = loadConfig()
const accounts = createAccountService({ repo: createRepository(config.supabase), auth: createAuthProvider(config.supabase) })
const prompt = createPrompt()

try {
  const role = (await prompt.ask('Role (principal or registrar)')).toLowerCase()
  if (!['principal', 'registrar'].includes(role)) throw new Error('Type principal or registrar.')
  const body = schemas.newUser.parse({
    first_name: await prompt.ask('First name'),
    last_name: await prompt.ask('Last name'),
    email: await prompt.ask('Email'),
    temporary_password: await prompt.askHidden('Temporary password (at least 10 characters)'),
  })
  await accounts.createUser({ ...body, role })
  console.log(`Created the ${role} account. They must choose a new password at first login.`)
} catch (error) {
  console.error(error.issues ? error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n') : error.message)
  process.exitCode = 1
} finally {
  prompt.close()
}
