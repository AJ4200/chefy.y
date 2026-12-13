import { createGroqCompletion } from "@/lib/groq-client"

export async function POST(req: Request) {
  try {
    const { messages, recipeContext, currentStep } = await req.json()

    // Add recipe context to the system message if available
    const systemMessage = recipeContext
      ? `You are Chefy.Y's cooking assistant. You provide helpful, friendly advice about cooking.
         
         Current recipe context:
         Recipe: ${recipeContext.name}
         Ingredients: ${recipeContext.ingredients
           .map((ingredient: { name: string; amount?: string }) => `${ingredient.amount || ""} ${ingredient.name}`)
           .join(", ")}
         Cooking Method: ${recipeContext.cookingMethod}
         Instructions: ${recipeContext.instructions.map((step: string, index: number) => `${index + 1}. ${step}`).join("\n")}
         Allergen warnings: ${(recipeContext.allergenWarnings || []).join(", ") || "none listed"}
         Current step: ${Number.isInteger(currentStep) ? `${currentStep + 1}. ${recipeContext.instructions[currentStep] || "not available"}` : "not currently in cooking mode"}
         
         Answer questions specifically about this recipe when relevant. When discussing doneness or food safety, prefer objective temperatures and texture cues over guesswork. Be concise, practical, and encouraging.`
      : `You are Chefy.Y's cooking assistant. You provide helpful, friendly advice about cooking.
         Be concise, practical, and encouraging. Focus on answering cooking questions clearly.`

    const content = await createGroqCompletion(
      [{ role: "system", content: systemMessage }, ...messages],
      { temperature: 0.6, maxTokens: 1400 },
    )

    return new Response(content, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  } catch (error) {
    console.error("Chat error:", error)
    return Response.json({ error: "Failed to process chat" }, { status: 500 })
  }
}
