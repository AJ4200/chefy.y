"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, RotateCcw, Timer, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChatInterface } from "@/components/chat-interface"
import type { Recipe } from "@/lib/types"

interface CookingModeProps {
  recipe: Recipe
  onClose: () => void
}

type WakeLock = { release: () => Promise<void> }

export function CookingMode({ recipe, onClose }: CookingModeProps) {
  const [step, setStep] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [totalSeconds, setTotalSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const [immersive, setImmersive] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const deadlineRef = useRef(0)
  const nativeFullscreenRef = useRef(false)
  const suggestedMinutes = extractMinutes(recipe.instructions[step] || "")
  const progress = useMemo(() => ((step + 1) / recipe.instructions.length) * 100, [recipe.instructions.length, step])

  useEffect(() => {
    if (!running) return
    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setSeconds(remaining)
      if (remaining === 0) {
        setRunning(false)
        if ("vibrate" in navigator) navigator.vibrate([200, 100, 200])
      }
    }
    const interval = window.setInterval(updateTimer, 250)
    document.addEventListener("visibilitychange", updateTimer)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener("visibilitychange", updateTimer)
    }
  }, [running])

  useEffect(() => {
    const container = containerRef.current
    const onFullscreenChange = () => {
      if (document.fullscreenElement === container) {
        nativeFullscreenRef.current = true
      } else if (nativeFullscreenRef.current) {
        nativeFullscreenRef.current = false
        setImmersive(false)
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange)
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange)
      if (document.fullscreenElement === container) void document.exitFullscreen().catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    if (!immersive) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) setImmersive(false)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [immersive])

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
    const duration = Math.round(minutes * 60)
    setTotalSeconds(duration)
    setSeconds(duration)
    deadlineRef.current = Date.now() + duration * 1000
    setRunning(true)
  }

  function toggleTimer() {
    if (running) {
      setSeconds(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)))
      setRunning(false)
    } else if (seconds > 0) {
      deadlineRef.current = Date.now() + seconds * 1000
      setRunning(true)
    }
  }

  function toggleImmersive() {
    if (immersive) {
      if (document.fullscreenElement === containerRef.current) void document.exitFullscreen().catch(() => undefined)
      setImmersive(false)
    } else {
      setImmersive(true)
      if (containerRef.current?.requestFullscreen) {
        void containerRef.current.requestFullscreen().catch(() => undefined)
      }
    }
  }

  return (
    <div ref={containerRef} className="fixed inset-0 z-[80] overflow-y-auto bg-background px-4 py-6 sm:px-8">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-pink-500">Cooking mode</p>
            <h1 className="truncate text-xl font-bold sm:text-2xl">{recipe.name}</h1>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Exit cooking mode">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted" aria-label={`Step ${step + 1} of ${recipe.instructions.length}`}>
          <div className="h-full rounded-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex flex-1 items-center py-8">
          <Card className="glass-panel w-full border-pink-500/20">
            <CardContent className="p-6 sm:p-12">
              <div className="mb-6 flex items-center justify-between">
                <span className="rounded-full bg-pink-500 px-3 py-1 text-sm font-bold text-white">
                  Step {step + 1} of {recipe.instructions.length}
                </span>
                <Button variant="ghost" size="icon" onClick={toggleImmersive} aria-label={immersive ? "Exit immersive mode" : "Enter immersive mode"} aria-pressed={immersive}>
                  {immersive ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                </Button>
              </div>
              <p className={`max-w-4xl text-2xl font-semibold leading-relaxed sm:leading-relaxed ${immersive ? "sm:text-5xl" : "sm:text-4xl"}`}>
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
                  <Button onClick={() => setTimer(suggestedMinutes)} className="bg-pink-500 text-white hover:bg-pink-600">
                    <Timer className="mr-2 h-4 w-4" />
                    Start {suggestedMinutes} min timer
                  </Button>
                ) : (
                  <Button onClick={() => setTimer(5)} variant="outline">
                    <Timer className="mr-2 h-4 w-4" />
                    5 min timer
                  </Button>
                )}
                {totalSeconds > 0 && (
                  <div className="flex items-center gap-2 rounded-2xl border px-3 py-2">
                    {immersive ? (
                      <div className="relative flex h-24 w-24 items-center justify-center" role="timer" aria-label={`Timer ${formatTimer(seconds)} remaining`}>
                        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                          <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="7" className="text-muted" />
                          <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(seconds / totalSeconds) * 276.46} 276.46`} className="text-pink-500 transition-all" />
                        </svg>
                        <span className="font-mono text-lg font-bold">{formatTimer(seconds)}</span>
                      </div>
                    ) : <span role="timer" className="font-mono text-lg font-bold">{formatTimer(seconds)}</span>}
                    {seconds === 0 && <span role="status" className="text-sm font-semibold">Time&apos;s up!</span>}
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={toggleTimer} disabled={seconds === 0} aria-label={running ? "Pause timer" : "Resume timer"}>
                      {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setSeconds(0); setTotalSeconds(0); setRunning(false) }} aria-label="Reset timer">
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <Button variant="outline" onClick={() => setShowChat(true)}>Ask Chefy about this step</Button>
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
            <Button onClick={() => setStep((current) => current + 1)} className="min-h-12 bg-pink-500 text-white hover:bg-pink-600">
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
      {showChat && (
        <div className="absolute inset-0 z-10 overflow-y-auto bg-background/95 p-4 sm:p-8">
          <div className="mx-auto max-w-3xl">
            <ChatInterface recipe={recipe} currentStep={step} onClose={() => setShowChat(false)} />
          </div>
        </div>
      )}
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
