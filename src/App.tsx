import { useEffect, useMemo, useState } from 'react'
import { Flame, Loader2, LogOut } from 'lucide-react'
import { ProfileForm } from '@/components/ProfileForm'
import { GoalSummary } from '@/components/GoalSummary'
import { AddFoodForm } from '@/components/AddFoodForm'
import { FoodLog } from '@/components/FoodLog'
import { CelebrationDialog, type Celebration } from '@/components/CelebrationDialog'
import { AuthGate } from '@/components/AuthGate'
import { StreakBadge } from '@/components/StreakBadge'
import { MonthCalendar } from '@/components/MonthCalendar'
import { DayDetailDialog } from '@/components/DayDetailDialog'
import { WeightCard } from '@/components/WeightCard'
import { ActivityPrompt } from '@/components/ActivityPrompt'
import { GapSuggestions } from '@/components/GapSuggestions'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FOODS, getFoodById, type Food } from '@/lib/foods'
import {
  computeTargets,
  formatNumber,
  isDietFilter,
  needsActivity,
  round1,
  type ActivityLevel,
  type DietFilter,
  type Profile,
} from '@/lib/nutrition'
import { gapInfo, suggestFoods } from '@/lib/suggestions'
import { computeStreak, dayTotals, evaluateDay, addDays } from '@/lib/history'
import {
  clearLiveLocalData,
  useThaliData,
  useToday,
  type DayTargets,
  type LogEntry,
} from '@/lib/storage'
import { signOut, useAuth } from '@/lib/auth'

function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

function entryFromFood(food: Food, quantity: number): Omit<LogEntry, 'id' | 'addedAt'> {
  return {
    foodId: food.id,
    name: food.name,
    serving: food.serving,
    quantity,
    kcal: round1(food.kcal * quantity),
    protein: round1(food.protein * quantity),
  }
}

function copyOfEntry(entry: LogEntry): Omit<LogEntry, 'id' | 'addedAt'> {
  return {
    foodId: entry.foodId,
    name: entry.name,
    serving: entry.serving,
    quantity: entry.quantity,
    kcal: entry.kcal,
    protein: entry.protein,
  }
}

export default function App() {
  const auth = useAuth()
  if (auth.isLoading) return <LoadingScreen />
  if (!auth.user) return <AuthGate />
  return <Tracker userId={auth.user.id} email={auth.user.email} />
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading AaharaGuide…
      </div>
    </div>
  )
}

function Tracker({ userId, email }: { userId: string; email: string }) {
  const today = useToday()
  const yesterday = addDays(today, -1)
  const data = useThaliData(userId)
  const { state, ready, syncIssue, migration } = data

  const profile = state.profile
  const customFoods = state.customFoods
  const todayEntries = state.days[today] ?? []
  const yesterdayEntries = state.days[yesterday] ?? []

  const [editing, setEditing] = useState(false)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [celebration, setCelebration] = useState<Celebration | null>(null)

  const targets = useMemo(() => (profile ? computeTargets(profile) : null), [profile])
  const consumedKcal = Math.round(todayEntries.reduce((sum, e) => sum + e.kcal, 0))
  const consumedProtein = round1(todayEntries.reduce((sum, e) => sum + e.protein, 0))
  const diet: DietFilter = isDietFilter(profile?.dietPreference) ? profile.dietPreference : 'all'

  const suggestionPool = useMemo(() => [...FOODS, ...customFoods], [customFoods])
  const gap = useMemo(
    () => (targets ? gapInfo(consumedKcal, consumedProtein, targets) : null),
    [targets, consumedKcal, consumedProtein],
  )
  const suggestions = useMemo(
    () =>
      targets
        ? suggestFoods({
            consumedKcal,
            consumedProtein,
            targets,
            foods: suggestionPool,
            diet,
          })
        : [],
    [targets, consumedKcal, consumedProtein, suggestionPool, diet],
  )

  const { markCelebrated } = data
  useEffect(() => {
    if (!targets || !ready) return
    const flag = state.celebrated[today] ?? { kcal: false, protein: false }
    const kcalNow = consumedKcal >= targets.calorieBandLow
    const proteinNow = consumedProtein >= targets.proteinMin
    const kcalNew = kcalNow && !flag.kcal
    const proteinNew = proteinNow && !flag.protein
    if (!kcalNew && !proteinNew) return
    markCelebrated(today, { kcal: flag.kcal || kcalNow, protein: flag.protein || proteinNow })
    setCelebration({ kcal: kcalNew, protein: proteinNew })
  }, [targets, ready, consumedKcal, consumedProtein, state.celebrated, today, markCelebrated])

  const metByDay = useMemo(() => {
    const out: Record<string, boolean> = {}
    for (const [day, entries] of Object.entries(state.days)) {
      if (entries.length === 0) continue
      const dayTargets = state.dayTargets[day] ?? targets
      if (!dayTargets) continue
      out[day] = evaluateDay(dayTotals(entries), dayTargets).goalMet
    }
    return out
  }, [state.days, state.dayTargets, targets])
  const streak = computeStreak(metByDay, today)

  const recentFoods = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entries of Object.values(state.days)) {
      for (const entry of entries) counts.set(entry.foodId, (counts.get(entry.foodId) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => getFoodById(id, customFoods))
      .filter((food): food is Food => Boolean(food))
  }, [state.days, customFoods])

  function todaySnapshot(): DayTargets | undefined {
    if (state.dayTargets[today]) return undefined
    if (!targets || !profile) return undefined
    return { ...targets, goal: profile.goal, weightKg: profile.weightKg }
  }

  function handleSaveProfile(next: Profile) {
    const activityChanged = next.activityLevel !== profile?.activityLevel
    data.saveProfile(next)
    setEditing(false)
    if (activityChanged) {
      const nextTargets = computeTargets(next)
      data.updateDayTargets(today, { ...nextTargets, goal: next.goal, weightKg: next.weightKg })
    }
  }

  function handleSaveActivity(level: ActivityLevel) {
    if (!profile) return
    const next: Profile = { ...profile, activityLevel: level }
    data.saveProfile(next)
    const nextTargets = computeTargets(next)
    data.updateDayTargets(today, { ...nextTargets, goal: next.goal, weightKg: next.weightKg })
  }

  function handleDietChange(next: DietFilter) {
    if (!profile || next === diet) return
    data.saveProfile({ ...profile, dietPreference: next })
  }

  function handleAddFood(food: Food, quantity: number) {
    if (food.id.startsWith('custom-')) data.saveCustomFood(food)
    data.addEntries(today, [entryFromFood(food, quantity)], todaySnapshot())
  }

  function handleCopyYesterday() {
    if (yesterdayEntries.length === 0) return
    data.addEntries(today, yesterdayEntries.map(copyOfEntry), todaySnapshot())
  }

  function handleCopyDay(day: string) {
    const entries = state.days[day] ?? []
    if (entries.length === 0) return
    data.addEntries(today, entries.map(copyOfEntry), todaySnapshot())
  }

  function handleUseWeightAsProfile(kg: number) {
    if (!profile) return
    const next: Profile = { ...profile, weightKg: kg }
    data.saveProfile(next)
    const nextTargets = computeTargets(next)
    data.updateDayTargets(today, { ...nextTargets, goal: next.goal, weightKg: kg })
  }

  async function handleSignOut() {
    clearLiveLocalData()
    await signOut()
  }

  function scrollToHistory() {
    document.getElementById('history')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const selectedEntries = selectedDay ? state.days[selectedDay] ?? [] : []
  const selectedTargets = selectedDay ? state.dayTargets[selectedDay] ?? targets : null

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5 sm:gap-5 sm:px-6 sm:py-8">
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Flame className="size-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold leading-tight tracking-tight sm:text-2xl">AaharaGuide</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Track your tiffin simply. Fuel your training daily.
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-lg bg-card px-2.5 py-1.5 text-right text-xs text-muted-foreground shadow-sm ring-1 ring-border">
            <div className="font-semibold text-foreground">{formatTodayLabel()}</div>
            <div>Today</div>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <StreakBadge streak={streak} onClick={scrollToHistory} />
          <div className="flex min-w-0 items-center gap-1">
            <span className="max-w-[150px] truncate text-xs text-muted-foreground sm:max-w-[220px]">{email}</span>
            <Button variant="ghost" size="sm" className="h-11 shrink-0 px-2 text-xs" onClick={handleSignOut}>
              <LogOut className="size-3.5" />
              Sign out
            </Button>
          </div>
        </div>

        {migration && (
          <Card className="border-primary/40 bg-primary/5">
            <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
              <CardTitle className="text-base">Bring this device&apos;s data into your account?</CardTitle>
              <CardDescription>
                We found data saved in this browser before you signed in.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 p-4 pt-2 sm:p-6 sm:pt-2">
              <p className="text-sm">
                {migration.days} {migration.days === 1 ? 'logged day' : 'logged days'}
                {migration.hasProfile ? ' · profile' : ''}
                {migration.weights > 0 ? ` · ${migration.weights} weights` : ''}
                {migration.customFoods > 0 ? ` · ${migration.customFoods} custom foods` : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void data.acceptMigration()}>Bring it in</Button>
                <Button variant="outline" onClick={data.dismissMigration}>
                  Not now
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                &ldquo;Not now&rdquo; keeps it on this device — we&apos;ll ask again the next time you sign in.
              </p>
            </CardContent>
          </Card>
        )}

        {syncIssue && (
          <div role="status" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {syncIssue}
          </div>
        )}

        {!ready ? (
          <Card>
            <CardContent className="flex items-center gap-2 p-4 text-sm text-muted-foreground sm:p-6">
              <Loader2 className="size-4 animate-spin" /> Loading your data…
            </CardContent>
          </Card>
        ) : needsActivity(profile) ? (
          <ActivityPrompt onSave={handleSaveActivity} />
        ) : (
          <>
            {profile && targets && !editing ? (
              <>
                <GoalSummary
                  profile={profile}
                  targets={targets}
                  consumedKcal={consumedKcal}
                  consumedProtein={consumedProtein}
                  onEdit={() => setEditing(true)}
                />
                {gap && gap.why && (suggestions.length > 0 || diet === 'veg') && (
                  <GapSuggestions
                    gap={gap}
                    suggestions={suggestions}
                    diet={diet}
                    onDietChange={handleDietChange}
                    onAdd={handleAddFood}
                  />
                )}
              </>
            ) : (
              <ProfileForm
                key={profile ? 'edit' : 'new'}
                profile={profile}
                onSave={handleSaveProfile}
                onCancel={profile ? () => setEditing(false) : undefined}
              />
            )}

            <AddFoodForm
              onAdd={handleAddFood}
              customFoods={customFoods}
              recentFoods={recentFoods}
              dietPreference={diet}
              onDietChange={handleDietChange}
            />

            <FoodLog
              entries={todayEntries}
              onDelete={(id) => data.removeEntry(today, id)}
              onReset={() => data.clearDay(today)}
              yesterdayCount={yesterdayEntries.length}
              onCopyYesterday={handleCopyYesterday}
            />

            <MonthCalendar
              today={today}
              days={state.days}
              dayTargets={state.dayTargets}
              fallbackTargets={targets}
              onSelectDay={setSelectedDay}
            />

            <WeightCard
              today={today}
              weights={state.weights}
              profileWeightKg={profile ? profile.weightKg : null}
              onSave={data.saveWeight}
              onRemove={data.removeWeight}
              onUseAsProfile={handleUseWeightAsProfile}
            />

            <footer className="pb-2 text-center text-xs text-muted-foreground">
              Synced to your account · sign in on any device
            </footer>
          </>
        )}

        <DayDetailDialog
          day={selectedDay}
          entries={selectedEntries}
          targets={selectedTargets}
          today={today}
          todayEntryCount={todayEntries.length}
          onClose={() => setSelectedDay(null)}
          onCopyToToday={handleCopyDay}
          onDeleteDay={data.deleteDay}
        />

        <CelebrationDialog
          open={celebration !== null}
          celebration={celebration}
          calorieBand={
            targets ? `${formatNumber(targets.calorieBandLow)}–${formatNumber(targets.calorieBandHigh)} kcal` : ''
          }
          proteinBand={targets ? `${formatNumber(targets.proteinMin)}–${formatNumber(targets.proteinMax)} g` : ''}
          onClose={() => setCelebration(null)}
        />
      </div>
    </div>
  )
}
