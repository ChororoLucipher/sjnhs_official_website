import { coreValues, mission, vision } from '../data/deped.js'
import Icon from './Icon.jsx'
import InfoCard from './InfoCard.jsx'

function ThreeCards() {
  return (
    <div className="grid items-stretch gap-10 xl:grid-cols-3 xl:gap-[1.375rem]">
      <InfoCard title="DepEd Vision" icon="eye" watermark="people">
        <div className="grid gap-3 pr-[1.5rem] pb-16">
        {vision.map((paragraph) => (
          <p key={paragraph} className="xl:whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>
      </InfoCard>
      <InfoCard title="DepEd Mission" icon="target" watermark="book">
        <div className="pr-[1.5rem] pb-16">
        <p>{mission.intro}</p>
        <ul className="mt-2.5 grid gap-2">
          {mission.points.map((point) => (
            <li key={point} className="flex gap-2.5">
              <Icon name="check" className="mt-[0.1875rem] size-[1.125rem] text-school-navy" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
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

export default ThreeCards
