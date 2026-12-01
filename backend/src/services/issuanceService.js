import { badRequest, notFound } from '../lib/errors.js'
import { parseDriveLink } from './drivePdf.js'

const LINK_MESSAGES = {
  other: 'This file is not a PDF.',
  private: 'The public cannot open this file. In Google Drive, choose Share, then Anyone with the link.',
}
const wrong = (field, message) => badRequest('Please check the highlighted fields.', { fields: { [field]: message } })

export function createIssuanceService({ repo, checkPdf }) {
  async function checkNumber({ type, year, number }, ownId) {
    const existing = await repo.findIssuance({ type, year, number })
    if (existing && existing.id !== ownId) throw wrong('number', 'This number is already used for this type and year.')
  }

  // Returns the clean link. A link that is already saved is not checked again.
  async function checkLink(value, savedLink) {
    const parsed = parseDriveLink(value)
    if (!parsed) throw wrong('link', 'Paste a Google Drive file link that starts with https://drive.google.com/file/d/')
    if (parsed.link === savedLink) return savedLink
    const kind = await checkPdf(parsed)
    if (kind !== 'pdf') throw wrong('link', LINK_MESSAGES[kind])
    return parsed.link
  }

  return {
    list: (type) => repo.listIssuances(type),

    async add(user, details) {
      await checkNumber(details)
      const link = await checkLink(details.link)
      const added = await repo.insertIssuance({ ...details, link, created_by: user.id })
      await repo.audit({ actor_id: user.id, action: 'create', entity: 'issuance', entity_id: added.id })
      return added
    },

    async update(user, id, details) {
      const current = await repo.getIssuance(id)
      if (!current) throw notFound('This issuance is no longer on the list.')
      await checkNumber(details, id)
      const link = await checkLink(details.link, current.link)
      await repo.updateIssuance(id, { ...details, link })
      await repo.audit({ actor_id: user.id, action: 'update', entity: 'issuance', entity_id: id })
    },

    async remove(user, id) {
      const removed = await repo.deleteIssuance(id)
      if (!removed) throw notFound('This issuance is no longer on the list.')
      const { type, year, number, title, link } = removed
      await repo.audit({ actor_id: user.id, action: 'delete', entity: 'issuance', entity_id: id, details: { type, year, number, title, link } })
    },
  }
}
