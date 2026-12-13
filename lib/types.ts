export interface Recipe {
  id?: string
  name: string
  description: string
  prepTime?: number
  cookingTime: number
  servings: number
  difficulty: "Easy" | "Medium" | "Hard"
  ingredients: Array<{
    name: string
    amount: string
    preparation?: string
    available?: boolean
    substitute?: string
  }>
  instructions: string[]
  cookingMethod: string
  tips: string[]
  presentation: string
  matchReason?: string
  allergenWarnings?: string[]
  donenessCues?: string[]
  notes?: string
  rating?: number
  collection?: string
  imageUrl?: string
  createdAt?: string
  isFavorite?: boolean
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp?: string
  imageUrl?: string
}

export interface ChatHistory {
  id: string
  recipeId?: string
  recipeName?: string
  title: string
  messages: ChatMessage[]
  createdAt: string
  updatedAt: string
}

export interface Substitution {
  original: string
  substitute: string
  ratio: string
  notes: string
}

export interface CookieConsent {
  necessary: boolean
  analytics: boolean
  preferences: boolean
  acceptedAt?: string
}

export interface UserPreferences {
  savedRecipes: Recipe[]
  chatHistories: ChatHistory[]
  cookieConsent: CookieConsent | null
  cookingPreferences: CookingPreferences
  mealPlan: MealPlan
  lastVisit: string
}

export interface CookingPreferences {
  servings: number
  dietary: string[]
  allergies: string[]
  skillLevel: "Any" | "Easy" | "Medium" | "Hard"
  budget: "Any" | "Low" | "Moderate" | "Flexible"
  equipment: string[]
  avoidIngredients: string[]
}

export interface MealPlanDay {
  id: string
  day: string
  recipe?: Recipe
}

export interface ShoppingItem {
  id: string
  name: string
  amount: string
  checked: boolean
  recipes: string[]
}

export interface MealPlan {
  days: MealPlanDay[]
  shoppingItems: ShoppingItem[]
}
