import type {
  ChatHistory,
  CookieConsent,
  CookingPreferences,
  MealPlan,
  MealPlanDay,
  Recipe,
  UserPreferences,
} from "./types"

const GENERIC_CHAT_TITLES = new Set(["general chat", "chat", "new chat", "untitled", "conversation"])

function cleanGeneratedTitle(title?: string | null): string | null {
  if (!title) return null
  const cleaned = title.replace(/[*_`#]/g, "").replace(/["']/g, "").replace(/\s+/g, " ").trim()
  if (!cleaned || GENERIC_CHAT_TITLES.has(cleaned.toLowerCase())) return null
  return cleaned.slice(0, 60)
}

function titleFromMessages(messages: ChatHistory["messages"]): string {
  const latestUserMessage =
    [...messages].reverse().find((message) => message.role === "user")?.content || "Cooking conversation"
  const withoutImagePrefix = latestUserMessage.replace(/^\[Image uploaded\]\s*/i, "").trim()
  const words = withoutImagePrefix
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 7)

  return words.length ? words.join(" ").slice(0, 60) : "Cooking conversation"
}

const STORAGE_KEYS = {
  RECIPES: "chefy-y-recipes",
  CHAT_HISTORIES: "chefy-y-chat-histories",
  COOKIE_CONSENT: "chefy-y-cookie-consent",
  PREFERENCES: "chefy-y-preferences",
  COOKING_PREFERENCES: "chefy-y-cooking-preferences",
  MEAL_PLAN: "chefy-y-meal-plan",
} as const

export const DEFAULT_COOKING_PREFERENCES: CookingPreferences = {
  servings: 0,
  dietary: [],
  allergies: [],
  skillLevel: "Any",
  budget: "Any",
  equipment: [],
  avoidIngredients: [],
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

// Safe localStorage access
function getItem(key: string): string | null {
  if (typeof window === "undefined") return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function setItem(key: string, value: string): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(key, value)
  } catch (e) {
    console.error("Failed to save to localStorage:", e)
  }
}

// Recipe Storage
export function getSavedRecipes(): Recipe[] {
  const data = getItem(STORAGE_KEYS.RECIPES)
  if (!data) return []
  try {
    return JSON.parse(data)
  } catch {
    return []
  }
}

export function saveRecipes(recipes: Recipe[]): void {
  setItem(STORAGE_KEYS.RECIPES, JSON.stringify(recipes))
}

export function addRecipe(recipe: Recipe): void {
  const recipes = getSavedRecipes()
  if (recipes.some((saved) => saved.id === recipe.id)) return
  const newRecipe = {
    ...recipe,
    id: recipe.id || crypto.randomUUID(),
    createdAt: recipe.createdAt || new Date().toISOString(),
  }
  recipes.push(newRecipe)
  saveRecipes(recipes)
}

export function removeRecipe(recipeId: string): void {
  const recipes = getSavedRecipes()
  saveRecipes(recipes.filter((r) => r.id !== recipeId))
}

export function updateRecipe(recipe: Recipe): void {
  saveRecipes(
    getSavedRecipes().map((saved) =>
      saved.id === recipe.id ? { ...saved, ...recipe, id: saved.id || recipe.id } : saved,
    ),
  )
}

// Chat History Storage
export function getChatHistories(): ChatHistory[] {
  const data = getItem(STORAGE_KEYS.CHAT_HISTORIES)
  if (!data) return []
  try {
    return JSON.parse(data).map((history: ChatHistory) => ({
      ...history,
      title: cleanGeneratedTitle(history.title) || cleanGeneratedTitle(history.recipeName) || titleFromMessages(history.messages),
    }))
  } catch {
    return []
  }
}

export function saveChatHistory(history: ChatHistory): void {
  const histories = getChatHistories()
  const normalizedHistory = {
    ...history,
    title: cleanGeneratedTitle(history.title) || cleanGeneratedTitle(history.recipeName) || titleFromMessages(history.messages),
  }
  const existingIndex = histories.findIndex((h) => h.id === history.id)
  if (existingIndex >= 0) {
    histories[existingIndex] = { ...normalizedHistory, updatedAt: new Date().toISOString() }
  } else {
    histories.push(normalizedHistory)
  }
  // Keep only last 50 chat histories
  const trimmed = histories.slice(-50)
  setItem(STORAGE_KEYS.CHAT_HISTORIES, JSON.stringify(trimmed))
}

export function getChatHistoryById(id: string): ChatHistory | null {
  const histories = getChatHistories()
  return histories.find((h) => h.id === id) || null
}

export function deleteChatHistory(id: string): void {
  const histories = getChatHistories()
  setItem(STORAGE_KEYS.CHAT_HISTORIES, JSON.stringify(histories.filter((h) => h.id !== id)))
}

export function clearAllChatHistories(): void {
  setItem(STORAGE_KEYS.CHAT_HISTORIES, JSON.stringify([]))
}

// Cookie Consent
export function getCookieConsent(): CookieConsent | null {
  const data = getItem(STORAGE_KEYS.COOKIE_CONSENT)
  if (!data) return null
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

export function setCookieConsent(consent: CookieConsent): void {
  setItem(
    STORAGE_KEYS.COOKIE_CONSENT,
    JSON.stringify({
      ...consent,
      acceptedAt: new Date().toISOString(),
    }),
  )
}

// Export all data
export function exportAllData(): UserPreferences {
  return {
    savedRecipes: getSavedRecipes(),
    chatHistories: getChatHistories(),
    cookieConsent: getCookieConsent(),
    cookingPreferences: getCookingPreferences(),
    mealPlan: getMealPlan(),
    lastVisit: new Date().toISOString(),
  }
}

// Import data
export function importData(data: Partial<UserPreferences>): void {
  if (data.savedRecipes) saveRecipes(data.savedRecipes)
  if (data.chatHistories) setItem(STORAGE_KEYS.CHAT_HISTORIES, JSON.stringify(data.chatHistories))
  if (data.cookieConsent) setCookieConsent(data.cookieConsent)
  if (data.cookingPreferences) saveCookingPreferences(data.cookingPreferences)
  if (data.mealPlan) saveMealPlan(data.mealPlan)
}

export function getCookingPreferences(): CookingPreferences {
  const data = getItem(STORAGE_KEYS.COOKING_PREFERENCES)
  if (!data) return DEFAULT_COOKING_PREFERENCES
  try {
    return { ...DEFAULT_COOKING_PREFERENCES, ...JSON.parse(data) }
  } catch {
    return DEFAULT_COOKING_PREFERENCES
  }
}

export function saveCookingPreferences(preferences: CookingPreferences): void {
  setItem(STORAGE_KEYS.COOKING_PREFERENCES, JSON.stringify(preferences))
}

export function getMealPlan(): MealPlan {
  const data = getItem(STORAGE_KEYS.MEAL_PLAN)
  if (data) {
    try {
      const parsed = JSON.parse(data) as MealPlan
      if (Array.isArray(parsed.days) && Array.isArray(parsed.shoppingItems)) return parsed
    } catch {
      // A fresh plan is safer than surfacing malformed local data.
    }
  }

  return {
    days: DAYS.map((day, index) => ({ id: `day-${index}`, day })),
    shoppingItems: [],
  }
}

export function saveMealPlan(plan: MealPlan): void {
  setItem(STORAGE_KEYS.MEAL_PLAN, JSON.stringify(plan))
}

export function buildShoppingItems(days: MealPlanDay[]): MealPlan["shoppingItems"] {
  const items = new Map<string, MealPlan["shoppingItems"][number]>()

  days.forEach(({ recipe }) => {
    recipe?.ingredients
      .filter((ingredient) => ingredient.available === false)
      .forEach((ingredient) => {
        const key = ingredient.name.trim().toLowerCase()
        const existing = items.get(key)
        if (existing) {
          existing.amount = [existing.amount, ingredient.amount].filter(Boolean).join(" + ")
          if (recipe.name && !existing.recipes.includes(recipe.name)) existing.recipes.push(recipe.name)
          return
        }
        items.set(key, {
          id: key,
          name: ingredient.name,
          amount: ingredient.amount,
          checked: false,
          recipes: recipe.name ? [recipe.name] : [],
        })
      })
  })

  return Array.from(items.values())
}

export function clearAllAppData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (typeof window !== "undefined") localStorage.removeItem(key)
  })
}
