"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "../context";
import { 
  GitCompare, Building2, TrendingUp, AlertTriangle, 
  Loader2, Sparkles, CheckCircle2, ChevronRight
} from "lucide-react";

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

export default function CompareMatrix() {
  const { role, token } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [comparisonData, setComparisonData] = useState<Property[]>([]);
  const [aiRecommendation, setAiRecommendation] = useState("");
  
  const [isLoading, setIsLoading] = useState(true);
  const [isComparing, setIsComparing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchPropertiesList = async () => {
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
        // Default select first two if present
        if (data.length >= 2) {
          setSelectedIds([data[0].id, data[1].id]);
        } else if (data.length === 1) {
          setSelectedIds([data[0].id]);
        }
      }
    } catch (e) {
      setErrorMsg("Failed to connect to properties backend.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchPropertiesList();
    }
  }, [token, role]);

  const handleToggleSelect = (id: number) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleRunComparison = async () => {
    if (selectedIds.length === 0) {
      alert("Please select at least one property to compare.");
      return;
    }
    
    setIsComparing(true);
    setErrorMsg("");
    try {
      const res = await fetch("http://127.0.0.1:8000/api/properties/compare", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "role-override": role
        },
        body: JSON.stringify({ property_ids: selectedIds })
      });

      if (res.ok) {
        const data = await res.json();
        setComparisonData(data.comparison_matrix);
        setAiRecommendation(data.ai_recommendation);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.detail || "Unable to assemble comparison matrix.");
      }
    } catch (err) {
      setErrorMsg("Connection failure connecting to comparator engine.");
    } finally {
      setIsComparing(false);
    }
  };

  // Re-run comparison when selections change
  useEffect(() => {
    if (selectedIds.length > 0 && properties.length > 0) {
      handleRunComparison();
    } else {
      setComparisonData([]);
      setAiRecommendation("");
    }
  }, [selectedIds, properties]);

  const getRiskColor = (rating: string) => {
    switch (rating) {
      case "High": return "bg-red-500/10 text-red-400 border-red-500/20";
      case "Medium": return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      default: return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight gradient-text">Compare Matrix</h2>
        <p className="text-zinc-400 mt-1">Select multiple property files to evaluate operational yields, compliance clauses, and carrying risks.</p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-500/15 border border-red-500/30 rounded-xl text-red-400 text-sm">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="h-64 flex items-center justify-center glass-panel rounded-2xl">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-zinc-500 text-sm">Querying properties list...</p>
          </div>
        </div>
      ) : properties.length === 0 ? (
        <div className="glass-panel p-10 rounded-2xl text-center max-w-md mx-auto space-y-4">
          <GitCompare className="w-10 h-10 text-zinc-500 mx-auto" />
          <h3 className="text-lg font-bold text-white">No Properties Found</h3>
          <p className="text-zinc-400 text-xs leading-relaxed">
            You must index property documents first before using the comparison matrix tools.
          </p>
          <button
            onClick={() => fetchPropertiesList()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
          >
            Refresh Assets
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 items-start">
          
          {/* Left panel Selection Checkboxes */}
          <div className="glass-panel p-6 rounded-2xl space-y-4 xl:col-span-1">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider">Select Properties</h3>
            <div className="space-y-2">
              {properties.map(p => {
                const isChecked = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => handleToggleSelect(p.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs font-semibold flex items-center justify-between cursor-pointer ${
                      isChecked
                        ? "bg-indigo-600/10 text-indigo-300 border-indigo-500/30"
                        : "bg-zinc-950/20 border-white/5 text-zinc-400 hover:bg-white/5"
                    }`}
                  >
                    <span className="truncate pr-2">{p.title}</span>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      className="rounded border-white/10 text-indigo-600 accent-indigo-500 cursor-pointer pointer-events-none"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Matrix & Recommendation */}
          <div className="xl:col-span-3 space-y-8">
            
            {/* AI Advisor Panel */}
            {aiRecommendation && (
              <div className="glass-panel p-6 rounded-2xl border border-indigo-500/30 bg-indigo-600/5 space-y-3 relative overflow-hidden">
                <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 animate-pulse text-indigo-400" />
                  <span>AI Advisor Insight Matrix</span>
                </div>
                <p className="text-zinc-200 text-xs leading-relaxed font-medium bg-zinc-950/40 p-4 rounded-xl border border-white/5">
                  {aiRecommendation}
                </p>
              </div>
            )}

            {isComparing ? (
              <div className="h-64 flex items-center justify-center glass-panel rounded-2xl">
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
                  <p className="text-zinc-500 text-sm">Evaluating comparison vectors...</p>
                </div>
              </div>
            ) : comparisonData.length === 0 ? (
              <div className="glass-panel p-8 rounded-2xl text-center text-zinc-500 text-xs">
                Select multiple properties in the sidebar checklist to view a side-by-side comparison.
              </div>
            ) : (
              /* Side-by-side table matrix */
              <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-zinc-900 border-b border-white/5 text-zinc-400 font-bold">
                        <th className="p-4 w-48 shrink-0">Specification Category</th>
                        {comparisonData.map(p => (
                          <th key={p.id} className="p-4 text-white font-extrabold text-sm border-l border-white/5">
                            {p.title}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      
                      {/* Row 1: Document Type */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Document Classification</td>
                        {comparisonData.map(p => (
                          <td key={p.id} className="p-4 border-l border-white/5">
                            <span className="bg-zinc-800 text-zinc-300 border border-white/10 px-2.5 py-0.5 rounded text-[10px] uppercase font-bold">
                              {p.type}
                            </span>
                          </td>
                        ))}
                      </tr>

                      {/* Row 2: Location */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Asset Address</td>
                        {comparisonData.map(p => (
                          <td key={p.id} className="p-4 border-l border-white/5 text-zinc-300">
                            {p.address}
                          </td>
                        ))}
                      </tr>

                      {/* Row 3: Investment Score */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Investment Score</td>
                        {comparisonData.map(p => (
                          <td key={p.id} className="p-4 border-l border-white/5 text-indigo-400 font-extrabold text-sm">
                            {p.investment_score}/100
                          </td>
                        ))}
                      </tr>

                      {/* Row 4: Risk Level */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Compliance Risk Level</td>
                        {comparisonData.map(p => (
                          <td key={p.id} className="p-4 border-l border-white/5">
                            <span className={`px-2 py-0.5 border rounded font-semibold text-[10px] ${getRiskColor(p.risk_rating)}`}>
                              {p.risk_rating}
                            </span>
                          </td>
                        ))}
                      </tr>

                      {/* Row 5: Risk factors count */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Identified Critical Risk Triggers</td>
                        {comparisonData.map(p => (
                          <td key={p.id} className="p-4 border-l border-white/5 text-zinc-300 font-medium">
                            {p.risk_factors ? p.risk_factors.length : 0} triggers
                          </td>
                        ))}
                      </tr>

                      {/* Row 6: Revenue */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Projected Revenue (Annual)</td>
                        {comparisonData.map(p => {
                          const revenue = p.budget_analytics?.projected_revenue;
                          return (
                            <td key={p.id} className="p-4 border-l border-white/5 text-zinc-300 font-bold">
                              {p.budget_analytics?.restricted ? (
                                <span className="text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded font-bold uppercase">RESTRICTED</span>
                              ) : revenue > 0 ? (
                                `$${revenue.toLocaleString()}`
                              ) : (
                                "N/A (Expense Doc)"
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {/* Row 7: Operating Expenses */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Projected Operating Expenses (Annual)</td>
                        {comparisonData.map(p => {
                          const expenses = p.budget_analytics?.operating_expenses;
                          return (
                            <td key={p.id} className="p-4 border-l border-white/5 text-zinc-300">
                              {p.budget_analytics?.restricted ? (
                                <span className="text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded font-bold uppercase">RESTRICTED</span>
                              ) : expenses > 0 ? (
                                `$${expenses.toLocaleString()}`
                              ) : (
                                "$0"
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {/* Row 8: Net Yield */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Net Operating Inflow (Annual)</td>
                        {comparisonData.map(p => {
                          const net = p.budget_analytics?.net_operating_income;
                          return (
                            <td key={p.id} className="p-4 border-l border-white/5 text-emerald-400 font-extrabold text-sm">
                              {p.budget_analytics?.restricted ? (
                                <span className="text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded font-bold uppercase">RESTRICTED</span>
                              ) : net !== undefined ? (
                                `${net < 0 ? "-" : ""}$${Math.abs(net).toLocaleString()}`
                              ) : (
                                "N/A"
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {/* Row 9: Primary Risks */}
                      <tr className="hover:bg-zinc-900/40">
                        <td className="p-4 font-semibold text-zinc-400">Primary Compliance Risk Statements</td>
                        {comparisonData.map(p => (
                          <td key={p.id} className="p-4 border-l border-white/5 text-zinc-400 text-[11px] leading-relaxed max-w-xs">
                            {p.risk_factors && p.risk_factors.length > 0 ? (
                              <ul className="list-disc pl-4 space-y-1">
                                {p.risk_factors.slice(0, 2).map((factor, i) => (
                                  <li key={i}>{factor}</li>
                                ))}
                              </ul>
                            ) : (
                              "No compliance warnings generated by contract indexers."
                            )}
                          </td>
                        ))}
                      </tr>

                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>

        </div>
      )}
    </div>
  );
}
