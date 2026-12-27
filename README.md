# Twiggy Genie

Order food from any MCP-capable AI assistant, or from Twiggy's own Genie chat.

Twiggy Genie is an end-to-end food-ordering AI system built on the **Model Context Protocol (MCP)**. It pairs a **PostgreSQL/Prisma Commerce API**, a **Streamable HTTP MCP server** exposing 8 guarded tools, and a **Next.js Genie web app** powered by **Gemini 3.5 Flash-Lite**.

## Live Deployment
- **Web App (Vercel):** https://twiggy-genie-zeta-seven.vercel.app
- **Commerce API (Render):** https://twiggy-genie-ihzb.onrender.com
- **MCP Endpoint (Render):** https://twiggy-mcp-server-8p62.onrender.com/mcp

> Note: Render free-tier services sleep when idle; the first request may take ~45–60 seconds to wake up.

## Requirements
- Node.js 20+
- npm 10+
- PostgreSQL 15+ (Docker setup included)

## Architecture
- **`apps/api` (`http://localhost:4000`)** — Express + Prisma + PostgreSQL Commerce API with JWT auth, `POST /api/eval/token` minting, cart guardrails, `preview_order` → `confirmationId` → `place_order` flow, and a live order lifecycle simulator (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`).
- **`apps/mcp-server` (`http://localhost:4001/mcp`)** — Official `@modelcontextprotocol/sdk` Streamable HTTP server authenticated per user via `Authorization: Bearer <token>`, exposing 8 tools:
  1. `search_restaurants`
  2. `get_menu`
  3. `add_to_cart`
  4. `view_cart`
  5. `preview_order`
  6. `place_order`
  7. `track_order`
  8. `cancel_order`
- **`apps/web` (`http://localhost:3000`)** — Next.js chat UI backed by Gemini 3.5 Flash-Lite (`@google/genai`) with visible MCP tool-call trace pills, live cart state injection, `set_cart_quantity` support, `thought_signature` preservation, automatic 503 retries, a live cart panel, and an order tracker.
- **`evals/run-evals.ts`** — End-to-end evaluation runner testing 25 intents from `dataset/intents.json` against the live API and web agent, saving reports to `evals/reports/latest.json`.

## Setup
```bash
cp .env.example .env
npm install
docker compose up -d
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed