import { createGroqCompletion } from "@/lib/groq-client"

const GENERIC_TITLES = new Set(["general chat", "chat", "new chat", "untitled", "conversation"])

function cleanTitle(title: string) {
  let titleText = title.trim()
  if (titleText.startsWith("```")) {
    const openingFenceEnd = titleText.indexOf("\n")
    titleText = openingFenceEnd === -1 ? titleText.slice(3) : titleText.slice(openingFenceEnd + 1)
    const closingFenceStart = titleText.lastIndexOf("```")
    if (closingFenceStart !== -1) titleText = titleText.slice(0, closingFenceStart)
  }

  const cleaned = titleText
    .replace(/[*_`#]/g, "")
    .replace(/["']/g, "")
    .replace(/^title:\s*/i, "")
    .replace(/\s+/g, " ")
    .trim()

  if (!cleaned || GENERIC_TITLES.has(cleaned.toLowerCase())) return null
  return cleaned.slice(0, 60)
}

function fallbackTitle(messages: Array<{ role: string; content: string }>) {
  const latestUserMessage =
    [...messages].reverse().find((message) => message.role === "user")?.content || "Cooking conversation"
  const cleaned = latestUserMessage
    .replace(/^\[Image uploaded\]\s*/i, "")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()

  return cleaned.split(" ").filter(Boolean).slice(0, 7).join(" ").slice(0, 60) || "Cooking conversation"
}

export async function POST(req: Request) {
  try {
    const { messages, recipeContext } = await req.json()
    const chatMessages = Array.isArray(messages) ? messages : []

    if (recipeContext?.name) {
      return Response.json({ title: cleanTitle(recipeContext.name) || fallbackTitle(chatMessages) })
    }

    const content = await createGroqCompletion(
      [
        {
          role: "system",
          content:
            "Create a specific, descriptive title for a cooking chat from the user's questions and the assistant's useful answer. Prefer concrete dishes, ingredients, or techniques; do not invent details. Return only 3-7 words. Never use generic titles such as General Chat, New Chat, Untitled, or Conversation.",
        },
        {
          role: "user",
          content: chatMessages
            .slice(-8)
            .map(
              (message: { role: string; content: string }) =>
                `${message.role}: ${String(message.content).slice(0, 800)}`,
            )
            .join("\n"),
        },
      ],
      { temperature: 0.2, maxTokens: 40 },
    )

    return Response.json({ title: cleanTitle(content) || fallbackTitle(chatMessages) })
  } catch (error) {
    console.error("Chat title error:", error)
    return Response.json({ error: "Failed to generate chat title" }, { status: 500 })
  }
}
