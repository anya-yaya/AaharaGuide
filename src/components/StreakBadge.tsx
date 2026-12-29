import { Flame } from 'lucide-react'
import { cn } from '@/lib/cn'

interface StreakBadgeProps {
  streak: number
  onClick: () => void
}

export function StreakBadge({ streak, onClick }: StreakBadgeProps) {
  const active = streak > 0
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-sm ring-1 transition-colors',
        active
          ? 'bg-primary/12 text-primary ring-primary/25'
          : 'bg-card text-muted-foreground ring-border hover:text-foreground',
      )}
      aria-label={active ? `${streak}-day streak — open history` : 'No streak yet — open history'}
    >
      <Flame className={cn('size-3.5', active ? 'text-primary' : 'text-muted-foreground')} />
      {active ? `${streak}-day streak` : 'No streak yet'}
    </button>
  )
}
