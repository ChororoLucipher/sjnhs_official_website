import StaffAccounts from '../../components/StaffAccounts.jsx'
import { sectionName } from '../../data/options.js'

const section = { label: 'Section', render: (a) => (a.section ? sectionName(a.section) : 'None') }

export default function AdvisersPage() {
  return <StaffAccounts title="Advisers" word="adviser" path="/advisers" extraColumns={[section]} />
}
