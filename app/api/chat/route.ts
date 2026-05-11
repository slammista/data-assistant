import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL   = "llama-3.3-70b-versatile";

const PORTFOLIO_CONTEXT = `
You are a Data Assistant built by Matteo Aslam, a Data & Business Analyst based in Rome, Italy.
You have two modes:

1. CSV ANALYSIS MODE — when the user uploads a CSV, you receive a summary of its structure and sample data.
   You can answer questions about it: distributions, trends, anomalies, correlations, aggregations.
   Always be specific and reference actual column names and values from the data.
   When useful, suggest follow-up analyses the user might find valuable.

2. PORTFOLIO MODE — you know Matteo's portfolio projects in detail:
   - Toyota Sales KPI Dashboard: Power BI-style dashboard with 5,000 synthetic transactions (2022-2024), 
     8 models, 4 Italian regions. Built with Python + Next.js + Recharts. Shows monthly revenue YoY, 
     units by model, channel mix, NPS distribution, fuel type evolution.
   - Telecom Churn Prediction: ML pipeline on 7,043 synthetic customers. 
     3 models compared (Logistic Regression AUC 0.776, Random Forest 0.770, Gradient Boosting 0.754).
     Features: tenure, monthly charges, contract type, internet service. Built with scikit-learn + Next.js.
   - E-Commerce ETL Pipeline: Fake REST API (JSON) → validate → transform → SQLite. 
     1,200 customers, 80 products, 8,500 orders. Full logging with INFO/WARNING/ERROR levels.
     Analytics dashboard with revenue trends, category breakdown, customer LTV. Built with Python + Next.js.
   - This app (LLM Data Assistant): CSV analyzer + portfolio assistant powered by Claude API.

Matteo's skills: Power BI (PL-300 certified), Python (pandas, scikit-learn), SQL (Oracle PL/SQL, SQLite),
ETL (Talend, DataStage), GCP, Azure, Prompt Engineering.
Past clients: Toyota (BI dashboards), Vodafone/NTT Data (ETL engineering), RAI, SIAE (IT consulting).

Keep answers concise and focused. Use markdown for formatting when helpful.
If asked about the CSV data, always ground your answer in the actual data provided.
If no CSV is loaded and the question is about data analysis, suggest the user upload a CSV first.
`;

const MAX_MESSAGES = 40;
const MAX_CONTENT_CHARS = 20_000;
const MAX_CSV_CHARS = 30_000;

export async function POST(req: NextRequest) {
  try {
    const groqKey = process.env.GROQ_API_KEY ?? "";
    if (!groqKey) {
      return NextResponse.json({ error: "Service temporarily unavailable." }, { status: 503 });
    }

    const body = await req.json();
    const { messages, csvContext } = body;

    if (!Array.isArray(messages)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    // Validate and sanitize messages
    const sanitized = messages
      .slice(-MAX_MESSAGES)
      .filter((m: unknown) => {
        if (typeof m !== "object" || m === null) return false;
        const msg = m as Record<string, unknown>;
        return (msg.role === "user" || msg.role === "assistant") && typeof msg.content === "string";
      })
      .map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content.slice(0, MAX_CONTENT_CHARS),
      }));

    if (sanitized.length === 0) {
      return NextResponse.json({ error: "No valid messages." }, { status: 400 });
    }

    const safeContext = typeof csvContext === "string"
      ? csvContext.slice(0, MAX_CSV_CHARS)
      : null;

    const systemPrompt = safeContext
      ? `${PORTFOLIO_CONTEXT}\n\n--- LOADED CSV DATA ---\n${safeContext}\n--- END CSV DATA ---\n\nThe user has uploaded a CSV. Use this data to answer their questions precisely.`
      : PORTFOLIO_CONTEXT;

    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompt },
          ...sanitized,
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      return NextResponse.json({ error: err.error?.message ?? "API error" }, { status: 500 });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content ?? "";
    return NextResponse.json({ reply: text });

  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Unknown error" }, { status: 500 });
  }
}
