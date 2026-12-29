import { cn } from '@/lib/cn'
import { ACTIVITY_LEVELS, type ActivityLevel } from '@/lib/nutrition'

interface ActivityOptionsProps {
  value: ActivityLevel | ''
  onChange: (level: ActivityLevel) => void
  invalid?: boolean
}

export function ActivityOptions({ value, onChange, invalid }: ActivityOptionsProps) {
  return (
    <div
      role="radiogroup"
      aria-label="How active are you?"
      aria-invalid={invalid}
      className="flex flex-col gap-2"
    >
      {ACTIVITY_LEVELS.map((level) => {
        const selected = value === level.key
        return (
          <button
            key={level.key}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(level.key)}
            className={cn(
              'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/60',
              invalid && !selected && 'border-destructive/60',
            )}
          >
            <span className="flex flex-col">
              <span className="text-sm font-medium">{level.label}</span>
              <span className="text-xs text-muted-foreground">{level.hint}</span>
            </span>
            <span
              className={cn(
                'flex size-5 shrink-0 items-center justify-center rounded-full border',
                selected ? 'border-primary' : 'border-muted-foreground/40',
              )}
            >
              {selected && <span className="size-2.5 rounded-full bg-primary" />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
