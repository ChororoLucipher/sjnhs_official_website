import { Link } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'

export default function MessagePage({ title, message }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="px-4 py-16 xl:px-[6.75rem]">
        <p className="text-lg">{message}</p>
        <Link
          to="/"
          className="mt-8 inline-block rounded-full bg-school-navy px-6 py-3 font-semibold text-white hover:bg-school-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-navy"
        >
          Back to home
        </Link>
      </div>
    </>
  )
}
