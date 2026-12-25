# Twiggy Genie 🍽️

**Twiggy Genie is a conversational food-discovery assistant for Indian restaurant menus.** Describe a craving in everyday language and Genie searches a local restaurant-and-dish catalogue, applies dietary and allergen constraints, and returns a ranked meal suggestion with an estimated delivery time.

## Project summary

Twiggy Genie combines a chat experience with a structured food catalogue and deterministic recommendation rules. The current catalogue covers six cities, eight cuisine categories, and approximately 120 kitchens / 3,000 dishes (counts are reflected in the application code and may change with the dataset).

## Features

- Natural-language food requests through the Genie chat interface.
- Dish search across the catalogue, with city, cuisine, price, rating, spice, diet and delivery-time filters.
- Kitchen discovery and individual kitchen menus.
- Dietary and allergen preference handling, including vegetarian, eggetarian and Jain preferences.
- Recommendation cards with dish details, quantity, total and estimated delivery time.
- Cart interface and order preview.
- AI interpretation using Google Gemini, with a deterministic rule-based fallback if the model call fails.
- Request validation, bounded chat history and API rate limiting.

**Important scope note:** This is a catalogue-backed prototype. The code does not implement restaurant-provider ordering, payment processing, or a confirmed live delivery order. The cart and preview should not be presented as a completed transaction.

## Technology stack

- **Framework:** Next.js 16 App Router
- **UI:** React 19, TypeScript, Tailwind CSS 4
- **AI:** Vercel AI SDK with @ai-sdk/google and Google Gemini
- **Validation:** Zod
- **Catalogue:** Local JSON files
- **Deployment:** Vercel
- **Package manager:** pnpm

## Repository structure

~~~text
.
├── app/
│   ├── api/genie/route.ts       # POST endpoint for Genie chat
│   ├── genie/                   # Genie chat page
│   ├── restaurants/             # Kitchen listing and detail routes
│   ├── page.tsx                 # Home page
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── genie/                   # Chat experience and chat UI
│   ├── home/
│   ├── ui/
│   ├── cart-drawer.tsx
│   ├── store-provider.tsx
│   └── restaurant components
├── data/
│   ├── dishes.json
│   ├── restaurants.json
│   └── intents.json
├── hooks/
├── lib/
│   ├── genie.ts                 # Deterministic recommendation engine
│   ├── genie-ai.ts              # Gemini integration and AI SDK tools
│   ├── genie-catalog.ts         # Dish, kitchen and menu lookups
│   ├── data.ts                  # Catalogue loading and view models
│   ├── safety.ts                # Diet/allergen checks
│   ├── preferences.ts
│   ├── rate-limit.ts
│   ├── geo.ts
│   └── types.ts
├── public/
├── ARCHITECTURE.md
├── .env.example
├── package.json
└── pnpm-lock.yaml
~~~

## Run locally

### Requirements

- Node.js compatible with the installed Next.js version
- pnpm (the repository declares pnpm 12.3.4)
- A Google Gemini API key for AI-powered chat. The rule-based fallback is available in code if the model call fails, but configure a key to test the AI path.

### Install and start

~~~bash
git clone https://github.com/ganeshnayak221/restaurant-dishes-csv-website.git
cd restaurant-dishes-csv-website
corepack enable
pnpm install
~~~

Copy the example environment file and add your own key:

~~~bash
cp .env.example .env.local
~~~

Then start the development server:

~~~bash
pnpm dev
~~~

Open http://localhost:3000.

### Production build

~~~bash
pnpm build
pnpm start
~~~

## Environment variables

See .env.example. Set either GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY. GENIE_MODEL is optional and defaults to the model ID configured in lib/genie-ai.ts.

Never commit real credentials. The repository's .gitignore excludes .env*; keep the committed .env.example free of secrets.

## API

### POST /api/genie

Accepts a JSON body containing:
- message (required; non-empty, maximum 400 characters)
- preferences (sanitized/allowlisted by the server)
- context (optional follow-up context)
- history (optional recent user/assistant turns; bounded by the server)

Returns a structured Genie response. Invalid JSON and invalid/missing messages return client errors; rate-limited requests return HTTP 429.

Example request:

~~~bash
curl -X POST http://localhost:3000/api/genie \
  -H "Content-Type: application/json" \
  -d '{"message":"Find a spicy vegetarian meal under 300 with no peanuts","preferences":{"city":"Hyderabad","diet":"veg","allergens":[]}}'
~~~

## AI and tool usage

The server uses the Vercel AI SDK's tool-calling interface with these exact tool identifiers:

- **recommend_meal** — runs the deterministic recommendation engine with a validated intent.
- **search_dishes** — searches dishes with catalogue filters and profile safety rules.
- **list_kitchens** — searches kitchens by city, cuisine, open status, rating and delivery time.
- **get_menu** — returns a kitchen menu subject to the diner's dietary/allergen rules.

These are AI SDK tools implemented in lib/genie-ai.ts. **The current repository does not contain an MCP server implementation or MCP SDK dependency**, so do not describe these tools as an implemented MCP server integration unless that is added separately.

## Feature status

| Area | Status in repository |
|---|---|
| Restaurant and dish catalogue | Implemented using local JSON data |
| Restaurant browsing and menu pages | Implemented |
| Genie chat UI | Implemented |
| Gemini-backed intent and chat | Implemented; requires a valid API key |
| Deterministic recommendation engine | Implemented |
| Diet and allergen checks | Implemented in application logic |
| Dish/kitchen/menu AI tools | Implemented with Vercel AI SDK |
| Cart and order preview UI | Present in application |
| Real restaurant ordering and payment | Not implemented |
| MCP server/protocol integration | Not present in current dependencies/source |

## Testing

No automated test script is currently declared in package.json. Before submission, run the production build and manually verify the live flows:

1. Browse kitchens and open a kitchen menu.
2. Ask Genie for a dish with a city, budget and dietary constraint.
3. Ask for a peanut-free option and confirm the response respects the restriction.
4. Add a dish to the cart and inspect the order preview.
5. Test the chat with a configured Gemini key and verify the fallback path if the model is unavailable.

**Test logins:** The repository does not implement an authentication flow, so no demo login credentials are required.

## AI usage log

- The application calls Google Gemini through @ai-sdk/google and the Vercel AI SDK to interpret chat requests and select structured tools.
- Zod schemas and server-side normalization constrain model-produced intent values.
- The recommendation engine applies deterministic catalogue, budget, availability, diet and allergen rules rather than relying on generated text alone.
- If the Gemini call fails, the application falls back to the rule-based engine.

## Live demo

https://restaurant-dishes-csv-website.vercel.app/

## License

No license has been added yet. Unless a license is selected, the repository remains under its default copyright terms.
