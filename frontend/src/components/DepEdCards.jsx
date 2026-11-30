import { coreValues, mission, vision } from '../data/deped.js'
import Icon from './Icon.jsx'
import InfoCard from './InfoCard.jsx'

export default function DepEdCards() {
  return (
    <div className="grid gap-10 xl:grid-cols-[521fr_503fr_522fr] xl:gap-[1.375rem]">
      <InfoCard title="DepEd Mission" icon="target" watermark="book">
        <p className="pr-[4.75rem]">{mission}</p>
      </InfoCard>
      <InfoCard title="DepEd Vision" icon="eye" watermark="people">
        <p className="max-w-[15.5rem] xl:whitespace-pre-line">{vision}</p>
      </InfoCard>
      <InfoCard title="DepEd Core Values" icon="diamond" watermark="flame" swooshRight>
        <ul className="grid w-fit grid-flow-row gap-x-[2rem] gap-y-[0.3125rem] pb-2 sm:grid-flow-col sm:grid-rows-3 xl:pb-0 xl:text-[1.03rem]">
          {coreValues.map((value) => (
            <li key={value} className="flex items-center gap-[0.5625rem]">
              <Icon name="check" className="size-[1.25rem] text-school-navy" />
              {value}
            </li>
          ))}
        </ul>
      </InfoCard>
    </div>
  )
}
