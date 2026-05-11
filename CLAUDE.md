# CLAUDE.md — LLM Data Assistant (Next.js + Claude API)

## Project Overview
Chat interface powered by Anthropic Claude API with two modes:
1. CSV Analyzer — upload any CSV, get AI-powered analysis in plain language
2. Portfolio Assistant — knows Matteo Aslam's full portfolio and answers questions

## Stack
Next.js 15 · TypeScript · PapaParse · Anthropic Claude API · Vercel

## Project Structure
```
data-assistant/
├── app/
│   ├── api/chat/route.ts   # Edge API route → calls Anthropic /v1/messages
│   ├── page.tsx            # Full chat UI (sidebar + messages + input)
│   ├── layout.tsx
│   └── globals.css
└── CLAUDE.md
```

## How to Run
```bash
npm install && npm run dev   # http://localhost:3000
```
User provides their Anthropic API key in the sidebar at runtime.

## Deploy on Vercel
```bash
npm i -g vercel && vercel --prod
# OR push to GitHub → vercel.com → Add New Project → Deploy
```

## Architecture
Browser → POST /api/chat { messages[], csvContext? } → route.ts → Anthropic API → reply

## Key Files to Edit
- app/api/chat/route.ts   → PORTFOLIO_CONTEXT system prompt, model, max_tokens
- app/page.tsx            → SUGGESTED quick replies, PROJECTS cards, parseCSV() stats

## CSV Context Sent to Claude
File name, row/col counts, numeric stats (min/max/mean), categorical samples, first 8 rows JSON.

## API Key
User enters key in sidebar → React state (memory only) → x-api-key header.
To use server-side key: set ANTHROPIC_API_KEY in Vercel env vars, read in route.ts.

## Gotchas
- Edge Runtime in route.ts — no Node.js APIs
- PapaParse runs entirely in browser
- Tailwind v4 config in postcss.config.mjs
- Recharts/PapaParse formatters need (v: any) type annotations
