"use client"

import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, RotateCcw, Timer, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { Recipe } from "@/lib/types"

interface CookingModeProps {
  recipe: Recipe
  onClose: () => void
  onAskStep?: (step: number) => void
}

type WakeLock = { release: () => Promise<void> }

export function CookingMode({ recipe, onClose, onAskStep }: CookingModeProps) {
  const [step, setStep] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const suggestedMinutes = extractMinutes(recipe.instructions[step] || "")
  const progress = useMemo(() => ((step + 1) / recipe.instructions.length) * 100, [recipe.instructions.length, step])

  useEffect(() => {
    if (!running || seconds <= 0) return
    const interval = window.setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          setRunning(false)
          if ("vibrate" in navigator) navigator.vibrate([200, 100, 200])
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [running, seconds])

  useEffect(() => {
    let lock: WakeLock | undefined
    const wakeLock = (navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLock> }
    }).wakeLock

    wakeLock?.request("screen").then((result) => {
      lock = result
    }).catch(() => undefined)

    return () => {
      lock?.release().catch(() => undefined)
    }
  }, [])

  function setTimer(minutes: number) {
    setSeconds(minutes * 60)
    setRunning(true)
  }

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-background px-4 py-6 sm:px-8">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-500">Cooking mode</p>
            <h1 className="truncate text-xl font-bold sm:text-2xl">{recipe.name}</h1>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Exit cooking mode">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted" aria-label={`Step ${step + 1} of ${recipe.instructions.length}`}>
          <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex flex-1 items-center py-8">
          <Card className="glass-panel w-full border-orange-500/20">
            <CardContent className="p-6 sm:p-12">
              <div className="mb-6 flex items-center justify-between">
                <span className="rounded-full bg-orange-500 px-3 py-1 text-sm font-bold text-white">
                  Step {step + 1} of {recipe.instructions.length}
                </span>
                <Maximize2 className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="max-w-4xl text-2xl font-semibold leading-relaxed sm:text-4xl sm:leading-relaxed">
                {recipe.instructions[step]}
              </p>

              {recipe.donenessCues?.length ? (
                <div className="mt-8 rounded-2xl bg-emerald-500/10 p-4 text-emerald-800 dark:text-emerald-200">
                  <p className="font-semibold">Look for</p>
                  <p className="mt-1 text-base">{recipe.donenessCues[Math.min(step, recipe.donenessCues.length - 1)]}</p>
                </div>
              ) : null}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {suggestedMinutes ? (
                  <Button onClick={() => setTimer(suggestedMinutes)} className="bg-orange-500 text-white hover:bg-orange-600">
                    <Timer className="mr-2 h-4 w-4" />
                    Start {suggestedMinutes} min timer
                  </Button>
                ) : (
                  <Button onClick={() => setTimer(5)} variant="outline">
                    <Timer className="mr-2 h-4 w-4" />
                    5 min timer
                  </Button>
                )}
                {(seconds > 0 || running) && (
                  <div className="flex items-center gap-2 rounded-full border px-3 py-2">
                    <span className="font-mono text-lg font-bold">{formatTimer(seconds)}</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setRunning(!running)} aria-label={running ? "Pause timer" : "Resume timer"}>
                      {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setSeconds(0); setRunning(false) }} aria-label="Reset timer">
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                {onAskStep && <Button variant="outline" onClick={() => onAskStep(step)}>Ask Chefy about this step</Button>}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center justify-between gap-4 pb-3">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((current) => Math.max(0, current - 1))} className="min-h-12">
            <ChevronLeft className="mr-2 h-5 w-5" />
            Previous
          </Button>
          {step < recipe.instructions.length - 1 ? (
            <Button onClick={() => setStep((current) => current + 1)} className="min-h-12 bg-orange-500 text-white hover:bg-orange-600">
              Next step
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          ) : (
            <Button onClick={onClose} className="min-h-12 bg-emerald-600 text-white hover:bg-emerald-700">
              Finish cooking
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function extractMinutes(step: string): number | null {
  const match = step.match(/(\d+(?:\.\d+)?)\s*(?:-|to\s*)?(\d+(?:\.\d+)?)?\s*minutes?/i)
  return match ? Number(match[2] || match[1]) : null
}

function formatTimer(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`
}
