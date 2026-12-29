import { Beef, Check, Flame } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export interface Celebration {
  kcal: boolean
  protein: boolean
}

interface CelebrationDialogProps {
  open: boolean
  celebration: Celebration | null
  calorieBand: string
  proteinBand: string
  onClose: () => void
}

export function CelebrationDialog({
  open,
  celebration,
  calorieBand,
  proteinBand,
  onClose,
}: CelebrationDialogProps) {
  const kcal = celebration?.kcal ?? false
  const protein = celebration?.protein ?? false
  const both = kcal && protein

  const title = both ? 'Daily goals complete!' : kcal ? 'Calorie goal met!' : 'Protein goal met!'
  const description = both
    ? 'You are inside both your calorie and protein bands for today.'
    : kcal
      ? 'You are inside your calorie band for today.'
      : 'You are inside your protein band for today.'

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
        aria-describedby="celebration-description"
        className="mx-4 w-[calc(100%-2rem)] max-w-sm animate-[celebration-in_320ms_cubic-bezier(0.22,1,0.36,1)]"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex size-16 animate-[celebration-pop_500ms_cubic-bezier(0.34,1.56,0.64,1)] items-center justify-center rounded-full bg-primary/15">
            <span className="pointer-events-none absolute inset-0 animate-[celebration-ring_900ms_ease-out] rounded-full bg-primary/25" />
            <Check
              className="relative size-8 animate-[celebration-check_500ms_ease-out_120ms_both] text-primary"
              strokeWidth={3}
            />
          </div>
          <DialogHeader>
            <DialogTitle id="celebration-title" className="text-center text-lg">
              {title}
            </DialogTitle>
            <DialogDescription id="celebration-description" className="text-center">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <ul className="flex flex-col gap-2 text-left text-xs">
          {kcal && (
            <li className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2">
              <Flame className="size-4 shrink-0 text-primary" />
              <span>
                Calories in band{' '}
                <span className="font-semibold tabular-nums">{calorieBand}</span>
              </span>
            </li>
          )}
          {protein && (
            <li className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2">
              <Beef className="size-4 shrink-0 text-primary" />
              <span>
                Protein in band <span className="font-semibold tabular-nums">{proteinBand}</span>
              </span>
            </li>
          )}
        </ul>

        <DialogFooter className="sm:justify-center">
          <Button className="w-full sm:w-auto" autoFocus onClick={onClose}>
            Nice!
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
