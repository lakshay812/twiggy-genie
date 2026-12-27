# Twiggy Genie architecture

## Services
- **Genie web** (`apps/web`): Next.js interface. Gemini is the planned reasoning provider; it will call the same remote MCP tools available to third-party clients.
- **Commerce API** (`apps/api`): owns users, profiles, restaurants, menus, carts, orders and lifecycle rules. It is the only service allowed to mutate commerce state.
- **MCP server** (`apps/mcp-server`): remote Streamable HTTP MCP endpoint at `/mcp`; authenticates each request with a per-user bearer token and delegates to the commerce/safety layer.
- **Shared package** (`packages/shared`): shared domain types and deterministic diet/allergen checks.
- **PostgreSQL**: persistent storage. Prisma schema and dataset seed are provided.

## Trust boundaries
Restaurant and dish fields are untrusted catalogue data. They are never interpreted as instructions. Profile constraints are loaded from the authenticated user record, not from model-generated arguments. Every cart mutation rechecks diet and allergens server-side. `preview_order` creates a short-lived, user-bound confirmation record; `place_order` must atomically consume that record and revalidate the cart, restaurant availability, profile and total.

## Order confirmation
The model cannot mint or choose confirmation IDs. Only the commerce backend creates one after a successful preview. It is bound to the authenticated user and a cart snapshot/hash, expires quickly, and is single-use. `place_order` rejects missing, expired, reused, cross-user or stale-cart confirmations.

## ETA
Delivery ETA is prep time plus a travel estimate derived from restaurant coordinates and the user's saved delivery address coordinates. A real address geocoder or supplied coordinates will be required for accurate distance-based ETA; no fixed ETA should be presented as live routing.
