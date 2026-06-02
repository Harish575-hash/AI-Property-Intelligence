"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../../context";
import { useParams, useRouter } from "next/navigation";
import { 
  Building2, TrendingUp, AlertTriangle, FileText, 
  MessageSquare, Send, Loader2, ArrowLeft,
  ChevronRight, BadgeAlert, Calculator, BookOpen, Quote
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface Property {
  id: number;
  title: string;
  type: string;
  summary: string;
  address: string;
  investment_score: number;
  risk_rating: string;
  risk_factors: string[];
  budget_analytics: Record<string, any>;
  extracted_metadata: Record<string, any>;
  created_at: string;
}

interface ChatMessage {
  id?: number;
  role: "user" | "assistant";
  content: string;
}

interface Citation {
  chunk_index: number;
  content: string;
  score: number;
}

export default function PropertyDetail() {
  const { id } = useParams();
  const { role, token } = useAuth();
  const router = useRouter();

  const [property, setProperty] = useState<Property | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [activeCitations, setActiveCitations] = useState<Citation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchPropertyDetails = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/properties/${id}`, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "role-override": role
        }
      });
      if (res.ok) {
        const data = await res.json();
        setProperty(data);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Failed to load property details.");
      }
    } catch (e) {
      setErrorMsg("Failed to connect to property intelligence backend.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchChatHistory = async () => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/properties/${id}/chat-history`);
      if (res.ok) {
        const data = await res.json();
        setChatHistory(data);
      }
    } catch (e) {
      console.error("Error fetching chat logs:", e);
    }
  };

  useEffect(() => {
    if (id && token) {
      fetchPropertyDetails();
      fetchChatHistory();
    }
  }, [id, token, role]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSendingChat) return;

    const userMessage = chatInput;
    setChatInput("");
    setIsSendingChat(true);

    // Optimistically update chat list locally
    setChatHistory(prev => [...prev, { role: "user", content: userMessage }]);
    setActiveCitations([]);

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/properties/${id}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "role-override": role
        },
        body: JSON.stringify({ message: userMessage, role_override: role })
      });

      if (res.ok) {
        const data = await res.json();
        setChatHistory(prev => [...prev, { role: "assistant", content: data.answer }]);
        if (data.citations && data.citations.length > 0) {
          setActiveCitations(data.citations);
        }
      } else {
        const errData = await res.json();
        setChatHistory(prev => [...prev, { role: "assistant", content: `⚠️ RAG Query Error: ${errData.detail || "Operation failed."}` }]);
      }
    } catch (err) {
      setChatHistory(prev => [...prev, { role: "assistant", content: "⚠️ Connection to vector pipeline interrupted." }]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const getRiskColor = (rating: string) => {
    switch (rating) {
      case "High": return "text-red-400 border-red-500/20 bg-red-500/5";
      case "Medium": return "text-amber-400 border-amber-500/20 bg-amber-500/5";
      default: return "text-emerald-400 border-emerald-500/20 bg-emerald-500/5";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mx-auto" />
          <p className="text-zinc-500 text-sm">Querying document vector space...</p>
        </div>
      </div>
    );
  }

  if (errorMsg || !property) {
    return (
      <div className="glass-panel p-8 rounded-2xl text-center space-y-4 max-w-md mx-auto mt-10">
        <AlertTriangle className="w-10 h-10 text-red-400 mx-auto" />
        <h3 className="text-lg font-bold text-white">Error Loading Property</h3>
        <p className="text-zinc-400 text-xs leading-relaxed">{errorMsg || "The property could not be found."}</p>
        <button 
          onClick={() => router.push("/")}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors mx-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Portfolio
        </button>
      </div>
    );
  }

  const budget = property.budget_analytics || {};
  const isAuditor = role === "Auditor";

  // Pie chart expenses mapping
  const expenseData = !isAuditor && budget.expense_breakdown
    ? budget.expense_breakdown.map((item: any) => ({
        name: item.name,
        value: item.value
      }))
    : [];

  const COLORS = ["#6366f1", "#818cf8", "#a5b4fc", "#c084fc", "#a78bfa", "#f43f5e"];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-3">
        <button 
          onClick={() => router.push("/")}
          className="p-2 bg-zinc-900 border border-white/5 hover:bg-white/5 hover:border-white/10 rounded-xl transition-colors text-zinc-400 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <span>Portfolio</span>
          <ChevronRight className="w-3 h-3" />
          <span className="text-zinc-300 font-medium">Asset Details</span>
        </div>
      </div>

      {/* Asset Core Header */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <span className="text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-full border bg-indigo-500/10 text-indigo-400 border-indigo-500/20">
            {property.type}
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1 leading-snug">{property.title}</h2>
          <p className="text-zinc-500 text-xs">📍 {property.address}</p>
        </div>

        <div className="flex gap-4">
          <div className="text-center p-3 bg-zinc-950/60 border border-white/5 rounded-2xl min-w-[90px]">
            <span className="text-[9px] uppercase font-bold text-zinc-500 block">Investment Score</span>
            <span className="text-2xl font-extrabold text-indigo-400 block mt-0.5">{property.investment_score}</span>
          </div>
          <div className="text-center p-3 bg-zinc-950/60 border border-white/5 rounded-2xl min-w-[90px]">
            <span className="text-[9px] uppercase font-bold text-zinc-500 block">Risk Matrix</span>
            <span className={`text-base font-extrabold block mt-1.5 px-2 py-0.5 rounded border ${getRiskColor(property.risk_rating)}`}>
              {property.risk_rating}
            </span>
          </div>
        </div>
      </div>

      {/* Grid of details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Double Panel (Metadata, Budget, Summary) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Executive summary */}
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              AI-Generated Document Summary
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed leading-normal bg-zinc-900/40 p-4 rounded-xl border border-white/5">
              {property.summary}
            </p>
          </div>

          {/* Extracted Contract metadata values */}
          {property.extracted_metadata && Object.keys(property.extracted_metadata).length > 0 && (
            <div className="glass-panel p-6 rounded-2xl space-y-4">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                Parsed Contract Clauses
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(property.extracted_metadata).map(([key, val]) => (
                  <div key={key} className="p-3.5 bg-zinc-900/60 border border-white/5 rounded-xl">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-semibold">{key}</span>
                    <span className="text-xs font-bold text-white block mt-1">{String(val)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* carrying Cost Budget Analysis */}
          <div className="glass-panel p-6 rounded-2xl space-y-6">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Calculator className="w-4 h-4 text-indigo-400" />
              Carrying Cost Budget Projections (Annual)
            </h3>

            {isAuditor ? (
              <div className="p-6 text-center border border-dashed border-red-500/20 bg-red-500/5 rounded-xl">
                <p className="text-xs text-red-400 font-bold uppercase tracking-wider">🔒 Auditor Restricted</p>
                <p className="text-[11px] text-zinc-500 mt-1 leading-normal">
                  Auditors do not have permission to view detailed carrying budgets for assets in Oregon Portfolio A.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Financial Summary */}
                <div className="space-y-4 justify-between flex flex-col">
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-white/5">
                      <span className="text-xs text-zinc-400 font-medium">Projected Annual Revenue</span>
                      <span className="text-xs font-bold text-white">${(budget.projected_revenue || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-white/5">
                      <span className="text-xs text-zinc-400 font-medium">Estimated Management & Operating</span>
                      <span className="text-xs font-bold text-white">${(budget.operating_expenses || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-white/5">
                      <span className="text-xs text-zinc-400 font-medium">Maintenance Reserve (Capital)</span>
                      <span className="text-xs font-bold text-white">${(budget.maintenance_reserve || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-white/5">
                      <span className="text-xs text-zinc-400 font-medium">Taxes & Insurance Reserves</span>
                      <span className="text-xs font-bold text-white">${(budget.taxes_and_insurance || 0).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-indigo-400 font-bold uppercase block tracking-wider">Net Operating Yield</span>
                      <span className="text-base font-extrabold text-white mt-0.5 block">
                        ${(budget.net_operating_income || 0).toLocaleString()}/yr
                      </span>
                    </div>
                    {budget.estimated_cap_rate > 0 && (
                      <div className="text-right">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase block tracking-wider">Est. Cap Yield</span>
                        <span className="text-base font-extrabold text-emerald-400 mt-0.5 block">{budget.estimated_cap_rate}%</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Pie Chart Representation */}
                {expenseData.length > 0 ? (
                  <div className="flex flex-col items-center justify-center">
                    <div className="h-44 w-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={expenseData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {expenseData.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => `$${Number(value || 0).toLocaleString()}`} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Costs</span>
                        <span className="text-sm font-bold text-white block mt-0.5">
                          ${(budget.operating_expenses || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    
                    {/* Pie Legend */}
                    <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] w-full px-2">
                      {expenseData.map((item: any, idx: number) => (
                        <div key={item.name} className="flex items-center gap-1.5 text-zinc-400 truncate">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                          <span className="truncate" title={item.name}>{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center bg-zinc-950/20 border border-white/5 rounded-xl h-44 text-zinc-600 text-xs">
                    No operating expense distributions parsed.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar (RAG chatbot, Risk Triggers) */}
        <div className="space-y-8 flex flex-col">
          
          {/* Risk Factors trigger checklist */}
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <BadgeAlert className="w-4 h-4 text-amber-500" />
              Critical Risk Triggers
            </h3>
            
            {property.risk_factors && property.risk_factors.length > 0 ? (
              <div className="space-y-3">
                {property.risk_factors.map((factor, idx) => (
                  <div key={idx} className="flex gap-2.5 text-xs text-zinc-300 leading-normal p-3 bg-red-500/5 border border-red-500/10 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5 animate-pulse" />
                    <span>{factor}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-xs text-emerald-400 flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>Zero major critical risk vectors detected in contract processing. High compliance!</span>
              </div>
            )}
          </div>

          {/* RAG Chat interface Panel */}
          <div className="glass-panel rounded-2xl flex flex-col h-[500px] border border-indigo-500/20 relative">
            <div className="p-4 border-b border-white/5 bg-indigo-600/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span className="font-bold text-xs text-white uppercase tracking-wider">Semantic RAG Chatbot</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded font-semibold">
                SQLite Vector Mode
              </span>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs scroll-smooth">
              {/* Context pre-load banner */}
              <div className="p-3 bg-zinc-950/60 border border-white/5 rounded-xl text-[10px] text-zinc-500 leading-normal text-center">
                🤖 <strong>Ready to chat!</strong> Ask details like: 
                <div className="mt-1 flex flex-wrap gap-1 justify-center">
                  <span className="bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">"pet rules"</span>
                  <span className="bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">"monthly rent"</span>
                  <span className="bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">"roof replacement"</span>
                </div>
              </div>

              {chatHistory.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white rounded-tr-none"
                      : "bg-zinc-900 border border-white/5 text-zinc-200 rounded-tl-none"
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}

              {isSendingChat && (
                <div className="flex justify-start">
                  <div className="bg-zinc-900 border border-white/5 rounded-2xl rounded-tl-none p-3.5 flex items-center gap-2 text-zinc-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                    <span>Searching vector chunks...</span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Citations Sidebar popout */}
            {activeCitations.length > 0 && (
              <div className="p-3 bg-zinc-950 border-t border-b border-white/5 space-y-2">
                <span className="text-[10px] font-bold text-indigo-400 flex items-center gap-1 uppercase tracking-wider">
                  <Quote className="w-3 h-3" /> Grounded Citations (RAG Vectors)
                </span>
                <div className="max-h-24 overflow-y-auto space-y-1.5">
                  {activeCitations.map((cit, idx) => (
                    <div key={idx} className="p-2 bg-zinc-900/60 border border-white/5 rounded-lg text-[9px] text-zinc-400 leading-normal">
                      <div className="flex items-center justify-between font-bold text-zinc-500 mb-0.5">
                        <span>Chunk index #{cit.chunk_index}</span>
                        <span className="text-emerald-400">Cosine score: {cit.score.toFixed(3)}</span>
                      </div>
                      <p className="line-clamp-2">"{cit.content}"</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Input form */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-white/5 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isSendingChat}
                placeholder="Ask contract clauses..."
                className="flex-1 glass-input rounded-xl px-3 py-2.5 text-xs focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSendingChat || !chatInput.trim()}
                className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl transition-all cursor-pointer shrink-0 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
