"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Papa from "papaparse";

// ── PALETTE ──────────────────────────────────────────────────
const BG     = "#07070F";
const PANEL  = "#0E0E1C";
const CARD   = "#131325";
const BORDER = "#1A1A32";
const WHITE  = "#E8E8FF";
const MUTED  = "#7A7A99";
const RED    = "#FF3A5C";
const TEAL   = "#00C9A7";
const BLUE   = "#4C9BE8";
const PURPLE = "#9B72CF";
const GOLD   = "#F5C518";

// ── TYPES ─────────────────────────────────────────────────────
type Message  = { role: "user" | "assistant"; content: string; id: string };
type CsvMeta  = { filename: string; rows: number; cols: number; columns: string[] };
type TabId    = "chat" | "csv" | "portfolio";

// ── MARKDOWN RENDERER (minimal) ───────────────────────────────
function MdText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div style={{ lineHeight: 1.65, fontSize: 13.5 }}>
      {lines.map((line, i) => {
        if (line.startsWith("### ")) return <p key={i} style={{ color: TEAL, fontWeight: 700, fontSize: 13, margin: "10px 0 4px", letterSpacing: "0.04em" }}>{line.slice(4)}</p>;
        if (line.startsWith("## "))  return <p key={i} style={{ color: WHITE, fontWeight: 700, fontSize: 14, margin: "12px 0 4px" }}>{line.slice(3)}</p>;
        if (line.startsWith("**") && line.endsWith("**")) return <p key={i} style={{ color: WHITE, fontWeight: 700, margin: "4px 0" }}>{line.slice(2,-2)}</p>;
        if (line.startsWith("- "))   return <p key={i} style={{ color: WHITE, margin: "2px 0", paddingLeft: 12 }}>• {line.slice(2)}</p>;
        if (line.match(/^\d+\. /))   return <p key={i} style={{ color: WHITE, margin: "2px 0", paddingLeft: 12 }}>{line}</p>;
        if (line.startsWith("`") && line.endsWith("`")) return <code key={i} style={{ background: "#1A1A35", color: TEAL, padding: "1px 6px", borderRadius: 4, fontSize: 12 }}>{line.slice(1,-1)}</code>;
        if (line === "")             return <br key={i} />;
        // inline bold
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} style={{ color: WHITE, margin: "2px 0" }}>
            {parts.map((p, j) => p.startsWith("**") && p.endsWith("**")
              ? <strong key={j} style={{ color: WHITE }}>{p.slice(2,-2)}</strong>
              : p
            )}
          </p>
        );
      })}
    </div>
  );
}

// ── PORTFOLIO CARDS ───────────────────────────────────────────
const PROJECTS = [
  { emoji: "🚗", title: "Toyota Sales KPI Dashboard", tech: "Python · Next.js · Recharts", desc: "5,000 transactions · 8 models · 4 regions · NPS analysis", color: RED },
  { emoji: "📡", title: "Telecom Churn Prediction",    tech: "scikit-learn · Gradient Boosting · Next.js", desc: "7,043 customers · AUC 0.754 · 3 model comparison", color: BLUE },
  { emoji: "🛒", title: "E-Commerce ETL Pipeline",     tech: "Python · SQLite · Logging · Next.js", desc: "8,500 orders · API → validate → transform → load", color: TEAL },
  { emoji: "🤖", title: "LLM Data Assistant",          tech: "Claude API · Next.js · PapaParse", desc: "CSV analyzer + portfolio assistant — this app!", color: PURPLE },
];

const SUGGESTED = [
  "What are the columns in my data?",
  "Show me the top 5 rows",
  "Are there any anomalies or outliers?",
  "What trends do you see?",
  "Tell me about the Churn Prediction project",
  "What's Matteo's tech stack?",
];

// ── MAIN ──────────────────────────────────────────────────────
export default function DataAssistant() {
  const [messages,   setMessages]   = useState<Message[]>([]);
  const [input,      setInput]      = useState("");
  const [loading,    setLoading]    = useState(false);
  const [csvMeta,    setCsvMeta]    = useState<CsvMeta | null>(null);
  const [csvContext, setCsvContext] = useState<string | null>(null);
  const [activeTab,  setActiveTab]  = useState<TabId>("chat");
  const [apiKey,     setApiKey]     = useState("");
  const [showKey,    setShowKey]    = useState(false);
  const [dragOver,   setDragOver]   = useState(false);
  const bottomRef  = useRef<HTMLDivElement>(null);
  const fileRef    = useRef<HTMLInputElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  // ── CSV PARSE ─────────────────────────────────────────────
  const parseCSV = useCallback((file: File) => {
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete(result) {
        const rows    = result.data as Record<string, string>[];
        const columns = result.meta.fields ?? [];
        const sample  = rows.slice(0, 8);
        // Build compact context string for the prompt
        const colTypes: Record<string, string> = {};
        columns.forEach(col => {
          const vals = rows.slice(0,50).map(r => r[col]).filter(Boolean);
          const nums = vals.filter(v => !isNaN(Number(v)));
          colTypes[col] = nums.length > vals.length * 0.7 ? "numeric" : "categorical";
        });
        const numStats = columns
          .filter(c => colTypes[c] === "numeric")
          .map(c => {
            const nums = rows.map(r => Number(r[c])).filter(n => !isNaN(n));
            const mean = nums.reduce((a,b)=>a+b,0) / nums.length;
            const min  = Math.min(...nums);
            const max  = Math.max(...nums);
            return `  ${c}: min=${min.toFixed(2)}, max=${max.toFixed(2)}, mean=${mean.toFixed(2)}`;
          }).join("\n");
        const catStats = columns
          .filter(c => colTypes[c] === "categorical")
          .map(c => {
            const uniq = [...new Set(rows.map(r=>r[c]).filter(Boolean))];
            return `  ${c}: ${uniq.slice(0,8).join(", ")}${uniq.length>8?" ...":""}`;
          }).join("\n");

        const ctx = [
          `File: ${file.name}`,
          `Rows: ${rows.length} | Columns: ${columns.length}`,
          `Columns: ${columns.join(", ")}`,
          `\nNumeric columns stats:\n${numStats || "  (none)"}`,
          `\nCategorical columns sample values:\n${catStats || "  (none)"}`,
          `\nFirst 8 rows (JSON):\n${JSON.stringify(sample, null, 2)}`,
        ].join("\n");

        setCsvMeta({ filename: file.name, rows: rows.length, cols: columns.length, columns });
        setCsvContext(ctx);
        setActiveTab("csv");
        setMessages(prev => [...prev, {
          role: "assistant", id: Date.now().toString(),
          content: `✅ **${file.name}** loaded successfully!\n\n**${rows.length.toLocaleString()} rows · ${columns.length} columns**\n\nColumns: ${columns.slice(0,6).join(", ")}${columns.length>6?` and ${columns.length-6} more`:""}\n\nAsk me anything about your data!`,
        }]);
      },
      error(err) {
        setMessages(prev => [...prev, { role:"assistant", id:Date.now().toString(), content:`❌ Error parsing CSV: ${err.message}` }]);
      }
    });
  }, []);

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith(".csv")) {
      setMessages(prev => [...prev, { role:"assistant", id:Date.now().toString(), content:"⚠️ Please upload a .csv file." }]);
      return;
    }
    parseCSV(file);
  }, [parseCSV]);

  // ── SEND MESSAGE ─────────────────────────────────────────
  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    setInput("");

    const userMsg: Message = { role:"user", content, id: Date.now().toString() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { "x-api-key": apiKey } : {}),
        },
        body: JSON.stringify({
          messages: updated.map(m=>({ role:m.role, content:m.content })),
          csvContext: csvContext ?? null,
        }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: "assistant", id: Date.now().toString(),
        content: data.reply ?? data.error ?? "No response received.",
      }]);
    } catch(e: any) {
      setMessages(prev => [...prev, { role:"assistant", id:Date.now().toString(), content:`❌ Network error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  // ── RENDER ────────────────────────────────────────────────
  return (
    <div style={{ minHeight:"100vh", background:BG, color:WHITE, fontFamily:"'Helvetica Neue', Arial, sans-serif", display:"flex", flexDirection:"column" }}>

      {/* HEADER */}
      <header style={{ borderBottom:`1px solid ${BORDER}`, padding:"0 24px", display:"flex", alignItems:"center", justifyContent:"space-between", height:56, background:BG, position:"sticky", top:0, zIndex:100, flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:28, height:28, borderRadius:7, background:`linear-gradient(135deg, ${PURPLE}, ${BLUE})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>✦</div>
          <span style={{ fontWeight:700, fontSize:14, color:WHITE }}>Data Assistant</span>
          <span style={{ color:BORDER, fontSize:18 }}>|</span>
          <span style={{ color:MUTED, fontSize:12 }}>by Matteo Aslam</span>
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {csvMeta && (
            <span style={{ background:`${TEAL}18`, border:`1px solid ${TEAL}40`, borderRadius:6, padding:"2px 10px", fontSize:11, color:TEAL }}>
              📄 {csvMeta.filename} · {csvMeta.rows.toLocaleString()} rows
            </span>
          )}
          <span style={{ background:`${PURPLE}18`, border:`1px solid ${PURPLE}40`, borderRadius:6, padding:"2px 10px", fontSize:11, color:PURPLE }}>Claude Sonnet</span>
        </div>
      </header>

      {/* BODY */}
      <div style={{ flex:1, display:"flex", overflow:"hidden" }}>

        {/* SIDEBAR */}
        <aside style={{ width:240, borderRight:`1px solid ${BORDER}`, background:PANEL, display:"flex", flexDirection:"column", flexShrink:0 }}>
          {/* Tabs */}
          <div style={{ display:"flex", borderBottom:`1px solid ${BORDER}` }}>
            {([["chat","💬","Chat"],["csv","📊","Data"],["portfolio","🗂️","Portfolio"]] as [TabId,string,string][]).map(([id,icon,label])=>(
              <button key={id} onClick={()=>setActiveTab(id)} style={{ flex:1, padding:"10px 0", fontSize:11, fontWeight:600, color:activeTab===id?WHITE:MUTED, background:activeTab===id?CARD:"transparent", border:"none", borderBottom:`2px solid ${activeTab===id?PURPLE:"transparent"}`, cursor:"pointer", transition:"all 0.15s" }}>
                {icon} {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{ flex:1, padding:14, overflowY:"auto" }}>

            {activeTab==="chat" && (
              <div>
                <p style={{ color:MUTED, fontSize:10, letterSpacing:"0.08em", textTransform:"uppercase", margin:"0 0 10px" }}>Suggested</p>
                {SUGGESTED.map((s,i)=>(
                  <button key={i} onClick={()=>send(s)} style={{ width:"100%", textAlign:"left", background:CARD, border:`1px solid ${BORDER}`, borderRadius:8, padding:"8px 10px", color:WHITE, fontSize:11, cursor:"pointer", marginBottom:6, lineHeight:1.4, transition:"border-color 0.15s" }}
                    onMouseEnter={e=>(e.currentTarget.style.borderColor=PURPLE)}
                    onMouseLeave={e=>(e.currentTarget.style.borderColor=BORDER)}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {activeTab==="csv" && (
              <div>
                {/* Drop zone */}
                <div
                  onDragOver={e=>{e.preventDefault();setDragOver(true)}}
                  onDragLeave={()=>setDragOver(false)}
                  onDrop={e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f)handleFile(f);}}
                  onClick={()=>fileRef.current?.click()}
                  style={{ border:`2px dashed ${dragOver?TEAL:BORDER}`, borderRadius:10, padding:"18px 10px", textAlign:"center", cursor:"pointer", marginBottom:14, transition:"border-color 0.2s", background:dragOver?`${TEAL}08`:"transparent" }}>
                  <p style={{ fontSize:22, margin:"0 0 6px" }}>📂</p>
                  <p style={{ color:dragOver?TEAL:MUTED, fontSize:11, margin:0, lineHeight:1.5 }}>Drop a CSV here<br/>or click to browse</p>
                  <input ref={fileRef} type="file" accept=".csv" style={{ display:"none" }} onChange={e=>{const f=e.target.files?.[0];if(f)handleFile(f);}}/>
                </div>

                {csvMeta ? (
                  <div style={{ background:CARD, border:`1px solid ${TEAL}40`, borderRadius:10, padding:12 }}>
                    <p style={{ color:TEAL, fontSize:11, fontWeight:700, margin:"0 0 8px" }}>✅ {csvMeta.filename}</p>
                    <p style={{ color:MUTED, fontSize:10, margin:"2px 0" }}>{csvMeta.rows.toLocaleString()} rows · {csvMeta.cols} columns</p>
                    <p style={{ color:MUTED, fontSize:10, margin:"8px 0 4px", letterSpacing:"0.06em", textTransform:"uppercase" }}>Columns</p>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                      {csvMeta.columns.slice(0,12).map(c=>(
                        <span key={c} style={{ background:`${BLUE}20`, border:`1px solid ${BLUE}40`, borderRadius:4, padding:"1px 6px", fontSize:10, color:BLUE }}>{c}</span>
                      ))}
                      {csvMeta.columns.length>12 && <span style={{ color:MUTED, fontSize:10 }}>+{csvMeta.columns.length-12} more</span>}
                    </div>
                  </div>
                ) : (
                  <p style={{ color:MUTED, fontSize:11, lineHeight:1.6 }}>Upload a CSV to start analyzing your data with AI. Works with any dataset — sales, survey results, logs, analytics exports.</p>
                )}
              </div>
            )}

            {activeTab==="portfolio" && (
              <div>
                <p style={{ color:MUTED, fontSize:10, letterSpacing:"0.08em", textTransform:"uppercase", margin:"0 0 10px" }}>Projects</p>
                {PROJECTS.map((p,i)=>(
                  <div key={i} style={{ background:CARD, border:`1px solid ${BORDER}`, borderRadius:10, padding:"10px 12px", marginBottom:8, borderLeft:`3px solid ${p.color}` }}>
                    <p style={{ color:WHITE, fontSize:12, fontWeight:600, margin:"0 0 2px" }}>{p.emoji} {p.title}</p>
                    <p style={{ color:p.color, fontSize:10, margin:"0 0 4px" }}>{p.tech}</p>
                    <p style={{ color:MUTED, fontSize:10, margin:0, lineHeight:1.4 }}>{p.desc}</p>
                  </div>
                ))}
                <div style={{ marginTop:14, padding:"10px 12px", background:CARD, border:`1px solid ${BORDER}`, borderRadius:10 }}>
                  <p style={{ color:MUTED, fontSize:10, margin:"0 0 6px", letterSpacing:"0.06em", textTransform:"uppercase" }}>Certifications</p>
                  <p style={{ color:GOLD, fontSize:11, margin:"2px 0" }}>🏅 Microsoft PL-300 (Power BI)</p>
                  <p style={{ color:WHITE, fontSize:11, margin:"2px 0" }}>📊 EPICODE Data Analytics</p>
                  <p style={{ color:WHITE, fontSize:11, margin:"2px 0" }}>🐍 Python for Everybody — Michigan</p>
                </div>
              </div>
            )}
          </div>

          {/* API Key input */}
          <div style={{ padding:12, borderTop:`1px solid ${BORDER}` }}>
            <p style={{ color:MUTED, fontSize:10, margin:"0 0 6px", letterSpacing:"0.06em", textTransform:"uppercase" }}>Anthropic API Key</p>
            <div style={{ display:"flex", gap:6 }}>
              <input
                type={showKey?"text":"password"}
                placeholder="sk-ant-..."
                value={apiKey}
                onChange={e=>setApiKey(e.target.value)}
                style={{ flex:1, background:"#0A0A18", border:`1px solid ${BORDER}`, borderRadius:6, padding:"6px 8px", color:WHITE, fontSize:11, outline:"none" }}
              />
              <button onClick={()=>setShowKey(!showKey)} style={{ background:CARD, border:`1px solid ${BORDER}`, borderRadius:6, padding:"4px 8px", color:MUTED, fontSize:11, cursor:"pointer" }}>
                {showKey?"🙈":"👁"}
              </button>
            </div>
            <p style={{ color:MUTED, fontSize:9, margin:"4px 0 0", lineHeight:1.4 }}>Key is stored in memory only. Never sent anywhere except Anthropic.</p>
          </div>
        </aside>

        {/* CHAT AREA */}
        <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

          {/* Messages */}
          <div style={{ flex:1, overflowY:"auto", padding:"20px 28px" }}>

            {messages.length === 0 && (
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", gap:16, opacity:0.9 }}>
                <div style={{ width:56, height:56, borderRadius:16, background:`linear-gradient(135deg, ${PURPLE}40, ${BLUE}40)`, border:`1px solid ${PURPLE}50`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26 }}>✦</div>
                <p style={{ color:WHITE, fontSize:18, fontWeight:700, margin:0 }}>What would you like to analyze?</p>
                <p style={{ color:MUTED, fontSize:13, margin:0, textAlign:"center", maxWidth:400, lineHeight:1.6 }}>
                  Upload a CSV to analyze your data, or ask me about Matteo's portfolio projects, skills, and experience.
                </p>
                <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center", maxWidth:500 }}>
                  {SUGGESTED.slice(0,4).map((s,i)=>(
                    <button key={i} onClick={()=>send(s)} style={{ background:CARD, border:`1px solid ${BORDER}`, borderRadius:20, padding:"6px 14px", color:MUTED, fontSize:12, cursor:"pointer", transition:"all 0.15s" }}
                      onMouseEnter={e=>{e.currentTarget.style.borderColor=PURPLE;e.currentTarget.style.color=WHITE;}}
                      onMouseLeave={e=>{e.currentTarget.style.borderColor=BORDER;e.currentTarget.style.color=MUTED;}}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map(m => (
              <div key={m.id} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start", marginBottom:14 }}>
                {m.role==="assistant" && (
                  <div style={{ width:28, height:28, borderRadius:8, background:`linear-gradient(135deg, ${PURPLE}60, ${BLUE}60)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, marginRight:10, flexShrink:0, marginTop:2 }}>✦</div>
                )}
                <div style={{
                  maxWidth:"72%",
                  background: m.role==="user" ? `linear-gradient(135deg, ${PURPLE}30, ${BLUE}20)` : CARD,
                  border: `1px solid ${m.role==="user" ? PURPLE+"50" : BORDER}`,
                  borderRadius: m.role==="user" ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                  padding:"12px 16px",
                }}>
                  {m.role==="assistant" ? <MdText text={m.content} /> : <p style={{ color:WHITE, fontSize:13.5, margin:0, lineHeight:1.65 }}>{m.content}</p>}
                </div>
                {m.role==="user" && (
                  <div style={{ width:28, height:28, borderRadius:8, background:`${PURPLE}40`, border:`1px solid ${PURPLE}50`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, marginLeft:10, flexShrink:0, marginTop:2 }}>U</div>
                )}
              </div>
            ))}

            {loading && (
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
                <div style={{ width:28, height:28, borderRadius:8, background:`linear-gradient(135deg, ${PURPLE}60, ${BLUE}60)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12 }}>✦</div>
                <div style={{ background:CARD, border:`1px solid ${BORDER}`, borderRadius:"4px 16px 16px 16px", padding:"12px 16px" }}>
                  <div style={{ display:"flex", gap:4 }}>
                    {[0,1,2].map(i=>(
                      <div key={i} style={{ width:6, height:6, borderRadius:"50%", background:PURPLE, animation:`pulse 1.2s ease-in-out ${i*0.2}s infinite`, opacity:0.7 }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding:"14px 28px", borderTop:`1px solid ${BORDER}`, background:PANEL, flexShrink:0 }}>
            <div style={{ display:"flex", gap:10, alignItems:"flex-end" }}>
              <button
                onClick={()=>fileRef.current?.click()}
                style={{ background:CARD, border:`1px solid ${BORDER}`, borderRadius:10, padding:"10px 12px", color:MUTED, fontSize:16, cursor:"pointer", flexShrink:0, transition:"border-color 0.15s" }}
                title="Upload CSV"
                onMouseEnter={e=>e.currentTarget.style.borderColor=TEAL}
                onMouseLeave={e=>e.currentTarget.style.borderColor=BORDER}>
                📂
              </button>
              <textarea
                rows={1}
                placeholder={csvMeta ? "Ask anything about your data..." : "Ask about the portfolio or upload a CSV..."}
                value={input}
                onChange={e => { setInput(e.target.value); e.target.style.height="auto"; e.target.style.height=Math.min(e.target.scrollHeight,120)+"px"; }}
                onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
                style={{ flex:1, background:CARD, border:`1px solid ${BORDER}`, borderRadius:12, padding:"10px 14px", color:WHITE, fontSize:13.5, resize:"none", outline:"none", lineHeight:1.5, maxHeight:120, overflowY:"auto", transition:"border-color 0.15s" }}
                onFocus={e=>e.target.style.borderColor=PURPLE}
                onBlur={e=>e.target.style.borderColor=BORDER}
              />
              <button
                onClick={()=>send()}
                disabled={!input.trim()||loading}
                style={{ background:input.trim()&&!loading?`linear-gradient(135deg, ${PURPLE}, ${BLUE})`:"#1A1A30", border:"none", borderRadius:10, padding:"10px 16px", color:input.trim()&&!loading?WHITE:MUTED, fontSize:16, cursor:input.trim()&&!loading?"pointer":"not-allowed", flexShrink:0, transition:"all 0.15s" }}>
                ↑
              </button>
            </div>
            <p style={{ color:MUTED, fontSize:10, margin:"6px 0 0", textAlign:"center" }}>
              Enter ↵ to send · Shift+Enter for new line · Drag & drop CSV anywhere
            </p>
          </div>
        </main>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.3); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
