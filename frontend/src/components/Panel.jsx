import Icon from './Icon.jsx'

export default function Panel({ title, icon, action, children }) {
  return (
    <section className="flex flex-col overflow-hidden rounded-[0.625rem] bg-white shadow-[0_0.125rem_0.375rem_rgb(90_65_165/0.45)] ring-1 ring-school-lavender">
      <div className="flex min-h-[2.75rem] items-center bg-linear-to-r from-school-navy from-55% to-school-violet px-4 py-2 text-white xl:py-0 xl:pr-[1.5625rem] xl:pl-[1.1875rem]">
        <Icon name={icon} className="size-[2.375rem]" />
        <h2 className="ml-[1.125rem] font-heading text-xl font-bold sm:text-[1.5625rem] xl:leading-none">{title}</h2>
        <div className="ml-auto pl-3">{action}</div>
      </div>
      {children}
    </section>
  )
}
