# Twiggy Genie — Architecture

## 1. Overview

Twiggy Genie is a Next.js food-discovery application. A user browses restaurant menus or describes a craving in the Genie chat. The server can use Google Gemini to interpret the request and choose structured application tools. Every recommendation is then evaluated by the deterministic Genie engine against the local catalogue and the diner's dietary/allergen preferences.

The current implementation is catalogue-backed. It does not connect to restaurant ordering providers, process payments, or confirm real-world orders.

## 2. System architecture

~~~mermaid
flowchart TD
    U[User] --> UI[Next.js / React UI]
    UI -->|POST /api/genie| API[Next.js Route Handler]
    API --> VALID[Input and preference validation]
    VALID --> AI[Google Gemini via Vercel AI SDK]
    AI --> TOOLS[AI SDK tools]
    TOOLS --> REC[recommend_meal]
    TOOLS --> DISH[search_dishes]
    TOOLS --> KITCHEN[list_kitchens]
    TOOLS --> MENU[get_menu]
    REC --> ENGINE[Deterministic Genie engine]
    DISH --> CATALOG[Catalogue query functions]
    KITCHEN --> CATALOG
    MENU --> CATALOG
    ENGINE --> DATA[(Local JSON catalogue)]
    CATALOG --> DATA
    ENGINE --> SAFE[Diet / allergen / budget / ETA checks]
    SAFE --> RESP[Structured response]
    CATALOG --> RESP
    RESP --> UI
    AI -. model error .-> FALLBACK[Rule-based fallback]
    FALLBACK --> ENGINE
    UI --> CART[Cart and order preview UI]
~~~

**Protocol clarification:** The four named operations are tools registered with the Vercel AI SDK in lib/genie-ai.ts. The repository does not currently include an MCP server or MCP SDK dependency. This diagram therefore shows AI SDK tool calling, not an MCP transport/server.

## 3. Runtime components

### Frontend

- Next.js App Router pages provide the home, restaurant listing/detail and Genie experiences.
- React components render kitchen cards, menus, chat messages, recommendation cards, preferences and cart UI.
- The chat client sends requests to POST /api/genie.

### API boundary

File: app/api/genie/route.ts

- Accepts POST requests.
- Applies an IP-keyed rate limit.
- Parses JSON and validates the message length (1–400 characters).
- Sanitizes preferences using an allowlist.
- Bounds follow-up context and chat history before passing them to the AI layer.

### AI orchestration

File: lib/genie-ai.ts

- Uses @ai-sdk/google with the Vercel AI SDK.
- Reads GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY.
- Uses GENIE_MODEL when supplied; otherwise uses the model ID configured in source.
- Exposes the tools recommend_meal, search_dishes, list_kitchens and get_menu.
- Validates and normalizes model-produced intent with Zod and allowlisted catalogue values.
- Uses a rule-based fallback if the model call fails.

### Deterministic recommendation engine

File: lib/genie.ts

The engine parses or accepts structured intent, applies the user's saved request preferences, filters candidate dishes, ranks eligible options, and constructs a structured response. It also handles clarification, blocked requests and alternatives.

### Catalogue and safety layer

- lib/data.ts imports data/restaurants.json and data/dishes.json, builds menu indexes and serializable views.
- lib/genie-catalog.ts implements dish search, kitchen search and per-kitchen menu lookup.
- lib/safety.ts contains diet/allergen fact checks.
- lib/geo.ts estimates delivery time from preparation time and kitchen location.
- lib/time.ts handles India-time/opening-hour calculations.

## 4. Data model

The primary catalogue records are defined in lib/types.ts.

### Restaurant

| Field | Meaning |
|---|---|
| id | Kitchen identifier |
| name | Kitchen name |
| city | Service city |
| cuisine | Cuisine category |
| lat, lng | Kitchen coordinates used for ETA estimation |
| rating | Kitchen rating |
| open_hours, is_open | Opening schedule and availability flag |
| price_band | Price category |

### Dish

| Field | Meaning |
|---|---|
| id | Dish identifier |
| restaurant_id | Parent kitchen identifier |
| name | Dish name |
| veg_type | veg, egg or nonveg |
| jain_friendly | Jain suitability flag |
| spice_level | Spice rating |
| allergens | Allergen labels |
| price | Listed price |
| prep_minutes | Preparation-time estimate |
| rating | Dish rating |

### Preferences

The request preference object contains a city, diet (nonveg, eggetarian, veg or jain) and an array of allergens to avoid.

### Recommendation response

A recommendation contains the selected restaurant, one or more dish views, primary dish ID, quantity, calculated total, ETA estimate and a large-order flag. The API also returns chat text, chips, clarification/blocking details and alternative kitchens where applicable.

## 5. Request flow

1. The user submits a chat message.
2. The browser sends it to POST /api/genie.
3. The route rate-limits the caller, validates the payload and sanitizes preferences/context/history.
4. The AI orchestration layer sends the conversation to Gemini with the available tools.
5. Gemini may call one or more catalogue/recommendation tools.
6. recommend_meal invokes the deterministic Genie engine; the other tools query the same local catalogue with profile safety rules.
7. The server returns a structured response to the chat UI.
8. If the model call fails, the deterministic rule-based engine is used as a fallback.

## 6. Tool contracts

The exact Vercel AI SDK tool identifiers in lib/genie-ai.ts are:

| Tool | Responsibility |
|---|---|
| recommend_meal | Validates intent and runs the recommendation engine |
| search_dishes | Searches dishes using text, city, cuisine, diet, price, rating, spice, open and ETA filters |
| list_kitchens | Searches kitchens using name/ID, city, cuisine, open state, rating and ETA |
| get_menu | Retrieves one kitchen's menu with filters and profile safety rules |

These names should remain unchanged if external evaluation depends on them. They are AI SDK tools, not MCP server tools in the current codebase.

## 7. Design decisions and trade-offs

### Local JSON catalogue

**Benefits:** Simple deployment, deterministic data, no database provisioning, easy local development.

**Trade-offs:** Updates require a code/data deployment; JSON files are not suitable for concurrent transactional writes or large dynamic catalogues.

### Gemini plus deterministic rules

**Benefits:** Natural-language interaction while keeping price, catalogue, diet and allergen decisions in application code. The fallback keeps basic recommendations available when the model is unavailable.

**Trade-offs:** Gemini calls add latency and require an API key/quota. Intent normalization and deterministic checks are still necessary; model output is not treated as trusted data.

### ETA estimation

The app estimates delivery time from dish preparation time and kitchen/city coordinates. This is an estimate, not a live courier or restaurant delivery integration.

## 8. Security and validation

- Keep Gemini credentials in server environment variables.
- Do not expose API keys to client-side code or commit real credentials.
- Validate model intent against known cities, cuisines, diets, allergens and kitchen IDs.
- Sanitize request preferences and bound message/history/context sizes.
- Apply rate limiting at the API route.
- Apply diet/allergen checks in catalogue/recommendation code, not only in prompt instructions.
- Treat catalogue descriptions and user-provided text as untrusted input.

## 9. Local development and deployment

- Package manager: pnpm.
- Development: pnpm dev.
- Production build: pnpm build.
- Production start: pnpm start.
- Hosting: Vercel.
- Required AI configuration: GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY; optional GENIE_MODEL.

Live application: https://restaurant-dishes-csv-website.vercel.app/

## 10. Current limitations / future work

- Add an actual MCP server and MCP transport if MCP interoperability is a submission requirement.
- Add persistent storage if carts/orders must survive sessions or support concurrent users.
- Integrate real restaurant ordering, payment and order-status providers before claiming real order placement.
- Add automated unit/integration tests and CI checks.
- Add observability and a production-grade shared rate limiter if scaling beyond a single server instance.
