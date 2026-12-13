"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CalendarDays, Check, Plus, ShoppingBasket, Sparkles, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { buildShoppingItems, getMealPlan, getSavedRecipes, saveMealPlan } from "@/lib/storage"
import type { MealPlan, Recipe } from "@/lib/types"
import { cn } from "@/lib/utils"

export default function PlannerPage() {
  const [plan, setPlan] = useState<MealPlan | null>(null)
  const [recipes, setRecipes] = useState<Recipe[]>([])

  useEffect(() => {
    setRecipes(getSavedRecipes())
    setPlan(getMealPlan())
  }, [])

  const selectedCount = plan?.days.filter((day) => day.recipe).length || 0
  const checkedCount = plan?.shoppingItems.filter((item) => item.checked).length || 0
  const progress = useMemo(() => plan?.shoppingItems.length ? (checkedCount / plan.shoppingItems.length) * 100 : 0, [checkedCount, plan?.shoppingItems.length])

  function commit(next: MealPlan) {
    setPlan(next)
    saveMealPlan(next)
  }

  function assignRecipe(dayId: string, recipeId: string) {
    if (!plan) return
    const recipe = recipes.find((item) => item.id === recipeId)
    const days = plan.days.map((day) => day.id === dayId ? { ...day, recipe } : day)
    commit({ days, shoppingItems: mergeCheckedItems(buildShoppingItems(days), plan.shoppingItems) })
  }

  function toggleItem(id: string) {
    if (!plan) return
    commit({ ...plan, shoppingItems: plan.shoppingItems.map((item) => item.id === id ? { ...item, checked: !item.checked } : item) })
  }

  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-200">Plan once, cook calmly</Badge>
              <h1 className="mt-3 text-4xl font-black">Your week, simplified.</h1>
              <p className="mt-2 text-muted-foreground">Reuse ingredients across dinners and shop from one consolidated list.</p>
            </div>
            <Button asChild className="bg-orange-500 text-white hover:bg-orange-600"><Link href="/saved"><Plus className="mr-2 h-4 w-4" /> Save more recipes</Link></Button>
          </div>

          {!plan ? (
            <Card className="glass-panel mt-8"><CardContent className="min-h-80" /></Card>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Weekly plan</h2>
                  <span className="text-sm text-muted-foreground">{selectedCount} of 7 dinners planned</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {plan.days.map((day) => (
                    <Card key={day.id} className="glass-panel overflow-hidden">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base"><CalendarDays className="h-4 w-4 text-orange-500" /> {day.day}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {day.recipe ? (
                          <div className="rounded-xl bg-muted/60 p-3">
                            <p className="font-semibold">{day.recipe.name}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{(day.recipe.prepTime || 0) + day.recipe.cookingTime} min · {day.recipe.servings} servings</p>
                            <Button variant="ghost" size="sm" className="mt-2 h-8 px-2 text-red-500" onClick={() => assignRecipe(day.id, "")}><Trash2 className="mr-1 h-3.5 w-3.5" /> Remove</Button>
                          </div>
                        ) : (
                          <select aria-label={`Choose dinner for ${day.day}`} defaultValue="" onChange={(event) => assignRecipe(day.id, event.target.value)} disabled={!recipes.length} className="flex h-24 w-full rounded-xl border border-dashed bg-background px-3 text-sm">
                            <option value="" disabled>{recipes.length ? "Choose a saved recipe" : "Save a recipe first"}</option>
                            {recipes.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}
                          </select>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {!recipes.length && <p className="mt-4 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">Generate and save at least one recipe before creating a meal plan.</p>}
              </section>

              <Card className="glass-panel h-fit lg:sticky lg:top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ShoppingBasket className="h-5 w-5 text-emerald-500" /> Shopping list</CardTitle>
                  <CardDescription>Only ingredients marked missing by your planned recipes.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>{checkedCount} of {plan.shoppingItems.length} checked</span><span>{Math.round(progress)}%</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} /></div>
                  </div>
                  {plan.shoppingItems.length ? (
                    <div className="space-y-2">
                      {plan.shoppingItems.map((item) => (
                        <button key={item.id} onClick={() => toggleItem(item.id)} className={cn("flex w-full items-start gap-3 rounded-xl border p-3 text-left transition", item.checked && "bg-emerald-500/10 opacity-60")}>
                          <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border", item.checked && "border-emerald-500 bg-emerald-500 text-white")}>{item.checked && <Check className="h-3.5 w-3.5" />}</span>
                          <span className="min-w-0">
                            <span className={cn("block font-medium", item.checked && "line-through")}>{item.name}</span>
                            <span className="text-xs text-muted-foreground">{item.amount}</span>
                            <span className="mt-1 block truncate text-[11px] text-orange-600">{item.recipes.join(" · ")}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-48 flex-col items-center justify-center text-center">
                      <Sparkles className="h-8 w-8 text-muted-foreground" />
                      <p className="mt-3 font-medium">Your list is ready when you are.</p>
                      <p className="mt-1 text-sm text-muted-foreground">Add recipes to the week to collect missing ingredients.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
      <Footer />
      <CookieConsent />
    </div>
  )
}

function mergeCheckedItems(next: MealPlan["shoppingItems"], previous: MealPlan["shoppingItems"]) {
  return next.map((item) => ({ ...item, checked: previous.find((old) => old.id === item.id)?.checked || false }))
}
