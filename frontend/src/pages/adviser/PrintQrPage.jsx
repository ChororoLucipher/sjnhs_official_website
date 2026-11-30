import Button from '../../components/Button.jsx'
import LoadState from '../../components/LoadState.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import { sectionName, studentName } from '../../data/options.js'
import useLoad from '../../hooks/useLoad.js'

const PER_SHEET = 12

// On screen this is a list. On paper it is an A4 sheet with 2 x 2 inch QR codes, 12 per page.
export default function PrintQrPage() {
  const load = useLoad('/my-section/qr-codes')

  return (
    <LoadState load={load}>
      {({ section, students }) => {
        const sheets = Math.ceil(students.length / PER_SHEET)
        return (
          <>
            <style>{'@page { size: A4 portrait; margin: 10mm; }'}</style>
            <div className="print:hidden">
              <PageTitle title="Print QR codes" note={`Enrolled students in ${sectionName(section)}`}>
                <Button look="plain" to="/adviser">
                  Back to my section
                </Button>
                {students.length > 0 && <Button onClick={() => window.print()}>Print list</Button>}
              </PageTitle>
            </div>
            <section className="rounded-[0.625rem] border border-school-lavender bg-white p-5 print:border-0 print:p-0">
              <p className="text-school-lilac print:hidden">
                {students.length
                  ? `${students.length} enrolled ${students.length === 1 ? 'student' : 'students'}, ${sheets} ${sheets === 1 ? 'page' : 'pages'}. When printing, choose A4 and Actual size (100%) so each code stays 2 x 2 inches.`
                  : 'No students are enrolled yet.'}
              </p>
              <ul className="mt-3.5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 print:mt-0 print:grid-cols-3 print:gap-0">
                {students.map((student) => (
                  <li
                    key={student.id}
                    className="flex min-w-0 items-center gap-2.5 rounded-[0.625rem] border border-school-lavender p-2.5 print:h-[68mm] print:break-inside-avoid print:flex-col print:justify-center print:gap-0 print:rounded-none print:border-dashed print:border-[#a9a3c9] print:px-[2mm] print:py-[1mm] print:text-center"
                  >
                    <img
                      src={student.qr}
                      alt={`QR code of ${studentName(student)}`}
                      width="600"
                      height="600"
                      className="size-16 shrink-0 print:size-[2in] print:max-w-none"
                    />
                    <div className="min-w-0 print:text-xs print:leading-tight">
                      <b className="block font-semibold break-words print:text-[0.8125rem]">{studentName(student)}</b>
                      <p className="text-sm text-school-lilac print:text-xs print:leading-tight print:text-[#1a1040]">LRN {student.lrn}</p>
                      <p className="hidden print:block">{sectionName(section)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )
      }}
    </LoadState>
  )
}
