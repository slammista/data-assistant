# 🤖 LLM Data Assistant

> AI-powered data analysis tool. Upload any CSV and ask questions in plain language — or chat with an assistant that knows Matteo Aslam's full portfolio.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![Claude](https://img.shields.io/badge/Claude-Sonnet-orange?logo=anthropic)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)

---

## 📊 Live Demo

**[→ View Live on Vercel](https://data-assistant-matteo.vercel.app)**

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

## 🚀 Run Locally

```bash
git clone https://github.com/slammista/data-assistant.git
cd data-assistant
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
Enter your Anthropic API key in the sidebar — it's stored in memory only.

---

## ☁️ Deploy on Vercel

```bash
git init && git add . && git commit -m "feat: llm data assistant"
git remote add origin https://github.com/slammista/data-assistant.git
git push -u origin main
```

Then: [vercel.com](https://vercel.com) → **Add New Project** → select repo → **Deploy**

No environment variables required (API key provided by user at runtime).

---

## 🧱 Architecture

```
Browser
  ├── PapaParse  → parses CSV client-side, builds stats summary
  ├── Chat UI    → manages conversation history
  └── POST /api/chat
        ↓
  Next.js Edge Route (route.ts)
        ↓
  Anthropic /v1/messages
  (claude-sonnet-4-20250514)
        ↑
  Streaming reply → rendered as markdown
```

---

## 👤 Author

**Matteo Aslam** — Data & Business Analyst | Microsoft PL-300  
[LinkedIn](https://www.linkedin.com/in/matteo-aslam-1a71871b9) · [GitHub](https://github.com/slammista)

*No data is stored. CSV files are parsed entirely in the browser.*
