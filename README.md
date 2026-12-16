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
- Cloudflare FLUX recipe photography with instant local illustrated fallbacks

## Requirements

- Node.js 22+ (required by Capacitor 8)
- pnpm
- A valid `GROQ_API_KEY`
- Android Studio and Android API 26+ for native Android development
- Optional `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` for free-tier FLUX image generation
- Without Cloudflare, Chefy generates instant local recipe illustrations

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
# Optional model override.
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
```

3. Run the app:

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Android app (Capacitor)

The Android shell loads the deployed Chefy.Y web app at `https://chefy-y.vercel.app`, keeping server-side AI and image credentials on Vercel rather than bundling them into the APK.

1. Confirm the URL, or override it for staging:

```env
CAPACITOR_SERVER_URL=https://chefy-y.vercel.app
```

2. Sync the native Android project:

```bash
pnpm mobile:sync
```

3. Open it in Android Studio and run on a device or emulator (Android 8+ / API 26+):

```bash
pnpm mobile:open
```

If `pnpm mobile:run` reports `ERR_SDK_NOT_FOUND`, install Android Studio and the SDK Platform 36, Platform-Tools, Build-Tools 36, and one Android emulator image through Android Studio's SDK Manager. The runner automatically detects `%LOCALAPPDATA%\Android\Sdk`; otherwise set `ANDROID_HOME` and `ANDROID_SDK_ROOT`, then restart the terminal.

Check the machine setup without attempting to launch:

```bash
pnpm mobile:doctor
```

Native integration currently provides Android status-bar theming, splash handling, Android back-button navigation, haptics for key recipe-builder actions, native camera capture in the cooking assistant, fullscreen immersive cooking, and safe-area layout.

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

