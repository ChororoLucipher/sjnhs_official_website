import event1 from '../assets/images/event1.jpg'
import event2 from '../assets/images/event2.jpg'
import event3 from '../assets/images/event3.jpg'

// `focus` is the part of the photo kept in view when it is cropped (CSS object-position).
export const slides = [
  {
    titleLead: 'SJNHS',
    titleAccent: 'Recognition Day',
    subtitle: 'Celebrating Academic Excellence',
    description:
      'San Juan National High School honors its outstanding students for their hard work, dedication, and achievements.',
    image: event1,
    imageAlt: 'Teachers writing at tables in a classroom while students look on',
    focus: '50% 68%',
  },
  {
    titleLead: 'SJNHS',
    titleAccent: 'School Community',
    subtitle: 'Serving Learners Together',
    description: 'Our school community works side by side to support every learner of San Juan National High School.',
    image: event2,
    imageAlt: 'Group in matching blue and white shirts posing together outside a building',
    focus: '50% 50%',
  },
  {
    titleLead: '2026',
    titleAccent: 'Zonal Meet',
    subtitle: 'Wellness Through Sports',
    description: 'SJNHS badminton players and coaches receive their certificates at the 2026 Zonal Meet.',
    image: event3,
    imageAlt: 'Badminton players holding certificates beside their coaches in front of the 2026 Zonal Meet banner',
    focus: '50% 42%',
  },
]
