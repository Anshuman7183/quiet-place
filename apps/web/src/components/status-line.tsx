type Tone = 'good' | 'waiting' | 'bad'

const dot: Record<Tone, string> = {
  good: 'bg-leaf',
  waiting: 'bg-leaf motion-safe:animate-pulse opacity-60',
  bad: 'border border-muted',
}

type Props = { name: string; tone: Tone; children: string }

export function StatusLine({ name, tone, children }: Props) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className="text-muted">{name}</dt>
      <dd className="flex items-baseline gap-2" aria-live="polite">
        <span aria-hidden className={`size-2 rounded-full ${dot[tone]}`} />
        {children}
      </dd>
    </div>
  )
}
