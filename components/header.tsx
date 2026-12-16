"use client"

import Image from "next/image"
import Link from "next/link"
import { CalendarDays, ChefHat, Heart, History, Menu } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/theme-toggle"
import { AccessibilityControls } from "@/components/accessibility-controls"

const LINKS = [
  { href: "/recipes", label: "Create", icon: ChefHat },
  { href: "/planner", label: "Meal plan", icon: CalendarDays },
  { href: "/saved", label: "Cookbook", icon: Heart },
  { href: "/history", label: "Chats", icon: History },
]

export function Header() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <header className="native-safe-header sticky top-0 z-50 overflow-hidden rounded-b-3xl border-b border-purple-950/10 bg-[#faf7ff]/85 shadow-lg backdrop-blur-xl dark:border-purple-300/15 dark:bg-[#120b1c]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Chefy.Y home">
          <span className="overflow-hidden rounded-xl border border-purple-500/20 bg-white shadow-sm">
            <Image src="/chefy-logo.png" alt="" width={40} height={40} priority className="h-10 w-10 object-cover" />
          </span>
          <span className="text-xl font-black tracking-tight">Chefy<span className="text-pink-500">.Y</span></span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Button asChild variant="ghost" size="sm" key={href} className="text-foreground/75 hover:text-foreground">
              <Link href={href}><Icon className="mr-2 h-4 w-4" />{label}</Link>
            </Button>
          ))}
          <AccessibilityControls />
          <ThemeToggle className="ml-2" />
        </nav>

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation menu"><Menu className="h-6 w-6" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="bg-background">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="mt-10 flex flex-col gap-2">
              {LINKS.map(({ href, label, icon: Icon }) => (
                <Button asChild variant="ghost" key={href} className="h-12 justify-start" onClick={() => setIsOpen(false)}>
                  <Link href={href}><Icon className="mr-3 h-5 w-5" />{label}</Link>
                </Button>
              ))}
              <div className="mt-4 flex justify-center gap-2 border-t pt-4">
                <AccessibilityControls />
                <ThemeToggle />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
