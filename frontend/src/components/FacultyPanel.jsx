import logo from '../assets/Sjnhs-logo.png'
import { school } from '../data/site.js'

// The two-part layout shared by the login and new password pages.
export default function FacultyPanel({ title, note, onSubmit, children }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1.1fr_1fr] xl:-mt-[3.5rem]">
      <div className="flex flex-col justify-center border-b-6 border-school-gold bg-linear-to-br from-school-navy to-school-violet px-6 py-8 text-white lg:px-[8%] lg:py-14 xl:min-h-[44rem] xl:pt-[6rem]">
        <img
          src={logo}
          alt=""
          width="1060"
          height="1081"
          className="size-32 rounded-full bg-white object-contain p-1 xl:size-[10.5rem]"
        />
        <p className="mt-5 font-heading text-4xl font-extrabold xl:text-[3rem]">Faculty and staff</p>
        <p className="mt-2 font-script text-xl font-semibold italic xl:text-[1.6rem]">“{school.motto}”</p>
      </div>
      <form
        onSubmit={onSubmit}
        noValidate
        className="mx-auto w-full max-w-md self-center px-5 py-9 xl:max-w-[32rem] xl:pt-[5rem] xl:text-[1.25rem] xl:[&_button]:text-[1.25rem] xl:[&_input]:text-[1.25rem] xl:[&_label]:text-[1.2rem] xl:[&_p]:text-[1.15rem]"
      >
        <h1 className="font-heading text-[1.75rem] font-bold xl:text-[2.25rem]">{title}</h1>
        <p className="mt-1.5 mb-5 text-school-lilac">{note}</p>
        {children}
      </form>
    </div>
  )
}
