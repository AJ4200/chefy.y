"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowRight, CalendarDays, CheckCircle2, ChefHat, Clock3, Heart, MessageCircle, ShieldCheck, ShoppingBasket, Sparkles, Utensils } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { ChatInterface } from "@/components/chat-interface"

export default function HomePage() {
  const [isChatOpen, setIsChatOpen] = useState(false)

  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="px-4 pb-12 pt-10 sm:pb-20 sm:pt-16">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <Badge className="border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-orange-700 dark:text-orange-200">
                <Sparkles className="mr-1.5 h-3.5 w-3.5" /> The practical AI kitchen companion
              </Badge>
              <h1 className="mt-6 text-5xl font-black leading-[0.98] tracking-[-0.05em] sm:text-6xl lg:text-7xl">
                Dinner starts with
                <span className="mt-2 block text-orange-500">what&apos;s already there.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                Add what&apos;s in your kitchen. Get reliable recipes that respect your time, allergies, equipment, and budget—then cook one clear step at a time.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-12 bg-orange-500 px-6 text-base text-white hover:bg-orange-600">
                  <Link href="/recipes"><ChefHat className="mr-2 h-5 w-5" /> Cook with what I have <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
                <Button onClick={() => setIsChatOpen(true)} variant="outline" className="h-12 px-6 text-base">
                  <MessageCircle className="mr-2 h-5 w-5" /> Ask Chefy
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> No account needed</span>
                <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Strict allergy exclusions</span>
                <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-emerald-500" /> Hands-free cooking mode</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-orange-500/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-orange-950/10 bg-[#fffdf8] shadow-2xl dark:border-white/10 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-black/5 p-5 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <Image src="/chefy-logo.png" alt="" width={48} height={48} className="h-12 w-12 rounded-2xl object-cover" />
                    <div><p className="font-bold">Tonight&apos;s best match</p><p className="text-xs text-muted-foreground">Built around 8 ingredients</p></div>
                  </div>
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-200">3 missing</Badge>
                </div>
                <div className="p-6">
                  <div className="rounded-2xl bg-gradient-to-br from-orange-100 to-rose-100 p-5 dark:from-orange-950/50 dark:to-rose-950/40">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">One-pan comfort</p>
                    <h2 className="mt-2 text-3xl font-black">Smoky tomato bean skillet</h2>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge variant="secondary">28 min</Badge><Badge variant="secondary">Easy</Badge><Badge variant="secondary">2 servings</Badge>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">You have</p><p className="mt-1 font-bold">Tomatoes, beans, onion</p></div>
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4"><p className="text-xs text-amber-700 dark:text-amber-200">Need</p><p className="mt-1 font-bold">Feta + herbs</p></div>
                  </div>
                  <Button className="mt-5 h-11 w-full bg-orange-500 text-white hover:bg-orange-600" asChild><Link href="/recipes">Make my recipe matches</Link></Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-black/5 bg-white/55 px-4 py-16 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-orange-500">From fridge to finish</p>
              <h2 className="mt-3 text-3xl font-black sm:text-4xl">Less improvising. More cooking.</h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Utensils, title: "Tell us what you have", text: "Add quantities and mark ingredients to use soon, keep optional, or avoid." },
                { icon: SettingsIcon, title: "Set what matters", text: "Choose serving size, time, diet, equipment, budget, and strict allergy exclusions." },
                { icon: ChefHat, title: "Cook with confidence", text: "Use clear steps, scaled amounts, objective doneness cues, and built-in timers." },
                { icon: ShoppingBasket, title: "Plan the week", text: "Save favorites, organize collections, and build one practical shopping list." },
              ].map(({ icon: Icon, title, text }) => (
                <Card key={title} className="glass-panel h-full rounded-2xl">
                  <CardContent className="p-6">
                    <span className="inline-flex rounded-xl bg-orange-500/10 p-3 text-orange-600"><Icon className="h-5 w-5" /></span>
                    <h3 className="mt-5 text-lg font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16">
          <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-3">
            <Link href="/saved" className="rounded-3xl border bg-card p-6 transition hover:-translate-y-1 hover:shadow-xl"><Heart className="h-7 w-7 text-rose-500" /><h3 className="mt-4 text-xl font-bold">Build your cookbook</h3><p className="mt-2 text-sm text-muted-foreground">Search, rate, annotate, and organize recipes into collections.</p></Link>
            <Link href="/planner" className="rounded-3xl border bg-card p-6 transition hover:-translate-y-1 hover:shadow-xl"><CalendarDays className="h-7 w-7 text-emerald-500" /><h3 className="mt-4 text-xl font-bold">Plan a calmer week</h3><p className="mt-2 text-sm text-muted-foreground">Assign dinners and consolidate only the ingredients you lack.</p></Link>
            <button onClick={() => setIsChatOpen(true)} className="rounded-3xl border bg-card p-6 text-left transition hover:-translate-y-1 hover:shadow-xl"><MessageCircle className="h-7 w-7 text-orange-500" /><h3 className="mt-4 text-xl font-bold">Ask while you cook</h3><p className="mt-2 text-sm text-muted-foreground">Get recipe-aware answers without repeating your question context.</p></button>
          </div>
        </section>
      </main>

      <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader><SheetTitle>Cooking assistant</SheetTitle><SheetDescription>Ask a question, upload a photo, or get a practical cooking tip.</SheetDescription></SheetHeader>
          <div className="mt-5"><ChatInterface recipe={null} onClose={() => setIsChatOpen(false)} /></div>
        </SheetContent>
      </Sheet>
      <Footer />
      <CookieConsent />
    </div>
  )
}

function SettingsIcon({ className }: { className?: string }) {
  return <Sparkles className={className} />
}
