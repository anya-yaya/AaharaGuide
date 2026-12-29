import { useState } from 'react'
import { Activity } from 'lucide-react'
import { ActivityOptions } from '@/components/ActivityOptions'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { ActivityLevel } from '@/lib/nutrition'

interface ActivityPromptProps {
  onSave: (level: ActivityLevel) => void
}

export function ActivityPrompt({ onSave }: ActivityPromptProps) {
  const [activity, setActivity] = useState<ActivityLevel | ''>('')
  const [error, setError] = useState<string | null>(null)

  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <Activity className="size-5 text-primary" />
          How active are you?
        </CardTitle>
        <CardDescription>
          One question so your daily calories are yours — a desk job and a gym five days a week
          are not the same number.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-4 pt-2 sm:p-6 sm:pt-2">
        <ActivityOptions
          value={activity}
          onChange={(level) => {
            setActivity(level)
            setError(null)
          }}
          invalid={!!error}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            className="w-full sm:w-auto sm:self-start"
            onClick={() => {
              if (!activity) {
                setError('Pick how active you are')
                return
              }
              onSave(activity)
            }}
          >
            Save and continue
          </Button>
          <p className="text-xs text-muted-foreground">
            You can change this later in Edit profile.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
