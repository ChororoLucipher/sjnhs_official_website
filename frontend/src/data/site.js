export const school = {
  name: 'San Juan National High School',
  location: 'Casiguran, Sorsogon',
  motto: 'Quality Education for a Better Tomorrow',
}

export const navItems = [
  { label: 'Home', to: '/', icon: 'home' },
  { label: 'About', to: '/about', icon: 'info' },
  {
    label: 'Issuances',
    icon: 'document',
    children: [
      { label: 'Memorandum', to: '/issuances/memorandum' },
      { label: 'Orders', to: '/issuances/orders' },
    ],
  },
  {
    label: 'LINK',
    icon: 'link',
    children: [
      { label: 'Faculty', to: '/faculty' },
    ],
  },
  { label: 'Contact Us', to: '/contact', icon: 'phone' },
]

export const quickLinks = [
  { label: 'School Forms', to: '/school-forms', icon: 'document' },
  { label: 'School Calendar', to: '/school-calendar', icon: 'calendar' },
  { label: 'Achievements', to: '/achievements', icon: 'trophy' },
  { label: 'SHS Programs', to: '/shs-programs', icon: 'graduation' },
]

export const newsPage = { label: 'News & Announcements', to: '/news' }

// Set `url` to turn an icon into a link, e.g. 'https://...' or 'mailto:...'.
export const socialLinks = [
  { label: 'Facebook', icon: 'facebook', url: null },
  { label: 'YouTube', icon: 'youtube', url: null },
  { label: 'Email', icon: 'mail', url: null },
]

const finishedPages = ['/', '/about', '/faculty', '/issuances/memorandum', '/issuances/orders']

// Pages that are linked but do not have content yet.
export const comingSoonPages = [
  ...navItems.flatMap((item) => item.children ?? [item]).filter((page) => !finishedPages.includes(page.to)),
  ...quickLinks,
  newsPage,
]
