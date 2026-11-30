import { Link } from 'react-router'
import { quickLinks } from '../data/site.js'
import Icon from './Icon.jsx'
import Panel from './Panel.jsx'

export default function QuickLinks() {
  return (
    <Panel title="Quick Links" icon="link">
      <ul className="grid flex-1 grid-cols-2 gap-3 p-3 sm:grid-cols-4 xl:gap-[0.5rem] xl:px-[0.5625rem] xl:pt-[0.625rem] xl:pb-[0.6875rem]">
        {quickLinks.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="flex h-full min-h-[7.25rem] flex-col items-center justify-center gap-[0.375rem] rounded-[0.75rem] bg-school-lavender px-3 py-3 text-center text-[1.125rem] leading-[1.25rem] font-medium [word-spacing:100vw] transition-colors hover:bg-school-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-navy xl:py-0"
            >
              <Icon name={link.icon} className="size-[2.875rem]" />
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
