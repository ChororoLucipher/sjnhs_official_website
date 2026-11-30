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
    description: 'Teachers and students of San Juan National High School come together for the National Reading Month celebration.',
    image: event1,
    imageAlt: 'Teachers writing at tables in a classroom while students look on',
    focus: '50% 68%',
    pageFocus: '50% 72%',
    facts: [
      ['Event', 'National Reading Month celebration'],
      ['Date', null],
      ['Place', null],
      ['Who joined', 'Teachers and students of SJNHS'],
      ['Winners', null],
    ],
    story: [
      'San Juan National High School gathered its teachers and students for the National Reading Month celebration.',
      'In a classroom filled with students, teachers sat together at the front tables with pens and papers in hand. Many more students watched from the back of the room and through the windows.',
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
