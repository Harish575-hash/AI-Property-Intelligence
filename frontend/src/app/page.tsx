"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "./context";
import Link from "next/link";
import { 
  Building2, TrendingUp, AlertTriangle, FileText, 
  Plus, Loader2, ArrowRight, Trash2, BadgeAlert, Coins
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, BarChart, Bar, Legend
} from "recharts";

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

export default function Dashboard() {
  const { role, token } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchProperties = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/properties", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "role-override": role
        }
      });
      if (res.ok) {
        const data = await res.json();
        setProperties(data);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Failed to load properties.");
      }
    } catch (e) {
      setErrorMsg("Unable to connect to backend server. Make sure the FastAPI backend is running!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProperties();
    }
  }, [token, role]);

  const handleSeedSample = async (sampleName: string) => {
    setIsSeeding(sampleName);
    setErrorMsg("");
    try {
      const res = await fetch("http://127.0.0.1:8000/api/properties/load-sample", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "role-override": role
        },
        body: JSON.stringify({ sample_name: sampleName })
      });
      
      if (res.ok) {
        await fetchProperties();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Unauthorized or invalid sample request.");
      }
    } catch (e) {
      setErrorMsg("Failed seeding sample document. Ensure the backend is active.");
    } finally {
      setIsSeeding(null);
    }
  };

  const handleDeleteProperty = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setErrorMsg("");
    
    if (role !== "Owner") {
      alert("⚠️ Access Denied: Only Workspace Owners have permission to delete assets. Switch your role in the sidebar to test!");
      return;
    }
    
    if (!confirm("Are you sure you want to delete this property from the portfolio?")) return;

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/properties/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
          "role-override": role
        }
      });
      if (res.ok) {
        setProperties(properties.filter(p => p.id !== id));
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Delete operation failed.");
      }
    } catch (e) {
      setErrorMsg("Connection error deleting property.");
    }
  };

  // Compile calculations for portfolio metrics
  const totalAssets = properties.length;
  const avgScore = totalAssets > 0 
    ? Math.round(properties.reduce((sum, p) => sum + (p.investment_score || 0), 0) / totalAssets)
    : 0;
  
  // Count critical risk issues
  let criticalCount = 0;
  properties.forEach(p => {
    if (p.risk_rating === "High") criticalCount += 2;
    if (p.risk_factors && Array.isArray(p.risk_factors)) {
      criticalCount += p.risk_factors.length;
    }
  });

  // Calculate simulated monthly carrying expenses
  let totalIncome = 0;
  let totalExpenses = 0;
  properties.forEach(p => {
    const budget = p.budget_analytics || {};
    if (budget.restricted) return; // Auditor restricted
    
    if (budget.projected_revenue) {
      totalIncome += budget.projected_revenue / 12;
    }
    if (budget.operating_expenses) {
      totalExpenses += budget.operating_expenses / 12;
    }
  });

  // Recharts monthly budget predictions data
  const chartData = [
    { name: "Jan", Income: totalIncome * 0.9, Expenses: totalExpenses * 0.8 },
    { name: "Feb", Income: totalIncome * 0.95, Expenses: totalExpenses * 0.85 },
    { name: "Mar", Income: totalIncome, Expenses: totalExpenses },
    { name: "Apr", Income: totalIncome * 1.05, Expenses: totalExpenses * 0.92 },
    { name: "May", Income: totalIncome * 1.1, Expenses: totalExpenses * 0.98 },
    { name: "Jun", Income: totalIncome * 1.15, Expenses: totalExpenses * 1.02 }
  ];

  // Distribution chart of scores
  const scoreDistribution = properties.map(p => ({
    name: p.title.length > 15 ? p.title.substring(0, 12) + "..." : p.title,
    "Investment Score": p.investment_score,
  }));

  const getRiskColor = (rating: string) => {
    switch (rating) {
      case "High": return "bg-red-500/10 text-red-400 border-red-500/20";
      case "Medium": return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      default: return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "Lease Agreement": return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "HOA Regulations": return "bg-purple-500/10 text-purple-400 border-purple-500/20";
      case "Inspection Report": return "bg-orange-500/10 text-orange-400 border-orange-500/20";
      default: return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Upper Title Area */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight gradient-text">Portfolio Operations</h2>
          <p className="text-zinc-400 mt-1">AI-extracted document insights, RAG capabilities, and multi-asset overview.</p>
        </div>
        <Link 
          href="/upload"
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all duration-200 glow-btn"
        >
          <Plus className="w-4 h-4" />
          Add Property Contract
        </Link>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-500/15 border border-red-500/30 rounded-xl text-red-400 text-sm">
          {errorMsg}
        </div>
      )}

      {/* KPI Statistic cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Total Documents</span>
              <h3 className="text-3xl font-extrabold text-white mt-2">{totalAssets}</h3>
            </div>
            <div className="p-3 bg-zinc-800/80 rounded-xl border border-white/5">
              <FileText className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="text-emerald-400 font-bold flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" /> E2E Index Ready
            </span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Average Investment Score</span>
              <h3 className="text-3xl font-extrabold text-white mt-2">
                {avgScore > 0 ? `${avgScore}/100` : "N/A"}
              </h3>
            </div>
            <div className="p-3 bg-zinc-800/80 rounded-xl border border-white/5">
              <Building2 className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-400">
            <span className="text-indigo-400 font-semibold">Yield optimized via AI analysis</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Active Risk Triggers</span>
              <h3 className="text-3xl font-extrabold text-white mt-2">{criticalCount}</h3>
            </div>
            <div className="p-3 bg-zinc-800/80 rounded-xl border border-white/5">
              <AlertTriangle className="w-5 h-5 text-amber-500 animate-pulse" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="text-red-400 font-semibold">Requires immediate review</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Monthly Operating Cash</span>
              <h3 className="text-3xl font-extrabold text-white mt-2">
                {role === "Auditor" ? (
                  <span className="text-xs font-bold text-red-400 bg-red-500/10 px-2 py-1 rounded">RESTRICTED</span>
                ) : (
                  `$${(totalIncome - totalExpenses).toLocaleString(undefined, { maximumFractionDigits: 0 })}/mo`
                )}
              </h3>
            </div>
            <div className="p-3 bg-zinc-800/80 rounded-xl border border-white/5">
              <Coins className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-400">
            <span>Inflow: ${totalIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}/mo</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center glass-panel rounded-2xl">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-zinc-500 text-sm">Querying portfolio database...</p>
          </div>
        </div>
      ) : totalAssets === 0 ? (
        /* Empty Portfolio Screen: Direct Loader Seeder */
        <div className="glass-panel p-10 rounded-2xl text-center space-y-8 relative overflow-hidden border border-indigo-500/20">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center mx-auto text-indigo-400">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Your Asset Portfolio is Empty</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Upload your property contracts (Leases, HOA, physical inspection documents) in our Upload Center, or load these 
              **pre-packaged real-world samples** with 1-click to seed the dashboard instantly:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {[
              { id: "lease", title: "Residential Lease", type: "Lease Contract", icon: FileText, desc: "Oakridge Residential Lease, monthly rent, deposits, dog rules." },
              { id: "hoa", title: "Summit Ridge HOA", type: "Community Bylaws", icon: Coins, desc: "HOA assessments, paint colors, rental terms, and quiet hours." },
              { id: "inspection", title: "Home Inspection", type: "Hazard Inspection", icon: AlertTriangle, desc: "18-yr curled roof issues, Federal Pacific panel hazard fires." },
              { id: "mortgage", title: "Closing Disclosure", type: "Closing Statement", icon: TrendingUp, desc: "Conventional loan, purchase price, cash-to-close calculations." }
            ].map(sample => {
              const Icon = sample.icon;
              return (
                <button
                  key={sample.id}
                  disabled={isSeeding !== null}
                  onClick={() => handleSeedSample(sample.id)}
                  className="glass-card p-5 rounded-2xl text-left hover:scale-[1.02] flex flex-col justify-between h-48 border border-white/5 hover:border-indigo-500/40 relative cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-indigo-400 bg-indigo-600/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                        {sample.type}
                      </span>
                      <Icon className="w-4 h-4 text-zinc-500" />
                    </div>
                    <h4 className="font-semibold text-white text-sm">{sample.title}</h4>
                    <p className="text-zinc-500 text-xs leading-normal">{sample.desc}</p>
                  </div>
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-[11px] font-bold text-indigo-400 flex items-center gap-1 group-hover:underline">
                      {isSeeding === sample.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Seeding...
                        </>
                      ) : (
                        <>
                          Seed Demo File <ArrowRight className="w-3 h-3" />
                        </>
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Render Dashboard charts and properties */
        <div className="space-y-8">
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="glass-panel p-6 rounded-2xl lg:col-span-2">
              <h4 className="font-bold text-white text-sm mb-6 flex items-center gap-2">
                <Coins className="w-4 h-4 text-indigo-400" />
                Portfolio Carrying Cash Flow Forecast (RAG Mode)
              </h4>
              <div className="h-72">
                {role === "Auditor" ? (
                  <div className="h-full flex items-center justify-center bg-zinc-950/40 border border-white/5 rounded-xl">
                    <p className="text-xs text-red-400 font-semibold bg-red-500/10 px-3 py-1.5 rounded">
                      🔒 Auditor Role: carrying cash flows hidden.
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "12px", color: "#fff" }} />
                      <Legend verticalAlign="top" height={36} />
                      <Area type="monotone" dataKey="Income" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" />
                      <Area type="monotone" dataKey="Expenses" stroke="#ef4444" strokeWidth={1.5} fillOpacity={1} fill="url(#colorExpenses)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl">
              <h4 className="font-bold text-white text-sm mb-6 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-400" />
                Asset Yield Score Comparison
              </h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="name" stroke="#71717a" fontSize={10} />
                    <YAxis stroke="#71717a" fontSize={11} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "12px", color: "#fff" }} />
                    <Bar dataKey="Investment Score" fill="#818cf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Properties List */}
          <div className="space-y-4">
            <h4 className="font-bold text-white text-sm">Indexed Property Assets ({properties.length})</h4>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {properties.map(p => (
                <Link
                  key={p.id}
                  href={`/property/${p.id}`}
                  className="glass-card p-6 rounded-2xl flex flex-col justify-between gap-4 border border-white/5 hover:border-indigo-500/30 group cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className={`text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-full border ${getTypeColor(p.type)}`}>
                          {p.type}
                        </span>
                        <h4 className="text-lg font-bold text-white mt-2.5 group-hover:text-indigo-300 transition-colors leading-snug">
                          {p.title}
                        </h4>
                        <p className="text-zinc-500 text-xs mt-1 leading-normal">📍 {p.address}</p>
                      </div>

                      {/* Score Indicator */}
                      <div className="text-center p-3 bg-zinc-950/60 border border-white/5 rounded-2xl min-w-[70px]">
                        <span className="text-[9px] uppercase font-bold text-zinc-500 block">Score</span>
                        <span className="text-lg font-extrabold text-indigo-400 block mt-0.5">
                          {p.investment_score}
                        </span>
                      </div>
                    </div>

                    <p className="text-zinc-400 text-xs leading-relaxed line-clamp-3 bg-zinc-900/40 p-3 rounded-xl border border-white/5">
                      {p.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-2">
                    <div className="flex gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-md ${getRiskColor(p.risk_rating)}`}>
                        Risk: {p.risk_rating}
                      </span>
                      {p.risk_factors && p.risk_factors.length > 0 && (
                        <span className="text-[10px] font-medium px-2 py-0.5 border border-red-500/20 bg-red-500/10 text-red-400 rounded-md flex items-center gap-1">
                          <BadgeAlert className="w-3 h-3" />
                          {p.risk_factors.length} Triggers
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={(e) => handleDeleteProperty(p.id, e)}
                        title="Delete Property File (Owner Only)"
                        className="p-2 bg-zinc-900 border border-white/5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-bold text-indigo-400 group-hover:underline flex items-center gap-1">
                        Explore RAG Analytics <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
