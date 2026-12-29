import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Minus, Plus, Search, UtensilsCrossed, X } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/cn'
import { POPULAR_FOOD_IDS, getFoodById, matchesDiet, searchFoods, type Food } from '@/lib/foods'
import { round1, type DietFilter } from '@/lib/nutrition'
import { DietToggle } from '@/components/DietToggle'

interface AddFoodFormProps {
  onAdd: (food: Food, quantity: number) => void
  customFoods: Food[]
  recentFoods: Food[]
  dietPreference: DietFilter
  onDietChange: (next: DietFilter) => void
}

const QUICK_QTY = ['0.5', '1', '1.5', '2']

function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : String(round1(n))
}

function slugify(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || encodeURIComponent(name.trim().toLowerCase())
}

export function AddFoodForm({
  onAdd,
  customFoods,
  recentFoods,
  dietPreference,
  onDietChange,
}: AddFoodFormProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Food | null>(null)
  const [qty, setQty] = useState('1')
  const [open, setOpen] = useState(false)
  const [manual, setManual] = useState(false)
  const [manualName, setManualName] = useState('')
  const [manualServing, setManualServing] = useState('1 serving')
  const [manualKcal, setManualKcal] = useState('')
  const [manualProtein, setManualProtein] = useState('')
  const boxRef = useRef<HTMLDivElement>(null)

  const results = useMemo(
    () => searchFoods(query, 8, customFoods, dietPreference),
    [query, customFoods, dietPreference],
  )
  const popular = useMemo(
    () =>
      POPULAR_FOOD_IDS.map((id) => getFoodById(id))
        .filter((f): f is Food => Boolean(f))
        .filter((f) => matchesDiet(f, dietPreference)),
    [dietPreference],
  )
  const visibleRecents = useMemo(
    () => recentFoods.filter((food) => matchesDiet(food, dietPreference)),
    [recentFoods, dietPreference],
  )

  function changeDiet(next: DietFilter) {
    if (selected && !matchesDiet(selected, next)) clearSelection()
    onDietChange(next)
  }

  const qtyNum = Number(qty)
  const validQty = Number.isFinite(qtyNum) && qtyNum > 0 && qtyNum <= 50 ? qtyNum : null
  const manualKcalNum = Number(manualKcal)
  const manualProteinNum = manualProtein.trim() === '' ? 0 : Number(manualProtein)
  const validManual =
    manualName.trim().length > 0 &&
    manualKcal.trim() !== '' &&
    Number.isFinite(manualKcalNum) &&
    manualKcalNum >= 0 &&
    manualKcalNum <= 5000 &&
    Number.isFinite(manualProteinNum) &&
    manualProteinNum >= 0 &&
    manualProteinNum <= 500
  const previewSource = selected ?? (manual && validManual ? { kcal: manualKcalNum, protein: manualProteinNum } : null)
  const previewKcal = previewSource && validQty ? round1(previewSource.kcal * validQty) : null
  const previewProtein = previewSource && validQty ? round1(previewSource.protein * validQty) : null

  useEffect(() => {
    if (!open) return
    function onDocumentClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [open])

  function selectFood(food: Food) {
    setSelected(food)
    setManual(false)
    setQuery(food.name)
    setOpen(false)
  }

  function clearSelection() {
    setSelected(null)
    setManual(false)
    setManualName('')
    setManualServing('1 serving')
    setManualKcal('')
    setManualProtein('')
    setQuery('')
    setQty('1')
    setOpen(false)
  }

  function startManual() {
    setSelected(null)
    setManual(true)
    setManualName(query.trim())
    setManualServing('1 serving')
    setManualKcal('')
    setManualProtein('')
    setOpen(false)
  }

  function stepQty(delta: number) {
    const current = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1
    const next = Math.min(50, Math.max(0.5, Math.round((current + delta) * 10) / 10))
    setQty(formatQty(next))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (manual) {
      if (!validManual || validQty === null) return
      const name = manualName.trim()
      onAdd(
        {
          id: `custom-${slugify(name)}`,
          name,
          serving: manualServing.trim() || '1 serving',
          kcal: manualKcalNum,
          protein: manualProteinNum,
        },
        validQty,
      )
      clearSelection()
      return
    }
    if (!selected) {
      if (results.length > 0) selectFood(results[0])
      return
    }
    if (!validQty) return
    onAdd(selected, validQty)
    clearSelection()
  }

  const showSuggestions = open && !selected && !manual && query.trim().length > 0

  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <UtensilsCrossed className="size-5 text-primary" />
          Add food
        </CardTitle>
        <CardDescription>Search a South Indian dish and set how many servings you ate.</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-2 sm:p-6 sm:pt-2">
        {visibleRecents.length > 0 && (
          <div className="mb-4 flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">Recent — tap to add 1 serving</span>
            <div className="flex flex-wrap gap-2">
              {visibleRecents.map((food) => (
                <Button
                  key={food.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 max-w-full"
                  onClick={() => onAdd(food, 1)}
                  aria-label={`Add 1 serving of ${food.name}, ${food.kcal} kcal`}
                >
                  <Plus className="size-3.5 shrink-0" />
                  <span className="truncate">{food.name}</span>
                  <span className="shrink-0 text-xs font-normal text-muted-foreground tabular-nums">
                    {food.kcal} kcal
                  </span>
                </Button>
              ))}
            </div>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div ref={boxRef} className="relative flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="food-search">Food</Label>
              <DietToggle value={dietPreference} onChange={changeDiet} />
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="food-search"
                role="combobox"
                aria-expanded={showSuggestions}
                aria-controls="food-suggestions"
                aria-autocomplete="list"
                autoComplete="off"
                placeholder="e.g. idli, masala dosa, curd rice…"
                value={query}
                onChange={(e) => {
                  const v = e.target.value
                  setQuery(v)
                  setOpen(true)
                  if (manual) setManual(false)
                  if (selected && v !== selected.name) setSelected(null)
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen(false)
                }}
                className={cn('h-11 pl-9', selected && 'pr-11')}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear food search"
                  onClick={clearSelection}
                  className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {showSuggestions && (
              <div
                id="food-suggestions"
                role="listbox"
                className="mt-1 max-h-72 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md"
              >
                {results.length === 0 ? (
                  <div className="px-3 py-3">
                    <p className="text-sm text-muted-foreground">
                      No {dietPreference === 'veg' ? 'veg ' : ''}match for “{query.trim()}”. Try a dish like idli,
                      dosa, sambar or curd rice.
                      {dietPreference === 'veg' ? ' Switch to All to see non-veg dishes.' : ''}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2 h-11"
                      onClick={startManual}
                    >
                      <Plus className="size-3.5" />
                      Log “{query.trim()}” manually
                    </Button>
                  </div>
                ) : (
                  <>
                    {results.map((food) => (
                      <Button
                        key={food.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        aria-label={`${food.name}, ${food.serving}, ${food.kcal} kcal, ${food.protein} grams protein`}
                        variant="ghost"
                        onClick={() => selectFood(food)}
                        className="h-auto w-full items-center justify-between gap-3 whitespace-normal px-3 py-2 text-left"
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="text-sm font-medium leading-tight">{food.name}</span>
                          <span className="text-xs font-normal text-muted-foreground">{food.serving}</span>
                        </span>
                        <span className="shrink-0 text-right text-xs leading-tight text-muted-foreground tabular-nums">
                          <span className="block font-semibold text-foreground">{food.kcal} kcal</span>
                          {food.protein} g protein
                        </span>
                      </Button>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={startManual}
                      className="mt-1 h-auto w-full justify-start gap-2 whitespace-normal rounded-t-none border-t border-border px-3 py-2 text-left text-xs font-medium text-primary"
                    >
                      <Plus className="size-3.5 shrink-0" />
                      Can&apos;t find it? Add “{query.trim()}” manually
                    </Button>
                  </>
                )}
              </div>
            )}

            {!selected && !query.trim() && (
              <div className="mt-1 flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Popular picks</span>
                <div className="flex flex-wrap gap-1.5">
                  {popular.map((food) => (
                    <Button
                      key={food.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-11 rounded-full px-3 text-xs"
                      onClick={() => selectFood(food)}
                    >
                      {food.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {(selected || manual) && (
            <div className="flex flex-col gap-4 rounded-lg border border-primary/30 bg-accent/50 p-3">
              {selected ? (
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{selected.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {selected.serving} · {selected.kcal} kcal · {selected.protein} g protein per serving
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div>
                    <div className="text-sm font-semibold">Log a new food manually</div>
                    <div className="text-xs text-muted-foreground">
                      Saved to your food list so you can find it next time.
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="manual-name">Food name</Label>
                    <Input
                      id="manual-name"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="e.g. Ragi mudde"
                      autoComplete="off"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="manual-kcal">Calories per serving</Label>
                      <Input
                        id="manual-kcal"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="e.g. 250"
                        value={manualKcal}
                        onChange={(e) => setManualKcal(e.target.value)}
                        className="tabular-nums"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="manual-protein">Protein per serving (g)</Label>
                      <Input
                        id="manual-protein"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="optional, e.g. 6"
                        value={manualProtein}
                        onChange={(e) => setManualProtein(e.target.value)}
                        className="tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="manual-serving">Serving (optional)</Label>
                    <Input
                      id="manual-serving"
                      value={manualServing}
                      onChange={(e) => setManualServing(e.target.value)}
                      placeholder="1 serving"
                      autoComplete="off"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <Label htmlFor="food-qty">Quantity (servings)</Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    aria-label="Decrease servings"
                    onClick={() => stepQty(-0.5)}
                  >
                    <Minus className="size-4" />
                  </Button>
                  <Input
                    id="food-qty"
                    type="number"
                    inputMode="decimal"
                    min={0.5}
                    max={50}
                    step={0.5}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="h-11 text-center tabular-nums"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    aria-label="Increase servings"
                    onClick={() => stepQty(0.5)}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_QTY.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQty(q)}
                      aria-pressed={qty === q}
                      className={cn(
                        'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        qty === q
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {q}×
                    </button>
                  ))}
                </div>
              </div>

              <div
                aria-live="polite"
                className="flex items-baseline justify-between gap-2 rounded-md bg-background/70 px-3 py-2 text-sm"
              >
                <span className="text-muted-foreground">This entry</span>
                {previewKcal !== null && previewProtein !== null ? (
                  <span className="font-semibold tabular-nums">
                    {Math.round(previewKcal)} kcal · {previewProtein} g protein
                  </span>
                ) : (
                  <span className="text-xs text-destructive">Enter a quantity between 0.1 and 50</span>
                )}
              </div>
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={manual ? !validManual || validQty === null : !selected || validQty === null}
          >
            <Plus className="size-4" />
            {manual ? 'Save & add to log' : selected ? 'Add to today’s log' : 'Select a food first'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
