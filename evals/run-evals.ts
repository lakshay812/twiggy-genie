import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import intents from "../dataset/intents.json" with { type: "json" };

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";
const WEB_BASE = process.env.WEB_ORIGIN ?? "http://localhost:3000";

interface SampleIntent {
  id: number;
  text: string;
  profile: {
    diet?: "veg" | "jain" | "eggetarian" | "nonveg";
    allergens?: string[];
    city?: string;
    budget?: number;
  };
  expect?: Record<string, unknown>;
}

async function callChatWithRetry(body: unknown) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${WEB_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as {
      reply?: string;
      error?: string;
      trace?: { tool: string; ok: boolean }[];
    };

    const errText = data.error ?? "";
    const isTransient =
      res.status === 429 ||
      res.status === 503 ||
      errText.includes("429") ||
      errText.includes("RESOURCE_EXHAUSTED") ||
      errText.includes("503") ||
      errText.includes("UNAVAILABLE");

    if (isTransient && attempt < 2) {
      const waitMs = 4000 * (attempt + 1);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    return { res, data };
  }
  return { res: { ok: false, status: 500 }, data: { error: "Max retries exceeded" } };
}

async function runEval() {
  const sample = (intents as SampleIntent[]).slice(0, 25);
  let passed = 0;
  let totalToolCalls = 0;
  let totalLatencyMs = 0;
  let constraintViolations = 0;
  const results: Array<{
    id: number;
    ok: boolean;
    latencyMs: number;
    toolCalls: number;
    text: string;
    error?: string;
  }> = [];

  console.log(`Running ${sample.length} end-to-end evals against ${WEB_BASE}/api/chat ...\n`);

  for (let i = 0; i < sample.length; i++) {
    const item = sample[i];
    const message = item.text;
    const profile = {
      diet: item.profile?.diet ?? "veg",
      allergens: item.profile?.allergens ?? [],
      city: item.profile?.city ?? "Delhi",
      budget: item.profile?.budget ?? 500,
    };

    const tokenRes = await fetch(`${API_BASE}/api/eval/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const { token } = (await tokenRes.json()) as { token: string };

    const start = Date.now();
    const { res: chatRes, data } = await callChatWithRetry({
      token,
      profile,
      messages: [{ role: "user", content: message }],
    });
    const latency = Date.now() - start;
    totalLatencyMs += latency;

    const toolCalls = data.trace?.length ?? 0;
    totalToolCalls += toolCalls;

    // Check cart for any diet/allergen violations
    const cartRes = await fetch(`${API_BASE}/api/cart`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const cart = (await cartRes.json()) as {
      items?: { allergens?: string[]; vegType?: string }[];
    };
    for (const ci of cart.items ?? []) {
      const blocked = new Set(profile.allergens.map((a) => a.toLowerCase()));
      if ((ci.allergens ?? []).some((a) => blocked.has(a.toLowerCase()))) {
        constraintViolations += 1;
      }
      if (profile.diet === "veg" && ci.vegType !== "veg") {
        constraintViolations += 1;
      }
    }

    const ok = Boolean(chatRes.ok && data.reply && !data.error);
    if (ok) passed += 1;

    results.push({
      id: item.id,
      ok,
      latencyMs: latency,
      toolCalls,
      text: message,
      ...(data.error ? { error: data.error.slice(0, 140) } : {}),
    });

    console.log(
      `[${i + 1}/${sample.length}] ${ok ? "PASS" : "FAIL"} | ${latency}ms | ${toolCalls} tools | ${message.slice(0, 60)}${!ok && data.error ? ` -> ${data.error.slice(0, 80)}` : ""}`
    );

    // Pause between intents to stay within free-tier RPM limits
    await new Promise((r) => setTimeout(r, 2500));
  }

  const summary = {
    timestamp: new Date().toISOString(),
    totalIntents: sample.length,
    passed,
    passRate: Number(((passed / sample.length) * 100).toFixed(1)),
    constraintViolations,
    avgToolCalls: Number((totalToolCalls / sample.length).toFixed(2)),
    avgLatencyMs: Math.round(totalLatencyMs / sample.length),
  };

  fs.mkdirSync(path.join("evals", "reports"), { recursive: true });
  fs.writeFileSync(
    path.join("evals", "reports", "latest.json"),
    JSON.stringify({ summary, results }, null, 2)
  );

  console.log("\n=== EVAL SUMMARY ===");
  console.log(`Total intents:         ${summary.totalIntents}`);
  console.log(`Task success:          ${summary.passed}/${summary.totalIntents} (${summary.passRate}%)`);
  console.log(`Constraint violations: ${summary.constraintViolations}`);
  console.log(`Avg tool calls:        ${summary.avgToolCalls}`);
  console.log(`Avg latency:           ${summary.avgLatencyMs} ms`);
  console.log(`Saved report:          evals/reports/latest.json`);
}

runEval().catch((err) => {
  console.error("Eval runner failed:", err);
  process.exit(1);
});
