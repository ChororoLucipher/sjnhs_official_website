import event1 from '../assets/images/event1.jpg'
import event2 from '../assets/images/event2.jpg'
import event3 from '../assets/images/event3.jpg'

// The homepage banner and the event pages both use this list.
// `focus` is the part of the photo kept in view when it is cropped (CSS object-position).
// Facts with no value yet (null) are not shown.
export const events = [
  {
    slug: 'national-reading-month',
    titleLead: 'National',
    titleAccent: 'Reading Month',
    subtitle: 'Celebrating the Love of Reading',
    description: 'San Juan National High School celebrates National Reading Month with colorful gowns and costumes.',
    image: event1,
    imageAlt: 'Group in colorful gowns and costumes posing together in front of a two-storey school building',
    focus: '50% 66%',
    pageFocus: '50% 95%',
    facts: [
      ['Event', 'National Reading Month celebration'],
      ['Date', null],
      ['Place', null],
      ['Who joined', null],
      ['Winners', null],
    ],
    story: [
      'San Juan National High School came together for its National Reading Month celebration.',
      'Dressed in colorful gowns and costumes, the participants gathered for a group photo in front of the school building.',
    ],
  },
  {
    slug: 'teachers-day',
    titleLead: 'SJNHS',
    titleAccent: 'Teachers’ Day',
    subtitle: 'Honoring Our Teachers',
    description: 'San Juan National High School honors the teachers and staff who serve its learners every day.',
    image: event2,
    imageAlt: 'Group in matching blue and white shirts posing together outside a building',
    focus: '50% 50%',
    pageFocus: '50% 58%',
    facts: [
      ['Event', 'Teachers’ Day celebration'],
      ['Date', null],
      ['Place', null],
      ['Who joined', 'Teachers and staff of SJNHS'],
      ['Certificate received', null],
    ],
    story: [
      'The teachers and staff of San Juan National High School came together to celebrate Teachers’ Day.',
      'Dressed in matching blue and white shirts, they gathered for a group photo, with one of them proudly holding a certificate. The school thanks every teacher for the patience, hard work and care they give to each learner.',
    ],
  },
  {
    slug: 'zonal-meet-2026',
    titleLead: '2026',
    titleAccent: 'Zonal Meet',
    subtitle: 'Wellness Through Sports',
    description: 'SJNHS badminton players and coaches receive their certificates at the 2026 Zonal Meet.',
    image: event3,
    imageAlt: 'Badminton players holding certificates beside their coaches in front of the 2026 Zonal Meet banner',
    focus: '50% 42%',
    pageFocus: '50% 46%',
    facts: [
      ['Event', '2026 Zonal Meet'],
      ['Theme', '“Championing Mental Wellness Through Sports”'],
      ['Date', 'October 2026'],
      ['Place', null],
      ['Sport', 'Badminton'],
      ['Award', 'Certificate of Merit'],
    ],
    story: [
      'Badminton players of San Juan National High School received Certificates of Merit at the 2026 Zonal Meet, held in October 2026.',
      'The meet carried the theme “Championing Mental Wellness Through Sports.” Standing with their coaches in front of the meet’s banner, the players showed the certificates they earned.',
    ],
  },
]

export const eventPath = (event) => `/events/${event.slug}`
