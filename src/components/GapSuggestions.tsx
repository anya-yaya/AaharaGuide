import { Sparkles } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DietToggle } from '@/components/DietToggle'
import type { Food } from '@/lib/foods'
import { formatNumber, type DietFilter } from '@/lib/nutrition'
import type { GapInfo, Suggestion } from '@/lib/suggestions'

interface GapSuggestionsProps {
  gap: GapInfo
  suggestions: Suggestion[]
  diet: DietFilter
  onDietChange: (next: DietFilter) => void
  onAdd: (food: Food, quantity: number) => void
}

function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10)
}

function gapSentence(gap: GapInfo): string {
  const kcal = `${formatNumber(gap.kcalGap)} kcal`
  const protein = `${formatNumber(gap.proteinGap)} g protein`
  if (gap.why === 'both') return `${kcal} and ${protein} short today.`
  if (gap.why === 'protein') return `${protein} short today.`
  return `${kcal} short today.`
}

export function GapSuggestions({ gap, suggestions, diet, onDietChange, onAdd }: GapSuggestionsProps) {
  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Sparkles className="size-5 shrink-0 text-primary" />
              To close the gap
            </CardTitle>
            <CardDescription>{gapSentence(gap)}</CardDescription>
          </div>
          <DietToggle value={diet} onChange={onDietChange} />
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2 sm:p-6 sm:pt-2">
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No veg dishes in the list fit what&apos;s left — switch to All to see the rest.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {suggestions.map((s) => (
              <li
                key={s.food.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight">{s.food.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatQty(s.quantity)} × {s.food.serving}
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    +{formatNumber(s.kcal)} kcal · +{s.protein} g protein
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="h-11 shrink-0"
                  aria-label={`Add ${formatQty(s.quantity)} × ${s.food.name}`}
                  onClick={() => onAdd(s.food, s.quantity)}
                >
                  + Add
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
