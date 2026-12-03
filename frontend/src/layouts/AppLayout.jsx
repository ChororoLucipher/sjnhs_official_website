import { NavLink, Outlet, useLocation } from 'react-router'
import logo from '../assets/Sjnhs-logo.png'
import Button from '../components/Button.jsx'
import LoadingScreen from '../components/LoadingScreen.jsx'
import Notice from '../components/Notice.jsx'
import Tag from '../components/Tag.jsx'
import { roleLabels, sectionName } from '../data/options.js'
import { school } from '../data/site.js'
import { useAuth } from '../hooks/useAuth.js'
import useIdleLogout from '../hooks/useIdleLogout.js'
import useLogOut from '../hooks/useLogOut.js'
import RoleGate from './RoleGate.jsx'

const menus = {
  registrar: [
    ['Dashboard', '/registrar'],
    ['Students', '/registrar/students'],
    ['Add student', '/registrar/add-student'],
    ['Import students', '/registrar/import'],
    ['Advisers', '/registrar/advisers'],
    ['Sections', '/registrar/sections'],
    ['School years', '/registrar/school-years'],
    ['Update profile', '/registrar/profile'],
  ],
  adviser: [
    ['My section', '/adviser'],
    ['Enroll students', '/adviser/enroll'],
    ['Add student', '/adviser/add-student'],
    ['Print QR codes', '/adviser/qr-codes'],
    ['Update profile', '/adviser/profile'],
  ],
  principal: [
    ['Dashboard', '/principal'],
    ['Attendance', '/principal/attendance'],
    ['No-class days', '/principal/no-class-days'],
    ['Issuances', '/principal/issuances'],
    ['Guards', '/principal/guards'],
    ['Reset passwords', '/principal/passwords'],
  ],
}

function AppFrame({ role }) {
  const { user, schoolYear, section } = useAuth()
  const { state } = useLocation()
  const { busy: loggingOut, error: logOutError, logOut } = useLogOut()
  useIdleLogout()

  return (
    <div className="min-h-screen bg-school-mist font-sans text-[#1a1040] print:block print:min-h-0 print:bg-white lg:grid lg:grid-cols-[14.75rem_minmax(0,1fr)]">
      {loggingOut && <LoadingScreen message="Logging out…" />}
      <nav aria-label="System" className="flex gap-1 overflow-x-auto bg-school-navy p-2 text-white lg:block lg:px-3 lg:py-5 print:hidden">
        <div className="mb-3 hidden items-center gap-2.5 border-b border-white/20 px-2 pb-4.5 lg:flex">
          <img src={logo} alt="" width="1060" height="1081" className="h-11.5 w-auto rounded-full bg-white p-0.5" />
          <span className="font-condensed leading-tight font-semibold uppercase">{school.name}</span>
        </div>
        {menus[role].map(([label, to]) => (
          <NavLink
            key={to}
            to={to}
            end={to === `/${role}`}
            className={({ isActive }) =>
              `block rounded-lg border-l-4 px-3.5 py-2.5 whitespace-nowrap hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-school-gold ${
                isActive ? 'border-school-gold bg-white/15 font-semibold' : 'border-transparent font-medium'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-school-lavender bg-white px-4 py-3 sm:px-7 print:hidden">
          <Tag>{schoolYear ? `Active school year: ${schoolYear.name}` : 'No active school year'}</Tag>
          <div className="flex items-center gap-3">
            <p className="text-sm text-school-lilac sm:text-right">
              <b className="block text-[0.9375rem] font-semibold text-school-navy">
                {user.first_name} {user.last_name}
              </b>
              {roleLabels[user.role]}
              {section && `, ${sectionName(section)}`}
            </p>
            <Button look="plain" size="small" onClick={logOut}>
              Log out
            </Button>
          </div>
        </header>
        <main className="px-4 pt-6 pb-12 sm:px-7 print:p-0">
          {logOutError && <Notice tone="bad">You are still logged in. {logOutError.message}</Notice>}
          {state?.notice && <Notice tone={state.tone ?? 'good'}>{state.notice}</Notice>}
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default function AppLayout({ role }) {
  return (
    <RoleGate role={role}>
      <AppFrame role={role} />
    </RoleGate>
  )
}
