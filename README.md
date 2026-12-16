# Chefy.Y

Chefy.Y is a Next.js app that turns your available ingredients into practical recipes, with a built-in cooking assistant and substitution helper.

## Features

- Constraint-aware AI recipe generation from ingredient input
- Quantity-aware ingredient chips with use-soon, optional, and exclusion states
- Strict dietary and allergy preferences, serving counts, budgets, equipment, and time limits
- Clear available-versus-missing ingredient lists with substitution suggestions
- Generated food photography for recipes
- Markdown formatting for AI-generated content
- Recipe remixing for different cooking methods
- Serving scaling, prep/cook timing, doneness cues, and hands-free cooking mode
- Immersive fullscreen cooking, step timers with a countdown dial, and screen wake lock
- Ask Chefy about the current step without leaving cooking mode
- Ingredient substitution assistant
- Recipe-aware cooking assistant with step context and searchable chat history
- Searchable recipe cookbook with ratings, notes, and collections
- Weekly meal planning with a consolidated shopping list
- Browser-local backup export/import and granular data controls
- Light/dark theme support

## Tech Stack

- Next.js 15 (App Router)
- React 19 + TypeScript
- Tailwind CSS + shadcn/ui components
- Groq API for AI responses
- Cloudflare FLUX recipe photography with Gemini and instant local illustrated fallbacks

## Requirements

- Node.js 18+ (recommended: current LTS)
- pnpm
- A valid `GROQ_API_KEY`
- Optional `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` for free-tier FLUX image generation
- Optional `GEMINI_API_KEY` as another AI photo provider
- Without either provider, Chefy generates instant local recipe illustrations

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Create `.env` in the project root:

```env
GROQ_API_KEY=your_groq_api_key_here
# Recommended: Cloudflare Workers AI includes a daily free allocation.
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_workers_ai_token
# Optional. Defaults to auto, which tries Cloudflare before Gemini.
RECIPE_IMAGE_PROVIDER=auto
# Optional Gemini fallback.
GEMINI_API_KEY=your_gemini_api_key_here
# Optional model overrides.
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
```

3. Run the app:

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Scripts

- `pnpm dev` - start local dev server
- `pnpm build` - production build
- `pnpm start` - run production server
- `pnpm lint` - run ESLint (requires `eslint` to be available in your environment)

## App Routes

- `/` - landing page
- `/recipes` - recipe generator
- `/saved` - saved recipes
- `/planner` - weekly meal planner and shopping list
- `/history` - chat history
- `/privacy` - privacy policy
- `/terms` - terms of service

## API Routes

- `POST /api/generate-recipes` - generate recipe list from inputs
- `POST /api/chat` - cooking assistant responses
- `POST /api/substitution` - ingredient substitution suggestions

## Notes

- Recipes and chat history are stored locally in browser storage.
- If your API key was exposed, rotate it immediately in Groq dashboard and update `.env`.

