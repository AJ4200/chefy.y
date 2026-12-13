"use client"

import { useState } from "react"
import { ChefHat } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Recipe } from "@/lib/types"

export function getRecipeImageUrl(recipe: Pick<Recipe, "name" | "description">) {
  const prompt = `Photorealistic editorial food photography of ${recipe.name}: ${recipe.description}. Appetizing plated dish, natural lighting, no text.`
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.slice(0, 400))}?width=1024&height=768&nologo=true`
}

export function RecipeImage({ recipe, className }: { recipe: Recipe; className?: string }) {
  const [hasError, setHasError] = useState(false)
  const src = recipe.imageUrl || getRecipeImageUrl(recipe)

  return (
    <div className={cn("relative aspect-[4/3] overflow-hidden rounded-xl bg-black/5 dark:bg-white/5", className)}>
      {hasError ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-foreground/40">
          <ChefHat className="h-10 w-10" />
          <span className="text-sm">Recipe image unavailable</span>
        </div>
      ) : (
        <img
          src={src}
          alt={`Generated image of ${recipe.name}`}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setHasError(true)}
        />
      )}
    </div>
  )
}
