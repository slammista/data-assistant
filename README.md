# 🤖 LLM Data Assistant

> AI-powered data analysis tool. Upload any CSV and ask questions in plain language — or chat with an assistant that knows Matteo Aslam's full portfolio.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![Groq](https://img.shields.io/badge/Groq-Llama_3.3_70B-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)

---

## 📊 Live Demo

**[→ View Live on Vercel](https://data-assistant.vercel.app)**

No sign-up, no API key needed — just open and use.

---

## ✨ Features

**CSV Analysis Mode**
- Drag & drop any CSV file
- Auto-computes column stats (min/max/mean for numeric, top values for categorical)
- Ask questions in plain language: "What are the top 5 customers?", "Any outliers in revenue?"
- Context-aware follow-ups across the conversation

**Portfolio Mode**
- Knows all 4 portfolio projects in detail (Toyota, Churn, ETL, this app)
- Can explain technical choices, stack decisions, and business context
- Answers questions about Matteo's skills, certifications, and experience

---

## 🧠 How the AI works

The assistant is powered by **Llama 3.3 70B** running on [Groq](https://groq.com), one of the fastest LLM inference platforms available.

### Model choice
[Llama 3.3 70B](https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct) is Meta's open-weight instruction-tuned model. At 70 billion parameters it offers near-GPT-4 quality on reasoning and language tasks, with significantly lower latency thanks to Groq's custom LPU (Language Processing Unit) hardware — typically **400–600 tokens/second**.

### Request flow

```
Browser
  ├── PapaParse  → parses CSV client-side, builds stats summary
  ├── Chat UI    → manages conversation history (React state)
  └── POST /api/chat  { messages[], csvContext? }
        ↓
  Next.js Edge Function  (app/api/chat/route.ts)
        ├── Input validation: role whitelist, message count cap, size limits
        ├── Injects system prompt (portfolio context + optional CSV data)
        └── POST https://api.groq.com/openai/v1/chat/completions
              model: llama-3.3-70b-versatile
              ↓
        JSON response → reply text → browser
```

### System prompt design
The model receives a **system prompt** that gives it two operating modes:

1. **CSV Analysis Mode** — when a CSV is loaded, the prompt includes a compact summary of the file: row/column counts, numeric stats (min/max/mean), categorical value samples, and the first 8 rows as JSON. The model is instructed to ground every answer in the actual data.

2. **Portfolio Mode** — the system prompt embeds Matteo's full portfolio context: project descriptions, tech stack, metrics (e.g. AUC scores, dataset sizes), certifications, and past clients. No external database or retrieval is needed — everything fits in the context window.

### Security & cost control
- The **Groq API key is server-side only** — stored as a Vercel environment variable, never exposed to the browser
- Incoming messages are validated: only `user` and `assistant` roles are accepted; unknown fields are stripped
- Hard limits: max 40 messages per request, 20k chars per message, 30k chars for CSV context
- Groq's free tier (14,400 req/day, 30 req/min) acts as a natural rate-limit backstop for a portfolio with low traffic

---

## 🚀 Run Locally

```bash
git clone https://github.com/slammista/data-assistant.git
cd data-assistant
npm install
```

Create a `.env.local` file:

```
GROQ_API_KEY=gsk_...   # get a free key at console.groq.com
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## ☁️ Deploy on Vercel

```bash
# 1. Push to GitHub
git remote add origin https://github.com/<your-username>/data-assistant.git
git push -u origin main

# 2. Link and deploy
vercel --prod

# 3. Add the API key
vercel env add GROQ_API_KEY production
```

---

## 🧱 Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| AI model | Llama 3.3 70B via Groq API |
| CSV parsing | PapaParse (browser-side) |
| Styling | Inline styles, custom dark theme |
| Hosting | Vercel (Edge Functions) |

---

## 👤 Author

**Matteo Aslam** — Data & Business Analyst | Microsoft PL-300  
[LinkedIn](https://www.linkedin.com/in/matteo-aslam-1a71871b9) · [GitHub](https://github.com/slammista)

*No data is stored. CSV files are parsed entirely in the browser.*
