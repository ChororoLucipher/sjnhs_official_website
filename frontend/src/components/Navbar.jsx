import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import logo from '../assets/Sjnhs-logo.png'
import { navItems, school } from '../data/site.js'
import Icon from './Icon.jsx'
import NavDropdown from './NavDropdown.jsx'

function getLinkClass(isActive) {
  const state = isActive
    ? 'bg-linear-to-r from-school-violet to-school-navy text-white xl:ring-2 xl:ring-white xl:shadow-[0_0_0.4rem_0.15rem_rgb(38_9_107/0.35)]'
    : 'text-school-navy hover:bg-school-lavender'
  return `flex items-center gap-[0.6875rem] rounded-full px-5 py-3 text-[1.125rem] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-school-violet xl:mx-[0.25rem] xl:h-[3.5rem] xl:px-[1.25rem] xl:py-0 xl:group-first/item:mx-0 xl:group-first/item:px-[1.5rem] ${state}`
}

function HeaderShape() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1672 136"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 hidden h-[8.5rem] w-full xl:block"
    >
      <path className="fill-school-navy" d="M0 0H1672V100C1450 106 1230 110 1012 112 800 115 600 119 240 132L0 136Z" />
      <path className="fill-school-violet" d="M1672 80V90C1400 102 1200 107 1012 110Z" />
      <path className="fill-school-mist" d="M0 0H1672V82C1450 91 1230 99 1012 106 800 113 600 117 206 120L160 131C100 112 50 92 0 69Z" />
      <path className="fill-school-violet" d="M0 69C50 92 100 112 160 131L145 135C90 125 40 108 0 90Z" />
      <path className="fill-white" d="M0 90C40 108 90 125 150 135 95 132 45 118 0 105Z" />
    </svg>
  )
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="relative z-30 border-b-4 border-school-navy bg-school-mist xl:h-[8.5rem] xl:border-0 xl:bg-transparent">
      <HeaderShape />
      <nav
        aria-label="Main"
        className="relative flex flex-wrap items-center justify-between px-4 py-2 xl:flex-nowrap xl:items-start xl:py-0 xl:pr-[2.6875rem] xl:pl-[6.4375rem]"
      >
        <Link
          to="/"
          onClick={closeMenu}
          className="flex min-w-0 flex-1 items-center gap-3 focus-visible:outline-2 focus-visible:outline-school-violet xl:flex-none xl:items-start xl:gap-0"
        >
          <span className="shrink-0 rounded-full bg-white p-0.5 shadow-[0_0_0.5rem_rgb(61_21_144/0.35)] xl:mt-[0.25rem] xl:flex xl:size-[8.1875rem] xl:items-center xl:justify-center">
            <img src={logo} alt="" width="1060" height="1081" className="h-14 w-auto xl:h-[7.75rem]" />
          </span>
          <span className="leading-tight xl:mt-[1.625rem] xl:ml-[1.125rem] xl:h-[4.375rem] xl:border-l-[0.1875rem] xl:border-school-navy xl:pl-[1.25rem]">
            <span className="block font-condensed text-base font-semibold uppercase sm:text-2xl xl:text-[2.3rem] xl:leading-[2.5rem] xl:whitespace-nowrap">
              {school.name}
            </span>
            <span className="block font-script font-semibold italic xl:text-[1.53rem] xl:leading-[1.6rem]">
              <span aria-hidden="true">– </span>
              {school.location}
            </span>
          </span>
        </Link>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((current) => !current)}
          className="cursor-pointer p-2 focus-visible:outline-2 focus-visible:outline-school-violet xl:hidden"
        >
          <Icon name={menuOpen ? 'close' : 'menu'} className="size-7" />
        </button>

        <ul
          id="main-menu"
          className={`${menuOpen ? 'block' : 'hidden'} w-full pt-2 xl:mt-[1.5rem] xl:flex xl:w-auto xl:items-center xl:pt-0`}
        >
          {navItems.map((item, index) => (
            <li key={item.label} className="group/item xl:flex xl:items-center">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`hidden h-[1.75rem] w-[0.125rem] bg-school-navy xl:block ${index === 1 ? 'ml-[1.4375rem]' : ''}`}
                />
              )}
              {item.children ? (
                <NavDropdown item={item} getLinkClass={getLinkClass} onNavigate={closeMenu} />
              ) : (
                <NavLink to={item.to} end onClick={closeMenu} className={({ isActive }) => getLinkClass(isActive)}>
                  <Icon name={item.icon} className="size-[1.6875rem]" />
                  {item.label}
                </NavLink>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
