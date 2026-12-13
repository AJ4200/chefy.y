import { groq } from "@ai-sdk/groq"

export const GROQ_MODELS = {
  GPT_OSS_20B: "openai/gpt-oss-20b",
  LLAMA_3_3_70B: "llama-3.3-70b-versatile",
} as const

// Export the groq provider directly
export { groq }
