import { useState, type ReactNode } from 'react'
import { Beef, Check, ChevronDown, Flame, Pencil } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/cn'
import {
  CALORIE_DELTA_MAX,
  CALORIE_DELTA_MIN,
  CALORIE_DELTA_TARGET,
  GENDER_LABEL,
  GOAL_LABEL,
  activityOption,
  formatNumber,
  type Profile,
  type Targets,
} from '@/lib/nutrition'

interface GoalSummaryProps {
  profile: Profile
  targets: Targets
  consumedKcal: number
  consumedProtein: number
  onEdit: () => void
}

function Metric({
  icon,
  label,
  unit,
  consumed,
  bandLow,
  bandHigh,
  warnOnOver,
}: {
  icon: ReactNode
  label: string
  unit: string
  consumed: number
  bandLow: number
  bandHigh: number
  warnOnOver: boolean
}) {
  const met = consumed >= bandLow
  const above = consumed > bandHigh
  const toBand = Math.max(0, bandLow - consumed)
  const aboveBy = Math.max(0, consumed - bandHigh)
  const pct = bandLow > 0 ? Math.min((consumed / bandLow) * 100, 100) : 0
  const overTone = above && warnOnOver

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted-foreground">
          {icon}
          {label}
          {met && (
            <span className="inline-flex animate-[goal-pop_400ms_ease-out] items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
              <Check className="size-3" />
              Met
            </span>
          )}
        </div>
        <div
          className={cn(
            'text-right leading-none tabular-nums',
            overTone ? 'text-destructive' : 'text-foreground',
          )}
        >
          {!met ? (
            <>
              <span className="text-2xl font-bold">{formatNumber(toBand)}</span>
              <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span>
              <div className="mt-1 text-xs font-semibold text-muted-foreground">to reach the band</div>
            </>
          ) : above ? (
            <>
              <span className="text-2xl font-bold">{formatNumber(aboveBy)}</span>
              <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span>
              <div
                className={cn(
                  'mt-1 text-xs font-semibold',
                  overTone ? 'text-destructive' : 'text-muted-foreground',
                )}
              >
                above band
              </div>
            </>
          ) : (
            <span className="text-lg font-bold text-primary">Goal met</span>
          )}
        </div>
      </div>
      <Progress
        value={pct}
        max={100}
        className={cn('h-2.5 [&>div]:transition-[width] [&>div]:duration-500', overTone && '[&>div]:bg-destructive')}
        aria-label={`${label} progress`}
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          <span className="font-semibold text-foreground">{formatNumber(consumed)}</span> of{' '}
          {formatNumber(bandLow)}–{formatNumber(bandHigh)} {unit}
        </span>
        <span className="tabular-nums">{Math.round(pct)}%</span>
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        Goal band {formatNumber(bandLow)}–{formatNumber(bandHigh)} {unit}
      </p>
    </div>
  )
}

export function GoalSummary({ profile, targets, consumedKcal, consumedProtein, onEdit }: GoalSummaryProps) {
  const [showDetails, setShowDetails] = useState(false)
  const isLoss = profile.goal === 'loss'
  const deltaWord = isLoss ? 'deficit' : 'surplus'
  const bandPrefix = isLoss ? '−' : '+'
  const activity = activityOption(profile.activityLevel)
  const activityHint = activity.hint.charAt(0).toLowerCase() + activity.hint.slice(1)

  const base = `10 × ${profile.weightKg} + 6.25 × ${profile.heightCm} − 5 × ${profile.age}`
  const bmrFormula = profile.gender === 'male' ? `${base} + 5` : `${base} − 161`

  return (
    <Card>
      <CardHeader className="p-4 pb-3 sm:p-6 sm:pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
              Today&apos;s targets
              <Badge>{GOAL_LABEL[profile.goal]}</Badge>
            </CardTitle>
            <CardDescription>
              {GENDER_LABEL[profile.gender]} · {profile.age} yrs · {profile.heightCm} cm · {profile.weightKg} kg ·{' '}
              {activity.label}
            </CardDescription>
            <p className="text-xs text-muted-foreground">
              Hit anything in the band — it&apos;s a range, not one number.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onEdit} className="-mr-2 shrink-0">
            <Pencil className="size-4" />
            Edit
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 p-4 pt-0 sm:p-6 sm:pt-0">
        <Metric
          icon={<Flame className="size-4 text-primary" />}
          label="Calories"
          unit="kcal"
          consumed={consumedKcal}
          bandLow={targets.calorieBandLow}
          bandHigh={targets.calorieBandHigh}
          warnOnOver
        />

        <div className="h-px bg-border" />

        <Metric
          icon={<Beef className="size-4 text-primary" />}
          label="Protein"
          unit="g"
          consumed={consumedProtein}
          bandLow={targets.proteinMin}
          bandHigh={targets.proteinMax}
          warnOnOver={false}
        />

        <div className="grid grid-cols-1 gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground sm:grid-cols-3">
          <div>
            <div className="font-medium text-foreground">BMR</div>
            <div className="tabular-nums">{formatNumber(targets.bmr)} kcal</div>
          </div>
          <div>
            <div className="font-medium text-foreground">Maintenance</div>
            <div className="tabular-nums">
              {formatNumber(targets.maintenance)} kcal{' '}
              <span className="whitespace-nowrap">
                (×{activity.factor} · {activity.hint})
              </span>
            </div>
          </div>
          <div>
            <div className="font-medium text-foreground capitalize">{deltaWord}</div>
            <div className="tabular-nums">
              {CALORIE_DELTA_TARGET} kcal {isLoss ? 'less' : 'more'} per day
            </div>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            aria-expanded={showDetails}
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md py-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            How targets are calculated
            <ChevronDown className={cn('size-4 transition-transform', showDetails && 'rotate-180')} />
          </button>
          {showDetails && (
            <ul className="mt-2 flex list-none flex-col gap-2 rounded-lg border border-border p-3 text-xs text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">BMR (Mifflin–St Jeor):</span>{' '}
                <span className="tabular-nums">{bmrFormula}</span> = {formatNumber(targets.bmr)} kcal
              </li>
              <li>
                <span className="font-medium text-foreground">Maintenance:</span>{' '}
                <span className="tabular-nums">
                  BMR × {activity.factor} = {formatNumber(targets.maintenance)} kcal
                </span>{' '}
                ({activity.label} — {activityHint})
              </li>
              <li>
                <span className="font-medium text-foreground">Calorie band:</span>{' '}
                <span className="tabular-nums">
                  {formatNumber(targets.maintenance)} {isLoss ? '−' : '+'} {CALORIE_DELTA_MIN} to {bandPrefix}
                  {CALORIE_DELTA_MAX} kcal → {formatNumber(targets.calorieBandLow)}–
                  {formatNumber(targets.calorieBandHigh)} kcal
                </span>
                . Middle of the band:{' '}
                <span className="tabular-nums">{formatNumber(targets.calorieTarget)} kcal</span> — for
                reference only, any day inside the band counts.
              </li>
              <li>
                <span className="font-medium text-foreground">Protein band:</span>{' '}
                <span className="tabular-nums">
                  1–2 g × {profile.weightKg} kg → {formatNumber(targets.proteinMin)}–
                  {formatNumber(targets.proteinMax)} g
                </span>
                , same for both goals. Middle of the band:{' '}
                <span className="tabular-nums">{formatNumber(targets.proteinTarget)} g</span> — for reference
                only.
              </li>
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
