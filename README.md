# 🧞‍♂️ Twiggy Genie

**Order food from any MCP-capable AI assistant — or from Twiggy's own Genie chat.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://twiggy-genie-zeta-seven.vercel.app)
[![Commerce API](https://img.shields.io/badge/Commerce_API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=000)](https://twiggy-genie-ihzb.onrender.com/health)
[![MCP Server](https://img.shields.io/badge/MCP_Endpoint-Streamable_HTTP-orange?style=for-the-badge)](https://twiggy-mcp-server-8p62.onrender.com/mcp)
[![Eval Score](https://img.shields.io/badge/Evals-21%2F25_(0_Violations)-brightgreen?style=for-the-badge)](#📊-evaluation)

Twiggy Genie is an end-to-end AI food-ordering system built on the **Model Context Protocol (MCP)**. It pairs a **PostgreSQL/Prisma Commerce API**, a remote **Streamable HTTP MCP server** exposing 8 guarded tools, and a **Next.js Genie web app** powered by **Gemini 3.5 Flash-Lite**.

---

## 🌐 Live Deployment

| Service | Platform | URL |
| --- | --- | --- |
| 🖥️ **Web App (Genie UI)** | Vercel | [twiggy-genie-zeta-seven.vercel.app](https://twiggy-genie-zeta-seven.vercel.app) |
| ⚙️ **Commerce API** | Render | [twiggy-genie-ihzb.onrender.com](https://twiggy-genie-ihzb.onrender.com) |
| 🔌 **MCP Endpoint** | Render | `https://twiggy-mcp-server-8p62.onrender.com/mcp` |
| 🗄️ **Database** | Neon | PostgreSQL (Singapore region) |

> ⏳ **Note:** Render free-tier services sleep when idle; the first request may take ~45–60 seconds to wake up.

---

## ✨ Key Features

- 🤖 **MCP-Native Ordering:** Works directly from Claude Desktop, Cursor, MCP Inspector, or Twiggy's own Genie chat.
- 🛡️ **Code-Enforced Guardrails:** Diet, allergen, closed-restaurant, and high-value (₹2,000+) checks are enforced inside the Commerce API — never just in the LLM prompt.
- 🔐 **Two-Step Order Confirmation:** `place_order` requires a valid, unexpired, single-use `confirmationId` created by `preview_order`.
- 🍽️ **Live Cart & Multi-Turn Edits:** Supports follow-ups like *"make it two"* or *"swap the paneer for something less spicy"* with visible MCP tool-call trace pills.
- 🚚 **Order Lifecycle Simulator:** Tracks orders from `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`.

---

## 🏗️ Architecture

For the full system diagram, guardrail flow, and design decisions, see [`ARCHITECTURE.md`](./ARCHITECTURE.md).

- **`apps/api` (`:4000`)** — Express + Prisma + PostgreSQL Commerce API with JWT auth, `POST /api/eval/token` minting, cart guardrails, `preview_order` → `confirmationId` → `place_order` flow, and order lifecycle simulator.
- **`apps/mcp-server` (`:4001/mcp`)** — Official `@modelcontextprotocol/sdk` Streamable HTTP server authenticated per user via `Authorization: Bearer <token>`, exposing 8 tools:
  1. `search_restaurants`
  2. `get_menu`
  3. `add_to_cart`
  4. `view_cart`
  5. `preview_order`
  6. `place_order`
  7. `track_order`
  8. `cancel_order`
- **`apps/web` (`:3000`)** — Next.js chat UI backed by **Gemini 3.5 Flash-Lite** (`@google/genai`) with visible tool-call trace pills, live cart state injection, `set_cart_quantity` support, `thought_signature` preservation, automatic 503 retries, a live cart panel, and an order tracker.
- **`evals/run-evals.ts`** — End-to-end evaluation runner testing 25 intents from `dataset/intents.json` against the live API and web agent, saving reports to `evals/reports/latest.json`.

---

## 🚀 Local Setup

### Requirements
- Node.js 20+
- npm 10+
- PostgreSQL 15+ (Docker setup included)

```bash
cp .env.example .env
npm install
docker compose up -d
npx prisma generate
npx prisma db push
npm run db:seed