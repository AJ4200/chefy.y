"use client"

import type React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertTriangle,
  ArrowLeft,
  ChefHat,
  Clock3,
  Download,
  Heart,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { ChatInterface } from "@/components/chat-interface"
import { IngredientSubstitution } from "@/components/ingredient-substitution"
import { RecipeDetails } from "@/components/recipe-details"
import { RecipeImage } from "@/components/recipe-image"
import { ErrorFallback } from "@/components/error-fallback"
import { cn } from "@/lib/utils"
import {
  DEFAULT_COOKING_PREFERENCES,
  addRecipe,
  getCookingPreferences,
  getSavedRecipes,
  removeRecipe,
  saveCookingPreferences,
  updateRecipe,
} from "@/lib/storage"
import type { CookingPreferences, Recipe } from "@/lib/types"

type IngredientStatus = "available" | "use-soon" | "optional" | "exclude"
type IngredientItem = { id: string; name: string; status: IngredientStatus }

const COMMON_INGREDIENTS = [
  "Eggs",
  "Milk",
  "Butter",
  "Chicken",
  "Rice",
  "Pasta",
  "Tomatoes",
  "Spinach",
  "Potatoes",
  "Onions",
  "Garlic",
  "Beans",
  "Cheese",
  "Bread",
  "Lemon",
  "Tofu",
]
const DIETARY_OPTIONS = ["Vegetarian", "Vegan", "Pescatarian", "Gluten-free", "Dairy-free", "Low-carb"]
const EQUIPMENT_OPTIONS = ["Stovetop", "Oven", "Microwave", "Air fryer", "Slow cooker", "Blender"]
const METHODS = ["Stir-fry", "Bake", "Boil", "Steam", "Grill", "One-pot"]

export default function RecipesPage() {
  const [ingredients, setIngredients] = useState<IngredientItem[]>([])
  const [ingredientInput, setIngredientInput] = useState("")
  const [methods, setMethods] = useState<string[]>([])
  const [preferences, setPreferences] = useState<CookingPreferences>(DEFAULT_COOKING_PREFERENCES)
  const [allergyInput, setAllergyInput] = useState("")
  const [cookingTime, setCookingTime] = useState("30")
  const [pantryOnly, setPantryOnly] = useState(false)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null)
  const [favorites, setFavorites] = useState<Recipe[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isRemixing, setIsRemixing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSubstitution, setShowSubstitution] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [chatRecipe, setChatRecipe] = useState<Recipe | null>(null)
  const [chatStep, setChatStep] = useState<number | undefined>()
  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const savedPreferences = getCookingPreferences()
    setPreferences(savedPreferences)
    setAllergyInput(savedPreferences.allergies.join(", "))
    setFavorites(getSavedRecipes())
    return () => requestRef.current?.abort()
  }, [])

  const suggestions = useMemo(() => {
    const query = ingredientInput.trim().toLowerCase()
    return COMMON_INGREDIENTS.filter(
      (item) =>
        item.toLowerCase().includes(query) &&
        !ingredients.some((ingredient) => ingredient.name.toLowerCase() === item.toLowerCase()),
    ).slice(0, 5)
  }, [ingredientInput, ingredients])

  const usableIngredients = ingredients.filter((ingredient) => ingredient.status !== "exclude")

  function addIngredients(value: string) {
    const values = value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
    if (!values.length) return

    setIngredients((current) => {
      const next = [...current]
      values.forEach((name) => {
        if (!next.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
          next.push({ id: crypto.randomUUID(), name, status: "available" })
        }
      })
      return next
    })
    setIngredientInput("")
  }

  function updateIngredient(id: string, status: IngredientStatus) {
    setIngredients((current) => current.map((item) => (item.id === id ? { ...item, status } : item)))
  }

  function updatePreferences(next: Partial<CookingPreferences>) {
    const merged = { ...preferences, ...next }
    setPreferences(merged)
    saveCookingPreferences(merged)
  }

  function togglePreferenceList(key: "dietary" | "equipment" | "allergies", value: string) {
    const list = preferences[key]
    updatePreferences({ [key]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value] })
  }

  async function generateRecipes() {
    if (!usableIngredients.length) return
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setIsGenerating(true)
    setError(null)
    setSelectedRecipe(null)

    try {
      const ingredientPayload = ingredients.map((ingredient) => {
        if (ingredient.status === "exclude") return `Do not include ${ingredient.name}`
        if (ingredient.status === "use-soon") return `${ingredient.name} (use soon / prioritize)`
        if (ingredient.status === "optional") return `${ingredient.name} (optional)`
        return ingredient.name
      })

      const response = await fetch("/api/generate-recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredients: ingredientPayload,
          cookingMethods: methods,
          cookingTime: cookingTime ? Number(cookingTime) : undefined,
          servings: preferences.servings,
          dietary: preferences.dietary,
          allergies: splitList(allergyInput),
          equipment: preferences.equipment,
          budget: preferences.budget,
          skillLevel: preferences.skillLevel,
          avoidIngredients: preferences.avoidIngredients,
          pantryOnly,
        }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || "Recipes could not be generated.")
      }

      const data = await response.json()
      setRecipes(
        data.recipes.map((recipe: Recipe) => ({
          ...recipe,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        })),
      )
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === "AbortError") return
      setError(requestError instanceof Error ? requestError.message : "An unexpected error occurred.")
    } finally {
      if (requestRef.current === controller) {
        setIsGenerating(false)
        requestRef.current = null
      }
    }
  }

  function toggleFavorite(recipe: Recipe) {
    const isFavorite = favorites.some((item) => item.id === recipe.id)
    if (isFavorite) {
      removeRecipe(recipe.id!)
      setFavorites((current) => current.filter((item) => item.id !== recipe.id))
    } else {
      addRecipe(recipe)
      setFavorites(getSavedRecipes())
    }
  }

  function changeRecipe(recipe: Recipe) {
    setSelectedRecipe(recipe)
    setRecipes((current) => current.map((item) => (item.id === recipe.id ? recipe : item)))
    if (favorites.some((item) => item.id === recipe.id)) {
      updateRecipe(recipe)
      setFavorites(getSavedRecipes())
    }
  }

  async function remixRecipe(recipe: Recipe, cookingMethod: string) {
    setIsRemixing(true)
    setError(null)
    try {
      const response = await fetch("/api/generate-recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredients: recipe.ingredients.map((ingredient) => `${ingredient.amount} ${ingredient.name}`),
          cookingMethods: [cookingMethod],
          cookingTime: recipe.cookingTime + (recipe.prepTime || 0),
          servings: recipe.servings,
          dietary: preferences.dietary,
          allergies: splitList(allergyInput),
          equipment: [cookingMethod],
          budget: preferences.budget,
          skillLevel: preferences.skillLevel,
          avoidIngredients: preferences.avoidIngredients,
          pantryOnly: true,
        }),
      })
      if (!response.ok) throw new Error("The recipe could not be remixed. Your original is still available.")
      const data = await response.json()
      const remixed = {
        ...data.recipes[0],
        id: recipe.id,
        imageUrl: undefined,
        notes: recipe.notes,
        rating: recipe.rating,
        collection: recipe.collection,
        createdAt: recipe.createdAt,
      } as Recipe
      changeRecipe(remixed)
    } catch (remixError) {
      setError(remixError instanceof Error ? remixError.message : "The recipe could not be remixed.")
    } finally {
      setIsRemixing(false)
    }
  }

  function exportRecipes() {
    const blob = new Blob([JSON.stringify({ recipes, exportedAt: new Date().toISOString() }, null, 2)], {
      type: "application/json",
    })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = "chefy-y-recipes.json"
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function importRecipes(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const loaded = Array.isArray(parsed) ? parsed : parsed.recipes
        if (!Array.isArray(loaded)) throw new Error("This file does not contain recipes.")
        setRecipes(loaded)
        setError(null)
      } catch (importError) {
        setError(importError instanceof Error ? importError.message : "The recipe file could not be imported.")
      }
    }
    reader.readAsText(file)
    event.target.value = ""
  }

  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 max-w-3xl">
            <Badge className="mb-3 bg-orange-500/10 text-orange-700 dark:text-orange-200">Your kitchen, your rules</Badge>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Turn what&apos;s on hand into dinner.</h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Tell Chefy what you have and what matters. You&apos;ll get practical recipes with clear missing items and safe constraints.
            </p>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
            <aside className="space-y-4 lg:sticky lg:top-24">
              <Card className="glass-panel">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ChefHat className="h-5 w-5 text-orange-500" /> What&apos;s in your kitchen?</CardTitle>
                  <CardDescription>Type one ingredient or paste a comma-separated list. Quantities are welcome.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <Label htmlFor="ingredient-entry" className="sr-only">Add ingredients</Label>
                    <div className="flex gap-2">
                      <Input
                        id="ingredient-entry"
                        value={ingredientInput}
                        onChange={(event) => setIngredientInput(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault()
                            addIngredients(ingredientInput)
                          }
                        }}
                        placeholder="e.g. 2 cans of beans"
                        className="h-11"
                      />
                      <Button onClick={() => addIngredients(ingredientInput)} disabled={!ingredientInput.trim()} className="h-11 bg-orange-500 text-white hover:bg-orange-600" aria-label="Add ingredient">
                        <Plus className="h-5 w-5" />
                      </Button>
                    </div>
                    {suggestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {suggestions.map((suggestion) => (
                          <button key={suggestion} className="rounded-full border bg-background px-2.5 py-1 text-xs text-foreground/70 hover:border-orange-500" onClick={() => addIngredients(suggestion)}>
                            + {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ingredients.map((ingredient) => (
                        <div key={ingredient.id} className={cn("group flex items-center gap-1 rounded-full border py-1 pl-3 pr-1 text-sm", ingredient.status === "exclude" && "border-red-400/40 bg-red-500/10 line-through")}>
                          <span>{ingredient.name}</span>
                          <select
                            value={ingredient.status}
                            onChange={(event) => updateIngredient(ingredient.id, event.target.value as IngredientStatus)}
                            className="max-w-24 bg-transparent text-[11px] outline-none"
                            aria-label={`Priority for ${ingredient.name}`}
                          >
                            <option value="available">Available</option>
                            <option value="use-soon">Use soon</option>
                            <option value="optional">Optional</option>
                            <option value="exclude">Don&apos;t include</option>
                          </select>
                          <button className="rounded-full p-1 hover:bg-muted" onClick={() => setIngredients((current) => current.filter((item) => item.id !== ingredient.id))} aria-label={`Remove ${ingredient.name}`}>
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Cooking style</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {METHODS.map((method) => (
                        <Button key={method} size="sm" variant={methods.includes(method) ? "default" : "outline"} onClick={() => setMethods((current) => current.includes(method) ? current.filter((item) => item !== method) : [...current, method])}>
                          {method}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="servings" className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Servings</Label>
                      <Input id="servings" type="number" min={1} max={20} value={preferences.servings} onChange={(event) => updatePreferences({ servings: Math.max(1, Number(event.target.value)) })} className="mt-1" />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Skill level</Label>
                      <div className="mt-2 grid grid-cols-4 gap-1">
                        {(["Any", "Easy", "Medium", "Hard"] as const).map((level) => (
                          <button key={level} className={cn("rounded-lg border px-2 py-2 text-xs", preferences.skillLevel === level && "border-orange-500 bg-orange-500/10 font-semibold")} onClick={() => updatePreferences({ skillLevel: level })}>{level}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="cook-time" className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> Time (min)</Label>
                      <Input id="cook-time" type="number" min={5} value={cookingTime} onChange={(event) => setCookingTime(event.target.value)} className="mt-1" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3">
                    <div>
                      <p className="text-sm font-semibold">Use only what I have</p>
                      <p className="text-xs text-muted-foreground">No surprise shopping items</p>
                    </div>
                    <Switch checked={pantryOnly} onCheckedChange={setPantryOnly} aria-label="Use only available ingredients" />
                  </div>

                  <Button onClick={generateRecipes} disabled={!usableIngredients.length || isGenerating} className="min-h-12 w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white hover:from-orange-600 hover:to-rose-600">
                    {isGenerating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Building recipes...</> : <><Sparkles className="mr-2 h-4 w-4" /> Create 3 recipes</>}
                  </Button>
                  {isGenerating && (
                    <Button variant="ghost" size="sm" className="w-full" onClick={() => requestRef.current?.abort()}>
                      Cancel generation
                    </Button>
                  )}
                </CardContent>
              </Card>

              <Card className="glass-panel">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base"><Settings2 className="h-4 w-4" /> Constraints & preferences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <ConstraintGroup title="Dietary needs" items={DIETARY_OPTIONS} selected={preferences.dietary} onToggle={(item) => togglePreferenceList("dietary", item)} />
                  <ConstraintGroup title="Available equipment" items={EQUIPMENT_OPTIONS} selected={preferences.equipment} onToggle={(item) => togglePreferenceList("equipment", item)} />
                  <div>
                    <Label className="text-xs uppercase tracking-wide text-muted-foreground">Budget</Label>
                    <div className="mt-2 grid grid-cols-4 gap-1">
                      {(["Any", "Low", "Moderate", "Flexible"] as const).map((budget) => (
                        <button key={budget} className={cn("rounded-lg border px-2 py-2 text-xs", preferences.budget === budget && "border-orange-500 bg-orange-500/10 font-semibold")} onClick={() => updatePreferences({ budget })}>{budget}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="allergies" className="flex items-center gap-1 text-xs uppercase tracking-wide text-muted-foreground"><AlertTriangle className="h-3.5 w-3.5" /> Allergies (comma-separated)</Label>
                    <Input id="allergies" value={allergyInput} onChange={(event) => setAllergyInput(event.target.value)} onBlur={() => updatePreferences({ allergies: splitList(allergyInput) })} placeholder="e.g. peanuts, shellfish" className="mt-2" />
                    <p className="mt-1 text-xs text-muted-foreground">These are strict exclusions for every generation.</p>
                  </div>
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => { setAllergyInput(""); updatePreferences(DEFAULT_COOKING_PREFERENCES) }}>
                    <RotateCcw className="mr-2 h-3.5 w-3.5" /> Reset preferences
                  </Button>
                </CardContent>
              </Card>
            </aside>

            <section className="min-w-0">
              {error && <ErrorFallback error={error} onRetry={generateRecipes} />}
              {isGenerating && !recipes.length && <LoadingRecipes />}
              {showSubstitution ? (
                <IngredientSubstitution recipe={selectedRecipe} onClose={() => setShowSubstitution(false)} />
              ) : selectedRecipe ? (
                <div className="space-y-4">
                  <Button variant="ghost" onClick={() => setSelectedRecipe(null)}><ArrowLeft className="mr-2 h-4 w-4" /> Back to suggestions</Button>
                  <RecipeDetails
                    recipe={selectedRecipe}
                    isFavorite={favorites.some((item) => item.id === selectedRecipe.id)}
                    onFavorite={toggleFavorite}
                    onChat={(recipe, step) => { setChatRecipe(recipe); setChatStep(step); setShowChat(true) }}
                    onChange={changeRecipe}
                    onSubstitute={() => setShowSubstitution(true)}
                    onRemix={remixRecipe}
                    isRemixing={isRemixing}
                  />
                </div>
              ) : recipes.length ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-2xl font-bold">Your best matches</h2>
                      <p className="text-sm text-muted-foreground">Open a recipe to inspect ingredients, scale servings, or start cooking.</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={exportRecipes}><Download className="mr-2 h-4 w-4" /> Export</Button>
                      <label>
                        <input type="file" accept="application/json,.json" className="sr-only" onChange={importRecipes} />
                        <span className="inline-flex h-10 cursor-pointer items-center rounded-md border px-4 text-sm font-medium"><Upload className="mr-2 h-4 w-4" /> Import</span>
                      </label>
                    </div>
                  </div>
                  <div className="grid gap-4 xl:grid-cols-3">
                    {recipes.map((recipe) => (
                      <button key={recipe.id} className="group overflow-hidden rounded-3xl border bg-card text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl" onClick={() => setSelectedRecipe(recipe)}>
                        <RecipeImage recipe={recipe} className="aspect-[16/10] rounded-none" />
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-xl font-bold">{recipe.name}</h3>
                            {favorites.some((item) => item.id === recipe.id) && <Heart className="h-5 w-5 shrink-0 fill-rose-500 text-rose-500" />}
                          </div>
                          <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{recipe.description}</p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Badge variant="secondary">{(recipe.prepTime || 0) + recipe.cookingTime} min</Badge>
                            <Badge variant="secondary">{recipe.difficulty}</Badge>
                            <Badge className={recipe.ingredients.filter((item) => item.available === false).length ? "bg-amber-500/15 text-amber-800 dark:text-amber-200" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"}>
                              {recipe.ingredients.filter((item) => item.available === false).length || "No"} missing
                            </Badge>
                          </div>
                          {recipe.matchReason && <p className="mt-4 border-t pt-3 text-xs font-medium text-orange-600">{recipe.matchReason}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <Card className="glass-panel border-dashed">
                  <CardContent className="flex min-h-[440px] flex-col items-center justify-center px-6 text-center">
                    <div className="rounded-3xl bg-orange-500/10 p-6"><Search className="h-10 w-10 text-orange-500" /></div>
                    <h2 className="mt-5 text-2xl font-bold">Start with what you have</h2>
                    <p className="mt-2 max-w-md text-muted-foreground">Add ingredients, choose any strict preferences, and Chefy will explain why each recipe fits.</p>
                  </CardContent>
                </Card>
              )}
            </section>
          </div>
        </div>
      </main>

      <Sheet open={showChat} onOpenChange={setShowChat}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader><SheetTitle>Ask Chefy</SheetTitle><SheetDescription>Chefy already knows this recipe and its steps.</SheetDescription></SheetHeader>
          <div className="mt-5"><ChatInterface recipe={chatRecipe} currentStep={chatStep} onClose={() => setShowChat(false)} /></div>
        </SheetContent>
      </Sheet>

      <Footer />
      <CookieConsent />
    </div>
  )
}

function ConstraintGroup({ title, items, selected, onToggle }: { title: string; items: string[]; selected: string[]; onToggle: (item: string) => void }) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wide text-muted-foreground">{title}</Label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <button key={item} onClick={() => onToggle(item)} className={cn("rounded-full border px-2.5 py-1.5 text-xs", selected.includes(item) ? "border-orange-500 bg-orange-500/10 font-semibold" : "hover:border-orange-400")}>{item}</button>
        ))}
      </div>
    </div>
  )
}

function LoadingRecipes() {
  return (
    <Card className="glass-panel">
      <CardContent className="flex min-h-[440px] flex-col items-center justify-center text-center">
        <Loader2 className="h-12 w-12 animate-spin text-orange-500" />
        <h2 className="mt-5 text-xl font-bold">Matching your kitchen</h2>
        <p className="mt-2 max-w-sm text-muted-foreground">Checking ingredients, constraints, timing, and practical substitutions.</p>
      </CardContent>
    </Card>
  )
}

function splitList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean)
}
