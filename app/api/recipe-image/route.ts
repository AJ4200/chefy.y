export const runtime = "nodejs"

const imageCache = new Map<string, Promise<ResponsePayload>>()

type ResponsePayload = {
  bytes: Uint8Array
  contentType: string
  provider: "cloudflare" | "gemini" | "illustration"
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const name = url.searchParams.get("name")?.trim().slice(0, 120)
  const description = url.searchParams.get("description")?.trim().slice(0, 500)
  if (!name) {
    return Response.json({ error: "A recipe name is required." }, { status: 400 })
  }

  const cacheKey = `${name}|${description || ""}`
  let image = imageCache.get(cacheKey)
  if (!image) {
    image = generateRecipeImage(name, description || "")
    imageCache.set(cacheKey, image)
  }

  try {
    const payload = await image
    return new Response(payload.bytes, {
      headers: {
        "Content-Type": payload.contentType,
        "Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000",
        "X-Chefy-Image-Provider": payload.provider,
      },
    })
  } catch (error) {
    imageCache.delete(cacheKey)
    console.error("Recipe image generation failed:", error)
    const fallback = createIllustration(name)
    return new Response(fallback, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
        "X-Chefy-Image-Provider": "illustration",
      },
    })
  }
}

async function generateRecipeImage(name: string, description: string): Promise<ResponsePayload> {
  const prompt = `Editorial food photograph for "${name}". ${description}. Use natural light, an appetizing home-kitchen composition, realistic textures, a 4:3 frame, no text, no logos, no hands, and no extra tableware that distracts from the dish.`
  const provider = process.env.RECIPE_IMAGE_PROVIDER?.toLowerCase() || "auto"
  const errors: string[] = []

  if (provider !== "gemini" && process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    try {
      return await generateWithCloudflare(prompt, name)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Cloudflare image generation failed.")
    }
  }

  if (provider !== "cloudflare" && process.env.GEMINI_API_KEY) {
    try {
      return await generateWithGemini(prompt)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Gemini image generation failed.")
    }
  }

  if (errors.length) {
    throw new Error(errors.join(" | "))
  }

  return { bytes: createIllustration(name), contentType: "image/svg+xml; charset=utf-8", provider: "illustration" }
}

async function generateWithCloudflare(prompt: string, name: string): Promise<ResponsePayload> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!
  const token = process.env.CLOUDFLARE_API_TOKEN!
  const model = process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell"
  const seed = Math.abs(Array.from(name).reduce((value, character) => ((value << 5) - value + character.charCodeAt(0)) | 0, 0))
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      seed,
      steps: 4,
    }),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Cloudflare image request failed (${response.status}): ${message.slice(0, 500)}`)
  }

  const payload = await response.json()
  const image = payload?.result?.image
  if (typeof image !== "string" || !image) {
    throw new Error("Cloudflare did not return an image.")
  }

  return {
    bytes: new Uint8Array(Buffer.from(image, "base64")),
    contentType: "image/jpeg",
    provider: "cloudflare",
  }
}

async function generateWithGemini(prompt: string): Promise<ResponsePayload> {
  const apiKey = process.env.GEMINI_API_KEY!
  const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image"
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
        imageConfig: {
          aspectRatio: "4:3",
        },
      },
    }),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Gemini image request failed (${response.status}): ${message.slice(0, 500)}`)
  }

  const payload = await response.json()
  const part = payload?.candidates?.[0]?.content?.parts?.find(
    (candidate: { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } }) =>
      candidate.inlineData?.data || candidate.inline_data?.data,
  )
  const data = part?.inlineData?.data || part?.inline_data?.data
  const mimeType = part?.inlineData?.mimeType || part?.inline_data?.mime_type || "image/png"
  if (!data) {
    throw new Error("Gemini did not return an image.")
  }

  return { bytes: new Uint8Array(Buffer.from(data, "base64")), contentType: mimeType, provider: "gemini" }
}

function createIllustration(name: string): Uint8Array {
  const hash = Array.from(name).reduce((value, character) => ((value << 5) - value + character.charCodeAt(0)) | 0, 0)
  const hue = Math.abs(hash) % 45 + 275
  const safeName = escapeXml(name)
  const accent = Math.abs(hash >> 3) % 35 + 310
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="hsl(${hue} 48% 18%)"/>
        <stop offset=".52" stop-color="hsl(${accent} 62% 34%)"/>
        <stop offset="1" stop-color="hsl(${hue} 60% 12%)"/>
      </linearGradient>
      <radialGradient id="plate"><stop stop-color="#fffaf4"/><stop offset="1" stop-color="#d9cfdf"/></radialGradient>
      <filter id="shadow"><feDropShadow dx="0" dy="24" stdDeviation="24" flood-opacity=".32"/></filter>
      <pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 2H8" stroke="#fff" stroke-opacity=".035"/></pattern>
    </defs>
    <rect width="1024" height="768" fill="url(#bg)"/>
    <rect width="1024" height="768" fill="url(#grain)"/>
    <circle cx="512" cy="376" r="268" fill="url(#plate)" filter="url(#shadow)"/>
    <circle cx="512" cy="376" r="215" fill="none" stroke="#b89ecb" stroke-opacity=".42" stroke-width="5"/>
    <g transform="translate(512 376)">
      <ellipse rx="164" ry="112" fill="hsl(${accent} 52% 57%)"/>
      <path d="M-130 12C-74-76 54-102 148-26 102 76-46 110-130 12Z" fill="hsl(${hue} 58% 66%)"/>
      <g fill="#f7ca67"><circle cx="-78" cy="-18" r="28"/><circle cx="62" cy="34" r="22"/><circle cx="12" cy="-58" r="18"/></g>
      <g fill="#6ee7a8"><ellipse cx="-26" cy="26" rx="48" ry="20" transform="rotate(-28 -26 26)"/><ellipse cx="92" cy="-50" rx="44" ry="18" transform="rotate(34 92 -50)"/></g>
      <path d="M-112-2c48 14 86 13 132-5" fill="none" stroke="#fff" stroke-opacity=".58" stroke-width="8" stroke-linecap="round"/>
    </g>
    <rect x="270" y="644" width="484" height="54" rx="27" fill="#120b1c" fill-opacity=".7"/>
    <text x="512" y="680" text-anchor="middle" fill="#fff" font-family="Georgia,serif" font-size="23" font-weight="700">${safeName}</text>
  </svg>`
  return new TextEncoder().encode(svg)
}

function escapeXml(value: string) {
  return value.replace(/[<>&'"]/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    "\"": "&quot;",
  })[character] || character)
}
