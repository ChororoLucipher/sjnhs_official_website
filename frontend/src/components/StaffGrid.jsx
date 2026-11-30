import StaffBox from './StaffBox.jsx'

export default function StaffGrid({ people, className = '' }) {
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 xl:gap-[1rem] ${className}`}>
      {people.map((person) => (
        <li key={person.name}>
          <StaffBox person={person} />
        </li>
      ))}
    </ul>
  )
}
