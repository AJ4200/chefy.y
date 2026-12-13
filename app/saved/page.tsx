"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowLeft, BookOpen, CalendarDays, HeartOff, Search, SlidersHorizontal, Star } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { RecipeDetails } from "@/components/recipe-details"
import { RecipeImage } from "@/components/recipe-image"
import { getSavedRecipes, removeRecipe, updateRecipe } from "@/lib/storage"
import type { Recipe } from "@/lib/types"

export default function SavedRecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [selected, setSelected] = useState<Recipe | null>(null)
  const [query, setQuery] = useState("")
  const [collection, setCollection] = useState("All")
  const [minimumRating, setMinimumRating] = useState("0")
  const [sort, setSort] = useState("newest")

  useEffect(() => setRecipes(getSavedRecipes()), [])

  const collections = useMemo(
    () => ["All", ...Array.from(new Set(recipes.map((recipe) => recipe.collection).filter((value): value is string => Boolean(value))))],
    [recipes],
  )
  const visibleRecipes = useMemo(() => {
    const filtered = recipes.filter((recipe) => {
      const text = `${recipe.name} ${recipe.description} ${recipe.ingredients.map((item) => item.name).join(" ")}`.toLowerCase()
      return (
        text.includes(query.toLowerCase()) &&
        (collection === "All" || recipe.collection === collection) &&
        (recipe.rating || 0) >= Number(minimumRating)
      )
    })
    return filtered.sort((a, b) => sort === "rating"
      ? (b.rating || 0) - (a.rating || 0)
      : new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
  }, [collection, minimumRating, query, recipes, sort])

  function saveChanges(recipe: Recipe) {
    updateRecipe(recipe)
    setRecipes(getSavedRecipes())
    setSelected(recipe)
  }

  function removeSaved(recipe: Recipe) {
    if (!recipe.id) return
    removeRecipe(recipe.id)
    setRecipes((current) => current.filter((item) => item.id !== recipe.id))
    if (selected?.id === recipe.id) setSelected(null)
  }

  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge className="bg-orange-500/10 text-orange-700 dark:text-orange-200">Your cookbook</Badge>
              <h1 className="mt-3 text-4xl font-black">Recipes worth repeating.</h1>
              <p className="mt-2 text-muted-foreground">{recipes.length} saved locally on this device</p>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline"><Link href="/planner"><CalendarDays className="mr-2 h-4 w-4" /> Plan meals</Link></Button>
              <Button asChild className="bg-orange-500 text-white hover:bg-orange-600"><Link href="/recipes">Find recipes</Link></Button>
            </div>
          </div>

          {selected ? (
            <div className="mt-8 space-y-4">
              <Button variant="ghost" onClick={() => setSelected(null)}><ArrowLeft className="mr-2 h-4 w-4" /> Back to cookbook</Button>
              <RecipeDetails recipe={selected} isFavorite onFavorite={removeSaved} onChange={saveChanges} />
            </div>
          ) : (
            <>
              <Card className="glass-panel mt-8">
                <CardContent className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_160px_150px]">
                  <div>
                    <Label htmlFor="recipe-search">Search recipes or ingredients</Label>
                    <div className="relative mt-1.5">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="recipe-search" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Try pasta or tomato" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="collection">Collection</Label>
                    <select id="collection" value={collection} onChange={(event) => setCollection(event.target.value)} className="mt-1.5 flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm">
                      {collections.map((item) => <option key={String(item)}>{item}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="rating">Minimum rating</Label>
                    <select id="rating" value={minimumRating} onChange={(event) => setMinimumRating(event.target.value)} className="mt-1.5 flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm">
                      <option value="0">Any rating</option>
                      {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}+ stars</option>)}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="sort">Sort</Label>
                    <select id="sort" value={sort} onChange={(event) => setSort(event.target.value)} className="mt-1.5 flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm">
                      <option value="newest">Newest</option>
                      <option value="rating">Top rated</option>
                    </select>
                  </div>
                </CardContent>
              </Card>

              {visibleRecipes.length ? (
                <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {visibleRecipes.map((recipe) => (
                    <Card key={recipe.id} className="glass-panel overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
                      <div onClick={() => setSelected(recipe)} onKeyDown={(event) => { if (event.key === "Enter") setSelected(recipe) }} role="button" tabIndex={0} className="block w-full cursor-pointer text-left">
                        <RecipeImage recipe={recipe} className="aspect-[16/10] rounded-none" />
                        <CardHeader>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <CardTitle className="text-xl">{recipe.name}</CardTitle>
                              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
                            </div>
                            <button onClick={(event) => { event.stopPropagation(); removeSaved(recipe) }} className="rounded-full p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-500" aria-label={`Remove ${recipe.name}`}>
                              <HeartOff className="h-5 w-5" />
                            </button>
                          </div>
                        </CardHeader>
                      </div>
                      <CardContent className="pt-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">{(recipe.prepTime || 0) + recipe.cookingTime} min</Badge>
                          <Badge variant="secondary">{recipe.difficulty}</Badge>
                          {recipe.rating ? <span className="flex items-center gap-1 text-xs font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {recipe.rating}</span> : null}
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Input aria-label={`Collection for ${recipe.name}`} placeholder="Add collection" defaultValue={recipe.collection || ""} onBlur={(event) => saveChanges({ ...recipe, collection: event.target.value.trim() || undefined })} className="h-9" />
                          <Button size="sm" variant="outline" className="h-9" onClick={() => setSelected(recipe)} aria-label={`Organize ${recipe.name}`}><SlidersHorizontal className="h-4 w-4" /></Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="glass-panel mt-6 border-dashed">
                  <CardContent className="flex min-h-80 flex-col items-center justify-center text-center">
                    <BookOpen className="h-12 w-12 text-muted-foreground" />
                    <h2 className="mt-4 text-xl font-bold">{recipes.length ? "No recipes match those filters" : "Your cookbook is waiting"}</h2>
                    <p className="mt-2 max-w-sm text-muted-foreground">{recipes.length ? "Try clearing a filter or searching something else." : "Save a generated recipe and it will appear here with its notes and rating."}</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
      <CookieConsent />
    </div>
  )
}
