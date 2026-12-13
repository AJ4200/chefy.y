"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, ChefHat, Clock3, Heart, Loader2, MessageCircle, Minus, Plus, ShoppingBasket, Sparkles, Star, WandSparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { RecipeImage } from "@/components/recipe-image"
import { MarkdownContent } from "@/components/markdown-content"
import { CookingMode } from "@/components/cooking-mode"
import type { Recipe } from "@/lib/types"

interface RecipeDetailsProps {
  recipe: Recipe
  isFavorite?: boolean
  onFavorite?: (recipe: Recipe) => void
  onChat?: (recipe: Recipe, step?: number) => void
  onChange?: (recipe: Recipe) => void
  onSubstitute?: () => void
  onRemix?: (recipe: Recipe, cookingMethod: string) => void
  isRemixing?: boolean
}

export function RecipeDetails({
  recipe,
  isFavorite = false,
  onFavorite,
  onChat,
  onChange,
  onSubstitute,
  onRemix,
  isRemixing = false,
}: RecipeDetailsProps) {
  const [servings, setServings] = useState(recipe.servings)
  const [cooking, setCooking] = useState(false)
  const [notes, setNotes] = useState(recipe.notes || "")
  const [rating, setRating] = useState(recipe.rating || 0)
  const [remixMethod, setRemixMethod] = useState(recipe.cookingMethod)

  useEffect(() => {
    setServings(recipe.servings)
    setNotes(recipe.notes || "")
    setRating(recipe.rating || 0)
    setRemixMethod(recipe.cookingMethod)
  }, [recipe.cookingMethod, recipe.id, recipe.notes, recipe.rating, recipe.servings])

  const missingIngredients = recipe.ingredients.filter((ingredient) => ingredient.available === false)
  const scale = servings / recipe.servings
  const ingredients = useMemo(
    () => recipe.ingredients.map((ingredient) => ({ ...ingredient, displayAmount: scaleAmount(ingredient.amount, scale) })),
    [recipe.ingredients, scale],
  )

  function updatePersonalDetails(nextNotes = notes, nextRating = rating) {
    onChange?.({ ...recipe, notes: nextNotes, rating: nextRating })
  }

  return (
    <>
      <Card className="glass-panel overflow-hidden">
        <div className="grid xl:grid-cols-[0.75fr_1.25fr]">
          <div className="p-4 sm:p-6">
            <RecipeImage recipe={recipe} className="aspect-[4/3]" />
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Metric icon={<Clock3 className="h-4 w-4" />} value={`${(recipe.prepTime || 0) + recipe.cookingTime} min`} label="Total" />
              <Metric icon={<ChefHat className="h-4 w-4" />} value={recipe.difficulty} label="Level" />
              <Metric icon={<ShoppingBasket className="h-4 w-4" />} value={String(missingIngredients.length)} label="Missing" />
            </div>
            {recipe.matchReason && (
              <div className="mt-4 rounded-2xl border border-orange-500/20 bg-orange-500/10 p-4 text-sm">
                <p className="font-semibold text-orange-700 dark:text-orange-200">Why this recipe works</p>
                <p className="mt-1 text-foreground/75">{recipe.matchReason}</p>
              </div>
            )}
          </div>

          <div>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <CardTitle className="text-2xl sm:text-3xl">{recipe.name}</CardTitle>
                  <CardDescription className="mt-2 text-base text-foreground/70">
                    <MarkdownContent content={recipe.description} />
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {onChat && (
                    <Button variant="outline" size="icon" onClick={() => onChat(recipe)} aria-label="Ask Chefy about this recipe">
                      <MessageCircle className="h-5 w-5" />
                    </Button>
                  )}
                  {onFavorite && (
                    <Button variant="outline" size="icon" onClick={() => onFavorite(recipe)} aria-label={isFavorite ? "Remove saved recipe" : "Save recipe"}>
                      <Heart className={cn("h-5 w-5", isFavorite && "fill-rose-500 text-rose-500")} />
                    </Button>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{recipe.prepTime || 0} min prep</Badge>
                <Badge variant="secondary">{recipe.cookingTime} min cook</Badge>
                <Badge variant="secondary">{recipe.cookingMethod}</Badge>
                {recipe.allergenWarnings?.map((allergen) => (
                  <Badge key={allergen} className="bg-amber-500/15 text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="mr-1 h-3 w-3" /> {allergen}
                  </Badge>
                ))}
              </div>
            </CardHeader>

            <CardContent className="space-y-7">
              <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">Ingredients</h2>
                  <div className="flex items-center gap-2 rounded-full border p-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setServings(Math.max(1, servings - 1))} aria-label="Fewer servings">
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="min-w-20 text-center text-sm font-semibold">{servings} servings</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setServings(servings + 1)} aria-label="More servings">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ingredients.map((ingredient, index) => (
                    <div key={`${ingredient.name}-${index}`} className={cn("rounded-xl border p-3", ingredient.available === false && "border-amber-500/30 bg-amber-500/5")}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{ingredient.name}</p>
                          {ingredient.preparation && <p className="text-xs text-foreground/55">{ingredient.preparation}</p>}
                          {ingredient.available === false && ingredient.substitute && (
                            <button className="mt-1 text-left text-xs font-medium text-orange-600 underline-offset-2 hover:underline" onClick={onSubstitute}>
                              Try: {ingredient.substitute}
                            </button>
                          )}
                        </div>
                        <span className="shrink-0 text-right text-sm font-semibold text-foreground/70">{ingredient.displayAmount}</span>
                      </div>
                      <span className={cn("mt-2 inline-block text-[11px] font-semibold uppercase tracking-wide", ingredient.available === false ? "text-amber-600" : "text-emerald-600")}>
                        {ingredient.available === false ? "Missing" : "You have this"}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <Button onClick={() => setCooking(true)} className="w-full min-h-12 bg-gradient-to-r from-orange-500 to-rose-500 text-white hover:from-orange-600 hover:to-rose-600">
                <Sparkles className="mr-2 h-5 w-5" />
                Start hands-free cooking mode
              </Button>
              {onRemix && (
                <div className="rounded-2xl border bg-muted/30 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Use different equipment?</p>
                      <p className="text-xs text-muted-foreground">Rebuilds the timing and method while keeping this recipe&apos;s ingredients.</p>
                    </div>
                    <div className="flex gap-2">
                      <select value={remixMethod} onChange={(event) => setRemixMethod(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm" aria-label="New cooking method">
                        {["One-pot", "Oven", "Stovetop", "Air fryer", "Slow cooker", "Grill"].map((method) => <option key={method}>{method}</option>)}
                      </select>
                      <Button variant="outline" disabled={isRemixing} onClick={() => onRemix(recipe, remixMethod)}>
                        {isRemixing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <WandSparkles className="mr-2 h-4 w-4" />}
                        Remix
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <Separator />

              <section>
                <h2 className="text-lg font-bold">Method</h2>
                <ol className="mt-4 space-y-4">
                  {recipe.instructions.map((instruction, index) => (
                    <li key={index} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">{index + 1}</span>
                      <MarkdownContent content={instruction} className="leading-relaxed text-foreground/85" />
                    </li>
                  ))}
                </ol>
              </section>

              <section className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-muted/50 p-4">
                  <h3 className="font-bold">Chef&apos;s cues</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground/75">
                    {(recipe.donenessCues?.length ? recipe.donenessCues : recipe.tips).map((cue) => <li key={cue}>{cue}</li>)}
                  </ul>
                </div>
                <div className="rounded-2xl bg-muted/50 p-4">
                  <h3 className="font-bold">Serve it</h3>
                  <MarkdownContent content={recipe.presentation} className="mt-2 text-sm leading-relaxed text-foreground/75" />
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={`notes-${recipe.id}`} className="font-bold">My notes</Label>
                  <div className="flex" aria-label="Recipe rating">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button key={value} onClick={() => { setRating(value); updatePersonalDetails(notes, value) }} className="p-1" aria-label={`Rate ${value} stars`}>
                        <Star className={cn("h-5 w-5", value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
                      </button>
                    ))}
                  </div>
                </div>
                <Textarea
                  id={`notes-${recipe.id}`}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  onBlur={() => updatePersonalDetails()}
                  placeholder="What would you change next time?"
                  className="mt-2 min-h-24"
                />
                <p className="mt-2 text-xs text-muted-foreground">Times are estimates; start with the doneness cues. Notes and ratings are stored with saved recipes on this device.</p>
              </section>
            </CardContent>
          </div>
        </div>
      </Card>
      {cooking && (
        <CookingMode
          recipe={{ ...recipe, servings }}
          onClose={() => setCooking(false)}
          onAskStep={(step) => {
            setCooking(false)
            onChat?.(recipe, step)
          }}
        />
      )}
    </>
  )
}

function Metric({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl bg-muted/60 p-3 text-center">
      <div className="flex items-center justify-center gap-1 text-orange-600">{icon}<span className="font-bold">{value}</span></div>
      <p className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  )
}

function scaleAmount(amount: string, scale: number) {
  if (scale === 1) return amount
  const match = amount.match(/^((?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?|\d*\s*[½¼¾])\s*(.*)$/)
  if (!match) return `${amount} (adjust to taste for ${scale.toFixed(2)}x)`
  const value = parseAmount(match[1])
  if (!Number.isFinite(value)) return amount
  const scaled = Math.round(value * scale * 100) / 100
  return `${scaled} ${match[2]}`.trim()
}

function parseAmount(value: string) {
  if (value.includes("½")) return Number.parseInt(value, 10) + 0.5 || 0.5
  if (value.includes("¼")) return Number.parseInt(value, 10) + 0.25 || 0.25
  if (value.includes("¾")) return Number.parseInt(value, 10) + 0.75 || 0.75
  if (value.includes("/")) {
    const [whole, fraction] = value.trim().split(/\s+/, 2)
    if (fraction) {
      const [top, bottom] = fraction.split("/").map(Number)
      return Number(whole) + top / bottom
    }
    const [top, bottom] = value.split("/").map(Number)
    return top / bottom
  }
  return Number(value)
}
