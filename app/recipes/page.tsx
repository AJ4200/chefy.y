"use client"

import type React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertTriangle,
  ArrowLeft,
  Beef,
  CircleDot,
  Check,
  ChefHat,
  Clock3,
  Container,
  CookingPot,
  Download,
  Droplets,
  Drumstick,
  Flame,
  Grid3X3,
  Heart,
  Loader2,
  Microwave,
  Plus,
  Pizza,
  RefreshCw,
  RotateCcw,
  Search,
  Salad,
  Settings2,
  Soup,
  Sparkles,
  Timer,
  Upload,
  Users,
  UtensilsCrossed,
  Waves,
  Wind,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { ChatInterface } from "@/components/chat-interface"
import { IngredientSubstitution } from "@/components/ingredient-substitution"
import { RecipeDetails } from "@/components/recipe-details"
import { RecipeImage } from "@/components/recipe-image"
import { ErrorFallback } from "@/components/error-fallback"
import { cn } from "@/lib/utils"
import { nativeImpact } from "@/lib/native"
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
const METHODS = [
  { name: "Stir-fry", icon: Flame },
  { name: "Bake", icon: Pizza },
  { name: "Roast", icon: Drumstick },
  { name: "Grill", icon: Beef },
  { name: "Boil", icon: Waves },
  { name: "Simmer", icon: Droplets },
  { name: "Steam", icon: Wind },
  { name: "Pan-sear", icon: CircleDot },
  { name: "One-pot", icon: CookingPot },
  { name: "Air fryer", icon: Grid3X3 },
  { name: "Slow cooker", icon: Timer },
  { name: "Pressure cook", icon: RefreshCw },
  { name: "Microwave", icon: Microwave },
  { name: "No-cook", icon: Salad },
  { name: "Soup / stew", icon: Soup },
  { name: "Sous vide", icon: Container },
  { name: "Braised", icon: UtensilsCrossed },
]
const TIME_OPTIONS = ["15", "25", "30", "45", "60"]
const INGREDIENT_STATUSES: Array<{ value: IngredientStatus; label: string; color: string }> = [
  { value: "available", label: "Ready", color: "bg-emerald-500" },
  { value: "use-soon", label: "Use soon", color: "bg-amber-500" },
  { value: "optional", label: "Optional", color: "bg-sky-500" },
  { value: "exclude", label: "Avoid", color: "bg-red-500" },
]

export default function RecipesPage() {
  const [ingredients, setIngredients] = useState<IngredientItem[]>([])
  const [ingredientInput, setIngredientInput] = useState("")
  const [methods, setMethods] = useState<string[]>([])
  const [showAllMethods, setShowAllMethods] = useState(false)
  const [preferences, setPreferences] = useState<CookingPreferences>(DEFAULT_COOKING_PREFERENCES)
  const [allergyInput, setAllergyInput] = useState("")
  const [cookingTime, setCookingTime] = useState("")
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
  const visibleMethods = showAllMethods ? METHODS : METHODS.slice(0, 9)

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

  function cycleIngredientStatus(ingredient: IngredientItem) {
    const currentIndex = INGREDIENT_STATUSES.findIndex((status) => status.value === ingredient.status)
    updateIngredient(ingredient.id, INGREDIENT_STATUSES[(currentIndex + 1) % INGREDIENT_STATUSES.length].value)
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
    void nativeImpact()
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
            <Badge className="mb-3 bg-pink-500/10 text-purple-700 dark:text-pink-200">Your kitchen, your rules</Badge>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Turn what&apos;s on hand into dinner.</h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Tell Chefy what you have and what matters. You&apos;ll get practical recipes with clear missing items and safe constraints.
            </p>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
            <aside className="space-y-4 lg:sticky lg:top-24">
              <Card className="glass-panel">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ChefHat className="h-5 w-5 text-pink-500" /> What&apos;s in your kitchen?</CardTitle>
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
                      <Button onClick={() => addIngredients(ingredientInput)} disabled={!ingredientInput.trim()} className="h-11 bg-pink-500 text-white hover:bg-pink-600" aria-label="Add ingredient">
                        <Plus className="h-5 w-5" />
                      </Button>
                    </div>
                    {suggestions.length > 0 && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {suggestions.map((suggestion) => (
                          <QuickAddCard key={suggestion} label={suggestion} onClick={() => addIngredients(suggestion)} />
                        ))}
                      </div>
                    )}
                    <div className="mt-3 grid gap-2">
                      {ingredients.map((ingredient) => {
                        const status = INGREDIENT_STATUSES.find((item) => item.value === ingredient.status)!
                        return (
                          <div key={ingredient.id} className={cn("group flex items-center gap-3 rounded-2xl border bg-background/70 p-2.5 text-sm transition hover:border-pink-400/60", ingredient.status === "exclude" && "border-red-400/40 bg-red-500/5")}>
                            <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", status.color)} />
                            <span className={cn("min-w-0 flex-1 truncate font-medium", ingredient.status === "exclude" && "line-through opacity-60")}>{ingredient.name}</span>
                            <button type="button" className="rounded-full border bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition hover:border-pink-400 hover:text-foreground" onClick={() => cycleIngredientStatus(ingredient)} aria-label={`Change ${ingredient.name} status. Currently ${status.label}.`}>
                              {status.label}
                            </button>
                            <button className="rounded-full p-1.5 hover:bg-muted" onClick={() => setIngredients((current) => current.filter((item) => item.id !== ingredient.id))} aria-label={`Remove ${ingredient.name}`}>
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <Label>Cooking style <span className="font-normal text-muted-foreground">(optional)</span></Label>
                      <span className="text-[11px] text-muted-foreground">{methods.length ? `${methods.length} selected` : "Chefy chooses"}</span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {visibleMethods.map(({ name, icon: Icon }) => (
                        <OptionCard
                          key={name}
                          label={name}
                          selected={methods.includes(name)}
                          onClick={() => setMethods((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name])}
                          icon={<Icon className="h-5 w-5" />}
                          compact
                        />
                      ))}
                    </div>
                    <button type="button" onClick={() => setShowAllMethods((current) => !current)} className="mt-2 w-full rounded-xl py-2 text-xs font-semibold text-purple-600 transition hover:bg-pink-500/5 hover:text-pink-600 dark:text-pink-200">
                      {showAllMethods ? "Show fewer styles" : `Show ${METHODS.length - 9} more styles`}
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Servings <span className="font-normal text-muted-foreground">(optional)</span></Label>
                      <div className="mt-2 flex items-center justify-between rounded-2xl border bg-background/65 p-2">
                        <Button type="button" variant="ghost" size="icon" className="h-10 w-10" onClick={() => updatePreferences({ servings: preferences.servings <= 2 ? 0 : preferences.servings - 1 })} aria-label="Decrease servings or choose automatic">-</Button>
                        <div className="text-center">
                          <p className="text-2xl font-black" aria-live="polite">{preferences.servings || "Auto"}</p>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{preferences.servings ? "people" : "ingredient-led"}</p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-10 w-10" onClick={() => updatePreferences({ servings: preferences.servings === 0 ? 2 : Math.min(20, preferences.servings + 1) })} aria-label="Increase servings"><Plus className="h-4 w-4" /></Button>
                      </div>
                      {!preferences.servings && <p className="mt-1 text-center text-[11px] text-muted-foreground">Ingredients decide a practical yield.</p>}
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Skill level</Label>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {(["Any", "Easy", "Medium", "Hard"] as const).map((level) => (
                          <OptionCard key={level} label={level} selected={preferences.skillLevel === level} onClick={() => updatePreferences({ skillLevel: level })} compact />
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> Time available <span className="font-normal text-muted-foreground">(optional)</span></Label>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <OptionCard label="Auto" selected={!cookingTime} onClick={() => setCookingTime("")} compact />
                        {TIME_OPTIONS.map((time) => (
                          <OptionCard key={time} label={`${time} min`} selected={cookingTime === time} onClick={() => setCookingTime(time)} compact />
                        ))}
                        <OptionCard label="Custom" selected={Boolean(cookingTime) && !TIME_OPTIONS.includes(cookingTime)} onClick={() => setCookingTime("90")} compact />
                      </div>
                      {Boolean(cookingTime) && !TIME_OPTIONS.includes(cookingTime) && (
                        <Input type="number" min={5} value={cookingTime} onChange={(event) => setCookingTime(event.target.value)} placeholder="Custom minutes" aria-label="Custom cooking time" className="mt-2" autoFocus />
                      )}
                    </div>
                  </div>

                  <button type="button" className={cn("flex w-full items-center justify-between rounded-2xl border bg-background/65 p-3 text-left transition", pantryOnly && "border-pink-500/50 bg-pink-500/10")} onClick={() => setPantryOnly((current) => !current)} aria-pressed={pantryOnly}>
                    <div>
                      <p className="text-sm font-semibold">Use only what I have</p>
                      <p className="text-xs text-muted-foreground">No surprise shopping items</p>
                    </div>
                    <span className={cn("relative h-6 w-11 rounded-full border-2 border-transparent bg-input transition-colors", pantryOnly && "bg-primary")} aria-hidden="true">
                      <span className={cn("absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-background shadow transition-transform", pantryOnly && "translate-x-5")} />
                    </span>
                  </button>

                  <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-pink-500/15 bg-gradient-to-r from-pink-500/[0.06] to-purple-500/[0.08] p-3">
                    <RecipeBrief value={usableIngredients.length} label="items" />
                    <RecipeBrief value={methods.length || "Any"} label="method" />
                    <RecipeBrief value={cookingTime || "Any"} label="minutes" />
                    <RecipeBrief value={preferences.servings || "Auto"} label="serves" />
                  </div>

                  <Button onClick={generateRecipes} disabled={!usableIngredients.length || isGenerating} className="min-h-12 w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600">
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
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(["Any", "Low", "Moderate", "Flexible"] as const).map((budget) => (
                        <OptionCard key={budget} label={budget} selected={preferences.budget === budget} onClick={() => updatePreferences({ budget })} compact />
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
                          {recipe.matchReason && <p className="mt-4 border-t pt-3 text-xs font-medium text-pink-600">{recipe.matchReason}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <Card className="glass-panel border-dashed">
                  <CardContent className="flex min-h-[440px] flex-col items-center justify-center px-6 text-center">
                    <div className="rounded-3xl bg-pink-500/10 p-6"><Search className="h-10 w-10 text-pink-500" /></div>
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
      <div className="mt-2 grid grid-cols-2 gap-2">
        {items.map((item) => (
          <OptionCard key={item} label={item} selected={selected.includes(item)} onClick={() => onToggle(item)} compact />
        ))}
      </div>
    </div>
  )
}

function OptionCard({
  label,
  selected,
  onClick,
  icon,
  compact = false,
}: {
  label: string
  selected: boolean
  onClick: () => void
  icon?: React.ReactNode
  compact?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => {
        void nativeImpact()
        onClick()
      }}
      aria-pressed={selected}
      className={cn(
        "relative flex items-center justify-center rounded-2xl border bg-background/65 text-center transition duration-200 hover:-translate-y-0.5 hover:border-pink-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500",
        compact ? "min-h-16 flex-col gap-1.5 px-2 py-2 text-xs font-semibold" : "min-h-24 flex-col gap-2 p-3 text-sm font-semibold",
        selected && "border-pink-500 bg-gradient-to-br from-pink-500/15 to-purple-500/15 text-purple-800 shadow-sm dark:text-pink-100",
      )}
    >
      {selected && <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-pink-500 text-white"><Check className="h-3 w-3" /></span>}
      {icon}
      <span>{label}</span>
    </button>
  )
}

function QuickAddCard({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={() => { void nativeImpact(); onClick() }} className="flex items-center justify-between rounded-2xl border bg-background/65 px-3 py-2 text-left text-xs font-medium transition hover:-translate-y-0.5 hover:border-pink-400 hover:bg-pink-500/5">
      <span className="truncate">{label}</span>
      <Plus className="h-3.5 w-3.5 shrink-0 text-pink-500" />
    </button>
  )
}

function RecipeBrief({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="min-w-0 text-center">
      <p className="truncate text-sm font-black text-purple-700 dark:text-pink-200">{value}</p>
      <p className="mt-0.5 truncate text-[9px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  )
}

function LoadingRecipes() {
  return (
    <Card className="glass-panel">
      <CardContent className="flex min-h-[440px] flex-col items-center justify-center text-center">
        <Loader2 className="h-12 w-12 animate-spin text-pink-500" />
        <h2 className="mt-5 text-xl font-bold">Matching your kitchen</h2>
        <p className="mt-2 max-w-sm text-muted-foreground">Checking ingredients, constraints, timing, and practical substitutions.</p>
      </CardContent>
    </Card>
  )
}

function splitList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean)
}
