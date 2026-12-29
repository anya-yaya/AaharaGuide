import { cn } from '@/lib/cn'
import type { DietFilter } from '@/lib/nutrition'

const OPTIONS: { key: DietFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'veg', label: 'Veg only' },
]

interface DietToggleProps {
  value: DietFilter
  onChange: (next: DietFilter) => void
  className?: string
}

export function DietToggle({ value, onChange, className }: DietToggleProps) {
  return (
    <div
      role="group"
      aria-label="Food filter"
      className={cn('inline-flex shrink-0 rounded-full border border-border bg-background p-0.5', className)}
    >
      {OPTIONS.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={value === option.key}
          onClick={() => onChange(option.key)}
          className={cn(
            'min-h-11 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === option.key
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
