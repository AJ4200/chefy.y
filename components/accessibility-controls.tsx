"use client"

import { useEffect, useState } from "react"
import { Accessibility, Contrast, Eye, MousePointer2, Type } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"

type AccessibilityPreferences = {
  largeText: boolean
  highContrast: boolean
  reducedMotion: boolean
  strongerFocus: boolean
}

const STORAGE_KEY = "chefy-y-accessibility"
const DEFAULTS: AccessibilityPreferences = {
  largeText: false,
  highContrast: false,
  reducedMotion: false,
  strongerFocus: true,
}

export function AccessibilityControls() {
  const [open, setOpen] = useState(false)
  const [preferences, setPreferences] = useState(DEFAULTS)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const next = { ...DEFAULTS, ...JSON.parse(stored) } as AccessibilityPreferences
        setPreferences(next)
        applyPreferences(next)
      } else {
        applyPreferences(DEFAULTS)
      }
    } catch {
      applyPreferences(DEFAULTS)
    }
  }, [])

  function update<K extends keyof AccessibilityPreferences>(key: K, value: AccessibilityPreferences[K]) {
    const next = { ...preferences, [key]: value }
    setPreferences(next)
    applyPreferences(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const options = [
    { key: "largeText" as const, title: "Larger text", description: "Increase app text for easier reading.", icon: Type },
    { key: "highContrast" as const, title: "Higher contrast", description: "Strengthen borders, text, and controls.", icon: Contrast },
    { key: "reducedMotion" as const, title: "Reduce motion", description: "Minimize transitions and animated movement.", icon: Eye },
    { key: "strongerFocus" as const, title: "Visible focus", description: "Highlight keyboard and assistive navigation.", icon: MousePointer2 },
  ]

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="inline-flex items-center rounded-full border border-black/10 bg-white/70 p-1 text-sm shadow-sm backdrop-blur-md dark:border-white/20 dark:bg-white/10">
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full p-0 text-foreground/70 transition hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10"
            aria-label="Open accessibility options"
            title="Accessibility options"
          >
            <Accessibility className="h-4 w-4" />
          </Button>
        </SheetTrigger>
      </div>
      <SheetContent side="right" className="w-full bg-background sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-cooking text-2xl">Make Chefy comfortable</SheetTitle>
          <SheetDescription>
            These controls are saved only on this device and apply throughout the app.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-7 space-y-3">
          {options.map(({ key, title, description, icon: Icon }) => (
            <div key={key} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
              <span className="rounded-xl bg-pink-500/10 p-2.5 text-pink-600 dark:text-pink-200">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
              </div>
              <Switch
                checked={preferences[key]}
                onCheckedChange={(checked) => update(key, checked)}
                aria-label={title}
              />
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          className="mt-5 w-full"
          onClick={() => {
            setPreferences(DEFAULTS)
            applyPreferences(DEFAULTS)
            localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULTS))
          }}
        >
          Reset accessibility settings
        </Button>
      </SheetContent>
    </Sheet>
  )
}

function applyPreferences(preferences: AccessibilityPreferences) {
  const root = document.documentElement
  root.toggleAttribute("data-large-text", preferences.largeText)
  root.toggleAttribute("data-high-contrast", preferences.highContrast)
  root.toggleAttribute("data-reduced-motion", preferences.reducedMotion)
  root.toggleAttribute("data-strong-focus", preferences.strongerFocus)
}
