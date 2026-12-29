import { useState, type FormEvent } from 'react'
import { Calculator } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/cn'
import { ActivityOptions } from '@/components/ActivityOptions'
import {
  GENDER_LABEL,
  GOAL_LABEL,
  isActivityLevel,
  type ActivityLevel,
  type Gender,
  type Goal,
  type Profile,
} from '@/lib/nutrition'

interface ProfileFormProps {
  profile: Profile | null
  onSave: (profile: Profile) => void
  onCancel?: () => void
}

const DEFAULTS = { age: '28', heightCm: '170', weightKg: '70' }

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-11 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === o.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function parseField(raw: string, lo: number, hi: number): number | null {
  const n = Number(raw)
  if (!raw.trim() || !Number.isFinite(n) || n < lo || n > hi) return null
  return n
}

export function ProfileForm({ profile, onSave, onCancel }: ProfileFormProps) {
  const [gender, setGender] = useState<Gender>(profile?.gender ?? 'male')
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? 'loss')
  const [age, setAge] = useState(profile ? String(profile.age) : DEFAULTS.age)
  const [heightCm, setHeightCm] = useState(profile ? String(profile.heightCm) : DEFAULTS.heightCm)
  const [weightKg, setWeightKg] = useState(profile ? String(profile.weightKg) : DEFAULTS.weightKg)
  const [activity, setActivity] = useState<ActivityLevel | ''>(
    isActivityLevel(profile?.activityLevel) ? profile.activityLevel : '',
  )
  const [errors, setErrors] = useState<{
    activity?: string
    age?: string
    heightCm?: string
    weightKg?: string
  }>({})

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const a = parseField(age, 10, 100)
    const h = parseField(heightCm, 100, 250)
    const w = parseField(weightKg, 25, 300)
    const next: typeof errors = {}
    if (!activity) next.activity = 'Pick how active you are'
    if (a === null) next.age = 'Enter 10–100 years'
    if (h === null) next.heightCm = 'Enter 100–250 cm'
    if (w === null) next.weightKg = 'Enter 25–300 kg'
    setErrors(next)
    if (!activity || a === null || h === null || w === null) return
    onSave({ gender, age: a, heightCm: h, weightKg: w, goal, activityLevel: activity })
  }

  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <Calculator className="size-5 text-primary" />
          {profile ? 'Edit profile' : 'Your profile'}
        </CardTitle>
        <CardDescription>
          {profile
            ? 'Update your details to recalculate your daily targets.'
            : 'Enter your details to get daily calorie and protein targets.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-2 sm:p-6 sm:pt-2">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label id="gender-label">Gender</Label>
              <Segmented<Gender>
                label="Gender"
                value={gender}
                onChange={setGender}
                options={[
                  { value: 'male', label: GENDER_LABEL.male },
                  { value: 'female', label: GENDER_LABEL.female },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label id="goal-label">Fitness goal</Label>
              <Segmented<Goal>
                label="Fitness goal"
                value={goal}
                onChange={setGoal}
                options={[
                  { value: 'loss', label: GOAL_LABEL.loss },
                  { value: 'gain', label: GOAL_LABEL.gain },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label id="activity-label">How active are you?</Label>
            <ActivityOptions
              value={activity}
              onChange={(level) => {
                setActivity(level)
                if (errors.activity) setErrors({ ...errors, activity: undefined })
              }}
              invalid={!!errors.activity}
            />
            {errors.activity && <p className="text-xs text-destructive">{errors.activity}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="age">Age (years)</Label>
              <Input
                id="age"
                type="number"
                inputMode="numeric"
                min={10}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                aria-invalid={!!errors.age}
              />
              {errors.age && <p className="text-xs text-destructive">{errors.age}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                type="number"
                inputMode="decimal"
                min={100}
                max={250}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                aria-invalid={!!errors.heightCm}
              />
              {errors.heightCm && <p className="text-xs text-destructive">{errors.heightCm}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                inputMode="decimal"
                min={25}
                max={300}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                aria-invalid={!!errors.weightKg}
              />
              {errors.weightKg && <p className="text-xs text-destructive">{errors.weightKg}</p>}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" className="w-full sm:w-auto">
              {profile ? 'Save profile' : 'Calculate my targets'}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
