type Tone = 'good' | 'waiting' | 'bad'

const dot: Record<Tone, string> = {
  good: 'bg-ink',
  waiting: 'bg-soft animate-pulse',
  bad: 'border-2 border-ink',
}

type Props = { name: string; tone: Tone; children: string }

export function StatusLine({ name, tone, children }: Props) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-4">
      <dt>{name}</dt>
      <dd className="flex items-baseline gap-2.5" aria-live="polite">
        <span aria-hidden className={`size-2.5 rounded-full ${dot[tone]}`} />
        {children}
      </dd>
    </div>
  )
}
