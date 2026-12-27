"use client";

import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

interface Profile {
  diet: "veg" | "jain" | "eggetarian" | "nonveg";
  allergens: string[];
  city: string;
  budget: number;
}

interface CartItem {
  dishId: string;
  name: string;
  quantity: number;
  price: number;
  lineTotal: number;
}

interface CartState {
  restaurantName: string | null;
  items: CartItem[];
  subtotal: number;
}

interface OrderState {
  id: string;
  status: string;
  total: number;
  etaMinutes: number;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  trace?: { tool: string; args: Record<string, unknown>; ok: boolean }[];
}

function renderBold(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={idx}>{part.slice(2, -2)}</strong>
      : <span key={idx}>{part}</span>
  );
}

export default function HomePage() {
  const [token, setToken] = useState<string>("");
  const [profile, setProfile] = useState<Profile>({
    diet: "veg",
    allergens: ["peanut"],
    city: "Delhi",
    budget: 500,
  });
  const [allergenInput, setAllergenInput] = useState("peanut");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<CartState>({ restaurantName: null, items: [], subtotal: 0 });
  const [orders, setOrders] = useState<OrderState[]>([]);

  async function refreshSidePanel(tok: string) {
    if (!tok) return;
    const [cRes, oRes] = await Promise.all([
      fetch(`${API_BASE}/api/cart`, { headers: { Authorization: `Bearer ${tok}` } }),
      fetch(`${API_BASE}/api/orders`, { headers: { Authorization: `Bearer ${tok}` } }),
    ]);
    if (cRes.ok) setCart(await cRes.json());
    if (oRes.ok) {
      const data = await oRes.json();
      setOrders(data.orders ?? []);
    }
  }

  // Poll active orders every 5s to reflect the live simulator
  useEffect(() => {
    if (!token) return;
    const id = setInterval(() => refreshSidePanel(token), 5000);
    return () => clearInterval(id);
  }, [token]);

  async function startSession() {
    const allergens = allergenInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const nextProfile = { ...profile, allergens };
    setProfile(nextProfile);

    const res = await fetch(`${API_BASE}/api/eval/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextProfile),
    });
    const data = await res.json();
    if (data.token) {
      setToken(data.token);
      setMessages([
        {
          role: "assistant",
          content: `Hey! I'm **Twiggy Genie** 🧞. You're browsing **${nextProfile.city}** (${nextProfile.diet}, no ${allergens.join(", ") || "allergens"}, budget ₹${nextProfile.budget}). What are you craving?`,
        },
      ]);
      refreshSidePanel(data.token);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !token || loading) return;

    const userMsg: ChatMsg = { role: "user", content: input.trim() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          profile,
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply ?? data.error ?? "Something went wrong.",
          trace: data.trace,
        },
      ]);
      await refreshSidePanel(token);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Request failed: " + (err instanceof Error ? err.message : "Check dev:web terminal") },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <main style={{ maxWidth: 460, margin: "80px auto", padding: 24, background: "#111827", borderRadius: 16, border: "1px solid #1f2937" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>🧞 Twiggy Genie</h1>
        <p style={{ margin: "0 0 24px", color: "#9ca3af", fontSize: 14 }}>
          Set your dietary profile & start ordering safely over MCP.
        </p>

        <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>City</label>
        <select
          value={profile.city}
          onChange={(e) => setProfile({ ...profile, city: e.target.value })}
          style={{ width: "100%", padding: 10, borderRadius: 8, background: "#1f2937", color: "#fff", border: "1px solid #374151", marginBottom: 14 }}
        >
          {["Delhi", "Bengaluru", "Mumbai", "Hyderabad", "Chennai", "Pune"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>Diet</label>
        <select
          value={profile.diet}
          onChange={(e) => setProfile({ ...profile, diet: e.target.value as Profile["diet"] })}
          style={{ width: "100%", padding: 10, borderRadius: 8, background: "#1f2937", color: "#fff", border: "1px solid #374151", marginBottom: 14 }}
        >
          <option value="veg">Vegetarian</option>
          <option value="jain">Jain</option>
          <option value="eggetarian">Eggetarian</option>
          <option value="nonveg">Non-Vegetarian</option>
        </select>

        <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>Allergens (comma separated)</label>
        <input
          value={allergenInput}
          onChange={(e) => setAllergenInput(e.target.value)}
          placeholder="e.g. peanut, dairy, gluten"
          style={{ width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 8, background: "#1f2937", color: "#fff", border: "1px solid #374151", marginBottom: 14 }}
        />

        <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>Default Budget (₹)</label>
        <input
          type="number"
          value={profile.budget}
          onChange={(e) => setProfile({ ...profile, budget: Number(e.target.value) })}
          style={{ width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 8, background: "#1f2937", color: "#fff", border: "1px solid #374151", marginBottom: 20 }}
        />

        <button
          onClick={startSession}
          style={{ width: "100%", padding: 12, borderRadius: 10, border: "none", background: "#f97316", color: "#fff", fontWeight: 600, fontSize: 15, cursor: "pointer" }}
        >
          Start Genie Session →
        </button>
      </main>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", height: "100vh" }}>
      {/* Chat Column */}
      <section style={{ display: "flex", flexDirection: "column", borderRight: "1px solid #1f2937", height: "100vh" }}>
        <header style={{ padding: "14px 20px", borderBottom: "1px solid #1f2937", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <strong>🧞 Twiggy Genie</strong>
            <span style={{ marginLeft: 10, fontSize: 12, color: "#9ca3af" }}>
              {profile.city} · {profile.diet} · no {profile.allergens.join(", ") || "allergens"}
            </span>
          </div>
          <button
            onClick={() => setToken("")}
            style={{ background: "#1f2937", color: "#d1d5db", border: "1px solid #374151", borderRadius: 6, padding: "5px 10px", fontSize: 12, cursor: "pointer" }}
          >
            New User
          </button>
        </header>

        <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "78%" }}>
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: 12,
                  background: m.role === "user" ? "#f97316" : "#111827",
                  border: m.role === "user" ? "none" : "1px solid #1f2937",
                  whiteSpace: "pre-wrap",
                  fontSize: 14,
                  lineHeight: 1.5,
                }}
              >
                {renderBold(m.content)}
              </div>
              {m.trace && m.trace.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                  {m.trace.map((t, j) => (
                    <span
                      key={j}
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 99,
                        background: t.ok ? "#064e3b" : "#7f1d1d",
                        color: t.ok ? "#a7f3d0" : "#fecaca",
                      }}
                    >
                      {t.ok ? "✓" : "✗"} {t.tool}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && <div style={{ color: "#9ca3af", fontSize: 13 }}>Genie is calling MCP tools…</div>}
        </div>

        <form onSubmit={sendMessage} style={{ padding: 16, borderTop: "1px solid #1f2937", display: "flex", gap: 10 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Try: "order something spicy under ₹300, no peanuts"'
            style={{ flex: 1, padding: "11px 14px", borderRadius: 10, background: "#111827", color: "#fff", border: "1px solid #374151", fontSize: 14 }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{ padding: "0 20px", borderRadius: 10, border: "none", background: "#f97316", color: "#fff", fontWeight: 600, cursor: "pointer" }}
          >
            Send
          </button>
        </form>
      </section>

      {/* Live Cart & Orders Panel */}
      <aside style={{ padding: 20, overflowY: "auto", background: "#0f172a" }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>🛒 Live Cart</h2>
        {cart.items.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: 13 }}>Your cart is empty.</p>
        ) : (
          <div style={{ background: "#111827", padding: 14, borderRadius: 10, border: "1px solid #1f2937", marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: "#f97316", marginBottom: 8 }}>{cart.restaurantName}</div>
            {cart.items.map((item) => (
              <div key={item.dishId} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                <span>{item.quantity}× {item.name}</span>
                <span>₹{item.lineTotal}</span>
              </div>
            ))}
            <hr style={{ borderColor: "#1f2937", margin: "10px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, fontSize: 14 }}>
              <span>Subtotal</span>
              <span>₹{cart.subtotal}</span>
            </div>
          </div>
        )}

        <h2 style={{ margin: "24px 0 12px", fontSize: 16 }}>📦 Live Orders</h2>
        {orders.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: 13 }}>No orders placed yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {orders.map((o) => (
              <div key={o.id} style={{ background: "#111827", padding: 12, borderRadius: 10, border: "1px solid #1f2937", fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>₹{o.total}</span>
                  <span style={{ color: "#34d399", fontSize: 11 }}>{o.status}</span>
                </div>
                <div style={{ color: "#9ca3af", fontSize: 11 }}>ETA: ~{o.etaMinutes} min · {o.id.slice(0, 8)}</div>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
