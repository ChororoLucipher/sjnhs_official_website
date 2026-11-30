const tones = {
  plain: 'bg-school-lavender/60 text-school-navy',
  good: 'bg-green-100 text-green-900',
  wait: 'bg-amber-100 text-amber-900',
  off: 'bg-slate-200 text-slate-700',
  bad: 'bg-red-100 text-red-900',
}

export default function Tag({ tone = 'plain', children }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-medium whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  )
}
