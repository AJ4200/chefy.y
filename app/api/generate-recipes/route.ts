import { z } from "zod"
import { createGroqCompletion } from "@/lib/groq-client"

// Simplified schema for better Groq compatibility
const recipeSchema = z.object({
  recipes: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      prepTime: z.number().min(0),
      cookingTime: z.number(),
      servings: z.number(),
      difficulty: z.enum(["Easy", "Medium", "Hard"]),
      ingredients: z.array(
        z.object({
          name: z.string(),
          amount: z.string(),
          preparation: z.string().optional(),
          available: z.boolean(),
          substitute: z.string().optional(),
        }),
      ),
      instructions: z.array(z.string()),
      cookingMethod: z.string(),
      tips: z.array(z.string()),
      presentation: z.string(),
      matchReason: z.string(),
      allergenWarnings: z.array(z.string()),
      donenessCues: z.array(z.string()),
    }),
  ),
})

export async function POST(req: Request) {
  const body = await req.json()
  const ingredients = Array.isArray(body?.ingredients) ? body.ingredients : []
  const cookingMethods = Array.isArray(body?.cookingMethods) ? body.cookingMethods : []
  const cookingTime = typeof body?.cookingTime === "number" ? body.cookingTime : Number(body?.cookingTime)
  const servings = Number.isFinite(Number(body?.servings)) ? Number(body.servings) : 2
  const dietary = normalizeList(body?.dietary)
  const allergies = normalizeList(body?.allergies)
  const avoidIngredients = normalizeList(body?.avoidIngredients)
  const equipment = normalizeList(body?.equipment)
  const budget = typeof body?.budget === "string" ? body.budget : "Any"
  const skillLevel = typeof body?.skillLevel === "string" ? body.skillLevel : "Any"
  const pantryOnly = body?.pantryOnly === true

  try {
    if (!ingredients || ingredients.length === 0) {
      return Response.json({ error: "Ingredients are required" }, { status: 400 })
    }

    // Simplified and more direct prompt for Groq
    const prompt = `Create 3 recipes using these ingredients: ${ingredients.join(", ")}.

${cookingMethods.length > 0 ? `Cooking methods: ${cookingMethods.join(", ")}.` : ""}
${cookingTime ? `Total target time: ${cookingTime} minutes maximum.` : ""}
Servings: ${servings}.
Dietary requirements: ${dietary.join(", ") || "none"}.
Allergies that must never appear: ${allergies.join(", ") || "none"}.
Ingredients to avoid: ${avoidIngredients.join(", ") || "none"}.
Available equipment: ${equipment.join(", ") || "standard home kitchen"}.
Budget: ${budget}. Skill level: ${skillLevel}.
${pantryOnly ? "Use only the listed ingredients, plus water, salt, pepper, and neutral cooking oil." : "You may include a short, practical list of missing ingredients."}

For each recipe, provide:
- name: creative recipe name
- description: brief description
- prepTime: active prep time in minutes (number)
- cookingTime: cook time in minutes (number)
- servings: number of servings (number)
- difficulty: "Easy", "Medium", or "Hard"
- ingredients: array with name, amount, optional preparation, available boolean, and optional substitute. Mark an item available only when it can reasonably come from the listed ingredients.
- instructions: array of precise numbered steps containing quantities, temperatures, and timing where relevant
- cookingMethod: main cooking method used
- tips: array of 2-3 helpful tips
- presentation: how to serve and present the dish
- matchReason: a concise explanation of why this recipe matches the user's ingredients and constraints
- allergenWarnings: likely allergen warnings, with an empty array if none are reasonably expected
- donenessCues: 1-3 objective visual, texture, or safe-temperature cues

Never contradict an allergy or dietary requirement. If a requested combination is impossible, still return strict JSON with practical missing-item alternatives. Nutrition data is not requested; do not invent it. Every generated field must be specific to the provided ingredients; do not use generic filler such as "Recipe Name", "Brief description", "Step 1", "Tip 1", or placeholder amounts.
Return only valid JSON with a top-level "recipes" array.`

    const text = await createGroqCompletion(
      [
        {
          role: "system",
          content: "You are a recipe generation assistant. Respond with strict JSON only.",
        },
        { role: "user", content: prompt },
      ],
      { jsonMode: true, temperature: 0.45, maxTokens: 3200 },
    )

    const parsed = safeParseJson(text)
    const validated = recipeSchema.safeParse(parsed)

    if (validated.success && (
      containsFillerRecipeData(validated.data.recipes) ||
      containsExcludedIngredient(validated.data.recipes, [...allergies, ...avoidIngredients])
    )) {
      throw new Error("Model returned generic recipe filler")
    }

    if (!validated.success) {
      throw new Error("Model returned an invalid recipe payload")
    }

    return Response.json(validated.data)
  } catch (error) {
    console.error("Error generating recipes:", error)

    try {
      const fallbackPrompt = `Create 3 simple recipes using: ${ingredients.join(", ")}.

Use these strict constraints: maximum ${cookingTime || "flexible"} minutes, ${servings} servings, dietary needs ${dietary.join(", ") || "none"}, never include allergens ${allergies.join(", ") || "none"}, avoid ${avoidIngredients.join(", ") || "nothing else"}, equipment ${equipment.join(", ") || "standard home kitchen"}, budget ${budget}, skill ${skillLevel}. ${pantryOnly ? "Use only listed ingredients plus water, salt, pepper, and neutral oil." : "Missing items are allowed when practical."}

Return strict JSON with a top-level "recipes" array. Each recipe must include name, description, prepTime, cookingTime, servings, difficulty, ingredients (with available), instructions, cookingMethod, tips, presentation, matchReason, allergenWarnings, and donenessCues.

Every value must be specific to the requested ingredients. Do not use generic filler or placeholders such as "Recipe Name", "Brief description", "ingredient", "Step 1", "Tip 1", or "How to serve".`

      const fallbackText = await createGroqCompletion(
        [
          { role: "system", content: "Return strict JSON only. Do not add markdown." },
          { role: "user", content: fallbackPrompt },
        ],
        { jsonMode: true, temperature: 0.4, maxTokens: 1800 },
      )

      const parsedFallback = safeParseJson(fallbackText)
      const validatedFallback = recipeSchema.safeParse(parsedFallback)
      if (validatedFallback.success && (
        containsFillerRecipeData(validatedFallback.data.recipes) ||
        containsExcludedIngredient(validatedFallback.data.recipes, [...allergies, ...avoidIngredients])
      )) {
        throw new Error("Fallback returned generic recipe filler")
      }
      if (!validatedFallback.success) {
        throw new Error("Fallback payload did not match schema")
      }

      return Response.json(validatedFallback.data)
    } catch (fallbackError) {
      console.error("Fallback also failed:", fallbackError)
      return Response.json({ error: "Failed to generate recipes. Please try again." }, { status: 500 })
    }
  }
}

function safeParseJson(text: string) {
  try {
    return JSON.parse(text)
  } catch {
    const codeFenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
    const candidate = codeFenceMatch ? codeFenceMatch[1] : text
    return JSON.parse(candidate)
  }
}

function containsFillerRecipeData(recipes: z.infer<typeof recipeSchema>["recipes"]) {
  const fillerPattern = /^(recipe name|brief description|ingredient|step \d+|tip \d+|how to serve)$/i

  return recipes.some((recipe) =>
    [
      recipe.name,
      recipe.description,
      recipe.cookingMethod,
      recipe.presentation,
      recipe.matchReason,
      ...recipe.ingredients.flatMap((ingredient) => [ingredient.name, ingredient.amount, ingredient.preparation || ""]),
      ...recipe.instructions,
      ...recipe.tips,
    ].some((value) => fillerPattern.test(value.trim())),
  )
}

function normalizeList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
  }
  return typeof value === "string" && value.trim() ? [value.trim()] : []
}

function containsExcludedIngredient(recipes: z.infer<typeof recipeSchema>["recipes"], exclusions: string[]) {
  if (!exclusions.length) return false
  const excludedTerms = exclusions.map((item) => item.toLowerCase())
  return recipes.some((recipe) =>
    recipe.ingredients.some((ingredient) =>
      excludedTerms.some((term) => ingredient.name.toLowerCase().includes(term)),
    ),
  )
}
