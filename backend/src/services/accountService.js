import { badRequest, notFound, unauthorized } from '../lib/errors.js'

export function createAccountService({ repo, auth }) {
  return {
    // Reads the profile while the password is being checked. It is used only if they belong to the same user.
    async logIn(email, password) {
      const [verified, profile] = await Promise.all([auth.verifyPassword(email, password), repo.getProfileByEmail(email)])
      if (!verified || profile?.id !== verified.userId || !profile.is_active) {
        await verified?.closed
        throw unauthorized('The email or password is incorrect.')
      }
      return { user: profile, closed: verified.closed }
    },

    async changeOwnPassword(user, newPassword) {
      const same = await auth.verifyPassword(user.email, newPassword)
      await same?.closed
      if (same) throw badRequest('Choose a password different from the current one.')
      await auth.setPassword(user.id, newPassword)
      await repo.updateProfile(user.id, { must_change_password: false })
      await repo.deleteUserSessions(user.id)
      await repo.audit({ actor_id: user.id, action: 'change_password', entity: 'profile', entity_id: user.id })
    },

    async createUser({ first_name, last_name, email, temporary_password, role, actorId = null }) {
      const id = await auth.createUser(email, temporary_password)
      try {
        const profile = await repo.insertProfile({ id, first_name, last_name, email, role, created_by: actorId })
        await repo.audit({ actor_id: actorId, action: `create_${role}`, entity: 'profile', entity_id: id })
        return profile
      } catch (error) {
        await auth.deleteUser(id).catch(() => console.error('Unfinished account was not removed:', id))
        throw error
      }
    },

    // Changes an account only when it has the expected role.
    async setActive(actor, id, role, isActive) {
      const profile = await repo.getProfile(id)
      if (profile?.role !== role) throw notFound('Account not found.')
      await repo.updateProfile(id, { is_active: isActive })
      if (!isActive) await repo.deleteUserSessions(id)
      await repo.audit({ actor_id: actor.id, action: isActive ? 'activate' : 'deactivate', entity: 'profile', entity_id: id })
    },

    async resetPassword(principal, id, temporaryPassword) {
      if (id === principal.id) throw badRequest('You cannot reset your own password here.')
      if (!(await repo.getProfile(id))) throw notFound('User not found.')
      await repo.updateProfile(id, { must_change_password: true })
      await auth.setPassword(id, temporaryPassword)
      await repo.deleteUserSessions(id)
      await repo.audit({ actor_id: principal.id, action: 'reset_password', entity: 'profile', entity_id: id })
    },
  }
}
