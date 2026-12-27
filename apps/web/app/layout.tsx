import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Twiggy Genie — Order Food Over MCP",
  description: "AI food-ordering assistant backed by Twiggy MCP tools and code-level safety guardrails.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "#0b0f19",
          color: "#f3f4f6",
        }}
      >
        {children}
      </body>
    </html>
  );
}
