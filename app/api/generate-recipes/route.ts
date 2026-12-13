import { z } from "zod"
import { createGroqCompletion } from "@/lib/groq-client"

const text = (fallback: string) =>
  z.preprocess((value) => {
    if (typeof value === "number") return String(value)
    return value == null ? fallback : value
  }, z.string().min(1).catch(fallback))

const number = (fallback: number) =>
  z.preprocess((value) => {
    if (typeof value === "string" && value.trim()) return Number(value)
    return value
  }, z.number().finite().nonnegative().catch(fallback))

const available = z.preprocess((value) => {
  if (typeof value === "boolean") return value
  if (typeof value === "string") return !["false", "no", "0", "missing"].includes(value.toLowerCase())
  return value ?? true
}, z.boolean().catch(true))

const recipeSchema = z.object({
  recipes: z.array(
    z.object({
      name: text("Ingredient-led kitchen recipe"),
      description: text("A practical recipe built around your available ingredients."),
      prepTime: number(10),
      cookingTime: number(25),
      servings: z.preprocess(
        (value) => typeof value === "string" && value.trim() ? Number(value) : value,
        z.number().int().positive().catch(2),
      ),
      difficulty: z.preprocess(
        (value) => typeof value === "string"
          ? value[0]?.toUpperCase() + value.slice(1).toLowerCase()
          : value,
        z.enum(["Easy", "Medium", "Hard"]).catch("Easy"),
      ),
      ingredients: z.array(
        z.object({
          name: text("ingredient"),
          amount: text("to taste"),
          preparation: text("").optional(),
          available,
          substitute: text("").optional(),
        }),
      ).min(1),
      instructions: z.array(text("")).catch([]),
      cookingMethod: text("Stovetop"),
      tips: z.array(text("")).catch([]),
      presentation: text("Serve hot and season to taste."),
      matchReason: text("Uses the ingredients and constraints you selected."),
      allergenWarnings: z.array(text("")).catch([]),
      donenessCues: z.array(text("")).catch([]),
    }),
  ).min(1),
})

export async function POST(req: Request) {
  const body = await req.json()
  const ingredients = normalizeList(body?.ingredients)
  if (!ingredients.length) {
    return Response.json({ error: "Add at least one ingredient to generate recipes." }, { status: 400 })
  }

  const cookingMethods = normalizeList(body?.cookingMethods)
  const cookingTime = positiveNumber(body?.cookingTime)
  const servings = positiveNumber(body?.servings)
  const dietary = normalizeList(body?.dietary)
  const allergies = normalizeList(body?.allergies)
  const avoidIngredients = normalizeList(body?.avoidIngredients)
  const equipment = normalizeList(body?.equipment)
  const budget = typeof body?.budget === "string" && body.budget !== "Any" ? body.budget : undefined
  const skillLevel = typeof body?.skillLevel === "string" && body.skillLevel !== "Any" ? body.skillLevel : undefined
  const pantryOnly = body?.pantryOnly === true

  const prompt = buildPrompt({
    ingredients,
    cookingMethods,
    cookingTime,
    servings,
    dietary,
    allergies,
    avoidIngredients,
    equipment,
    budget,
    skillLevel,
    pantryOnly,
  })

  try {
    const primary = await createGroqCompletion(
      [
        { role: "system", content: "You generate practical recipes. Return valid JSON only, with a top-level recipes array." },
        { role: "user", content: prompt },
      ],
      { jsonMode: true, temperature: 0.6, maxTokens: 4200 },
    )

    const validated = validatePayload(primary, allergies, avoidIngredients)
    return Response.json(validated)
  } catch (error) {
    console.error("Primary recipe generation failed:", error)

    try {
      const fallback = await createGroqCompletion(
        [
          { role: "system", content: "Return compact strict JSON only. Never add markdown." },
          { role: "user", content: `${prompt}\nKeep each recipe concise so all three fit in the response.` },
        ],
        { model: "llama-3.3-70b-versatile", jsonMode: true, temperature: 0.45, maxTokens: 3000 },
      )

      const validated = validatePayload(fallback, allergies, avoidIngredients)
      return Response.json(validated)
    } catch (fallbackError) {
      console.error("Fallback recipe generation failed:", fallbackError)
      return Response.json(
        {
          error: fallbackError instanceof Error && fallbackError.message.includes("GROQ_API_KEY")
            ? "Recipe generation is temporarily unavailable because the AI service is not configured."
            : "Chefy could not finish those recipes. Your selections are still here—try again or reduce the number of strict constraints.",
        },
        { status: 500 },
      )
    }
  }
}

type PromptOptions = {
  ingredients: string[]
  cookingMethods: string[]
  cookingTime?: number
  servings?: number
  dietary: string[]
  allergies: string[]
  avoidIngredients: string[]
  equipment: string[]
  budget?: string
  skillLevel?: string
  pantryOnly: boolean
}

function buildPrompt(options: PromptOptions) {
  const optionalConstraints = [
    options.cookingMethods.length ? `Preferred methods: ${options.cookingMethods.join(", ")}.` : "Cooking method is unspecified; vary practical methods based on the ingredients.",
    options.cookingTime ? `Maximum total time: ${options.cookingTime} minutes.` : "Time is unspecified; choose varied practical timings.",
    options.servings ? `Target servings: ${options.servings}.` : "Servings are unspecified; choose a practical yield based on the ingredient quantities.",
    options.equipment.length ? `Available equipment: ${options.equipment.join(", ")}.` : "Equipment is unspecified; use common home-kitchen equipment.",
    options.budget ? `Budget: ${options.budget}.` : "Budget is unspecified; favor a useful mix of economical and flexible ideas.",
    options.skillLevel ? `Skill level: ${options.skillLevel}.` : "Skill level is unspecified; vary simple and moderately adventurous techniques.",
    options.dietary.length ? `Dietary needs: ${options.dietary.join(", ")}.` : "No dietary style is specified; let the ingredients dictate it.",
  ].join("\n")

  return `Create exactly 3 distinct recipes using these ingredients: ${options.ingredients.join(", ")}.

${optionalConstraints}
${options.allergies.length ? `HARD RULE — never include these allergens: ${options.allergies.join(", ")}.` : "No allergy list was supplied."}
${options.avoidIngredients.length ? `HARD RULE — do not include these ingredients: ${options.avoidIngredients.join(", ")}.` : ""}
${options.pantryOnly ? "Use only the listed ingredients plus water, salt, pepper, and neutral cooking oil." : "Missing items are allowed, but keep them short, common, and useful."}

Return JSON like:
{"recipes":[{"name":"...", "description":"...", "prepTime":10, "cookingTime":25, "servings":2, "difficulty":"Easy", "ingredients":[{"name":"...", "amount":"...", "preparation":"...", "available":true, "substitute":"..."}], "instructions":["..."], "cookingMethod":"...", "tips":["..."], "presentation":"...", "matchReason":"...", "allergenWarnings":[], "donenessCues":["..."]}]}

Be specific about quantities, temperatures, timing, and objective doneness cues. Mark ingredients as available only when they come from the user's list. Never invent nutrition data. Never use placeholders. If a field is genuinely inapplicable, use an empty array rather than inventing a value.`
}

function validatePayload(textPayload: string, allergies: string[], avoidIngredients: string[]) {
  const parsed = safeParseJson(textPayload)
  const validated = recipeSchema.safeParse(parsed)
  if (!validated.success) {
    throw new Error(`Model returned an invalid recipe payload: ${validated.error.issues[0]?.message || "unknown schema error"}`)
  }

  const recipes = validated.data.recipes.slice(0, 3).map((recipe) => ({
    ...recipe,
    prepTime: Math.round(recipe.prepTime),
    cookingTime: Math.round(recipe.cookingTime),
    instructions: recipe.instructions.filter(Boolean),
    tips: recipe.tips.filter(Boolean),
    allergenWarnings: recipe.allergenWarnings.filter(Boolean),
    donenessCues: recipe.donenessCues.filter(Boolean),
  }))

  if (recipes.length < 1 || recipes.some((recipe) => recipe.instructions.length < 2 || recipe.ingredients.length < 1)) {
    throw new Error("Model returned incomplete recipes")
  }
  if (recipes.some((recipe) => containsExcludedIngredient(recipe, [...allergies, ...avoidIngredients]))) {
    throw new Error("Model ignored a strict ingredient exclusion")
  }

  return { recipes }
}

function safeParseJson(textPayload: string) {
  try {
    return JSON.parse(textPayload)
  } catch {
    const codeFenceMatch = textPayload.match(/```(?:json)?\s*([\s\S]*?)```/i)
    const candidate = codeFenceMatch ? codeFenceMatch[1] : textPayload
    return JSON.parse(candidate)
  }
}

function normalizeList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string | number => typeof item === "string" || typeof item === "number")
      .map(String)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return typeof value === "string" && value.trim() ? [value.trim()] : []
}

function positiveNumber(value: unknown): number | undefined {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

function containsExcludedIngredient(
  recipe: z.infer<typeof recipeSchema>["recipes"][number],
  exclusions: string[],
) {
  const excludedTerms = exclusions.map((item) => item.toLowerCase())
  return recipe.ingredients.some((ingredient) =>
    excludedTerms.some((term) => ingredient.name.toLowerCase().includes(term)),
  )
}
