import { useEffect, useId, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import Icon from './Icon.jsx'

export default function NavDropdown({ item, getLinkClass, onNavigate }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const buttonRef = useRef(null)
  const menuId = useId()
  const { pathname } = useLocation()
  const containsCurrentPage = item.children.some((child) => child.to === pathname)

  useEffect(() => {
    if (!open) return undefined

    function closeOnOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  function handleBlur(event) {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }

  function handleSelect() {
    setOpen(false)
    onNavigate()
  }

  return (
    <div ref={containerRef} onBlur={handleBlur} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className={`w-full cursor-pointer ${getLinkClass(containsCurrentPage)}`}
      >
        <Icon name={item.icon} className="size-[1.6875rem]" />
        {item.label}
      </button>
      <ul
        id={menuId}
        className={`${open ? 'block' : 'hidden'} overflow-hidden rounded-lg bg-white py-1 xl:absolute xl:left-1/2 xl:mt-1 xl:w-[11.5rem] xl:-translate-x-1/2 xl:shadow-lg xl:ring-1 xl:ring-school-lavender`}
      >
        {item.children.map((child) => (
          <li key={child.to}>
            <NavLink
              to={child.to}
              onClick={handleSelect}
              className={({ isActive }) =>
                `block border-l-4 px-4 py-2.5 font-medium text-school-navy hover:bg-school-lavender focus-visible:bg-school-lavender focus-visible:outline-none ${
                  isActive ? 'border-school-gold' : 'border-transparent'
                }`
              }
            >
              {child.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
