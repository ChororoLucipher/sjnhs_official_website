import PageHeader from '../components/PageHeader.jsx'
import PortraitCard from '../components/PortraitCard.jsx'
import StaffBox from '../components/StaffBox.jsx'
import StaffGrid from '../components/StaffGrid.jsx'
import { officeStaff, operationsHead, principal, teams } from '../data/staff.js'

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About" />
      <div className="mx-auto w-full max-w-7xl px-4 pt-9 pb-12 xl:max-w-[101rem] xl:px-[1.625rem] xl:pt-[3rem]">
        <section className="grid items-center gap-6 lg:grid-cols-[24.375rem_1fr] xl:grid-cols-[31.75rem_1fr] xl:gap-[2rem]">
          <PortraitCard person={principal} />
          <StaffGrid people={officeStaff} className="lg:grid-cols-3" />
        </section>

        <section className="mt-8 xl:mt-[2.45rem]">
          <PortraitCard person={operationsHead} wide />
        </section>

        {teams.map((team) => (
          <section
            key={team.leader.name}
            aria-label={`Team of ${team.leader.name}`}
            className="mt-6 rounded-[0.75rem] bg-school-lavender/55 p-4 xl:mt-[1.8rem] xl:p-[1.3rem]"
          >
            <StaffBox person={team.leader} lead />
            <StaffGrid people={team.members} className="mt-3 lg:grid-cols-4 xl:mt-[1rem]" />
          </section>
        ))}
      </div>
    </>
  )
}
