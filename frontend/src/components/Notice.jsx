const tones = {
  info: 'border-school-gold bg-[#fff8da]',
  good: 'border-green-700 bg-green-100',
  bad: 'border-red-800 bg-red-100',
}

export default function Notice({ tone = 'info', children }) {
  if (!children) return null
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={`mb-5 border-l-4 px-4 py-3 text-[#1a1040] ${tones[tone]}`}>
      {children}
    </div>
  )
}
